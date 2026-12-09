import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import { EVENTS as STATIC_EVENTS, MecEvent } from "../data";
import { KEYS, loadJSON, saveJSON } from "../lib/storage";
import { makeCode, parseDate } from "../lib/format";
import {
  ApiError,
  ApiEvent,
  ApiRole,
  NetworkError,
  api,
  getBaseHint,
  loadToken,
  setToken as persistToken,
} from "../lib/api";

export type Role = "MEMBER" | "VIP" | "CREW" | "BOARD";

export type User = {
  id?: string;
  name: string;
  email: string;
  department: string;
  studentNo?: string;
  role: Role;
  online: boolean;
  createdAt: string;
};

export type Application = {
  code: string;
  eventSlug: string;
  eventTitle: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  status: "CONFIRMED" | "WAITLIST";
  createdAt: string;
  synced: boolean;
  registrationId?: string;
};

export type PrivateApplication = {
  code: string;
  name: string;
  email: string;
  motivation: string;
  status: "PENDING" | "APPROVED";
  createdAt: string;
};

export type GameScore = { gameId: string; score: number; playedAt: string };

type SignInInput = {
  email: string;
  password?: string;
  name?: string;
  department?: string;
  studentNo?: string;
  mode: "login" | "register" | "demo";
};

type AppState = {
  ready: boolean;
  online: boolean;
  apiUrl: string;
  user: User | null;
  applications: Application[];
  events: MecEvent[];
  privateApplication: PrivateApplication | null;
  savedPosts: string[];
  scores: GameScore[];
  signIn: (input: SignInInput) => Promise<{ online: boolean }>;
  signOut: () => Promise<void>;
  submitApplication: (
    input: Omit<Application, "code" | "status" | "createdAt" | "synced">
  ) => Promise<Application>;
  cancelApplication: (code: string) => Promise<void>;
  submitPrivate: (input: {
    name: string;
    email: string;
    phone?: string;
    department?: string;
    expectation?: string;
  }) => Promise<PrivateApplication>;
  upgradeToVip: () => void;
  setDemoRole: (role: Role) => void;
  toggleSave: (slug: string) => void;
  isSaved: (slug: string) => boolean;
  recordScore: (gameId: string, score: number) => void;
  bestScore: (gameId: string) => number;
  refresh: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  verifyTicket: (code: string) => Promise<{
    ok: boolean;
    result: string;
    message: string;
    data: {
      holderName: string;
      holderStudentNo: string | null;
      holderDepartment: string | null;
      isVip: boolean;
      checkedInAt: string | null;
      ticketCode: string;
    } | null;
  }>;
};

const Ctx = createContext<AppState | null>(null);

const ROLE_MAP: Record<string, Role> = {
  MEMBER: "MEMBER",
  VIP: "VIP",
  CREW: "CREW",
  MANAGER: "BOARD",
  SUPER_ADMIN: "BOARD",
};

/** API rol dizisinden uygulama içi en yetkili rolü seçer. */
function pickRole(roles: string[] | undefined): Role {
  const order: Role[] = ["BOARD", "CREW", "VIP", "MEMBER"];
  const mapped = (roles ?? []).map((r) => ROLE_MAP[r] ?? "MEMBER");
  return order.find((r) => mapped.includes(r)) ?? "MEMBER";
}

