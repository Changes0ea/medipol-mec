import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { colors, fonts, radius, space, type } from "../theme";

/* ---------------------------------------------------------------- Icons */

const PATHS: Record<string, { d: string; fill?: boolean }[]> = {
  arrow: [{ d: "M4 12h15M13 6l6 6-6 6" }],
  calendar: [{ d: "M3 5h18v16H3zM16 3v4M8 3v4M3 11h18" }],
  pin: [{ d: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" }, { d: "M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" }],
  clock: [{ d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2" }],
  users: [
    { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" },
    { d: "M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM22 21v-2a4 4 0 0 0-3-3.87" },
  ],
  check: [{ d: "m20 6-11 11-5-5" }],
  lock: [{ d: "M3 11h18v11H3zM7 11V7a5 5 0 0 1 10 0v4" }],
  spark: [{ d: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" }],
  play: [{ d: "M8 5.5v13l11-6.5-11-6.5Z" }],
  search: [{ d: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-3.5-3.5" }],
  close: [{ d: "M6 6l12 12M18 6 6 18" }],
  chevron: [{ d: "m9 18 6-6-6-6" }],
  ticket: [{ d: "M3 9a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4V9Z" }, { d: "M14 7v10" }],
  gamepad: [{ d: "M7 8h10a5 5 0 0 1 4.6 6.9l-1 2.6a2.8 2.8 0 0 1-4.7 1L14 16h-4l-1.9 2.5a2.8 2.8 0 0 1-4.7-1l-1-2.6A5 5 0 0 1 7 8Z" }, { d: "M8.5 11v3M7 12.5h3M16 11.5h.01M18 13.5h.01" }],
  globe: [{ d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z" }],
  wifiOff: [{ d: "M3 8.5a16 16 0 0 1 18 0M6.5 12.5a10 10 0 0 1 11 0M9.5 16.5a4.5 4.5 0 0 1 5 0M12 20h.01M3 3l18 18" }],
  bolt: [{ d: "M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z" }],
  mail: [{ d: "M3 5h18v14H3zM4 7l8 6 8-6" }],
  copy: [{ d: "M9 9h11v11H9zM4 15V4h11" }],
  share: [{ d: "M12 16V3M7 8l5-5 5 5M5 14v6h14v-6" }],
  logout: [{ d: "M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" }],
  download: [{ d: "M12 3v12M7 10l5 5 5-5M4 21h16" }],
  user: [{ d: "M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2" }, { d: "M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" }],
  home: [{ d: "M3 10.5 12 3l9 7.5V21H3V10.5Z" }, { d: "M9 21v-7h6v7" }],
  layers: [{ d: "m12 3 9 5-9 5-9-5 9-5Z" }, { d: "m3 13 9 5 9-5" }],
  trophy: [{ d: "M8 4h8v5a4 4 0 0 1-8 0V4Z" }, { d: "M8 6H5v2a3 3 0 0 0 3 3M16 6h3v2a3 3 0 0 1-3 3M12 13v5M9 21h6" }],
  shield: [{ d: "M12 3 4.5 6v5.5c0 4.6 3.2 7.7 7.5 9.5 4.3-1.8 7.5-4.9 7.5-9.5V6L12 3Z" }, { d: "m9 12 2 2 4-4" }],
  refresh: [{ d: "M20 12a8 8 0 1 1-2.3-5.6M20 3v4h-4" }],
};

export function Icon({
  name,
  size = 20,
  color = colors.blueSoft,
  strokeWidth = 1.7,
  style,
}: {
  name: keyof typeof PATHS | string;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const parts = PATHS[name] ?? PATHS.spark;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
      {parts.map((p, i) => (
        <Path
          key={i}
          d={p.d}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
    </Svg>
  );
}

/* --------------------------------------------------------------- Button */

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "ghost" | "light" | "danger";
  size?: "md" | "sm";
  block?: boolean;
  icon?: string;
  iconRight?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  block,
  icon,
  iconRight = true,
  loading,
  disabled,
  style,
}: ButtonProps) {
  const isPrimary = variant === "primary";
  const isLight = variant === "light";
  const fg = isPrimary ? colors.white : isLight ? colors.bg : variant === "danger" ? colors.danger : colors.text;
  const content = (
    <>
      {loading ? <ActivityIndicator color={fg} size="small" /> : null}
      {icon && !iconRight && !loading ? <Icon name={icon} size={16} color={fg} /> : null}
      <Text
        style={[
          type.button,
          { color: fg, fontSize: size === "sm" ? 13 : 14 },
          disabled && { opacity: 0.6 },
        ]}
      >
        {label}
      </Text>
      {icon && iconRight && !loading ? <Icon name={icon} size={16} color={fg} /> : null}
    </>
  );

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        size === "sm" && styles.buttonSm,
        block && { alignSelf: "stretch" },
        isPrimary && styles.buttonPrimary,
        variant === "ghost" && styles.buttonGhost,
        isLight && { backgroundColor: colors.ice },
        variant === "danger" && styles.buttonDanger,
        pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
        style,
      ]}
    >
      {isPrimary ? (
        <LinearGradient
          colors={["#3B7BFF", "#1E4FD8"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {content}
    </Pressable>
  );
}

/* ----------------------------------------------------------------- Pill */

export function Pill({
  label,
  tone = "default",
  icon,
  style,
}: {
  label: string;
  tone?: "default" | "blue" | "green" | "private";
  icon?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const toneStyle =
    tone === "blue"
      ? { borderColor: "rgba(127,180,255,0.35)", backgroundColor: "rgba(47,107,255,0.14)" }
      : tone === "green"
      ? { borderColor: "rgba(70,224,168,0.32)", backgroundColor: "rgba(70,224,168,0.1)" }
      : tone === "private"
      ? { borderColor: "rgba(127,180,255,0.4)", backgroundColor: "rgba(18,60,140,0.35)" }
      : { borderColor: colors.line, backgroundColor: "rgba(255,255,255,0.03)" };
  const fg = tone === "green" ? colors.green : tone === "blue" || tone === "private" ? colors.blueSoft : colors.muted;
  return (
    <View style={[styles.pill, toneStyle, style]}>
      {icon ? <Icon name={icon} size={11} color={fg} strokeWidth={2} /> : null}
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </View>
  );
}

/* ----------------------------------------------------------------- Card */

export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  return <View style={[styles.card, padded && { padding: space.md }, style]}>{children}</View>;
}

/* ----------------------------------------------------------- SectionHead */

export function SectionHead({
  eyebrow,
  title,
  action,
  onAction,
  style,
}: {
  eyebrow?: string;
  title: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionHead, style]}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={type.eyebrow}>{eyebrow}</Text> : null}
        <Text style={[type.h2, { marginTop: 6 }]}>{title}</Text>
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <Text style={styles.sectionAction}>{action} →</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------------------------------------------------------------- Field */

export function Field({
  label,
  error,
  hint,
  required,
  multiline,
  style,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  multiline?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.fieldLabel}>
        {label} {required ? <Text style={{ color: colors.blueSoft }}>*</Text> : null}
      </Text>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor={colors.muted2}
        style={[
          styles.input,
          multiline && { minHeight: 108, textAlignVertical: "top", paddingTop: 12 },
          !!error && { borderColor: "rgba(255,107,129,0.6)" },
        ]}
        accessibilityLabel={label}
      />
      {error ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : hint ? (
        <Text style={styles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------ Progress */

export function Progress({ value, tone = "blue" }: { value: number; tone?: "blue" | "green" | "danger" }) {
  const clamped = Math.max(0, Math.min(100, value));
  const bg = tone === "green" ? colors.green : tone === "danger" ? colors.danger : colors.blue;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${clamped}%` as `${number}%`, backgroundColor: bg }]} />
    </View>
  );
}

/* ------------------------------------------------------------ Bar / QR */

export function PseudoQR({ code, size = 168 }: { code: string; size?: number }) {
  const cells = 21;
  const cell = size / cells;
  const hash = Array.from(code).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 2147483647, 7);
  const bits: boolean[] = [];
  let seed = hash || 1;
  for (let i = 0; i < cells * cells; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    bits.push((seed >> 8) % 100 > 52);
  }
  const finder = (r: number, c: number) => {
    const inBox = (r0: number, c0: number) =>
      r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7 &&
      (r === r0 || r === r0 + 6 || c === c0 || c === c0 + 6 ||
        (r >= r0 + 2 && r <= r0 + 4 && c >= c0 + 2 && c <= c0 + 4));
    return inBox(0, 0) || inBox(0, cells - 7) || inBox(cells - 7, 0);
  };
  const squares = [];
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isFinder = finder(r, c);
      const on = isFinder || bits[r * cells + c];
      if (!on) continue;
      squares.push(
        <Rect key={`${r}-${c}`} x={c * cell} y={r * cell} width={cell} height={cell} fill={colors.bg} rx={cell * 0.18} />
      );
    }
  }
  return (
    <View style={{ padding: 12, borderRadius: 14, backgroundColor: colors.white }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect x={0} y={0} width={size} height={size} fill={colors.white} />
        {squares}
      </Svg>
    </View>
  );
}

/* -------------------------------------------------------------- Header */

export function EmptyState({ title, message, icon = "spark" }: { title: string; message: string; icon?: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={22} color={colors.blueSoft} />
      </View>
      <Text style={[type.h4, { marginTop: 12 }]}>{title}</Text>
      <Text style={[type.small, { textAlign: "center", marginTop: 6 }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    overflow: "hidden",
    alignSelf: "flex-start",
  },
  buttonSm: { minHeight: 36, paddingHorizontal: 14, gap: 6 },
  buttonPrimary: { backgroundColor: colors.blue },
  buttonGhost: {
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  buttonDanger: {
    backgroundColor: "rgba(255,107,129,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,107,129,0.35)",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  pillText: { fontFamily: fonts.bodySemi, fontSize: 10, letterSpacing: 0.4 },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.028)",
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: space.md,
  },
  sectionAction: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.blueSoft },
  field: { gap: 7 },
  fieldLabel: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.textSoft },
  input: {
    minHeight: 48,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.55)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  fieldError: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.danger, lineHeight: 15 },
  fieldHint: { fontFamily: fonts.body, fontSize: 11, color: colors.muted2, lineHeight: 15 },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 3 },
  empty: { alignItems: "center", paddingVertical: 40, paddingHorizontal: 24 },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.25)",
  },
});
