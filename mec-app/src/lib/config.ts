/**
 * API adresi.
 * - EXPO_PUBLIC_API_URL verilmişse onu kullanır (üretim).
 * - Android emülatöründe localhost = 10.0.2.2.
 * - Fiziksel cihazda LAN IP gerekir; .env ile verilir.
 */
const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();

/** Üretim API'si. Yerel geliştirme için EXPO_PUBLIC_API_URL ile ezilebilir. */
export const API_BASE =
  fromEnv && fromEnv.length > 0
    ? fromEnv.replace(/\/$/, "")
    : "https://medipolmec.com.tr";

/** API erişilemezse uygulama çevrimdışı moda düşer. */
export const API_TIMEOUT_MS = 8000;
