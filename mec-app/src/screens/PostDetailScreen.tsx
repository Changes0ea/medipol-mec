import React from "react";
import { Image, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";
import { POSTS } from "../data";
import { dateLong, parseDate } from "../lib/format";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

export default function PostDetailScreen({ route, navigation }: RootScreenProps<"PostDetail">) {
  const post = POSTS.find((p) => p.slug === route.params.slug) ?? POSTS[0];
  const { toggleSave, isSaved } = useApp();
  const saved = isSaved(post.slug);

  return (
    <Screen
      onBack={() => navigation.goBack()}
      title="MEC Journal"
      right={
        <Pressable
          onPress={() => toggleSave(post.slug)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Kaydı kaldır" : "Yazıyı kaydet"}
        >
          <Icon name="layers" size={20} color={saved ? colors.blueSoft : colors.muted} />
        </Pressable>
      }
      contentStyle={{ paddingHorizontal: 0, paddingBottom: 0 }}
      scrollProps={{ showsVerticalScrollIndicator: false }}
    >
      {post.image ? (
        <Image source={post.image} style={styles.cover} resizeMode="cover" />
      ) : (
        <LinearGradient colors={["#123C8C", "#04070F"]} style={styles.cover} />
      )}

      <View style={styles.body}>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <Pill label={post.category} tone="blue" />
          <Pill label={`${post.read} okuma`} icon="clock" />
          {post.source !== "EDITORIAL" ? (
            <Pill
              label={post.source === "INSTAGRAM" ? "Instagram" : "LinkedIn"}
              icon={post.source === "INSTAGRAM" ? "globe" : "users"}
            />
          ) : null}
        </View>

        <Text style={[type.h2, { marginTop: 14 }]}>{post.title}</Text>
        <Text style={[type.small, { marginTop: 8 }]}>{dateLong(parseDate(post.date))}</Text>

        <View style={styles.rule} />

        <Text style={[type.body, { fontSize: 15, lineHeight: 25, color: colors.textSoft }]}>
          {post.excerpt}
        </Text>

        {post.body.map((paragraph, i) => (
          <Text key={i} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}

        <Card style={{ marginTop: 24, gap: 10 }}>
          <Text style={type.eyebrow}>Etkinlikte görüşelim</Text>
          <Text style={[type.h4, { marginTop: 2 }]}>Sıradaki MEC buluşmasına yerini ayır.</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
            <Button
              label="Etkinlik takvimi"
              size="sm"
              icon="arrow"
              onPress={() => navigation.navigate("Tabs", { screen: "Events" })}
            />
            <Button
              label="Paylaş"
              size="sm"
              variant="ghost"
              icon="share"
              onPress={() =>
                Share.share({
                  message: `${post.title}\n\nMedipol MEC · MEC Journal`,
                })
              }
            />
          </View>
        </Card>

        <Text style={styles.footer}>MEC Journal · İçerik ekibi tarafından hazırlandı.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: { width: "100%", height: 240 },
  body: { paddingHorizontal: space.md, paddingTop: 20 },
  rule: { height: 1, backgroundColor: colors.line, marginVertical: 18 },
  paragraph: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 26,
    color: colors.textSoft,
    marginTop: 16,
  },
  footer: {
    marginTop: 28,
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.muted2,
    textAlign: "center",
  },
});
