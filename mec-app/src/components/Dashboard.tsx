import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Icon, Pill, SectionHead } from "./ui";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { getDeviceId } from "../lib/device";
import { loadJSON, saveJSON } from "../lib/storage";
import { dateShort, nextEvent } from "../lib/format";
import { useCountdown } from "../context/AppContext";
import Onboarding from "./Onboarding";
import CoachMarks, { type CoachStep } from "./CoachMarks";
import BirthdayCard, { type BirthdayPerson } from "./BirthdayCard";
import type { TabScreenProps } from "../navigation/types";

const ONBOARD_KEY = "mec.onboard.v2";
const COACH_KEY = "mec.coach.v2";
const BDAY_KEY = "mec.bday.v2";

type BoardRow = { rank: number; name: string; score: number; badge?: string | null };

function greetingWord(): string {
  const hour = new Date().getHours();
  if (hour < 11) return "Günaydın";
  if (hour < 18) return "İyi günler";
  return "İyi akşamlar";
}

export default function Dashboard({ navigation }: { navigation: TabScreenProps<"Feed">["navigation"] }) {
  const { user, events, applications, online } = useApp();
  const next = useMemo(() => nextEvent(events), [events]);
  const cd = useCountdown(next?.date ?? new Date().toISOString());

  const [board, setBoard] = useState<BoardRow[]>([]);
  const [week, setWeek] = useState("");
  const [birthday, setBirthday] = useState<BirthdayPerson | null>(null);

  const [showOnboard, setShowOnboard] = useState(false);
  const [showCoach, setShowCoach] = useState(false);

  const ticketRef = useRef<View | null>(null);
  const gamesRef = useRef<View | null>(null);
  const guideRef = useRef<View | null>(null);

  const firstName = (user?.name ?? "").trim().split(/\s+/)[0] ?? "";
  const activeTicket = useMemo(() => {
    const list = applications.filter((a) => Boolean(a.code));
    return list.length > 0 ? list[list.length - 1] : null;
  }, [applications]);

  /* ------------------------------------------------------------- ilk açılış */
  useEffect(() => {
    let alive = true;
    (async () => {
      const onboard = await loadJSON<{ done: boolean }>(ONBOARD_KEY, { done: false });
      if (!alive) return;
      if (!onboard.done) {
        setShowOnboard(true);
        return;
      }
      const coach = await loadJSON<{ done: boolean }>(COACH_KEY, { done: false });
      if (alive && !coach.done) setShowCoach(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* ------------------------------------------------------------ canlı veri */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const device = await getDeviceId();
        const home: any = await api.appHome(device);
        if (!alive || !home) return;
        const overall = home?.games?.top ?? [];
        setBoard(overall.slice(0, 3));
        setWeek(String(home?.games?.week ?? ""));
        const people: BirthdayPerson[] = home?.birthday?.celebrations ?? [];
        if (people.length > 0) {
          const today = String(home?.birthday?.date ?? new Date().toISOString().slice(0, 10));
          const seen = await loadJSON<string[]>(`${BDAY_KEY}.${today}`, []);
          const candidate = people.find((p) => !seen.includes(p.id));
          if (candidate && alive) {
            setBirthday(candidate);
            await saveJSON(`${BDAY_KEY}.${today}`, [...seen, candidate.id]);
          }
        }
      } catch {
        /* çevrimdışı: sessizce geç */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const finishOnboard = useCallback(async () => {
    setShowOnboard(false);
    await saveJSON(ONBOARD_KEY, { done: true, at: Date.now() });
    setShowCoach(true);
  }, []);

  const finishCoach = useCallback(async () => {
    setShowCoach(false);
    await saveJSON(COACH_KEY, { done: true, at: Date.now() });
  }, []);

  const replayCoach = useCallback(async () => {
    await saveJSON(COACH_KEY, { done: false });
    setShowCoach(true);
  }, []);

  const steps: CoachStep[] = useMemo(
    () => [
      {
        target: { ref: ticketRef },
        title: "Ücretsiz QR bilet",
        body: "Etkinliğe kaydolduğunda biletin burada durur. Kapıda QR kodu göster, giriş tamam.",
      },
      {
        target: { ref: gamesRef },
        title: "Offline oyun merkezi",
        body: "İnternet olmadan oyna. Skorlar bağlantı gelince haftalık sıralamaya işlenir.",
      },
      {
        target: { ref: guideRef },
        title: "Rehberi tekrar aç",
        body: "Bu turu istediğin zaman buradan yeniden başlatabilirsin.",
      },
    ],
    []
  );

  return (
    <View style={{ marginBottom: space.lg }}>
      {/* KARŞILAMA */}
      <View style={styles.headRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>
            {greetingWord()}
            {firstName ? `, ${firstName}` : ""}
          </Text>
          <Text style={styles.headline}>Bugün kampüste neler var?</Text>
        </View>
        <Pill label="ÜCRETSİZ" tone="green" icon="check" />
      </View>
      <Text style={[type.small, { marginTop: 8, color: colors.muted }]}>
        Kulübün tüm etkinlikleri ve dijital hizmetleri %100 ücretsizdir. Bilet, üyelik ve oyunlarda
        ödeme istenmez.
      </Text>

      {/* GERİ SAYIM */}
      {next ? (
        <Card style={{ marginTop: space.md }}>
          <View style={styles.cardTop}>
            <Text style={type.eyebrow}>Sıradaki etkinlik</Text>
            <Text style={type.tiny}>{dateShort(new Date(next.date))}</Text>
          </View>
          <Text style={[type.h4, { marginTop: 6 }]} numberOfLines={2}>
            {next.title}
          </Text>
          <View style={styles.cdRow}>
            {[
              { v: cd.days, l: "GÜN" },
              { v: cd.hours, l: "SAAT" },
              { v: cd.mins, l: "DK" },
              { v: cd.secs, l: "SN" },
            ].map((u) => (
              <View key={u.l} style={styles.cdUnit}>
                <Text style={styles.cdValue}>{String(u.v).padStart(2, "0")}</Text>
                <Text style={styles.cdLabel}>{u.l}</Text>
              </View>
            ))}
          </View>
          <Button
            label="Etkinliği aç"
            size="sm"
            icon="arrow"
            onPress={() => navigation.navigate("EventDetail", { slug: next.slug })}
            style={{ marginTop: 10 }}
          />
        </Card>
      ) : null}

      {/* QR BİLET KISAYOLU */}
      <View ref={ticketRef} collapsable={false} style={{ marginTop: space.md }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ücretsiz QR biletim"
          onPress={() =>
            activeTicket
              ? navigation.navigate("Ticket", { code: activeTicket.code })
              : navigation.navigate("Events")
          }
          style={styles.ticket}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.ticketTitle}>
              {activeTicket ? "Biletin hazır" : "Ücretsiz bilet oluştur"}
            </Text>
            <Text style={styles.ticketMeta}>
              {activeTicket
                ? `${activeTicket.eventTitle ?? "Etkinlik"} · ${activeTicket.code}`
                : "Etkinliğe kaydol, QR biletin anında hazır olsun."}
            </Text>
          </View>
          <View style={styles.ticketIcon}>
            <Icon name="qr" size={20} color={colors.blue} />
          </View>
        </Pressable>
      </View>

      {/* OYUN ÖZETİ */}
      <View ref={gamesRef} collapsable={false}>
        <SectionHead eyebrow="Offline oyun merkezi" title="Haftanın sıralaması" style={{ marginTop: space.lg }} />
        <Card>
          {board.length === 0 ? (
            <Text style={[type.small, { paddingVertical: 4 }]}>
              {online
                ? "Bu hafta henüz skor yok. İlk sen ol — dört oyun da internet olmadan çalışır."
                : "Çevrimdışısın. Oyunlar çalışır, sıralama bağlantı gelince yüklenir."}
            </Text>
          ) : (
            <View style={{ gap: 8 }}>
              {board.map((row) => (
                <View key={`${row.rank}-${row.name}`} style={styles.boardRow}>
                  <Text style={styles.boardRank}>{row.rank}</Text>
                  <Text style={[type.small, { flex: 1, color: colors.textSoft }]} numberOfLines={1}>
                    {row.name}
                    {row.badge ? <Text style={{ color: colors.blueSoft }}>  ★</Text> : null}
                  </Text>
                  <Text style={styles.boardScore}>{row.score.toLocaleString("tr-TR")}</Text>
                </View>
              ))}
              {week ? <Text style={[type.tiny, { marginTop: 2 }]}>Hafta {week}</Text> : null}
            </View>
          )}
          <Button
            label="Oyun merkezine git"
            variant="ghost"
            size="sm"
            icon="gamepad"
            onPress={() => navigation.navigate("Games")}
            style={{ marginTop: 12 }}
          />
        </Card>
      </View>

      {/* REHBER */}
      <View ref={guideRef} collapsable={false}>
        <Card style={{ marginTop: space.md }}>
          <View style={styles.cardTop}>
            <Text style={type.eyebrow}>Uygulama rehberi</Text>
            <Icon name="spark" size={15} color={colors.blueSoft} />
          </View>
          <Text style={[type.small, { marginTop: 6 }]}>
            QR bilet, Reels akışı ve oyun merkezini adım adım yeniden görebilirsin.
          </Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <Button label="Öğretici rehberi tekrar göster" variant="ghost" size="sm" onPress={replayCoach} />
          </View>
        </Card>
      </View>

      <Onboarding visible={showOnboard} onDone={finishOnboard} />
      <CoachMarks visible={showCoach && !showOnboard} steps={steps} onDone={finishCoach} />
      <BirthdayCard person={birthday} visible={birthday !== null} onClose={() => setBirthday(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  greeting: { fontFamily: fonts.bodySemi, fontSize: 12, letterSpacing: 1.2, textTransform: "uppercase", color: colors.blueSoft },
  headline: { ...type.h2, fontSize: 24, marginTop: 6 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cdRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  cdUnit: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(8,18,38,0.6)",
    alignItems: "center",
  },
  cdValue: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
  cdLabel: { fontFamily: fonts.bodyMedium, fontSize: 9, letterSpacing: 0.8, color: colors.muted2, marginTop: 2 },
  ticket: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    minHeight: 76,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.26)",
    backgroundColor: "rgba(56,189,248,0.08)",
  },
  ticketTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.text },
  ticketMeta: { ...type.tiny, color: colors.textSoft, marginTop: 3 },
  ticketIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.3)",
    backgroundColor: "rgba(8,18,38,0.5)",
  },
  boardRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  boardRank: { fontFamily: fonts.display, fontSize: 12, color: colors.muted, width: 18 },
  boardScore: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.blueSoft },
});
