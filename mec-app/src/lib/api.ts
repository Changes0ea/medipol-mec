import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE, API_TIMEOUT_MS } from "./config";

const TOKEN_KEY = "mec.api.token";
const REFRESH_KEY = "mec.api.refresh";
const BASE_KEY = "mec.api.base";

/** Kullanıcı ayarlardan sunucu adresini değiştirebilir (yeniden derleme gerekmez). */
let baseOverride: string | null = null;
let baseLoading: Promise<string | null> | null = null;

export async function loadBase(): Promise<string | null> {
  if (baseLoading) return baseLoading;
  baseLoading = (async () => {
    try {
      baseOverride = await AsyncStorage.getItem(BASE_KEY);
    } catch {
      baseOverride = null;
    }
    return baseOverride;
  })();
  return baseLoading;
}

export async function setBase(value: string | null) {
  baseOverride = value;
  baseLoading = Promise.resolve(value);
  try {
    if (value) await AsyncStorage.setItem(BASE_KEY, value);
    else await AsyncStorage.removeItem(BASE_KEY);
  } catch {
    /* depolama kapalı */
  }
}

export function getBaseHint(): string {
  return baseOverride ?? API_BASE;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message || code);
  }
}

/** Ağ hatası (API'ye ulaşılamadı) — çevrimdışı moda düşmek için ayrı tip. */
export class NetworkError extends Error {
  constructor(message = "Sunucuya ulaşılamadı") {
    super(message);
  }
}

let token: string | null = null;
let refreshToken: string | null = null;

export async function loadToken(): Promise<string | null> {
  if (token) return token;
  try {
    token = await AsyncStorage.getItem(TOKEN_KEY);
    return token;
  } catch {
    return null;
  }
}

export async function setToken(value: string | null) {
  token = value;
  try {
    if (value) await AsyncStorage.setItem(TOKEN_KEY, value);
    else await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {
    /* depolama kapalı */
  }
}

export async function loadRefresh(): Promise<string | null> {
  if (refreshToken) return refreshToken;
  try {
    refreshToken = await AsyncStorage.getItem(REFRESH_KEY);
    return refreshToken;
  } catch {
    return null;
  }
}

export async function setRefresh(value: string | null) {
  refreshToken = value;
  try {
    if (value) await AsyncStorage.setItem(REFRESH_KEY, value);
    else await AsyncStorage.removeItem(REFRESH_KEY);
  } catch {
    /* depolama kapalı */
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
};

async function rawRequest(
  path: string,
  options: RequestOptions,
  overrideToken?: string | null
): Promise<Response> {
  const { method = "GET", body, auth = true, timeoutMs = API_TIMEOUT_MS } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Client": "mobile",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  if (auth) {
    const t = overrideToken !== undefined ? overrideToken : await loadToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }

  // Kullanıcı elle adres girdiyse onu kullan.
  const base = (await loadBase()) ?? API_BASE;
  const cleanBase = base.replace(/\/$/, "");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(cleanBase + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    throw err instanceof Error && err.name !== "AbortError"
      ? new NetworkError(err.message)
      : new NetworkError();
  } finally {
    clearTimeout(timer);
  }
}

/** Erişim anahtarı süresi dolduysa refresh ile bir kez yeniler. */
async function refreshAccess(): Promise<boolean> {
  const rt = await loadRefresh();
  if (!rt) return false;
  try {
    const res = await rawRequest(
      "/api/auth/refresh",
      { method: "POST", auth: false, body: { refresh_token: rt } },
      null
    );
    if (!res.ok) return false;
    const payload: any = await res.json();
    const d = payload?.data ?? {};
    if (!d.access_token) return false;
    await setToken(d.access_token);
    await setRefresh(d.refresh_token ?? null);
    return true;
  } catch {
    return false;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true } = options;
  let res = await rawRequest(path, options);

  if (res.status === 401 && auth) {
    if (await refreshAccess()) {
      res = await rawRequest(path, options);
    }
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let payload: any = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const err = payload?.error ?? {};
    if (res.status === 401) {
      await setToken(null);
      await setRefresh(null);
    }
    throw new ApiError(
      res.status,
      err.code ?? `HTTP_${res.status}`,
      err.message ?? payload?.message ?? "İstek başarısız.",
      err.details ?? payload?.data
    );
  }

  return payload as T;
}

/* ------------------------------------------------------------------ tipler */

export type ApiRole = "MEMBER" | "VIP" | "CREW" | "SOCIAL" | "MANAGER" | "SUPER_ADMIN";

export type ApiAuthUser = {
  id: string;
  email: string;
  fullName: string;
  studentNo: string | null;
  department: string | null;
  classYear?: number | null;
  phone?: string | null;
};

export type ApiAuthResponse = {
  token: string;
  user: ApiAuthUser;
  roles: ApiRole[];
  capabilities: string[];
};

export type ApiEvent = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  category: string;
  starts_at: string;
  ends_at: string | null;
  location_name: string;
  city: string | null;
  capacity: number;
  visibility: "public" | "private";
  status: string;
  cover_url: string | null;
  registration_open: boolean;
  confirmed_count?: number;
  waitlist_count?: number;
  seats_left?: number;
  speakers?: Array<{ name: string; title?: string; company?: string }>;
  sponsors?: Array<{ name: string; role?: string }>;
  sdgs?: number[];
};

