import React, { useEffect, useRef, useState } from "react";
import { Dimensions, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, type } from "../theme";
import { Button } from "./ui";

type Target = { ref: React.RefObject<View | null> };
export type CoachStep = { target: Target; title: string; body: string };

type Rect = { x: number; y: number; width: number; height: number };

/**
 * Öğretici rehber (spotlight / coach marks).
 *
 * Her adımda hedef bileşenin ekran koordinatı ölçülür, etrafına çerçeve
 * çizilir ve altında "Anladım / İleri" balonu gösterilir. Ölçüm başarısız
 * olursa balon ekranın ortasında açılır; hiçbir adım kullanıcıyı kilitlemez.
 */
export default function CoachMarks({
  visible,
  steps,
  onDone,
}: {
  visible: boolean;
  steps: CoachStep[];
  onDone: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) {
      setIndex(0);
      setRect(null);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const step = steps[index];
    if (!step) return;

    const measure = () => {
      const node = step.target.ref.current;
      if (!node || typeof node.measureInWindow !== "function") {
        setRect(null);
        return;
      }
      node.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) setRect({ x, y, width, height });
        else setRect(null);
      });
    };

    measure();
    timer.current = setTimeout(measure, 350);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [visible, index, steps]);

  if (!visible || steps.length === 0) return null;

  const step = steps[index];
  const last = index === steps.length - 1;
  const win = Dimensions.get("window");
  const pad = 8;
  const spot = rect
    ? {
        left: Math.max(8, rect.x - pad),
        top: Math.max(8, rect.y - pad),
        width: Math.min(win.width - 16, rect.width + pad * 2),
        height: Math.max(44, rect.height + pad * 2),
      }
    : null;

  const bubbleTop = spot
    ? spot.top + spot.height + 12 + 180 > win.height
      ? Math.max(24, spot.top - 190)
      : spot.top + spot.height + 12
    : win.height / 2 - 90;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onDone}>
      <View style={styles.overlay}>
        {spot ? (
          <View
            pointerEvents="none"
            style={[
              styles.spot,
              { left: spot.left, top: spot.top, width: spot.width, height: spot.height },
            ]}
          />
        ) : null}

        <Pressable style={StyleSheet.absoluteFill} onPress={onDone} accessibilityLabel="Rehberi kapat" />

        <View style={[styles.bubble, { top: bubbleTop }]}>
          <Text style={styles.title}>{step.title}</Text>
          <Text style={styles.body}>{step.body}</Text>
          <View style={styles.foot}>
            <Text style={styles.stepText}>
              {index + 1} / {steps.length}
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {index > 0 ? (
                <Button label="Geri" variant="ghost" size="sm" onPress={() => setIndex(index - 1)} />
              ) : null}
              <Button
                label={last ? "Anladım" : "İleri"}
                size="sm"
                onPress={() => (last ? onDone() : setIndex(index + 1))}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(4,10,22,0.72)" },
  spot: {
    position: "absolute",
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.blue,
    backgroundColor: "transparent",
  },
  bubble: {
    position: "absolute",
    left: 16,
    right: 16,
    maxWidth: 360,
    alignSelf: "center",
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.3)",
    borderRadius: radius.md,
    padding: 16,
  },
  title: { fontFamily: fonts.display, fontSize: 15, color: colors.text, marginBottom: 4 },
  body: { ...type.small, color: colors.textSoft, marginBottom: 12 },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  stepText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.muted2 },
});
