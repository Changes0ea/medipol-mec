import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import { EVENTS } from "../data";
import { KEYS, loadJSON, saveJSON } from "../lib/storage";
import { makeCode, parseDate } from "../lib/format";

export type Role = "MEMBER" | "VIP" | "CREW" | "BOARD";

export type User = {
  name: string;
  email: string;
  department: string;
  role: Role;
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

type AppState = {
  ready: boolean;
  user: User | null;
  applications: Application[];
  privateApplication: PrivateApplication | null;
  savedPosts: string[];
  scores: GameScore[];
  signIn: (input: { name: string; email: string; department: string }) => Promise<void>;
  signOut: () => Promise<void>;
  submitApplication: (input: Omit<Application, "code" | "status" | "createdAt">) => Application;
  cancelApplication: (code: string) => void;
  submitPrivate: (input: { name: string; email: string; motivation: string }) => PrivateApplication;
  upgradeToVip: () => void;
  setDemoRole: (role: Role) => void;
  toggleSave: (slug: string) => void;
  isSaved: (slug: string) => boolean;
  recordScore: (gameId: string, score: number) => void;
  bestScore: (gameId: string) => number;
};

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [privateApplication, setPrivateApplication] = useState<PrivateApplication | null>(null);
  const [savedPosts, setSavedPosts] = useState<string[]>([]);
  const [scores, setScores] = useState<GameScore[]>([]);

  useEffect(() => {
    (async () => {
      const [u, a, p, s, g] = await Promise.all([
        loadJSON<User | null>(KEYS.user, null),
        loadJSON<Application[]>(KEYS.applications, []),
        loadJSON<PrivateApplication | null>(KEYS.privateApplication, null),
        loadJSON<string[]>(KEYS.savedPosts, []),
        loadJSON<GameScore[]>(KEYS.scores, []),
      ]);
      setUser(u);
      setApplications(a);
      setPrivateApplication(p);
      setSavedPosts(s);
      setScores(g);
      setReady(true);
    })();
  }, []);

  const signIn = useCallback(async (input: { name: string; email: string; department: string }) => {
    const next: User = {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      department: input.department.trim(),
      role: "MEMBER",
      createdAt: new Date().toISOString(),
    };
    setUser(next);
    await saveJSON(KEYS.user, next);
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
    await saveJSON(KEYS.user, null);
  }, []);

  const submitApplication = useCallback<AppState["submitApplication"]>((input) => {
    const ev = EVENTS.find((e) => e.slug === input.eventSlug);
    const isFull = !!ev && !ev.saveTheDate && ev.filled >= ev.seats;
    const record: Application = {
      ...input,
      code: makeCode("MEC"),
      status: isFull || ev?.saveTheDate ? "WAITLIST" : "CONFIRMED",
      createdAt: new Date().toISOString(),
    };
    setApplications((prev) => {
      const next = [record, ...prev];
      void saveJSON(KEYS.applications, next);
      return next;
    });
    return record;
  }, []);

  const cancelApplication = useCallback((code: string) => {
    setApplications((prev) => {
      const next = prev.filter((a) => a.code !== code);
      void saveJSON(KEYS.applications, next);
      return next;
    });
  }, []);

  const submitPrivate = useCallback<AppState["submitPrivate"]>((input) => {
    const record: PrivateApplication = {
      code: makeCode("MECP"),
      name: input.name,
      email: input.email,
      motivation: input.motivation,
      status: "PENDING",
      createdAt: new Date().toISOString(),
    };
    setPrivateApplication(record);
    void saveJSON(KEYS.privateApplication, record);
    return record;
  }, []);

  const upgradeToVip = useCallback(() => {
    setUser((prev) => {
      if (!prev) return prev;
      const next: User = { ...prev, role: "VIP" };
      void saveJSON(KEYS.user, next);
      void saveJSON(KEYS.privateApplication, {
        code: makeCode("MECP"),
        name: prev.name,
        email: prev.email,
        motivation: "Demo: Private erişimi etkinleştirildi.",
        status: "APPROVED",
        createdAt: new Date().toISOString(),
      } satisfies PrivateApplication);
      setPrivateApplication({
        code: makeCode("MECP"),
        name: prev.name,
        email: prev.email,
        motivation: "Demo: Private erişimi etkinleştirildi.",
        status: "APPROVED",
        createdAt: new Date().toISOString(),
      });
      return next;
    });
  }, []);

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

  const value = useMemo<AppState>(
    () => ({
      ready,
      user,
      applications,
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
    }),
    [
      ready,
      user,
      applications,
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
