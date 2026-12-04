import React, { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, type } from "../theme";
import { Icon, Pill } from "../components/ui";
import { POSTS } from "../data";
import type { TabScreenProps } from "../navigation/types";

const absFill = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 } as const;

type Reel = {
  id: string;
  quote: string;
  author: string;
  role: string;
  event: string;
  likes: string;
  colors: readonly [string, string, string];
  slug?: string;
};

const REELS: Reel[] = [
  {
    id: "r1",
    quote: "“Risk almadan marka olmaz.”",
    author: "Emre Sever",
    role: "Genel Müdür · PIN Drinks",
    event: "C-LEVEL'26",
    likes: "2.4K",
    colors: ["#123C8C", "#081120", "#04070F"],
    slug: "emre-sever-egitim-sinirlamasin",
  },
  {
    id: "r2",
    quote: "“Eğitiminizin sizi sınırlamasına izin vermeyin.”",
    author: "Emre Sever",
    role: "Founders Night",
    event: "18 Aralık · Güney Kampüs",
    likes: "1.8K",
    colors: ["#0B2457", "#0B1729", "#04070F"],
  },
  {
    id: "r3",
    quote: "“Fikri anlatmak kolay, ilk on kullanıcıyı bulmak zor.”",
    author: "MEC Girişimcilik Ekibi",
    role: "Girişimcilik 101",
    event: "15 Ocak · MEC Lab",
    likes: "963",
    colors: ["#1B3E7A", "#0A1830", "#04070F"],
  },
  {
    id: "r4",
    quote: "“Sahne arkası, sahnenin kendisinden daha öğretici.”",
    author: "MEC Private",
    role: "Members only",
    event: "Founder Dinner · 22 Ocak",
    likes: "1.1K",
    colors: ["#0E1E36", "#123C8C", "#04070F"],
  },
];

