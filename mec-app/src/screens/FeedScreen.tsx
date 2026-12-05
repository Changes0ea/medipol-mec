import React, { useMemo } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, gradients, radius, shadow, space, type } from "../theme";
import { Button, Card, Icon, Pill, Progress, SectionHead } from "../components/ui";
import { IconButton, Screen } from "../components/Screen";
import { GAMES, PARTNERS, POSTS } from "../data";
import { useApp } from "../context/AppContext";
import { countdown, dateLong, dateShort, eventState, monthShort, nextEvent, timeShort } from "../lib/format";
import { useCountdown } from "../context/AppContext";
import type { TabScreenProps } from "../navigation/types";

const absFill = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 } as const;

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function FeedScreen({ navigation }: TabScreenProps<"Feed">) {
  const featured = useMemo(() => POSTS[2] ?? POSTS[0], []);
  const { events, online } = useApp();
  const next = useMemo(() => nextEvent(events), [events]);
  const cd = useCountdown(next?.date ?? new Date().toISOString());
  const pastCLevel = events[0];

  return (
    <Screen
      right={
        <>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <IconButton icon="layers" label="Kaydedilenler" onPress={() => navigation.navigate("Saved")} />
            <IconButton icon="user" label="Profil" onPress={() => navigation.navigate("Profile")} />
          </View>
        </>
      }
    >
      {/* HERO */}
      <View style={styles.hero}>
        <View style={styles.badgeRow}>
          <Pill label="Yeni" tone="blue" />
          <Text style={styles.badgeText}>C-LEVEL'26 tamamlandı · 50+ marka</Text>
        </View>
        <Text style={styles.heroTitle}>
          Fikirden sahaya.{"\n"}Cesaretten <Text style={{ color: colors.blueSoft }}>kariyere.</Text>
        </Text>
        <Text style={[type.body, { marginTop: 14 }]}>
          İstanbul Medipol Üniversitesi'nin iş ve girişimcilik topluluğu MEC; C-level yöneticileri,
          kurucuları ve meraklı öğrencileri aynı masada buluşturur.
        </Text>
        <View style={styles.heroActions}>
          <Button label="Etkinlikleri keşfet" icon="arrow" onPress={() => navigation.navigate("Events")} />
          <Button
            label="Topluluğu tanı"
            variant="ghost"
            icon="spark"
            onPress={() => navigation.navigate("Private")}
          />
        </View>
        <View style={styles.statsRow}>
          <Stat value="2015" label="Kuruluş" />
          <Stat value="6" label="Dönem" />
          <Stat value="50+" label="Marka" />
          <Stat value="10" label="Oyun" />
        </View>
      </View>

      {/* NEXT EVENT */}
      {next ? (
        <LinearGradient
          colors={["rgba(47,107,255,0.22)", "rgba(8,17,32,0.92)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.nextCard}
        >
          <View style={styles.nextTop}>
            <Pill label="Sıradaki etkinlik" tone="blue" icon="clock" />
            <Text style={styles.nextDate}>{dateShort(new Date(next.date))}</Text>
          </View>
          <Text style={[type.h3, { marginTop: 10 }]}>{next.title}</Text>
          <Text style={[type.small, { marginTop: 4 }]}>
            {timeShort(new Date(next.date))} · {next.location}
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
            label={next.saveTheDate ? "Haberdar ol" : "Hemen başvur"}
            icon="arrow"
            onPress={() => navigation.navigate("EventDetail", { slug: next.slug })}
            style={{ marginTop: 12 }}
          />
        </LinearGradient>
      ) : null}

      {/* STORIES */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
        {[
          { label: "MEC", active: true },
          { label: "C-Level" },
          { label: "Reels" },
          { label: "Private" },
          { label: "Oyun" },
          { label: "Blog" },
        ].map((s) => (
          <Pressable key={s.label} style={styles.story} accessibilityRole="button">
            <LinearGradient
              colors={s.active ? ["#4F86FF", "#7FB4FF"] : ["rgba(127,180,255,0.5)", "rgba(127,180,255,0.12)"]}
              style={styles.storyRing}
            >
              <View style={styles.storyInner}>
                <Text style={styles.storyInitial}>{s.label.charAt(0)}</Text>
              </View>
            </LinearGradient>
            <Text style={styles.storyLabel}>{s.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* C-LEVEL */}
      <SectionHead eyebrow="İmza etkinliği" title="Bir gün. Beş C-level." />
      <Card padded={false} style={{ overflow: "hidden", marginBottom: space.lg }}>
        {pastCLevel.cover ? (
          <Image source={pastCLevel.cover} style={styles.clevelImage} resizeMode="cover" />
        ) : null}
        <LinearGradient
          colors={["transparent", "rgba(4,7,15,0.86)", "#04070F"]}
          style={styles.clevelFade}
        />
        <View style={styles.clevelBody}>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            <Pill label="3 Aralık 2026" tone="blue" />
            <Pill label="600+ katılımcı" />
          </View>
          <Text style={[type.h3, { marginTop: 10 }]}>MEC Talks C-LEVEL'26</Text>
          <Text style={[type.small, { marginTop: 6 }]}>
            THY, PIN Drinks, Boyner, Doğanay ve HepsiJET yöneticileri; marka kurma ve büyüme
            stratejilerini anlattı. 50+ marka stant açtı.
          </Text>
          <View style={styles.clevelActions}>
            <Button
              label="C-LEVEL'27 bekleme listesi"
              size="sm"
              icon="arrow"
              onPress={() => navigation.navigate("EventDetail", { slug: "c-level-27" })}
            />
            <Button
              label="Notları oku"
              size="sm"
              variant="ghost"
              onPress={() => navigation.navigate("PostDetail", { slug: "c-level-26-50-marka" })}
            />
          </View>
        </View>
      </Card>

      {/* PRIVATE BANNER */}
      <Pressable onPress={() => navigation.navigate("Private")} style={styles.privateBanner}>
        <LinearGradient
          colors={["rgba(18,60,140,0.45)", "rgba(4,7,15,0.9)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.privateBannerBg}
        />
        <View style={styles.privateIcon}>
          <Icon name="lock" size={20} color={colors.blueSoft} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.eyebrow}>MEC Private</Text>
          <Text style={[type.h4, { marginTop: 4 }]}>Kapı herkese açık değil.</Text>
          <Text style={[type.small, { marginTop: 2 }]}>48 saat erken erişim · mentorluk · kapalı arşiv</Text>
        </View>
        <Icon name="chevron" size={18} color={colors.blueSoft} />
      </Pressable>

      {/* FEATURED POST */}
      <SectionHead
        eyebrow="MEC Journal"
        title="Sahneden notlar"
        style={{ marginTop: space.xl }}
      />
      <Pressable
        style={styles.featured}
        onPress={() => navigation.navigate("PostDetail", { slug: featured.slug })}
        accessibilityRole="button"
      >
        {featured.image ? (
          <Image source={featured.image} style={styles.featuredImg} resizeMode="cover" />
        ) : (
          <LinearGradient colors={gradients.card} style={styles.featuredImg} />
        )}
        <View style={styles.featuredBody}>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Pill label={featured.category} tone="blue" />
            <Pill label={featured.read} />
          </View>
          <Text style={[type.h4, { marginTop: 8 }]} numberOfLines={3}>
            {featured.title}
          </Text>
          <Text style={[type.small, { marginTop: 6 }]} numberOfLines={2}>
            {featured.excerpt}
          </Text>
        </View>
      </Pressable>

      {/* PARTNERS */}
      <View style={{ marginTop: space.xl }}>
        <Text style={type.eyebrow}>Konuşmacı markaları</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
          {PARTNERS.map((p) => (
            <View key={p} style={styles.partner}>
              <Text style={styles.partnerText}>{p}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* GAMES TEASER */}
      <View style={{ marginTop: space.xl }}>
        <SectionHead eyebrow="Offline oyun merkezi" title="Metroda da çalışır." action="Oyunlar" onAction={() => navigation.navigate("Games")} />
        <View style={styles.gameTeaser}>
          {GAMES.slice(0, 3).map((g) => (
            <View key={g.id} style={styles.gameChip}>
              <View style={[styles.gameDot, { backgroundColor: g.accent }]} />
              <Text style={styles.gameChipText} numberOfLines={1}>{g.name}</Text>
            </View>
          ))}
          <View style={styles.gameChip}>
            <Icon name="wifiOff" size={12} color={colors.green} />
            <Text style={styles.gameChipText}>İnternet gerekmez</Text>
          </View>
        </View>
      </View>

      <Text style={styles.footer}>© {new Date().getFullYear()} Medipol MEC · Management & Economics Club</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingTop: 4 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  badgeText: { fontFamily: fonts.bodyMedium, fontSize: 10, color: colors.muted, letterSpacing: 0.4 },
  heroTitle: { ...type.h1, marginTop: 14, fontSize: 36, lineHeight: 40 },
  heroActions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 20 },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 22,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  stat: { gap: 2 },
  statValue: { fontFamily: fonts.display, fontSize: 20, color: colors.text, letterSpacing: -0.6 },
  statLabel: { fontFamily: fonts.bodyMedium, fontSize: 10, color: colors.muted2, letterSpacing: 0.3 },
  nextCard: {
    marginTop: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.24)",
    padding: space.md,
    overflow: "hidden",
  },
  nextTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  nextDate: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted },
  cdRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  cdUnit: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: "rgba(4,7,15,0.55)",
    borderWidth: 1,
    borderColor: colors.line,
  },
  cdValue: { fontFamily: fonts.display, fontSize: 20, color: colors.ice },
  cdLabel: { fontFamily: fonts.bodySemi, fontSize: 8, letterSpacing: 1, color: colors.muted2, marginTop: 2 },
  stories: { gap: 16, paddingVertical: 22 },
  story: { alignItems: "center", gap: 6, width: 60 },
  storyRing: { width: 54, height: 54, borderRadius: 27, padding: 2.5 },
  storyInner: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: colors.panel2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.bg,
  },
  storyInitial: { fontFamily: fonts.display, fontSize: 17, color: colors.ice },
  storyLabel: { fontFamily: fonts.bodyMedium, fontSize: 10, color: colors.muted },
  clevelImage: { width: "100%", height: 190 },
  clevelFade: { position: "absolute", left: 0, right: 0, top: 70, height: 210 },
  clevelBody: { padding: space.md, marginTop: -44 },
  clevelActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  privateBanner: {
    marginTop: space.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.28)",
    padding: 14,
    overflow: "hidden",
  },
  privateBannerBg: { ...absFill },
  privateIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.3)",
  },
  featured: {
    flexDirection: "row",
    gap: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
    padding: 10,
  },
  featuredImg: { width: 104, height: 118, borderRadius: 12 },
  featuredBody: { flex: 1, justifyContent: "center" },
  partner: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  partnerText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.muted },
  gameTeaser: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  gameChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  gameDot: { width: 7, height: 7, borderRadius: 4 },
  gameChipText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.textSoft },
  footer: {
    marginTop: space.xl,
    textAlign: "center",
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.muted2,
  },
});
