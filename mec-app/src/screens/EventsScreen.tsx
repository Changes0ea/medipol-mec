import React, { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, EmptyState, Icon, Pill, Progress } from "../components/ui";
import { IconButton, Screen } from "../components/Screen";
import { useApp } from "../context/AppContext";
import {
  dateLong,
  eventState,
  monthShort,
  nextEvent,
  normalize,
  timeShort,
  upcomingEvents,
  sortedEvents,
} from "../lib/format";
import { useCountdown } from "../context/AppContext";
import type { MecEvent } from "../data";
import type { TabScreenProps } from "../navigation/types";

const FILTERS = ["Yaklaşan", "Tümü", "Zirve", "Workshop", "Sohbet", "Kariyer", "Private", "Geçmiş"] as const;

function EventRow({ ev, onPress }: { ev: MecEvent; onPress: () => void }) {
  const state = eventState(ev);
  const filled = ev.seats ? Math.min(100, Math.round((ev.filled / ev.seats) * 100)) : 0;
  const full = ev.seats > 0 && ev.filled >= ev.seats;
  const d = new Date(ev.date);
  const label = ev.saveTheDate
    ? "Kontenjan açılmadı"
    : state === "past"
    ? "Etkinlik tamamlandı"
    : full
    ? "Kontenjan dolu · yedek"
    : `${ev.filled}/${ev.seats} başvuru`;

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={ev.title}>
      <Card style={[styles.row, state === "past" && { opacity: 0.62 }]}>
        <View style={styles.dateChip}>
          <Text style={styles.dateDay}>{new Date(ev.date).getDate()}</Text>
          <Text style={styles.dateMonth}>{monthShort(d)}</Text>
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap" }}>
            <Pill label={ev.category} tone={ev.category === "Zirve" ? "blue" : "default"} />
            {ev.private ? <Pill label="Private" tone="private" icon="lock" /> : null}
            {state === "past" ? <Pill label="Tamamlandı" tone="green" /> : null}
          </View>
          <Text style={[type.h4, { marginTop: 2 }]} numberOfLines={2}>
            {ev.title}
          </Text>
          <Text style={type.small} numberOfLines={1}>
            {timeShort(d)} · {ev.location}
          </Text>
          <View style={styles.seatRow}>
            <View style={{ flex: 1 }}>
              <Progress value={ev.saveTheDate ? 0 : filled} tone={full ? "danger" : "blue"} />
            </View>
            <Text style={styles.seatText}>{label}</Text>
          </View>
        </View>
        <Icon name="chevron" size={16} color={colors.muted2} />
      </Card>
    </Pressable>
  );
}

export default function EventsScreen({ navigation }: TabScreenProps<"Events">) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Yaklaşan");
  const [query, setQuery] = useState("");
  const { events, online } = useApp();
  const next = useMemo(() => nextEvent(events), [events]);
  const cd = useCountdown(next?.date ?? new Date().toISOString());

  const items = useMemo(() => {
    const q = normalize(query);
    const filtered = sortedEvents(events).filter((ev) => {
      const state = eventState(ev);
      if (filter === "Yaklaşan" && state === "past") return false;
      if (filter === "Geçmiş" && state !== "past") return false;
      if (!["Yaklaşan", "Tümü", "Geçmiş"].includes(filter) && ev.category !== filter) return false;
      if (!q) return true;
      return normalize(
        [ev.title, ev.description, ev.category, ev.location, ev.city, ev.speakers.join(" ")].join(" ")
      ).includes(q);
    });
    return filtered.sort((a, b) => {
      const ap = eventState(a) === "past";
      const bp = eventState(b) === "past";
      if (ap !== bp) return ap ? 1 : -1;
      const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
      return ap ? -diff : diff;
    });
  }, [filter, query, events]);

  const header = (
    <View>
      <Text style={type.eyebrow}>Takvim · 2026–2027</Text>
      <Text style={[type.h1, { marginTop: 8 }]}>
        Sıradaki masada{"\n"}
        <Text style={{ color: colors.blueSoft }}>yerini al.</Text>
      </Text>
      <Text style={[type.body, { marginTop: 12 }]}>
        C-LEVEL zirvelerinden atölyelere, şirket gezilerinden kapalı Private buluşmalarına.
        Kontenjanlar sınırlı; başvurun burada başlar, dijital biletin uygulamada.
      </Text>

      {next ? (
        <View style={styles.cdCard}>
          <LinearGradient colors={["rgba(47,107,255,0.2)", "rgba(8,17,32,0.9)"]} style={StyleSheet.absoluteFill} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={type.eyebrow}>Sıradaki</Text>
            <Text style={styles.cdDate}>{dateLong(new Date(next.date))}</Text>
          </View>
          <Text style={[type.h4, { marginTop: 6 }]} numberOfLines={1}>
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
        </View>
      ) : null}

      <View style={styles.search}>
        <Icon name="search" size={16} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Etkinlik veya konu ara…"
          placeholderTextColor={colors.muted2}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Etkinlik ara"
        />
        {query ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10} accessibilityLabel="Aramayı temizle">
            <Icon name="close" size={15} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => {
          const on = f === filter;
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.chip, on && styles.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.chipText, on && { color: colors.white }]}>{f}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.count}>{items.length} etkinlik</Text>
    </View>
  );

  return (
    <Screen
      right={<IconButton icon="layers" label="Biletlerim" onPress={() => navigation.navigate("Profile")} />}
    >
      <FlatList
        data={items}
        keyExtractor={(ev) => ev.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <EventRow ev={item} onPress={() => navigation.navigate("EventDetail", { slug: item.slug })} />
        )}
        ListEmptyComponent={
          <EmptyState
            title="Sonuç bulunamadı"
            message="Farklı bir kategori seçmeyi veya aramayı temizlemeyi dene."
            icon="search"
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={
          items.length ? (
            <View style={{ marginTop: 18 }}>
              <Text style={type.tiny}>
                Başvurular web formu ve MEC uygulaması üzerinden alınır. Aynı etkinlik için mükerrer
                kayıt oluşturulmaz.
              </Text>
            </View>
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, alignItems: "center", padding: 12 },
  dateChip: {
    width: 52,
    height: 58,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.25)",
    backgroundColor: "rgba(47,107,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  dateDay: { fontFamily: fonts.display, fontSize: 20, color: colors.ice, lineHeight: 24 },
  dateMonth: { fontFamily: fonts.bodyBold, fontSize: 8, letterSpacing: 1.2, color: colors.blueSoft },
  seatRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  seatText: { fontFamily: fonts.bodyMedium, fontSize: 8.5, color: colors.muted2 },
  cdCard: {
    marginTop: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.24)",
    padding: 14,
    overflow: "hidden",
  },
  cdDate: { fontFamily: fonts.bodyMedium, fontSize: 10, color: colors.muted },
  cdRow: { flexDirection: "row", gap: 7, marginTop: 12 },
  cdUnit: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "rgba(4,7,15,0.5)",
    borderWidth: 1,
    borderColor: colors.line,
  },
  cdValue: { fontFamily: fonts.display, fontSize: 17, color: colors.ice },
  cdLabel: { fontFamily: fonts.bodySemi, fontSize: 7, letterSpacing: 1, color: colors.muted2 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: space.lg,
    paddingHorizontal: 13,
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.5)",
  },
  searchInput: { flex: 1, color: colors.text, fontFamily: fonts.body, fontSize: 13 },
  chips: { gap: 7, paddingVertical: 12 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.muted },
  count: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.muted2, marginBottom: 10 },
});
