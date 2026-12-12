import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Icon } from "./ui";

type Slide = { icon: string; title: string; body: string };

const SLIDES: Slide[] = [
  {
    icon: "qr",
    title: "Ücretsiz QR bilet",
    body: "Etkinliğe kaydol, biletin anında telefonunda olsun. Kapıda tek dokunuşla giriş yap. Hiçbir etkinlikte ücret yoktur.",
  },
  {
    icon: "play",
    title: "Reels akışı",
    body: "C-Level zirvelerinden kampüs anlarına: son videolar tek şeritte, kaydırarak izle.",
  },
  {
    icon: "gamepad",
    title: "Offline oyun merkezi",
    body: "MEC Blast, MEC Words, Catoku ve Startup 2048 internet olmadan çalışır. Skorlar bağlantı gelince sıralamaya işlenir.",
  },
];

export default function Onboarding({
  visible,
  onDone,
}: {
  visible: boolean;
  onDone: () => void;
}) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDone}>
      <View style={styles.overlay}>
        <View style={styles.panel}>
          <View style={styles.icon}>
            <Icon name={slide.icon} size={22} color={colors.blue} />
          </View>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.body}>{slide.body}</Text>

          <View style={styles.dots}>
            {SLIDES.map((s, i) => (
              <View key={s.title} style={[styles.dot, i === index && styles.dotOn]} />
            ))}
          </View>

          <View style={styles.foot}>
            <Pressable onPress={onDone} accessibilityRole="button" style={styles.skip}>
              <Text style={styles.skipText}>Atla</Text>
            </Pressable>
            <Text style={styles.step}>
              {index + 1} / {SLIDES.length}
            </Text>
            <Button
              label={last ? "Başla" : "İleri"}
              size="sm"
              onPress={() => (last ? onDone() : setIndex(index + 1))}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(4,10,22,0.82)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  panel: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.lg,
    padding: 24,
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(56,189,248,0.12)",
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.28)",
    marginBottom: 16,
  },
  title: { ...type.h3, fontSize: 20, marginBottom: 8 },
  body: { ...type.body, color: colors.textSoft },
  dots: { flexDirection: "row", gap: 6, marginTop: 18, marginBottom: 18 },
  dot: { width: 22, height: 3, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.16)" },
  dotOn: { backgroundColor: colors.blue },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  skip: { minHeight: 44, justifyContent: "center", paddingRight: 8 },
  skipText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted },
  step: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.muted2, flex: 1, textAlign: "center" },
});