/** API etkinliğini uygulama tipine çevirir. */
function toMecEvent(e: ApiEvent, fallbackCover: number | null): MecEvent {
  const seats = e.capacity ?? 0;
  const filled = e.confirmed_count ?? 0;
  return {
    id: e.id,
    slug: e.slug,
    title: e.title,
    category: (e.category as MecEvent["category"]) ?? "Zirve",
    date: e.starts_at,
    endDate: e.ends_at ?? e.starts_at,
    location: e.location_name,
    city: e.city ?? "",
    description: e.description ?? e.summary ?? "",
    speakers: (e.speakers ?? []).map((s) =>
      [s.name, s.title, s.company].filter(Boolean).join(" · ")
    ),
    seats,
    filled,
    price: e.visibility === "private" ? "Private" : "Ücretsiz",
    private: e.visibility === "private",
    saveTheDate: seats > 0 && filled === 0 && new Date(e.starts_at) > new Date(),
    featured: false,
    cover: fallbackCover,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [events, setEvents] = useState<MecEvent[]>(STATIC_EVENTS);
  const [privateApplication, setPrivateApplication] = useState<PrivateApplication | null>(null);
  const [savedPosts, setSavedPosts] = useState<string[]>([]);
  const [scores, setScores] = useState<GameScore[]>([]);
  const mounted = useRef(true);

  /* ------------------------------------------------------------ ilk yükleme */
  useEffect(() => {
    mounted.current = true;
    (async () => {
      const [cachedUser, cachedApps, priv, saved, sc] = await Promise.all([
        loadJSON<User | null>(KEYS.user, null),
        loadJSON<Application[]>(KEYS.applications, []),
        loadJSON<PrivateApplication | null>(KEYS.privateApplication, null),
        loadJSON<string[]>(KEYS.savedPosts, []),
        loadJSON<GameScore[]>(KEYS.scores, []),
      ]);
      if (!mounted.current) return;
      setUser(cachedUser);
      setApplications(cachedApps);
      setPrivateApplication(priv);
      setSavedPosts(saved);
      setScores(sc);
      setReady(true);

      // Ağ varsa arka planda tazele
      void bootstrap();
    })();
    return () => {
      mounted.current = false;
    };
  }, []);

  /** Online durumu, etkinlik kataloğu, oturum ve biletleri tazeler. */
  const bootstrap = useCallback(async () => {
    // 1) Sağlık kontrolü
    try {
      await api.health();
      if (mounted.current) setOnline(true);
    } catch {
      if (mounted.current) setOnline(false);
      return;
    }

    // 2) Etkinlikler (panelde oluşturulanlar burada görünür)
    try {
      const res = await api.events({ limit: 60 });
      const list = (res.data ?? []).map((e) => toMecEvent(e, null));
      if (mounted.current && list.length) setEvents(list);
    } catch {
      /* statik liste kalır */
    }

    // 3) Oturum
    const token = await loadToken();
    if (!token) return;

    let currentUser: User | null = user;
    try {
      const me = await api.me();
      const nextUser: User = {
        id: me.user.id,
        name: me.user.fullName,
        email: me.user.email,
        department: me.user.department ?? "",
        studentNo: me.user.studentNo ?? undefined,
        role: pickRole(me.roles),
        online: true,
        createdAt: new Date().toISOString(),
      };
      if (!mounted.current) return;
      currentUser = nextUser;
      setUser(nextUser);
      await saveJSON(KEYS.user, nextUser);
    } catch (err) {
      if (err instanceof NetworkError) return;
      // Token geçersiz → oturumu tamamen temizle
      await persistToken(null);
      if (mounted.current) {
        setUser(null);
        await saveJSON(KEYS.user, null);
      }
      return;
    }

    // 4) Biletler
    try {
      const res = await api.myTickets();
      const mapped: Application[] = (res.data ?? []).map((t) => ({
        code: t.ticketCode,
        registrationId: t.id,
        eventSlug: t.slug,
        eventTitle: t.title,
        name: currentUser?.name ?? "",
        email: currentUser?.email ?? "",
        phone: "",
        department: currentUser?.department ?? "",
        status: t.status === "waitlist" ? "WAITLIST" : "CONFIRMED",
        createdAt: t.starts_at,
        synced: true,
      }));
      if (mounted.current) setApplications(mapped);
    } catch {
      /* yerel biletler kalır */
    }
  }, [user?.name, user?.email, user?.department]);

  /* ------------------------------------------------------------------ giriş */
  const signIn = useCallback<AppState["signIn"]>(async (input) => {
    const email = input.email.trim().toLowerCase();

    // Demo hızlı giriş: API'ye hiç gitmez, cihazda çalışır
    if (input.mode === "demo") {
      const next: User = {
        name: (input.name ?? email.split("@")[0]).trim(),
        email,
        department: (input.department ?? "").trim(),
        role: "MEMBER",
        online: false,
        createdAt: new Date().toISOString(),
      };
      setUser(next);
      await saveJSON(KEYS.user, next);
      return { online: false };
    }

    try {
      const res =
        input.mode === "register"
          ? await api.register({
              email,
              password: input.password ?? "",
              fullName: (input.name ?? "").trim(),
              studentNo: input.studentNo,
              department: input.department,
            })
          : await api.login(email, input.password ?? "");

      await persistToken(res.token);

      const next: User = {
        id: res.user.id,
        name: res.user.fullName,
        email: res.user.email,
        department: res.user.department ?? "",
        studentNo: res.user.studentNo ?? undefined,
        role: pickRole(res.roles),
        online: true,
        createdAt: new Date().toISOString(),
      };

      setUser(next);
      setOnline(true);
      await saveJSON(KEYS.user, next);

      // Biletleri çek
      try {
        const t = await api.myTickets();
        const mapped: Application[] = (t.data ?? []).map((x) => ({
          code: x.ticketCode,
        registrationId: x.id,
          eventSlug: x.slug,
          eventTitle: x.title,
          name: next.name,
          email: next.email,
          phone: "",
          department: next.department,
          status: x.status === "waitlist" ? "WAITLIST" : "CONFIRMED",
          createdAt: x.starts_at,
          synced: true,
        }));
        setApplications(mapped);
        await saveJSON(KEYS.applications, mapped);
      } catch {
        /* yoksay */
      }

      return { online: true };
    } catch (err) {
      if (err instanceof NetworkError) {
        throw new Error(
          "Sunucuya ulaşılamadı. Çevrimdışı devam etmek için \"Demo giriş\" seçeneğini kullan."
        );
      }
      if (err instanceof ApiError) throw new Error(err.message);
      throw err as Error;
    }
  }, []);

  const signOut = useCallback(async () => {
    await persistToken(null);
    setUser(null);
    setApplications([]);
    await saveJSON(KEYS.user, null);
    await saveJSON(KEYS.applications, []);
  }, []);

  /* -------------------------------------------------------------- başvuru */
  const submitApplication = useCallback<AppState["submitApplication"]>(
    async (input) => {
      if (!user) {
        throw new Error("Başvuru yapmak için giriş yapmalısın.");
      }
      const ev = events.find((e) => e.slug === input.eventSlug);

      // 1) API varsa merkezi havuza yaz
      if (online && ev?.id && !ev.id.startsWith("evt-")) {
        try {
          const res = await api.registerForEvent(ev.slug, {
            fullName: input.name,
            email: input.email,
            phone: input.phone,
            studentNo: user?.studentNo,
            department: input.department,
          });
          const record: Application = {
            ...input,
            code: res.data.ticketCode,
            status: res.data.status === "waitlist" ? "WAITLIST" : "CONFIRMED",
            createdAt: new Date().toISOString(),
            synced: true,
          };
          setApplications((prev) => {
            const next = [record, ...prev];
            void saveJSON(KEYS.applications, next);
            return next;
          });
          return record;
        } catch (err) {
          if (err instanceof ApiError && err.code !== "NETWORK") {
            throw new Error(err.message);
          }
          // ağ hatası → çevrimdışı kayda düş
        }
      }

      // 2) Çevrimdışı: cihazda üret
      const isFull = !!ev && !ev.saveTheDate && ev.filled >= ev.seats;
      const record: Application = {
        ...input,
        code: makeCode("MEC"),
        status: isFull || ev?.saveTheDate ? "WAITLIST" : "CONFIRMED",
        createdAt: new Date().toISOString(),
        synced: false,
      };
      setApplications((prev) => {
        const next = [record, ...prev];
        void saveJSON(KEYS.applications, next);
        return next;
      });
      return record;
    },
    [events, online, user, user?.studentNo]
  );

  const cancelApplication = useCallback(async (code: string) => {
    const target = applications.find((a) => a.code === code);
    if (target?.synced && target.registrationId) {
      await api.cancelRegistration(target.registrationId);
    }
    setApplications((prev) => {
      const next = prev.filter((a) => a.code !== code);
      void saveJSON(KEYS.applications, next);
      return next;
    });
  }, [applications]);

  const submitPrivate = useCallback<AppState["submitPrivate"]>(async (input) => {
    const res = await api.applyPrivate({
      fullName: input.name,
      email: input.email,
      phone: input.phone,
      studentNo: user?.studentNo,
      department: input.department,
      expectation: input.expectation,
    });
    const record: PrivateApplication = {
      code: res.code || makeCode("MECP"),
      name: input.name,
      email: input.email,
      motivation: input.expectation ?? "",
      status: "PENDING",
      createdAt: new Date().toISOString(),
    };
    setPrivateApplication(record);
    await saveJSON(KEYS.privateApplication, record);
    return record;
  }, [user?.studentNo]);

  const upgradeToVip = useCallback(() => {
    const record: PrivateApplication = {
      code: makeCode("MECP"),
      name: user?.name ?? "",
      email: user?.email ?? "",
      motivation: "Demo: Private erişimi etkinleştirildi.",
      status: "APPROVED",
      createdAt: new Date().toISOString(),
    };
    setPrivateApplication(record);
    void saveJSON(KEYS.privateApplication, record);
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, role: "VIP" as Role };
      void saveJSON(KEYS.user, next);
      return next;
    });
  }, [user?.name, user?.email]);

  const setDemoRole = useCallback((role: Role) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next: User = { ...prev, role };
      void saveJSON(KEYS.user, next);
      return next;
    });
  }, []);

  const toggleSave = useCallback((slug: string) => {
    setSavedPosts((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      void saveJSON(KEYS.savedPosts, next);
      return next;
    });
  }, []);

  const recordScore = useCallback((gameId: string, score: number) => {
    setScores((prev) => {
      const next = [...prev, { gameId, score, playedAt: new Date().toISOString() }];
      void saveJSON(KEYS.scores, next);
      return next;
    });
  }, []);

  /* -------------------------------------------------------- QR doğrulama */
  const verifyTicket = useCallback<AppState["verifyTicket"]>(async (code) => {
    try {
      const res = await api.verifyTicket(code.trim().toUpperCase());
      return {
        ok: res.result === "ok",
        result: res.result,
        message: res.message,
        data: res.data
          ? {
              holderName: res.data.holderName,
              holderStudentNo: res.data.holderStudentNo,
              holderDepartment: res.data.holderDepartment,
              isVip: res.data.isVip,
              checkedInAt: res.data.checkedInAt,
              ticketCode: res.data.ticketCode,
            }
          : null,
      };
    } catch (err) {
      if (err instanceof ApiError) {
        const d = err.details as Record<string, unknown> | undefined;
        return {
          ok: false,
          result: err.code,
          message: err.message,
          data: d
            ? {
                holderName: String(d.holderName ?? d.holder_name ?? ""),
                holderStudentNo: (d.holderStudentNo ?? d.holder_student_no ?? null) as string | null,
                holderDepartment: (d.holderDepartment ?? d.holder_department ?? null) as string | null,
                isVip: Boolean(d.isVip ?? d.is_vip),
                checkedInAt: (d.checkedInAt ?? d.checked_in_at ?? null) as string | null,
                ticketCode: String(d.ticketCode ?? d.ticket_code ?? code),
              }
            : null,
        };
      }
      throw err;
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!user) return;
    await api.deleteAccount();
    await persistToken(null);
    setUser(null);
    setApplications([]);
    setPrivateApplication(null);
    setScores([]);
    setSavedPosts([]);
    await Promise.all([
      saveJSON(KEYS.user, null),
      saveJSON(KEYS.applications, []),
      saveJSON(KEYS.privateApplication, null),
      saveJSON(KEYS.scores, []),
      saveJSON(KEYS.savedPosts, []),
    ]);
  }, [user]);

  const value = useMemo<AppState>(
    () => ({
      ready,
      online,
      apiUrl: getBaseHint(),
      user,
      applications,
      events,
      privateApplication,
      savedPosts,
      scores,
      signIn,
      signOut,
      submitApplication,
      cancelApplication,
      submitPrivate,
      upgradeToVip,
      setDemoRole,
      toggleSave,
      isSaved: (slug: string) => savedPosts.includes(slug),
      recordScore,
      bestScore: (gameId: string) =>
        scores.filter((s) => s.gameId === gameId).reduce((max, s) => Math.max(max, s.score), 0),
      refresh: bootstrap,
      deleteAccount,
      verifyTicket,
    }),
    [
      ready,
      online,
      user,
      applications,
      events,
      privateApplication,
      savedPosts,
      scores,
      signIn,
      signOut,
      submitApplication,
      cancelApplication,
      submitPrivate,
      upgradeToVip,
      setDemoRole,
      toggleSave,
      recordScore,
      bootstrap,
      verifyTicket,
      deleteAccount,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp, AppProvider içinde kullanılmalı.");
  return ctx;
}

export function useCountdown(targetIso: string) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const target = parseDate(targetIso);
  const diff = Math.max(0, target.getTime() - Date.now());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    mins: Math.floor((diff % 3600000) / 60000),
    secs: Math.floor((diff % 60000) / 1000),
  };
}

export function notify(title: string, message?: string) {
  Alert.alert(title, message, [{ text: "Tamam" }]);
}
