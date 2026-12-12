import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { colors, fonts, radius, space, type } from "../theme";
import { Card, Icon, Pill, SectionHead } from "../components/ui";
import { Screen } from "../components/Screen";
import { GAMES } from "../data";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { getDeviceId } from "../lib/device";
import type { TabScreenProps } from "../navigation/types";

/**
 * Oyun Merkezi — dört oyun uygulama paketine gömülüdür ve yerel WebView'de
 * internet olmadan çalışır. İlerleme her oyunun kendi localStorage'ında
 * tutulur; skorlar React Native köprüsüyle cihaza, bağlantı varsa
 * /api/games/sync-score üzerinden haftalık sıralamaya yazılır.
 */
const SOURCES: Record<string, any> = {
  mec_blast: require("../../assets/games/mec-blast.html"),
  mec_words: require("../../assets/games/mec-words.html"),
  catoku: require("../../assets/games/catoku.html"),
  startup_2048: require("../../assets/games/startup-2048.html"),
  petdoku: require("../../assets/games/petdoku.html"),
  mec_scrabble: require("../../assets/games/mec-scrabble.html"),
};

type BoardRow = { rank: number; name: string; score: number; badge?: string | null };

export default function GamesScreen({ navigation }: TabScreenProps<"Games">) {
  const { bestScore, scores, recordScore, online, user } = useApp();
  const [active, setActive] = useState<string | null>(null);
  const [board, setBoard] = useState<BoardRow[]>([]);
  const [week, setWeek] = useState<string>("");

  const played = new Set(scores.map((s) => s.gameId)).size;
  const current = useMemo(() => GAMES.find((g) => g.id === active) || null, [active]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res: any = await api.leaderboard();
        const data = res?.data ?? res;
        const overall = data?.weekly?.overall ?? [];
        if (!alive) return;
        setBoard(overall.slice(0, 5));
        setWeek(String(data?.week ?? ""));
      } catch {
        if (alive) setBoard([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const onMessage = useCallback(
    (raw: string) => {
      try {
        const d = JSON.parse(raw);
        if (d?.type === "mec-score" && typeof d.score === "number" && d.id) {
          const score = Math.max(0, Math.round(d.score));
          recordScore(String(d.id), score);
          if (online) {
            getDeviceId()
              .then((deviceId) =>
                api.syncScore({
                  game: String(d.id),
                  score,
                  deviceId,
                  playerName: user?.name ?? null,
                })
              )
              .catch(() => undefined);
          }
        }
      } catch {
        /* yok say */
      }
    },
    [recordScore, online, user?.name]
  );

  if (active && current) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[styles.playerBar, { paddingTop: 52 }]}>
          <Pressable onPress={() => setActive(null)} style={styles.backBtn} accessibilityLabel="Kapat">
            <Icon name="close" size={16} color={colors.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[type.h4, { fontSize: 14 }]} numberOfLines={1}>
              {current.name}
            </Text>
            <Text style={type.tiny}>
              En iyi: {bestScore(current.id) || 0} · çevrimdışı çalışır
            </Text>
          </View>
          <Pill label={online ? "SKOR AKTİF" : "OFFLINE"} tone={online ? "blue" : "green"} icon="wifiOff" />
        </View>
        <WebView
          originWhitelist={["*"]}
          source={SOURCES[current.id]}
          allowFileAccess
          allowFileAccessFromFileURLs
          allowUniversalAccessFromFileURLs
          javaScriptEnabled
          domStorageEnabled
          style={{ flex: 1, backgroundColor: colors.bg }}
          onMessage={(e) => onMessage(e.nativeEvent.data)}
        />
      </View>
    );
  }

  return (
    <Screen>
      <Text style={type.eyebrow}>Offline oyun merkezi</Text>
      <Text style={[type.h1, { marginTop: 8 }]}>
        Altı oyun,{"\n"}
        <Text style={{ color: colors.blueSoft }}>tek merkez.</Text>
      </Text>
      <Text style={[type.body, { marginTop: 12 }]}>
        MEC Blast, MEC Words, Catoku ve Startup 2048 uygulamayla birlikte gelir. İnternet gerekmez;
        her oyun ilerlemeni otomatik kaydeder. Bağlantı gelince skorlar haftalık sıralamaya işlenir.
      </Text>

      <View style={styles.statusRow}>
        <Pill label="İnternet gerekmez" tone="green" icon="wifiOff" />
        <Pill label="6 oyun" tone="blue" icon="gamepad" />
        <Pill label={`${played} oynandı`} />
      </View>

      <SectionHead eyebrow="Katalog" title="Bir oyun seç" style={{ marginTop: space.xl }} />

      <View style={styles.grid}>
        {GAMES.map((g, i) => {
          const best = bestScore(g.id);
          return (
            <Pressable
              key={g.id}
              style={{ width: "48.4%" }}
              onPress={() => setActive(g.id)}
              accessibilityRole="button"
              accessibilityLabel={g.name}
            >
              <Card padded={false} style={{ overflow: "hidden" }}>
                <View style={[styles.top, { backgroundColor: `${g.accent}1A` }]}>
                  <Text style={styles.num}>{String(i + 1).padStart(2, "0")}</Text>
                  <View style={[styles.iconWrap, { borderColor: `${g.accent}55` }]}>
                    <Icon name="play" size={15} color={g.accent} />
                  </View>
                </View>
                <View style={{ padding: 12, gap: 3 }}>
                  <Text style={[type.h4, { fontSize: 13 }]} numberOfLines={1}>
                    {g.name}
                  </Text>
                  <Text style={type.tiny} numberOfLines={2}>
                    {g.desc}
                  </Text>
                  <View style={styles.meta}>
                    <Text style={[type.tiny, { color: g.accent }]}>{g.genre}</Text>
                    <Text style={type.tiny}>{best > 0 ? `En iyi ${best}` : `${g.minutes} dk`}</Text>
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>

      <SectionHead eyebrow="Kampüs" title="Haftanın şampiyonları" style={{ marginTop: space.xl }} />
      <Card>
        {board.length === 0 ? (
          <Text style={[type.small, { paddingVertical: 6 }]}>
            {online
              ? "Bu hafta henüz skor yok — ilk sen ol."
              : "Çevrimdışısın. Bağlantı gelince sıralama yüklenir."}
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
            {week ? <Text style={[type.tiny, { marginTop: 4 }]}>Hafta {week}</Text> : null}
          </View>
        )}
      </Card>

      <View style={styles.note}>
        <Icon name="wifiOff" size={15} color={colors.green} />
        <Text style={[type.tiny, { flex: 1 }]}>
          Oyunlar HTML5 olarak yazıldı ve uygulama paketine gömüldü. Uçak modunda da açılır.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: "row", gap: 7, flexWrap: "wrap", marginTop: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 10 },
  top: { height: 68, padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  num: { fontFamily: fonts.display, fontSize: 20, color: "rgba(255,255,255,0.3)" },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(8,18,38,0.35)",
  },
  meta: { flexDirection: "row", justifyContent: "space-between", marginTop: 5 },
  note: {
    flexDirection: "row",
    gap: 9,
    alignItems: "flex-start",
    marginTop: 20,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  boardRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  boardRank: { fontFamily: fonts.display, fontSize: 12, color: colors.muted, width: 18 },
  boardScore: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.blueSoft },
  playerBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
});
