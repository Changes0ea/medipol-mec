import React, { useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Icon, Pill, Progress } from "../components/ui";
import { IconButton, Screen } from "../components/Screen";
import { EVENTS, POSTS } from "../data";
import { dateLong, timeShort } from "../lib/format";
import { useApp } from "../context/AppContext";
import { getBaseHint, setBase as persistBase } from "../lib/api";
import type { TabScreenProps } from "../navigation/types";

const ROLE_LABEL: Record<string, string> = {
  MEMBER: "Standart Üye",
  VIP: "MEC Private",
  CREW: "İcra Ekibi",
  BOARD: "Yönetim Kurulu",
};

export default function ProfileScreen({ navigation }: TabScreenProps<"Profile">) {
  const {
    user,
    applications,
    privateApplication,
    savedPosts,
    scores,
    signOut,
    deleteAccount,
    online,
    refresh,
    events,
  } = useApp();


  const editServer = () => {
    if (!Alert.prompt) {
      Alert.alert(
        "Sunucu adresi",
        "Bu sürümde adres yalnızca iOS'ta düzenlenebilir. Android'de uygulamayı EXPO_PUBLIC_API_URL ile derle."
      );
      return;
    }
    Alert.prompt(
      "Sunucu adresi",
      "API adresini gir (örn. https://api.medipolmec.com). Boş bırakırsan varsayılana döner.",
      async (value) => {
        const clean = (value ?? "").trim();
        await persistBase(clean.length ? clean : null);
        void refresh();
        Alert.alert("Kaydedildi", "Sunucu adresi güncellendi.");
      },
      "plain-text",
      getBaseHint()
    );
  };

  const confirmDelete = () => {
    Alert.alert(
      "Hesabımı sil",
      "Hesabın ve kişisel verilerin kalıcı olarak anonimleştirilir. Bu işlem geri alınamaz.",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Hesabımı sil",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAccount();
              Alert.alert("Hesap silindi", "Hesabın ve kişisel verilerin kaldırıldı.");
            } catch (err) {
              Alert.alert("Silinemedi", err instanceof Error ? err.message : "Tekrar dene.");
            }
          },
        },
      ]
    );
  };

  if (!user) {
    return (
      <Screen right={<IconButton icon="layers" label="Kaydedilenler" onPress={() => navigation.navigate("Saved")} />}>
        <View style={styles.guest}>
          <LinearGradient colors={["rgba(47,107,255,0.2)", "rgba(4,7,15,0.2)"]} style={styles.guestIcon}>
            <Icon name="user" size={28} color={colors.blueSoft} />
          </LinearGradient>
          <Text style={[type.h2, { textAlign: "center", marginTop: 18 }]}>Kulüp cebinde.</Text>
          <Text style={[type.body, { textAlign: "center", marginTop: 8 }]}>
            Giriş yaparak etkinliklere başvur, dijital biletini al ve Private erişimini yönet.
          </Text>
          <Button label="Giriş yap / kayıt ol" icon="arrow" onPress={() => navigation.navigate("Auth")} style={{ marginTop: 20 }} />
          <Button
            label="Etkinlikleri keşfet"
            variant="ghost"
            onPress={() => navigation.navigate("Events")}
            style={{ marginTop: 8 }}
          />
          <Card style={{ marginTop: 28, width: "100%" }}>
            <Text style={type.eyebrow}>Roller</Text>
            <View style={{ gap: 8, marginTop: 10 }}>
              {[
                { r: "Standart Üye", d: "Akış, başvuru, bilet ve oyunlar" },
                { r: "MEC Private", d: "48 saat erken erişim, kapalı network, zirvelerde ön sıra" },
                { r: "Yönetim Kurulu", d: "Etkinlik, başvuru ve check-in yönetimi" },
              ].map((x) => (
                <View key={x.r} style={styles.roleRow}>
                  <Icon name="shield" size={14} color={colors.blueSoft} />
                  <View style={{ flex: 1 }}>
                    <Text style={[type.label, { color: colors.text }]}>{x.r}</Text>
                    <Text style={type.tiny}>{x.d}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        </View>
      </Screen>
    );
  }

  const totalSeats = applications.length;
  const played = new Set(scores.map((s) => s.gameId)).size;

  return (
    <Screen right={<IconButton icon="layers" label="Kaydedilenler" onPress={() => navigation.navigate("Saved")} />}>
      {/* profil kartı */}
      <LinearGradient colors={["rgba(47,107,255,0.2)", "rgba(8,17,32,0.9)"]} style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[type.h3, { fontSize: 18 }]} numberOfLines={1}>
            {user.name}
          </Text>
          <Text style={[type.tiny, { marginTop: 2 }]} numberOfLines={1}>
            {user.email}
          </Text>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
            <Pill label={ROLE_LABEL[user.role]} tone={user.role === "VIP" ? "private" : "blue"} icon={user.role === "VIP" ? "lock" : "user"} />
            <Pill label={user.department || "Bölüm eklenmedi"} />
          </View>
        </View>
      </LinearGradient>

      <View style={{ flexDirection: "row", gap: 7, flexWrap: "wrap", marginTop: 10 }}>
        <Pill
          label={online ? "Sunucuya bağlı" : "Çevrimdışı"}
          tone={online ? "green" : "default"}
          icon={online ? "globe" : "wifiOff"}
        />
        <Pill label={getBaseHint()} icon="layers" />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{totalSeats}</Text>
          <Text style={styles.statLabel}>Başvuru</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{savedPosts.length}</Text>
          <Text style={styles.statLabel}>Kayıtlı yazı</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{played}/10</Text>
          <Text style={styles.statLabel}>Oyun</Text>
        </View>
      </View>

      {/* biletler */}
      <Text style={[type.eyebrow, { marginTop: space.xl }]}>Biletlerim</Text>
      <View style={{ gap: 9, marginTop: 10 }}>
        {applications.length ? (
          applications.map((a) => {
            const ev = events.find((e) => e.slug === a.eventSlug) ?? EVENTS.find((e) => e.slug === a.eventSlug);
            return (
              <Pressable key={a.code} onPress={() => navigation.navigate("Ticket", { code: a.code })}>
                <Card style={styles.ticketRow}>
                  <View style={styles.ticketIcon}>
                    <Icon name="ticket" size={16} color={colors.blueSoft} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[type.h4, { fontSize: 13 }]} numberOfLines={1}>
                      {a.eventTitle}
                    </Text>
                    <Text style={[type.tiny, { marginTop: 2 }]}>
                      {ev ? `${dateLong(new Date(ev.date))} · ${timeShort(new Date(ev.date))}` : "Tarih yakında"}
                    </Text>
                  </View>
                  <Pill label={a.status === "WAITLIST" ? "Yedek" : "Onaylı"} tone={a.status === "WAITLIST" ? "blue" : "green"} />
                </Card>
              </Pressable>
            );
          })
        ) : (
          <Card>
            <Text style={[type.small, { textAlign: "center" }]}>
              Henüz başvurun yok. Takvimden bir etkinlik seç, yerini ayır.
            </Text>
            <Button
              label="Etkinliklere git"
              size="sm"
              icon="arrow"
              style={{ marginTop: 10, alignSelf: "center" }}
              onPress={() => navigation.navigate("Events")}
            />
          </Card>
        )}
      </View>

      {/* private */}
      <Text style={[type.eyebrow, { marginTop: space.xl }]}>MEC Private</Text>
      <Card style={{ marginTop: 10 }}>
        {privateApplication ? (
          <>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={[type.h4, { fontSize: 14 }]}>
                {privateApplication.status === "APPROVED" ? "Üyeliğin aktif" : "Başvurun inceleniyor"}
              </Text>
              <Pill
                label={privateApplication.status === "APPROVED" ? "AKTİF" : "PENDING"}
                tone={privateApplication.status === "APPROVED" ? "green" : "blue"}
              />
            </View>
            <Text style={[type.small, { marginTop: 6 }]}>
              {privateApplication.status === "APPROVED"
                ? "Erken erişim ve Private ayrıcalıkları profilinde açık."
                : "Ortalama değerlendirme süresi 2 iş günü."}
            </Text>
            <Text style={[type.tiny, { marginTop: 8 }]}>Takip kodu: {privateApplication.code}</Text>
            {privateApplication.status !== "APPROVED" ? (
              <Text style={[type.tiny, { marginTop: 10 }]}>
                Başvurun yönetim kurulu tarafından değerlendirilir; sonuç bu ekranda görünür.
              </Text>
            ) : (
              <Button
                label="Private içerikleri gör"
                size="sm"
                icon="lock"
                style={{ marginTop: 10 }}
                onPress={() => navigation.navigate("Private")}
              />
            )}
          </>
        ) : (
          <>
            <Text style={[type.h4, { fontSize: 14 }]}>Kapı herkese açık değil.</Text>
            <Text style={[type.small, { marginTop: 6 }]}>
              Sektör gezileri, kapalı network buluşmaları ve zirvelerde öncelikli erişim için başvur.
            </Text>
            <Button
              label="Private başvurusu"
              size="sm"
              icon="arrow"
              style={{ marginTop: 10 }}
              onPress={() => navigation.navigate("PrivateApply")}
            />
          </>
        )}
      </Card>

      {/* ayarlar */}
      <Text style={[type.eyebrow, { marginTop: space.xl }]}>Tercihler</Text>
      <Card style={{ marginTop: 10, gap: 14 }}>
        <View style={styles.settingRow}>
          <Icon name="bolt" size={16} color={colors.blueSoft} />
          <Text style={[type.body, { flex: 1, color: colors.textSoft }]}>Etkinlik bildirimleri</Text>
          <Pill label="Yakında" />
        </View>
        <View style={styles.settingRow}>
          <Icon name="wifiOff" size={16} color={colors.blueSoft} />
          <View style={{ flex: 1 }}>
            <Text style={[type.body, { color: colors.textSoft }]}>Oyun paketi</Text>
            <Text style={type.tiny}>10 oyun · 3'ü çevrimdışı oynanabilir</Text>
          </View>
          <Pill label="Hazır" tone="green" />
        </View>
        {__DEV__ ? (
          <View style={styles.settingRow}>
            <Icon name="globe" size={16} color={colors.blueSoft} />
            <View style={{ flex: 1 }}>
              <Text style={[type.body, { color: colors.textSoft }]}>Sunucu adresi</Text>
              <Text style={type.tiny} numberOfLines={1}>{getBaseHint()}</Text>
            </View>
            <Pressable onPress={editServer} hitSlop={8}>
              <Text style={[type.tiny, { color: colors.blueSoft }]}>Değiştir</Text>
            </Pressable>
          </View>
          ) : null}
        <View style={styles.settingRow}>
          <Icon name="refresh" size={16} color={colors.blueSoft} />
          <Text style={[type.body, { flex: 1, color: colors.textSoft }]}>Verileri yenile</Text>
          <Pressable onPress={() => void refresh()} hitSlop={8}>
            <Text style={[type.tiny, { color: colors.blueSoft }]}>Şimdi</Text>
          </Pressable>
        </View>
        <Pressable
          style={styles.settingRow}
          onPress={() => Linking.openURL("https://medipolmec.com.tr/kvkk-aydinlatma.html")}
          accessibilityRole="link"
        >
          <Icon name="shield" size={16} color={colors.blueSoft} />
          <Text style={[type.body, { flex: 1, color: colors.textSoft }]}>Gizlilik Politikası (Privacy Policy)</Text>
          <Icon name="chevron" size={15} color={colors.muted2} />
        </Pressable>
        <Pressable
          style={styles.settingRow}
          onPress={() => Linking.openURL("https://medipolmec.com.tr/cerez-politikasi.html")}
          accessibilityRole="link"
        >
          <Icon name="globe" size={16} color={colors.blueSoft} />
          <Text style={[type.body, { flex: 1, color: colors.textSoft }]}>Çerez Politikası</Text>
          <Icon name="chevron" size={15} color={colors.muted2} />
        </Pressable>
      </Card>

      {user.role === "BOARD" || user.role === "CREW" ? (
        <>
          <Text style={[type.eyebrow, { marginTop: space.xl }]}>Ekip araçları</Text>
          <Card style={{ marginTop: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Icon name="qr" size={18} color={colors.blueSoft} />
              <View style={{ flex: 1 }}>
                <Text style={[type.h4, { fontSize: 14 }]}>QR bilet doğrulama</Text>
                <Text style={[type.tiny, { marginTop: 2 }]}>
                  Kamera ile okut veya kodu elle gir. Yalnızca mobilde.
                </Text>
              </View>
            </View>
            <Button
              label="Tarayıcıyı aç"
              size="sm"
              icon="camera"
              style={{ marginTop: 10 }}
              onPress={() => navigation.navigate("Scanner")}
            />
          </Card>
        </>
      ) : null}

      <Button
        label="Çıkış yap"
        variant="ghost"
        icon="logout"
        block
        style={{ marginTop: 18 }}
        onPress={() =>
          Alert.alert("Çıkış yap", "Oturumun kapatılacak. Başvuruların cihazında korunur.", [
            { text: "Vazgeç", style: "cancel" },
            { text: "Çıkış", style: "destructive", onPress: () => void signOut() },
          ])
        }
      />

      {user.id && online ? (
        <Pressable
          onPress={() => Linking.openURL("https://medipolmec.com.tr/hesap-silme.html")}
          accessibilityRole="link"
        >
          <Text style={[type.tiny, { textAlign: "center", marginTop: 14 }]}>
            Hesap silme hakkında bilgi
          </Text>
        </Pressable>
      ) : null}

      {user.id && online ? (
        <Button
          label="Hesabımı sil"
          variant="danger"
          icon="close"
          block
          style={{ marginTop: 8 }}
          onPress={confirmDelete}
        />
      ) : null}

      <View style={{ marginTop: 22, gap: 6, alignItems: "center" }}>
        <Text style={type.tiny}>Medipol MEC · Sürüm 1.3.2</Text>
        <Text style={type.tiny}>Management & Economics Club · 2026–2027</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  guest: { alignItems: "center", paddingTop: 10 },
  guestIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.3)",
  },
  roleRow: {
    flexDirection: "row",
    gap: 9,
    alignItems: "flex-start",
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.3)",
  },
  profile: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.26)",
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(127,180,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.35)",
  },
  avatarText: { fontFamily: fonts.display, fontSize: 22, color: colors.ice },
  statsRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  statBox: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  statValue: { fontFamily: fonts.display, fontSize: 18, color: colors.text },
  statLabel: { fontFamily: fonts.bodyMedium, fontSize: 9, color: colors.muted2, marginTop: 2 },
  ticketRow: { flexDirection: "row", alignItems: "center", gap: 11, padding: 12 },
  ticketIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.24)",
  },
  settingRow: { flexDirection: "row", alignItems: "center", gap: 11 },
});
