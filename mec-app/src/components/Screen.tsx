import React from "react";
import {
  Image,
  Pressable,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, space, type } from "../theme";
import { Icon } from "./ui";
import { LOGO } from "../data";

export function Backdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={["#08182F", "#050B16", "#04070F"]}
        locations={[0, 0.42, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.glowA} />
      <View style={styles.glowB} />
    </View>
  );
}

export function AppHeader({
  onBack,
  title,
  right,
  compact,
}: {
  onBack?: () => void;
  title?: string;
  right?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <View style={[styles.header, compact && { height: 58 }]}>
      {onBack ? (
        <View style={styles.headerRow}>
          <Pressable
            onPress={onBack}
            hitSlop={12}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Geri"
          >
            <View style={{ transform: [{ rotate: "180deg" }] }}>
              <Icon name="chevron" size={20} color={colors.text} />
            </View>
          </Pressable>
          <Text numberOfLines={1} style={[type.h4, { flex: 1 }]}>
            {title ?? ""}
          </Text>
          <View style={{ minWidth: 38, alignItems: "flex-end" }}>{right}</View>
        </View>
      ) : (
        <View style={styles.headerRow}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" accessibilityLabel="Medipol MEC" />
          <View style={{ flex: 1 }} />
          {right}
        </View>
      )}
    </View>
  );
}

export function Screen({
  children,
  onBack,
  title,
  right,
  scroll = true,
  contentStyle,
  scrollProps,
  header = true,
  edges = ["top"],
}: {
  children: React.ReactNode;
  onBack?: () => void;
  title?: string;
  right?: React.ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: ScrollViewProps;
  header?: boolean;
  edges?: ("top" | "bottom" | "left" | "right")[];
}) {
  const body = scroll ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.scrollContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      {...scrollProps}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
  );

  return (
    <View style={styles.root}>
      <Backdrop />
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        {header ? <AppHeader onBack={onBack} title={title} right={right} /> : null}
        {body}
      </SafeAreaView>
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  badge,
}: {
  icon: string;
  onPress?: () => void;
  label: string;
  badge?: number;
}) {
  return (
    <Pressable onPress={onPress} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel={label} hitSlop={8}>
      <Icon name={icon} size={18} color={colors.textSoft} />
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? "9+" : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { paddingHorizontal: space.md, paddingBottom: 48 },
  header: { height: 64, justifyContent: "center" },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: space.md,
    height: "100%",
  },
  logo: { width: 108, height: 58 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.03)",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 3,
    right: 2,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: colors.white, fontSize: 9, fontFamily: "Inter_700" },
  glowA: {
    position: "absolute",
    top: -140,
    right: -110,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(47,107,255,0.16)",
  },
  glowB: {
    position: "absolute",
    top: 320,
    left: -160,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(18,60,140,0.18)",
  },
});
