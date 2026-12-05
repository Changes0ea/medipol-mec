import { Platform } from "react-native";

/**
 * API adresi.
 * - EXPO_PUBLIC_API_URL verilmişse onu kullanır (üretim).
 * - Android emülatöründe localhost = 10.0.2.2.
 * - Fiziksel cihazda LAN IP gerekir; .env ile verilir.
 */
const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();

export const API_BASE =
  fromEnv && fromEnv.length > 0
    ? fromEnv.replace(/\/$/, "")
    : Platform.OS === "android"
    ? "http://10.0.2.2:4000"
    : "http://localhost:4000";

/** API erişilemezse uygulama çevrimdışı moda düşer. */
export const API_TIMEOUT_MS = 8000;
