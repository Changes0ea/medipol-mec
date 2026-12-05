import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE, API_TIMEOUT_MS } from "./config";

const TOKEN_KEY = "mec.api.token";
const BASE_KEY = "mec.api.base";

/** Kullanıcı ayarlardan sunucu adresini değiştirebilir (yeniden derleme gerekmez). */
let baseOverride: string | null = null;

export async function loadBase(): Promise<string | null> {
  if (baseOverride) return baseOverride;
  try {
    baseOverride = await AsyncStorage.getItem(BASE_KEY);
    return baseOverride;
  } catch {
    return null;
  }
}

export async function setBase(value: string | null) {
  baseOverride = value;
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

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
};

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true, timeoutMs = API_TIMEOUT_MS } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Client": "mobile",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  if (auth) {
    const t = await loadToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const base = (await loadBase()) ?? API_BASE;
  const cleanBase = base.replace(/\/$/, "");

  let res: Response;
  try {
    res = await fetch(cleanBase + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new NetworkError();
  } finally {
    clearTimeout(timer);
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
    if (res.status === 401) await setToken(null);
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

export type ApiRole = "MEMBER" | "VIP" | "CREW" | "MANAGER" | "SUPER_ADMIN";

export type ApiAuthResponse = {
  token: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    studentNo: string | null;
    department: string | null;
  };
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

/* --------------------------------------------------------------- uç noktalar */

export const api = {
  health: () => request<{ ok: boolean }>("/api/health", { auth: false, timeoutMs: 4000 }),

  login: (email: string, password: string) =>
    request<ApiAuthResponse>("/api/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    }),

  register: (input: {
    email: string;
    password: string;
    fullName: string;
    studentNo?: string;
    department?: string;
  }) =>
    request<ApiAuthResponse>("/api/auth/register", {
      method: "POST",
      auth: false,
      body: { ...input, kvkk: true },
    }),

  me: () =>
    request<{ user: ApiAuthResponse["user"]; roles: ApiRole[]; capabilities: string[] }>(
      "/api/auth/me"
    ),

  events: (params: { scope?: "public" | "all"; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.scope) qs.set("scope", params.scope);
    qs.set("limit", String(params.limit ?? 50));
    return request<{ data: ApiEvent[]; meta?: { count: number } }>(`/api/events?${qs}`);
  },

  registerForEvent: (
    eventId: string,
    input: {
      fullName: string;
      email: string;
      phone: string;
      studentNo?: string;
      department?: string;
      answers?: Record<string, unknown>;
    }
  ) =>
    request<{ data: ApiRegistration }>(`/api/events/${eventId}/registrations`, {
      method: "POST",
      body: { ...input, kvkk: true },
    }),

  myTickets: () => request<{ data: ApiTicket[] }>("/api/tickets/me/list"),

  ticket: (code: string) =>
    request<{
      data: {
        ticket_code: string;
        holder_name: string;
        holder_student_no: string | null;
        holder_department: string | null;
        is_vip: boolean;
        status: string;
        checked_in_at: string | null;
        event_title: string;
        starts_at: string;
        location_name: string;
        slug: string;
      };
    }>(`/api/tickets/${encodeURIComponent(code)}`),

  verifyTicket: (code: string) =>
    request<{
      result: string;
      message: string;
      data: {
        id: string;
        ticketCode: string;
        holderName: string;
        holderStudentNo: string | null;
        holderDepartment: string | null;
        isVip: boolean;
        status: string;
        checkedInAt: string | null;
        eventId: string;
      } | null;
    }>("/api/tickets/verify", { method: "POST", body: { code } }),

  reels: (limit = 20) =>
    request<{ data: ApiReel[] }>(`/api/reels?limit=${limit}`, { auth: false }),

  posts: (limit = 20) =>
    request<{ data: ApiPost[] }>(`/api/posts?limit=${limit}`, { auth: false }),
};