export type ApiRegistration = {
  ticketCode: string;
  status: "confirmed" | "waitlist" | "pending" | "checked_in";
  waitlistRank: number | null;
  eventId: string;
  holderName: string;
  isVip: boolean;
};

export type ApiTicket = {
  id: string;
  ticketCode: string;
  status: string;
  isVip: boolean;
  checkedInAt: string | null;
  title: string;
  starts_at: string;
  location_name: string;
  slug: string;
  cover_url: string | null;
};

export type ApiReel = {
  id: string;
  title: string | null;
  caption: string | null;
  video_url: string;
  poster_url: string | null;
  duration_ms: number | null;
  aspect: string | null;
};

export type ApiPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  category: string;
  cover_url: string | null;
  published_at: string | null;
};

/* ------------------------------------------------------------- dönüştürücüler */

function mapUser(u: any): ApiAuthUser {
  return {
    id: String(u?.id ?? ""),
    email: String(u?.email ?? ""),
    fullName: String(u?.full_name ?? u?.fullName ?? ""),
    studentNo: u?.student_no ?? u?.studentNo ?? null,
    department: u?.department ?? null,
    classYear: u?.class_year ?? null,
    phone: u?.phone ?? null,
  };
}

function mapAuth(payload: any): ApiAuthResponse {
  const d = payload?.data ?? {};
  const user = d.user ?? {};
  return {
    token: String(d.access_token ?? d.token ?? ""),
    user: mapUser(user),
    roles: (user.roles ?? []) as ApiRole[],
    capabilities: user.capabilities ?? [],
  };
}

function mapTicketRow(r: any): ApiTicket {
  return {
    id: String(r?.id ?? ""),
    ticketCode: String(r?.ticket_code ?? ""),
    status: String(r?.status ?? "confirmed"),
    isVip: Boolean(r?.is_vip),
    checkedInAt: r?.checked_in_at ?? null,
    title: String(r?.event?.title ?? ""),
    starts_at: String(r?.event?.starts_at ?? ""),
    location_name: String(r?.event?.location_name ?? ""),
    slug: String(r?.event?.slug ?? ""),
    cover_url: r?.event?.cover_url ?? null,
  };
}

/* --------------------------------------------------------------- uç noktalar */

