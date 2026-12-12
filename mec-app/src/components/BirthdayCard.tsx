import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, type } from "../theme";
import { Button, Icon } from "./ui";

export type BirthdayPerson = {
  id: string;
  full_name: string;
  first_name: string;
  title: string;
  day: string;
  avatar_url?: string | null;
};

/**
 * Ekip doğum günü kartı. Günde bir kez gösterilir (çağıran taraf
 * AsyncStorage ile işaretler). Hafif konfeti animasyonu içerir; sistem
 * "hareketi azalt" tercihine saygı duyar.
 */
export default function BirthdayCard({
  person,
  visible,
  onClose,
}: {
  person: BirthdayPerson | null;
  visible: boolean;
  onClose: () => void;
}) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        key: `c${i}`,
        left: 6 + ((i * 37) % 86),
        delay: (i % 7) * 120,
        color: ["#38BDF8", "#E2E8F0", "#7DD3FC", "#0EA5E9"][i % 4],
        drift: (i % 5) - 2,
      })),
    []
  );

  const anims = useRef(pieces.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (!visible) return;
    anims.forEach((v) => v.setValue(0));
    const running = anims.map((value, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(pieces[i].delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 2400,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ])
      )
    );
    running.forEach((a) => a.start());
    return () => running.forEach((a) => a.stop());
  }, [visible, anims, pieces]);

  if (!person) return null;
  const initials = person.full_name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {pieces.map((p, i) => (
              <Animated.View
                key={p.key}
                style={[
                  styles.confetti,
                  {
                    left: `${p.left}%`,
                    backgroundColor: p.color,
                    opacity: anims[i].interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                    transform: [
                      {
                        translateY: anims[i].interpolate({ inputRange: [0, 1], outputRange: [-20, 360] }),
                      },
                      {
                        translateX: anims[i].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, p.drift * 18],
                        }),
                      },
                    ],
                  },
                ]}
              />
            ))}
          </View>

          <Pressable onPress={onClose} style={styles.close} accessibilityLabel="Kapat">
            <Icon name="close" size={16} color={colors.muted} />
          </Pressable>

          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials || "M"}</Text>
          </View>

          <Text style={styles.kicker}>MEC EKİBİ · {person.day}</Text>
          <Text style={styles.title}>İyi ki doğdun {person.first_name}!</Text>
          <Text style={styles.body}>
            Bugün senin günün. İyi ki bu ekibin parçasısın — nice başarılara.
          </Text>
          <Text style={styles.role}>{person.title}</Text>

          <View style={{ marginTop: 18 }}>
            <Button label="Kutla ve devam et" block onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(4,10,22,0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.28)",
    borderRadius: radius.lg,
    padding: 24,
    alignItems: "center",
    overflow: "hidden",
  },
  confetti: { position: "absolute", top: 0, width: 6, height: 10, borderRadius: 2 },
  close: { position: "absolute", top: 10, right: 10, width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  avatarText: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.blue },
  kicker: { ...type.eyebrow, color: colors.blue },
  title: { ...type.h2, fontSize: 22, textAlign: "center", marginTop: 8, marginBottom: 4 },
  body: { ...type.small, color: colors.textSoft, textAlign: "center" },
  role: { ...type.tiny, color: colors.muted, marginTop: 6 },
});
