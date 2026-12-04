import React from "react";
import { Image, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Icon, Pill, Progress } from "../components/ui";
import { Screen } from "../components/Screen";
import { EVENTS } from "../data";
import { dateLong, eventState, timeShort } from "../lib/format";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

function MetaRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <View style={styles.metaIcon}>
        <Icon name={icon} size={15} color={colors.blueSoft} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.metaLabel}>{label}</Text>
        <Text style={styles.metaValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function EventDetailScreen({ route, navigation }: RootScreenProps<"EventDetail">) {
  const ev = EVENTS.find((e) => e.slug === route.params.slug) ?? EVENTS[0];
  const { user, applications } = useApp();
  const state = eventState(ev);
  const existing = applications.find((a) => a.eventSlug === ev.slug);
  const filled = ev.seats ? Math.min(100, Math.round((ev.filled / ev.seats) * 100)) : 0;
  const full = ev.seats > 0 && ev.filled >= ev.seats;
  const locked = ev.private && user?.role !== "VIP" && user?.role !== "BOARD";

  const onApply = () => {
    if (!user) {
      navigation.navigate("Auth", { redirect: "apply", slug: ev.slug });
      return;
    }
    if (locked) {
      navigation.navigate("Private");
      return;
    }
    if (existing) {
      navigation.navigate("Ticket", { code: existing.code });
      return;
    }
    navigation.navigate("Apply", { slug: ev.slug });
  };

  const ctaLabel = existing
    ? "Biletini gör"
    : state === "past"
    ? "Etkinlik tamamlandı"
    : ev.saveTheDate
    ? "Bekleme listesine katıl"
    : locked
    ? "Private üyeliği keşfet"
    : full
    ? "Yedek listesine katıl"
    : "Başvur";

  return (
    <Screen
      onBack={() => navigation.goBack()}
      title="Etkinlik"
      right={
        <Pressable
          onPress={() =>
            Share.share({
              message: `${ev.title}\n${dateLong(new Date(ev.date))} · ${ev.location}\nMedipol MEC`,
            })
          }
          hitSlop={10}
          accessibilityLabel="Paylaş"
        >
          <Icon name="share" size={19} color={colors.muted} />
        </Pressable>
      }
      contentStyle={{ paddingHorizontal: 0 }}
    >
      <View style={styles.hero}>
        {ev.cover ? (
          <Image source={ev.cover} style={styles.cover} resizeMode="cover" />
        ) : (
          <LinearGradient colors={["#123C8C", "#071021"]} style={styles.cover} />
        )}
        <LinearGradient colors={["transparent", "rgba(4,7,15,0.9)", colors.bg]} style={styles.fade} />
      </View>

      <View style={styles.body}>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: -30 }}>
          <Pill label={ev.category} tone="blue" />
          {ev.private ? <Pill label="Private" tone="private" icon="lock" /> : null}
          {state === "past" ? <Pill label="Tamamlandı" tone="green" /> : null}
          {ev.saveTheDate ? <Pill label="Yakında" /> : null}
          <Pill label={ev.price} />
        </View>

        <Text style={[type.h2, { marginTop: 12 }]}>{ev.title}</Text>

        <Card style={{ marginTop: 16, gap: 14 }}>
          <MetaRow icon="calendar" label="Tarih" value={dateLong(new Date(ev.date))} />
          <MetaRow
            icon="clock"
            label="Saat"
            value={`${timeShort(new Date(ev.date))} – ${timeShort(new Date(ev.endDate))}`}
          />
          <MetaRow icon="pin" label="Yer" value={`${ev.location} · ${ev.city}`} />
          <MetaRow icon="users" label="Konuşmacılar" value={ev.speakers.join(", ")} />
        </Card>

        <Text style={[type.h4, { marginTop: 22 }]}>Etkinlik hakkında</Text>
        <Text style={[type.body, { marginTop: 8, lineHeight: 23 }]}>{ev.description}</Text>

        <Card style={{ marginTop: 20 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={styleSafe.h4}>{ev.saveTheDate ? "Kontenjan açılmadı" : `${ev.filled}/${ev.seats} başvuru`}</Text>
            <Text style={styles.pct}>{ev.saveTheDate ? "—" : `%${filled}`}</Text>
          </View>
          <View style={{ marginTop: 10 }}>
            <Progress value={ev.saveTheDate ? 0 : filled} tone={full ? "danger" : "blue"} />
          </View>
          <Text style={[type.tiny, { marginTop: 8 }]}>
            {full
              ? "Kontenjan dolu. Başvurun yedek listesine alınır, boşalan kontenjan sırayla açılır."
              : "Kontenjan dahilinde başvurun otomatik onaylanır ve dijital bilet oluşturulur."}
          </Text>
        </Card>

        {locked ? (
          <View style={styles.lockNotice}>
            <Icon name="lock" size={18} color={colors.blueSoft} />
            <View style={{ flex: 1 }}>
              <Text style={[type.h4, { fontSize: 14 }]}>Bu etkinlik Private üyelere açık</Text>
              <Text style={[type.small, { marginTop: 2 }]}>
                Private üyelikle 48 saat erken erişim ve kapalı masalara katılım kazanırsın.
              </Text>
            </View>
          </View>
        ) : null}

        <Button
          label={ctaLabel}
          icon="arrow"
          block
          disabled={state === "past" && !existing}
          onPress={onApply}
          style={{ marginTop: 18 }}
        />
        {state !== "past" ? (
          <Button
            label="Takvime ekle (.ics)"
            variant="ghost"
            icon="calendar"
            block
            style={{ marginTop: 8 }}
            onPress={() =>
              Share.share({
                message: `${ev.title}\n${dateLong(new Date(ev.date))} ${timeShort(new Date(ev.date))}\n${ev.location}\n\nTakvim daveti: https://medipolmec.com/etkinlikler.html`,
              })
            }
          />
        ) : null}

        <Text style={styles.note}>
          Etkinlikten 24 saat önce iptal edebilirsin. Habersiz devamsızlık sonraki etkinliklerde
          öncelik sıralamasını etkiler.
        </Text>
      </View>
    </Screen>
  );
}

const styleSafe = { h4: { ...type.h4 } };

const styles = StyleSheet.create({
  hero: { height: 230 },
  cover: { width: "100%", height: "100%" },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 160 },
  body: { paddingHorizontal: space.md, paddingTop: 0 },
  metaRow: { flexDirection: "row", gap: 11, alignItems: "center" },
  metaIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.22)",
  },
  metaLabel: { fontFamily: fonts.bodyMedium, fontSize: 9, letterSpacing: 0.8, color: colors.muted2, textTransform: "uppercase" },
  metaValue: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: colors.textSoft, marginTop: 2 },
  pct: { fontFamily: fonts.display, fontSize: 15, color: colors.blueSoft },
  lockNotice: {
    flexDirection: "row",
    gap: 11,
    alignItems: "center",
    marginTop: 16,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.28)",
    backgroundColor: "rgba(18,60,140,0.22)",
  },
  note: { fontFamily: fonts.body, fontSize: 10.5, lineHeight: 16, color: colors.muted2, marginTop: 14, textAlign: "center" },
});
