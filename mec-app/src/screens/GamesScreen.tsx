import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, space, type } from "../theme";
import { Card, Icon, Pill, SectionHead } from "../components/ui";
import { Screen } from "../components/Screen";
import { GAMES } from "../data";
import { useApp } from "../context/AppContext";
import type { TabScreenProps } from "../navigation/types";

export default function GamesScreen({ navigation }: TabScreenProps<"Games">) {
  const { bestScore, scores } = useApp();
  const playable = GAMES.filter((g) => g.playable).length;

  return (
    <Screen>
      <Text style={type.eyebrow}>Offline oyun merkezi</Text>
      <Text style={[type.h1, { marginTop: 8 }]}>
        Metroda da{"\n"}
        <Text style={{ color: colors.blueSoft }}>çalışır.</Text>
      </Text>
      <Text style={[type.body, { marginTop: 12 }]}>
        Kampüste sinyal yoksa sorun değil. Uygulamayla birlikte gelen 10 mini oyun, indirme sonrası
        tamamen çevrimdışı çalışır. Skorlar cihazında saklanır.
      </Text>

      <View style={styles.statusRow}>
        <Pill label="İnternet gerekmez" tone="green" icon="wifiOff" />
        <Pill label={`${playable} oyun oynanabilir`} tone="blue" icon="gamepad" />
        <Pill label={`${scores.length} oynanış`} />
      </View>

      <SectionHead eyebrow="Katalog" title="10 oyun" style={{ marginTop: space.xl }} />

      <View style={styles.grid}>
        {GAMES.map((g, i) => {
          const best = bestScore(g.id);
          return (
            <Pressable
              key={g.id}
              style={{ width: "48.4%" }}
              onPress={() => navigation.navigate("GamePlay", { gameId: g.id })}
              accessibilityRole="button"
              accessibilityLabel={`${g.name}, ${g.genre}`}
            >
              <Card style={styles.card} padded={false}>
                <LinearGradient
                  colors={[`${g.accent}2E`, "rgba(4,7,15,0.2)"]}
                  style={styles.cardTop}
                >
                  <Text style={styles.num}>{String(i + 1).padStart(2, "0")}</Text>
                  <View style={[styles.iconWrap, { borderColor: `${g.accent}55` }]}>
                    <Icon name={g.playable ? "gamepad" : "lock"} size={18} color={g.accent} />
                  </View>
                </LinearGradient>
                <View style={{ padding: 12, gap: 4 }}>
                  <Text style={[type.h4, { fontSize: 14 }]} numberOfLines={1}>
                    {g.name}
                  </Text>
                  <Text style={type.tiny} numberOfLines={2}>
                    {g.desc}
                  </Text>
                  <View style={styles.cardMeta}>
                    <Text style={[type.tiny, { color: g.accent }]}>{g.genre}</Text>
                    <Text style={type.tiny}>{best > 0 ? `En iyi: ${best}` : `${g.minutes} dk`}</Text>
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.note}>
        <Icon name="download" size={16} color={colors.blueSoft} />
        <Text style={[type.tiny, { flex: 1 }]}>
          Oyun paketi ilk açılışta indirilir (yaklaşık 28 MB). Sonrasında tüm oyunlar uçak modunda da açılır.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: "row", gap: 7, flexWrap: "wrap", marginTop: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 10 },
  card: { overflow: "hidden" },
  cardTop: {
    height: 74,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  num: { fontFamily: fonts.display, fontSize: 22, color: "rgba(255,255,255,0.32)", letterSpacing: -0.6 },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: "rgba(4,7,15,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardMeta: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  note: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    marginTop: 22,
    padding: 13,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
});
