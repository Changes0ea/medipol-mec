import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Icon, Pill, SectionHead } from "../components/ui";
import { Screen } from "../components/Screen";
import { PRIVATE_EARLY, PRIVATE_PERKS } from "../data";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

const CRITERIA = [
  "İstanbul Medipol Üniversitesi'nde aktif kayıtlı öğrenci olmak",
  "Ek belge, referans veya geçmiş etkinlik şartı yok",
  "Form yaklaşık 1 dakika sürer; sonuç e-posta ile bildirilir",
];

const STEPS = [
  { t: "Formu doldur", d: "Ad, bölüm ve tek cümlelik beklenti yeterli. Ortalama 1 dakika." },
  { t: "Onayı takip et", d: "Başvurun değerlendirilir; sonuç e-posta ile bildirilir." },
];

export default function PrivateScreen({ navigation }: RootScreenProps<"Private">) {
  const { user, privateApplication } = useApp();
  const isVip = user?.role === "VIP" || user?.role === "BOARD";

  return (
    <Screen
      onBack={() => navigation.goBack()}
      title="MEC Private"
      right={isVip ? <Pill label="AKTİF" tone="green" /> : undefined}
    >
      {/* HERO */}
      <View style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={type.eyebrow}>Private Circle · 2026–2027</Text>
          <Text style={[type.h1, { marginTop: 10 }]}>
            Küçük çember.{"\n"}
            <Text style={{ color: colors.blueSoft }}>Büyük etki.</Text>
          </Text>
          <Text style={[type.body, { marginTop: 12 }]}>
            Erken erişim, kapalı network ve zirvelerde ön sıra; kulübün en yoğun dönemlerinde bile küçük
            ve nitelikli bir çevre korumak için.
          </Text>
          <View style={{ flexDirection: "row", gap: 7, flexWrap: "wrap", marginTop: 14 }}>
            <Pill label="Sınırlı kontenjan" icon="users" />
            <Pill label="Başvuru 1 dakika" icon="clock" />
            <Pill label="Üyelere özel" icon="lock" />
          </View>
        </View>
        <View style={styles.visual}>
          <Image source={require("../../assets/images/brand-hero.jpg")} style={styles.story} resizeMode="cover" />
          <LinearGradient colors={["transparent", "rgba(4,7,15,0.9)"]} style={StyleSheet.absoluteFill} />
          <View style={styles.privateBadge}>
            <Text style={styles.privateBadgeText}>MEC PRIVATE</Text>
          </View>
          <View style={styles.logoBadge}>
            <Image source={require("../../assets/images/mec-private-logo.jpg")} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
          </View>
        </View>
      </View>

      <Button
        label={isVip ? "Private etkinliklerini gör" : privateApplication ? "Başvuru durumunu gör" : "Private başvurusu"}
        icon="arrow"
        block
        onPress={() => {
          if (isVip) navigation.navigate("Tabs", { screen: "Events" });
          else if (privateApplication) navigation.navigate("Tabs", { screen: "Profile" });
          else navigation.navigate("PrivateApply");
        }}
        style={{ marginTop: 12 }}
      />

      {isVip ? (
        <Card style={{ marginTop: 14, borderColor: "rgba(70,224,168,0.3)", backgroundColor: "rgba(70,224,168,0.06)" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Icon name="check" size={18} color={colors.green} />
            <View style={{ flex: 1 }}>
              <Text style={[type.h4, { fontSize: 14 }]}>Private erişimin aktif</Text>
              <Text style={[type.small, { marginTop: 2 }]}>
                Etkinlikler genel açılıştan 48 saat önce senin için açılıyor.
              </Text>
            </View>
          </View>
        </Card>
      ) : privateApplication ? (
        <Card style={{ marginTop: 14 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={[type.h4, { fontSize: 14 }]}>Başvurun alındı</Text>
            <Pill label={privateApplication.code} tone="blue" />
          </View>
          <Text style={[type.small, { marginTop: 6 }]}>
            Başvurun değerlendiriliyor. Sonuç e-posta ile bildirilir.
          </Text>
        </Card>
      ) : null}

      {/* PERKS */}
      <SectionHead eyebrow="Ayrıcalıklar" title="Üyelik neyi değiştirir?" style={{ marginTop: space.xl }} />
      <View style={{ gap: 10 }}>
        {PRIVATE_PERKS.map((p) => (
          <Card key={p.title} style={styles.perk}>
            <View style={styles.perkIcon}>
              <Icon name={p.icon} size={18} color={colors.blueSoft} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={type.h4}>{p.title}</Text>
              <Text style={[type.small, { marginTop: 3 }]}>{p.desc}</Text>
            </View>
          </Card>
        ))}
      </View>

      {/* EARLY ACCESS */}
      <SectionHead eyebrow="Erken erişim vitrini" title="Kontenjan açılmadan haberin olur." style={{ marginTop: space.xl }} />
      <View style={{ gap: 8 }}>
        {PRIVATE_EARLY.map((e) => (
          <View key={e.title} style={styles.earlyRow}>
            <View style={styles.earlyDate}>
              <Text style={styles.earlyDay}>{e.day}</Text>
              <Text style={styles.earlyMonth}>{e.month}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[type.h4, { fontSize: 13 }]} numberOfLines={2}>
                {e.title}
              </Text>
              <Text style={[type.tiny, { marginTop: 2 }]}>{e.meta}</Text>
            </View>
            <Pill label="Private" tone="private" icon="lock" />
          </View>
        ))}
      </View>

      <Card style={{ marginTop: 14 }}>
        <Text style={type.eyebrow}>Yeni dönem</Text>
        <Text style={[type.h4, { marginTop: 6 }]}>Gelecek özel etkinlikler için beklemede kal</Text>
        <Text style={[type.small, { marginTop: 6 }]}>
          Sektör gezileri, kapalı network buluşmaları ve VIP protokol erişimli zirveler çok yakında
          açıklanacak. İlk haber senin olsun.
        </Text>
        <Button
          label="İlk haberdar ol"
          size="sm"
          icon="arrow"
          style={{ marginTop: 10 }}
          onPress={() => navigation.navigate("PrivateApply")}
        />
      </Card>

      {/* CRITERIA */}
      <SectionHead eyebrow="Kriterler" title="Kimler başvurabilir?" style={{ marginTop: space.xl }} />
      <Card style={{ gap: 11 }}>
        {CRITERIA.map((c) => (
          <View key={c} style={styles.checkRow}>
            <View style={styles.checkIcon}>
              <Icon name="check" size={10} color={colors.green} strokeWidth={2.8} />
            </View>
            <Text style={[type.small, { flex: 1, color: colors.textSoft }]}>{c}</Text>
          </View>
        ))}
      </Card>

      <View style={{ marginTop: 14, gap: 12 }}>
        {STEPS.map((s, i) => (
          <View key={s.t} style={styles.stepRow}>
            <View style={styles.stepNum}>
              <Text style={styles.stepNumText}>{String(i + 1).padStart(2, "0")}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[type.h4, { fontSize: 14 }]}>{s.t}</Text>
              <Text style={[type.small, { marginTop: 2 }]}>{s.d}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.footerCta}>
        <Text style={[type.h3, { textAlign: "center" }]}>Çembere katıl.</Text>
        <Text style={[type.small, { textAlign: "center", marginTop: 6 }]}>
          Başvuru yaklaşık 1 dakika sürer. Ek belge veya referans gerekmez; sonuç e-posta ile bildirilir.
        </Text>
        <Button
          label="Başvuruyu başlat"
          icon="arrow"
          block
          style={{ marginTop: 14 }}
          onPress={() => navigation.navigate("PrivateApply")}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  privateBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(226,232,240,0.35)",
    backgroundColor: "rgba(8,18,38,0.72)",
  },
  privateBadgeText: {
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.6,
    color: "#E2E8F0",
  },
  hero: { gap: 18 },
  visual: {
    height: 230,
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.28)",
  },
  story: { width: "100%", height: "100%" },
  logoBadge: {
    position: "absolute",
    left: 14,
    bottom: 14,
    width: 66,
    height: 66,
    borderRadius: 33,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.45)",
    backgroundColor: colors.bg,
  },
  perk: { flexDirection: "row", alignItems: "center", gap: 12 },
  perkIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.24)",
  },
  earlyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 11,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  earlyDate: {
    width: 44,
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.25)",
  },
  earlyDay: { fontFamily: fonts.display, fontSize: 16, color: colors.ice },
  earlyMonth: { fontFamily: fonts.bodyBold, fontSize: 7, letterSpacing: 1, color: colors.blueSoft },
  checkRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  checkIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginTop: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(70,224,168,0.12)",
    borderWidth: 1,
    borderColor: "rgba(70,224,168,0.3)",
  },
  stepRow: { flexDirection: "row", gap: 12 },
  stepNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.3)",
    backgroundColor: "rgba(47,107,255,0.12)",
  },
  stepNumText: { fontFamily: fonts.display, fontSize: 9, color: colors.blueSoft },
  footerCta: {
    marginTop: space.xl,
    padding: 20,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
});