export default function ReelsScreen({ navigation }: TabScreenProps<"Reels">) {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(Dimensions.get("window").height - 120);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const listRef = useRef<FlatList<Reel>>(null);

  const onViewable = useRef(({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
    if (viewableItems[0]?.index != null) setActive(viewableItems[0].index);
  }).current;

  const toggleLike = (id: string) => {
    Haptics.selectionAsync().catch(() => undefined);
    setLiked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <View
      style={styles.root}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
    >
      <FlatList
        ref={listRef}
        data={REELS}
        keyExtractor={(item) => item.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={height}
        decelerationRate="fast"
        getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        renderItem={({ item, index }) => (
          <View style={{ height }}>
            <LinearGradient colors={item.colors} style={StyleSheet.absoluteFill} />
            <View style={styles.gridOverlay} pointerEvents="none" />

            {/* üst bar */}
            <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
              <Text style={styles.topTitle}>MEC Reels</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pressable onPress={() => setMuted((m) => !m)} style={styles.miniBtn} accessibilityLabel="Ses">
                  <Icon name={muted ? "wifiOff" : "play"} size={15} color={colors.textSoft} />
                </Pressable>
                <Pressable onPress={() => navigation.navigate("Feed")} style={styles.miniBtn} accessibilityLabel="Kapat">
                  <Icon name="close" size={15} color={colors.textSoft} />
                </Pressable>
              </View>
            </View>

            {/* sahte oynatma göstergesi */}
            <View style={styles.progressTrack}>
              {REELS.map((_, i) => (
                <View key={i} style={[styles.progressSeg, i === index && styles.progressSegOn]} />
              ))}
            </View>

            {/* merkez play */}
            <View style={styles.centerPlay} pointerEvents="none">
              <View style={styles.playCircle}>
                <Icon name="play" size={26} color={colors.white} />
              </View>
              <Text style={styles.offline}>Çevrimdışı oynatma · 720p</Text>
            </View>

            {/* alt içerik */}
            <View style={styles.bottom}>
              <View style={{ flex: 1 }}>
                <Pill label={item.event} tone="blue" />
                <Text style={styles.quote}>{item.quote}</Text>
                <View style={styles.authorRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.author.charAt(0)}</Text>
                  </View>
                  <View>
                    <Text style={styles.author}>{item.author}</Text>
                    <Text style={styles.role}>{item.role}</Text>
                  </View>
                </View>
                {item.slug ? (
                  <Pressable
                    onPress={() => navigation.navigate("PostDetail", { slug: item.slug as string })}
                    style={styles.readBtn}
                  >
                    <Text style={styles.readText}>Yazının tamamını oku</Text>
                    <Icon name="arrow" size={13} color={colors.blueSoft} />
                  </Pressable>
                ) : (
                  <Pressable onPress={() => navigation.navigate("Events")} style={styles.readBtn}>
                    <Text style={styles.readText}>Etkinliğe git</Text>
                    <Icon name="arrow" size={13} color={colors.blueSoft} />
                  </Pressable>
                )}
              </View>

              <View style={styles.sideActions}>
                <Pressable style={styles.sideBtn} onPress={() => toggleLike(item.id)} accessibilityLabel="Beğen">
                  <Icon name="spark" size={22} color={liked[item.id] ? colors.blueSoft : colors.textSoft} />
                  <Text style={styles.sideText}>{item.likes}</Text>
                </Pressable>
                <Pressable style={styles.sideBtn} accessibilityLabel="Kaydet">
                  <Icon name="layers" size={22} color={colors.textSoft} />
                  <Text style={styles.sideText}>Kaydet</Text>
                </Pressable>
                <Pressable style={styles.sideBtn} accessibilityLabel="Paylaş">
                  <Icon name="share" size={22} color={colors.textSoft} />
                  <Text style={styles.sideText}>Paylaş</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />

      {active === 0 ? (
        <View style={[styles.swipeHint, { bottom: insets.bottom + 12 }]} pointerEvents="none">
          <Icon name="chevron" size={14} color={colors.muted2} style={{ transform: [{ rotate: "90deg" }] }} />
          <Text style={styles.swipeText}>Kaydırarak devam et</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  gridOverlay: {
    ...absFill,
    opacity: 0.5,
    borderTopWidth: 1,
    borderColor: "rgba(127,180,255,0.06)",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    zIndex: 5,
  },
  topTitle: { fontFamily: fonts.display, fontSize: 15, color: colors.text, letterSpacing: -0.3 },
  miniBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(4,7,15,0.5)",
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  progressTrack: {
    position: "absolute",
    top: 70,
    left: 16,
    right: 16,
    flexDirection: "row",
    gap: 4,
    zIndex: 4,
  },
  progressSeg: { flex: 1, height: 2, borderRadius: 1, backgroundColor: "rgba(255,255,255,0.18)" },
  progressSegOn: { backgroundColor: colors.ice },
  centerPlay: { ...absFill, alignItems: "center", justifyContent: "center", gap: 12 },
  playCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(4,7,15,0.35)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
  },
  offline: { fontFamily: fonts.bodyMedium, fontSize: 10, color: "rgba(237,243,255,0.55)", letterSpacing: 0.6 },
  bottom: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 26,
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-end",
  },
  quote: { ...type.h2, fontSize: 24, lineHeight: 30, marginTop: 10 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(127,180,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: fonts.display, fontSize: 13, color: colors.ice },
  author: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.text },
  role: { fontFamily: fonts.body, fontSize: 10, color: colors.muted },
  readBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14 },
  readText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.blueSoft },
  sideActions: { gap: 18, alignItems: "center", paddingBottom: 4 },
  sideBtn: { alignItems: "center", gap: 4 },
  sideText: { fontFamily: fonts.bodyMedium, fontSize: 9, color: colors.muted },
  swipeHint: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  swipeText: { fontFamily: fonts.bodyMedium, fontSize: 10, color: colors.muted2 },
});
