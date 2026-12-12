import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { api } from "../lib/api";
import { getDeviceId } from "../lib/device";
import { loadJSON, saveJSON } from "../lib/storage";
import Onboarding from "./Onboarding";
import BirthdayCard, { type BirthdayPerson } from "./BirthdayCard";

const ONBOARD_KEY = "mec.onboard.v2";
const BDAY_KEY = "mec.bday.v2";

/**
 * Uygulama geneli pop-up katmanı.
 *
 * App.tsx içinde bir kez render edilir; böylece tanıtım turu ve doğum günü
 * kartı hangi sekmede/ekranda olursa olsun açılır (Feed, Reels, Etkinlikler,
 * Oyunlar, Profil, detay ekranları).
 *
 * Sıra: tanıtım → (kapanınca) doğum günü. Aynı gün ikinci kez gösterilmez.
 */
export default function GlobalOverlays() {
  const [showOnboard, setShowOnboard] = useState(false);
  const [birthday, setBirthday] = useState<BirthdayPerson | null>(null);
  const [pending, setPending] = useState<BirthdayPerson | null>(null);

  const fetchBirthday = useCallback(async (): Promise<BirthdayPerson | null> => {
    try {
      const device = await getDeviceId();
      const home: any = await api.appHome(device);
      const people: BirthdayPerson[] = home?.birthday?.celebrations ?? [];
      if (!people.length) return null;
      const today = String(home?.birthday?.date ?? new Date().toISOString().slice(0, 10));
      const seen = await loadJSON<string[]>(`${BDAY_KEY}.${today}`, []);
      const candidate = people.find((p) => !seen.includes(p.id)) ?? null;
      if (!candidate) return null;
      await saveJSON(`${BDAY_KEY}.${today}`, [...seen, candidate.id]);
      return candidate;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const onboard = await loadJSON<{ done: boolean }>(ONBOARD_KEY, { done: false });
      const person = await fetchBirthday();
      if (!alive) return;

      if (!onboard.done) {
        setPending(person);
        setShowOnboard(true);
      } else if (person) {
        setBirthday(person);
      }
    })();
    return () => {
      alive = false;
    };
  }, [fetchBirthday]);

  const finishOnboard = useCallback(async () => {
    setShowOnboard(false);
    await saveJSON(ONBOARD_KEY, { done: true, at: Date.now() });
    if (pending) {
      setBirthday(pending);
      setPending(null);
    }
  }, [pending]);

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Onboarding visible={showOnboard} onDone={finishOnboard} />
      <BirthdayCard person={birthday} visible={birthday !== null} onClose={() => setBirthday(null)} />
    </View>
  );
}