export const api = {
  health: async (): Promise<{ ok: boolean }> => {
    const p: any = await request("/api/health", { auth: false, timeoutMs: 4000 });
    return { ok: Boolean(p?.data?.ok) };
  },

  login: async (email: string, password: string): Promise<ApiAuthResponse> => {
    const p: any = await request("/api/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    });
    await setRefresh(p?.data?.refresh_token ?? null);
    return mapAuth(p);
  },

  register: async (input: {
    email: string;
    password: string;
    fullName: string;
    studentNo?: string;
    department?: string;
  }): Promise<ApiAuthResponse> => {
    const p: any = await request("/api/auth/register", {
      method: "POST",
      auth: false,
      body: {
        email: input.email,
        password: input.password,
        full_name: input.fullName,
        student_no: input.studentNo,
        department: input.department,
        kvkk_consent: true,
      },
    });
    await setRefresh(p?.data?.refresh_token ?? null);
    return mapAuth(p);
  },

  me: async (): Promise<{
    user: ApiAuthUser;
    roles: ApiRole[];
    capabilities: string[];
  }> => {
    const p: any = await request("/api/auth/me");
    const d = p?.data ?? {};
    return {
      user: mapUser(d.user ?? {}),
      roles: (d.roles ?? []) as ApiRole[],
      capabilities: d.capabilities ?? [],
    };
  },

  events: (params: { scope?: "public" | "all"; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.scope) qs.set("scope", params.scope);
    qs.set("limit", String(params.limit ?? 50));
    return request<{ data: ApiEvent[]; meta?: { count: number } }>(`/api/events?${qs}`);
  },

  registerForEvent: async (
    eventSlug: string,
    input: {
      fullName: string;
      email: string;
      phone: string;
      studentNo?: string;
      department?: string;
      answers?: Record<string, unknown>;
    }
  ): Promise<{ data: ApiRegistration }> => {
    const p: any = await request(`/api/events/${encodeURIComponent(eventSlug)}/register`, {
      method: "POST",
      body: {
        holder_name: input.fullName,
        holder_email: input.email,
        holder_phone: input.phone,
        holder_student_no: input.studentNo,
        holder_department: input.department,
        answers: input.answers,
        kvkk_consent: true,
        photo_consent: false,
      },
    });
    const d = p?.data ?? {};
    const t = d.ticket ?? {};
    const r = d.registration ?? {};
    return {
      data: {
        ticketCode: String(t.code ?? r.ticket_code ?? ""),
        status: (t.status ?? r.status ?? "confirmed") as ApiRegistration["status"],
        waitlistRank: t.waitlist_rank ?? r.waitlist_rank ?? null,
        eventId: String(d.event?.id ?? r.event_id ?? ""),
        holderName: String(r.holder_name ?? input.fullName),
        isVip: Boolean(r.is_vip),
      },
    };
  },

  cancelRegistration: async (id: string): Promise<void> => {
    await request(`/api/registrations/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  /** Hesabı ve kişisel verileri sunucuda anonimleştirir, oturumu kapatır. */
  deleteAccount: async (): Promise<void> => {
    await request("/api/auth/me", { method: "DELETE" });
    await setToken(null);
    await setRefresh(null);
  },

  applyPrivate: async (input: {
    fullName: string;
    email: string;
    phone?: string;
    studentNo?: string;
    department?: string;
    expectation?: string;
  }): Promise<{ code: string; status: string }> => {
    const p: any = await request("/api/private/apply", {
      method: "POST",
      body: {
        full_name: input.fullName,
        email: input.email,
        phone: input.phone,
        student_no: input.studentNo,
        department: input.department,
        expectation: input.expectation,
        kvkk_consent: true,
      },
    });
    const d = p?.data ?? {};
    return { code: String(d.code ?? ""), status: String(d.status ?? "pending") };
  },

  myTickets: async (): Promise<{ data: ApiTicket[] }> => {
    const p: any = await request("/api/registrations/me");
    return { data: (p?.data ?? []).map(mapTicketRow) };
  },

  ticket: async (code: string): Promise<{ data: ApiTicket | null }> => {
    const { data } = await api.myTickets();
    return { data: data.find((t) => t.ticketCode === code) ?? null };
  },

  verifyTicket: async (code: string) => {
    const p: any = await request("/api/tickets/verify", {
      method: "POST",
      body: { code },
    });
    const d = p?.data ?? {};
    const r = d.registration ?? {};
    return {
      result: "ok",
      message: "Giriş onaylandı.",
      data: {
        id: String(r.id ?? ""),
        ticketCode: String(r.ticket_code ?? code),
        holderName: String(r.holder_name ?? ""),
        holderStudentNo: r.holder_student_no ?? null,
        holderDepartment: r.holder_department ?? null,
        isVip: Boolean(r.is_vip),
        status: String(r.status ?? "checked_in"),
        checkedInAt: r.checked_in_at ?? null,
        eventId: String(d.event?.id ?? ""),
      },
    };
  },

  reels: async (limit = 20): Promise<{ data: ApiReel[] }> => {
    const p: any = await request(`/api/reels?limit=${limit}`, { auth: false });
    return {
      data: (p?.data ?? []).map((r: any) => ({
        id: String(r.id),
        title: r.title ?? null,
        caption: r.caption ?? null,
        video_url: String(r.file_url ?? ""),
        poster_url: r.poster_url ?? null,
        duration_ms: r.duration_ms ?? null,
        aspect: r.aspect ?? null,
      })),
    };
  },

  posts: async (limit = 20): Promise<{ data: ApiPost[] }> => {
    const p: any = await request(`/api/posts?limit=${limit}`, { auth: false });
    return {
      data: (p?.data ?? []).map((r: any) => ({
        id: String(r.id),
        slug: String(r.slug),
        title: String(r.title),
        excerpt: r.excerpt ?? null,
        category: String(r.category ?? ""),
        cover_url: r.cover_url ?? null,
        published_at: r.published_at ?? null,
      })),
    };
  },

  /* ---------------------------------------------------------------- oyunlar */

  /** Haftalık + tüm zamanlar sıralaması (kimlik gerekmez). */
  leaderboard: async (game?: string, limit = 10): Promise<any> => {
    const qs = `?limit=${limit}${game ? `&game=${encodeURIComponent(game)}` : ""}`;
    const p: any = await request(`/api/games/leaderboard${qs}`, { auth: false });
    return p?.data ?? p;
  },

  /** Cihazdaki skoru merkezi haftalık tabloya yazar (cihaz kimliğiyle). */
  syncScore: async (input: {
    game: string;
    score: number;
    deviceId: string;
    level?: number | null;
    playerName?: string | null;
  }): Promise<any> => {
    const p: any = await request("/api/games/sync-score", {
      method: "POST",
      auth: false,
      body: {
        game: input.game,
        score: Math.max(0, Math.floor(input.score)),
        device_id: input.deviceId,
        level: input.level ?? null,
        player_name: input.playerName ?? null,
        client_ts: new Date().toISOString(),
      },
    });
    return p?.data ?? p;
  },

  /* ------------------------------------------------------- bilet takvim/cüzdan */

  /** Mutlak .ics adresi (tarayıcı/Safari ile açılıp takvime eklenir). */
  calendarUrl: (code: string): string => {
    const base = (typeof baseOverride === "string" ? baseOverride : API_BASE).replace(/\/$/, "");
    return `${base}/api/tickets/${encodeURIComponent(code.toUpperCase())}/calendar.ics`;
  },

  /** Apple Wallet .pkpass adresi (sertifika yoksa 409 döner). */
  walletUrl: (code: string): string => {
    const base = (typeof baseOverride === "string" ? baseOverride : API_BASE).replace(/\/$/, "");
    return `${base}/api/tickets/${encodeURIComponent(code.toUpperCase())}/apple-wallet`;
  },

  /** Sertifika yokken indirilecek yüksek kaliteli bilet kartı. */
  passImageUrl: (code: string): string => {
    const base = (typeof baseOverride === "string" ? baseOverride : API_BASE).replace(/\/$/, "");
    return `${base}/api/tickets/${encodeURIComponent(code.toUpperCase())}/pass.png`;
  },

  /** Apple Wallet paketinin durumunu öğren (hata gövdesini yutar). */
  walletStatus: async (code: string): Promise<{ ok: boolean; fallback?: string; png?: string }> => {
    try {
      const res = await fetch(`${(typeof baseOverride === "string" ? baseOverride : API_BASE).replace(/\/$/, "")}/api/tickets/${encodeURIComponent(code.toUpperCase())}/apple-wallet`, {
        method: "GET",
      });
      if (res.ok) return { ok: true };
      const body: any = await res.json().catch(() => ({}));
      return {
        ok: false,
        fallback: body?.error?.details?.fallback,
        png: body?.error?.details?.png_endpoint,
      };
    } catch {
      return { ok: false };
    }
  },

  /** Web'in birincil kaynak içeriği (etkinlik, blog, ekip, sponsor, duyuru). */
  siteContent: async (): Promise<any> => {
    const p2: any = await request("/api/content/site", { auth: false });
    return p2?.data ?? p2;
  },

  /* ------------------------------------------------------------ uygulama ana */

  /** Canlı ana ekran: karşılama, geri sayım, bilet, reels, oyun, doğum günü. */
  appHome: async (deviceId?: string): Promise<any> => {
    const qs = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : "";
    const p: any = await request(`/api/app/home${qs}`, { auth: false });
    return p?.data ?? p;
  },

  /** Bugün doğum günü olan ekip üyeleri (doğum yılı dönmez). */
  birthdays: async (): Promise<any> => {
    const p: any = await request("/api/team/birthdays", { auth: false });
    return p?.data ?? p;
  },
};
