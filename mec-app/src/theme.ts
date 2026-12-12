/**
 * Medipol MEC — Tasarım tokenları (editorial revizyon, 2026-12)
 *
 * Web'deki css/editorial.css ile aynı palet: gece lacivert #081226,
 * panel #0F1E3A, platin #E2E8F0, buz mavisi #38BDF8. Neon gölge ve
 * abartılı parlama yok; ince çerçeve, sakin yüzey.
 */
import { Platform } from "react-native";

export const colors = {
  bg: "#081226",
  bgSoft: "#0B1730",
  panel: "#0F1E3A",
  panel2: "#122344",
  panel3: "#16294D",
  line: "rgba(255,255,255,0.08)",
  lineStrong: "rgba(255,255,255,0.16)",
  text: "#FFFFFF",
  textSoft: "#E2E8F0",
  muted: "#94A3B8",
  muted2: "#6B7C93",
  blue: "#38BDF8",
  blueBright: "#5AC9FB",
  blueSoft: "#7DD3FC",
  ice: "#BAE6FD",
  royal: "#0EA5E9",
  royalDeep: "#075985",
  green: "#46E0A8",
  danger: "#FF6B81",
  white: "#FFFFFF",
} as const;

export const gradients = {
  hero: ["#0F1E3A", "#0A1730", "#081226"] as const,
  card: ["rgba(255,255,255,0.04)", "rgba(255,255,255,0.01)"] as const,
  blue: ["#38BDF8", "#0EA5E9"] as const,
  private: ["#0F1E3A", "#081226"] as const,
} as const;

export const radius = { sm: 10, md: 14, lg: 18, xl: 22, pill: 999 } as const;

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
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
  },
  android: { elevation: 6 },
  default: {},
});
