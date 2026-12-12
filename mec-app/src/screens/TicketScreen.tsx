import React, { useState } from "react";
import { Alert, Linking, Share, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Clipboard from "expo-clipboard";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Icon, Pill, PseudoQR } from "../components/ui";
import { Screen } from "../components/Screen";
import { dateLong, timeShort } from "../lib/format";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import type { RootScreenProps } from "../navigation/types";

export default function TicketScreen({ route, navigation }: RootScreenProps<"Ticket">) {
  const { applications, cancelApplication, events } = useApp();
  const app = applications.find((a) => a.code === route.params.code);
  const ev = events.find((e) => e.slug === app?.eventSlug);

  if (!app) {
    return (
      <Screen onBack={() => navigation.goBack()} title="Bilet">
        <Text style={type.body}>Bilet bulunamadı. Başvurular profilindeki “Biletlerim” altında listelenir.</Text>
        <Button label="Etkinliklere dön" icon="arrow" onPress={() => navigation.navigate("Tabs", { screen: "Events" })} style={{ marginTop: 18 }} />
      </Screen>
    );
  }

  const waitlist = app.status === "WAITLIST";
  const [cancelling, setCancelling] = useState(false);

  const onCancel = () => {
    Alert.alert(
      "Başvuruyu iptal et",
      "Biletin iptal edilecek ve kontenjan başka bir öğrenciye açılacak. Emin misin?",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "İptal et",
          style: "destructive",
          onPress: async () => {
            setCancelling(true);
            try {
              await cancelApplication(app.code);
              navigation.goBack();
            } catch (err) {
              Alert.alert("İptal edilemedi", err instanceof Error ? err.message : "Tekrar dene.");
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  const onAddToCalendar = async () => {
    try {
      await Linking.openURL(api.calendarUrl(app.code));
    } catch {
      Alert.alert("Takvim açılamadı", "Bağlantıyı tarayıcıdan açmayı dene.");
    }
  };

  const onAddToWallet = async () => {
    const status = await api.walletStatus(app.code);
    if (status.ok) {
      await Linking.openURL(api.walletUrl(app.code)).catch(() => undefined);
      return;
    }
    Alert.alert(
      "Apple Cüzdan sertifikası aktif ediliyor",
      "Biletini şimdilik yüksek kaliteli bilet kartı (PNG) olarak galerine kaydedebilirsin. Sertifika tanımlandığında cüzdan butonu otomatik çalışır.",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Bilet kartını indir",
          onPress: () => Linking.openURL(api.passImageUrl(app.code)).catch(() => undefined),
        },
      ]
    );
  };

  return (
    <Screen onBack={() => navigation.goBack()} title="Dijital bilet">
      <LinearGradient
        colors={waitlist ? ["rgba(47,107,255,0.26)", "rgba(8,17,32,0.95)"] : ["rgba(70,224,168,0.18)", "rgba(8,17,32,0.95)"]}
        style={styles.ticket}
      >
        <View style={styles.ticketTop}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name={waitlist ? "clock" : "check"} size={18} color={waitlist ? colors.blueSoft : colors.green} />
            <Text style={[type.h4, { fontSize: 14 }]}>{waitlist ? "Yedek listesinde" : "Başvurun onaylandı"}</Text>
          </View>
          <Pill label={waitlist ? "WAITLIST" : "CONFIRMED"} tone={waitlist ? "blue" : "green"} />
        </View>

        <Text style={[type.h3, { marginTop: 16 }]}>{app.eventTitle}</Text>
        {ev ? (
          <Text style={[type.small, { marginTop: 4 }]}>
            {dateLong(new Date(ev.date))} · {timeShort(new Date(ev.date))} · {ev.location}
          </Text>
        ) : null}

        <View style={styles.qrWrap}>
          <PseudoQR code={app.code} size={176} />
          <Text style={styles.code}>{app.code}</Text>
          <Text style={styles.qrHint}>Girişte bu kodu göster · çevrimdışı çalışır</Text>
        </View>

        <View style={styles.perforation}>
          <View style={[styles.notch, { left: -24 }]} />
          <View style={styles.dash} />
          <View style={[styles.notch, { right: -24 }]} />
        </View>

        <View style={styles.ticketMeta}>
          <View>
            <Text style={styles.metaLabel}>KATILIMCI</Text>
            <Text style={styles.metaValue}>{app.name}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.metaLabel}>BÖLÜM</Text>
            <Text style={styles.metaValue}>{app.department}</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={{ flexDirection: "row", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
        <Button
          label="Kodu kopyala"
          variant="ghost"
          size="sm"
          icon="copy"
          onPress={async () => {
            await Clipboard.setStringAsync(app.code);
            Alert.alert("Kopyalandı", `${app.code} panoya kopyalandı.`);
          }}
        />
        <Button
          label="Paylaş"
          variant="ghost"
          size="sm"
          icon="share"
          onPress={() =>
            Share.share({
              message: `MEC bileti: ${app.eventTitle}\nKod: ${app.code}\n${ev ? dateLong(new Date(ev.date)) : ""}`,
            })
          }
        />
        <Button label="İptal et" variant="danger" size="sm" loading={cancelling} onPress={onCancel} />
      </View>

      <View style={{ flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
        <Button
          label="Takvime Ekle"
          size="sm"
          icon="calendar"
          onPress={onAddToCalendar}
        />
        <Button
          label="Apple Wallet'a Ekle"
          size="sm"
          variant="ghost"
          icon="wallet"
          onPress={onAddToWallet}
        />
      </View>

      <View style={styles.noteCard}>
        <Icon name="wifiOff" size={16} color={colors.green} />
        <Text style={[type.tiny, { flex: 1 }]}>
          Biletin cihazında saklanır ve internet olmasa da QR kodu gösterebilirsin. Girişte kod,
          görevli tarafından çevrimiçi doğrulanır.</Text>
      </View>

      <Button
        label="Etkinliği paylaş"
        icon="calendar"
        block
        variant="ghost"
        style={{ marginTop: 10 }}
        onPress={() =>
          Share.share({
            message: `${app.eventTitle}\n${ev ? `${dateLong(new Date(ev.date))} ${timeShort(new Date(ev.date))}\n${ev.location}` : ""}`,
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  ticket: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.28)",
    padding: 18,
    overflow: "hidden",
  },
  ticketTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  qrWrap: { alignItems: "center", marginTop: 20, gap: 10 },
  code: { fontFamily: fonts.display, fontSize: 20, letterSpacing: 2.4, color: colors.ice, marginTop: 4 },
  qrHint: { fontFamily: fonts.body, fontSize: 10, color: colors.muted2 },
  perforation: { flexDirection: "row", alignItems: "center", marginVertical: 18 },
  dash: { flex: 1, borderBottomWidth: 1, borderStyle: "dashed", borderColor: "rgba(127,180,255,0.35)" },
  notch: {
    position: "absolute",
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.2)",
  },
  ticketMeta: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  metaLabel: { fontFamily: fonts.bodySemi, fontSize: 8, letterSpacing: 1.2, color: colors.muted2 },
  metaValue: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.textSoft, marginTop: 3 },
  noteCard: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    marginTop: 18,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
});
