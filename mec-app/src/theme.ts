/**
 * Medipol MEC — Tasarım tokenları
 * Web prototipindeki (css/style.css) palet ve tipografi ölçeğinin
 * React Native karşılığı. Tek kaynak: buradaki değerler.
 */
import { Platform } from "react-native";

export const colors = {
  bg: "#04070F",
  bgSoft: "#060B17",
  panel: "#081120",
  panel2: "#0B1729",
  panel3: "#0E1E36",
  line: "rgba(137,169,224,0.14)",
  lineStrong: "rgba(137,169,224,0.28)",
  text: "#EDF3FF",
  textSoft: "#C7D5EA",
  muted: "#93A4C2",
  muted2: "#6F81A0",
  blue: "#2F6BFF",
  blueBright: "#4F86FF",
  blueSoft: "#7FB4FF",
  ice: "#CFE1FF",
  royal: "#123C8C",
  royalDeep: "#0B2457",
  green: "#46E0A8",
  danger: "#FF6B81",
  white: "#FFFFFF",
} as const;

export const gradients = {
  hero: ["#0B1E3C", "#060C18", "#04070F"] as const,
  card: ["rgba(255,255,255,0.055)", "rgba(255,255,255,0.012)"] as const,
  blue: ["#3B7BFF", "#1E4FD8"] as const,
  private: ["#0A1830", "#04070F"] as const,
} as const;

export const radius = { sm: 12, md: 18, lg: 26, xl: 34, pill: 999 } as const;

export const space = { xs: 6, sm: 10, md: 16, lg: 22, xl: 32, xxl: 44 } as const;

export const fonts = {
  display: "Sora_600",
  displayRegular: "Sora_400",
  displayBold: "Sora_700",
  body: "Inter_400",
  bodyMedium: "Inter_500",
  bodySemi: "Inter_600",
  bodyBold: "Inter_700",
} as const;

export const type = {
  h1: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -1.2, color: colors.text },
  h2: { fontFamily: fonts.display, fontSize: 26, lineHeight: 31, letterSpacing: -0.8, color: colors.text },
  h3: { fontFamily: fonts.display, fontSize: 20, lineHeight: 25, letterSpacing: -0.5, color: colors.text },
  h4: { fontFamily: fonts.display, fontSize: 16, lineHeight: 21, letterSpacing: -0.3, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: colors.textSoft },
  small: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.muted },
  tiny: { fontFamily: fonts.bodyMedium, fontSize: 10, lineHeight: 14, color: colors.muted2 },
  eyebrow: {
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: "uppercase" as const,
    color: colors.blueSoft,
  },
  label: { fontFamily: fonts.bodySemi, fontSize: 12, lineHeight: 16, color: colors.textSoft },
  button: { fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
};

export const shadow = Platform.select({
  ios: {
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 14 },
  },
  android: { elevation: 8 },
  default: {},
});
