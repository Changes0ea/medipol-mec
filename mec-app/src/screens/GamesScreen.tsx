import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { colors, fonts, radius, space, type } from "../theme";
import { Card, Icon, Pill, SectionHead } from "../components/ui";
import { Screen } from "../components/Screen";
import { GAMES } from "../data";
import { useApp } from "../context/AppContext";
import type { TabScreenProps } from "../navigation/types";

/**
 * Oyun Merkezi — yalnızca mobilde.
 * Oyunlar assets/games/oyunN.html olarak paketlenir ve yerel WebView'de
 * internet olmadan çalışır. Skorlar cihazda saklanır (AppContext).
 */
const SOURCES: Record<string, any> = {
  oyun1: require("../../assets/games/oyun1.html"),
  oyun2: require("../../assets/games/oyun2.html"),
  oyun3: require("../../assets/games/oyun3.html"),
  oyun4: require("../../assets/games/oyun4.html"),
  oyun5: require("../../assets/games/oyun5.html"),
  oyun6: require("../../assets/games/oyun6.html"),
  oyun7: require("../../assets/games/oyun7.html"),
  oyun8: require("../../assets/games/oyun8.html"),
  oyun9: require("../../assets/games/oyun9.html"),
  oyun10: require("../../assets/games/oyun10.html"),
};

export default function GamesScreen({ navigation }: TabScreenProps<"Games">) {
  const { bestScore, scores, recordScore } = useApp();
  const [active, setActive] = useState<string | null>(null);
  const played = new Set(scores.map((s) => s.gameId)).size;

  const current = useMemo(() => GAMES.find((g) => g.id === active) || null, [active]);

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
              En iyi: {bestScore(current.id) || 0} · çevrimdışı
            </Text>
          </View>
          <Pill label="OFFLINE" tone="green" icon="wifiOff" />
        </View>
        <WebView
          originWhitelist={["*"]}
          source={SOURCES[current.id]}
          allowFileAccess
          allowFileAccessFromFileURLs
          allowUniversalAccessFromFileURLs
          javaScriptEnabled
          domStorageEnabled
          style={{ flex: 1, backgroundColor: "#060F1D" }}
          onMessage={(e) => {
            try {
              const d = JSON.parse(e.nativeEvent.data);
              if (d?.type === "mec-score" && typeof d.score === "number") {
                recordScore(current.id, Math.round(d.score));
              }
            } catch {
              /* yok say */
            }
          }}
        />
      </View>
    );
  }

  return (
    <Screen>
      <Text style={type.eyebrow}>Offline oyun merkezi</Text>
      <Text style={[type.h1, { marginTop: 8 }]}>
        Metroda da{"\n"}
        <Text style={{ color: colors.blueSoft }}>çalışır.</Text>
      </Text>
      <Text style={[type.body, { marginTop: 12 }]}>
        10 mini oyun uygulamayla birlikte gelir, yerel olarak çalışır. İnternet gerekmez;
        yüksek skorlar cihazında saklanır.
      </Text>

      <View style={styles.statusRow}>
        <Pill label="İnternet gerekmez" tone="green" icon="wifiOff" />
        <Pill label="10 oyun" tone="blue" icon="gamepad" />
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
                <View style={[styles.top, { backgroundColor: `${g.accent}22` }]}>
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

      <View style={styles.note}>
        <Icon name="wifiOff" size={15} color={colors.green} />
        <Text style={[type.tiny, { flex: 1 }]}>
          Oyunlar HTML5 Canvas ile yazıldı ve uygulama paketine gömüldü. Uçak modunda da açılır.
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
    backgroundColor: "rgba(4,7,15,0.35)",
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
