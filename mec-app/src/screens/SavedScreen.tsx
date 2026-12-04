import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, space, type } from "../theme";
import { Card, EmptyState, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";
import { POSTS } from "../data";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

export default function SavedScreen({ navigation }: RootScreenProps<"Saved">) {
  const { savedPosts, toggleSave } = useApp();
  const items = POSTS.filter((p) => savedPosts.includes(p.slug));

  return (
    <Screen onBack={() => navigation.goBack()} title="Kaydedilenler">
      {items.length === 0 ? (
        <EmptyState
          title="Henüz kayıt yok"
          message="Akıştaki bir yazının sağ üstündeki kaydet simgesine dokun; burada biriksin."
          icon="layers"
        />
      ) : (
        <View style={{ gap: 10 }}>
          <Text style={type.tiny}>{items.length} yazı kayıtlı · çevrimdışı okunabilir</Text>
          {items.map((p) => (
            <Pressable key={p.slug} onPress={() => navigation.navigate("PostDetail", { slug: p.slug })}>
              <Card padded={false} style={styles.row}>
                {p.image ? (
                  <Image source={p.image} style={styles.thumb} resizeMode="cover" />
                ) : (
                  <View style={[styles.thumb, styles.thumbEmpty]}>
                    <Icon name="spark" size={20} color={colors.blueSoft} />
                  </View>
                )}
                <View style={{ flex: 1, padding: 12, gap: 4 }}>
                  <Pill label={p.category} tone="blue" />
                  <Text style={[type.h4, { fontSize: 13, marginTop: 2 }]} numberOfLines={2}>
                    {p.title}
                  </Text>
                  <Text style={type.tiny}>{p.read} okuma</Text>
                </View>
                <Pressable
                  onPress={() => toggleSave(p.slug)}
                  style={styles.remove}
                  hitSlop={10}
                  accessibilityLabel="Kaydı kaldır"
                >
                  <Icon name="close" size={14} color={colors.muted2} />
                </Pressable>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", overflow: "hidden", paddingRight: 8 },
  thumb: { width: 86, height: 96 },
  thumbEmpty: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.12)",
  },
  remove: { padding: 6 },
});
