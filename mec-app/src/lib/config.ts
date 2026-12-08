/**
 * API adresi.
 * - EXPO_PUBLIC_API_URL verilmişse onu kullanır (üretim).
 * - Varsayılan: https://medipolmec.com.tr
 * - DNS geçişi sırasında ana adres çözülemezse yedek adresler sırayla denenir.
 */
const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();

/** Üretim API'si. Yerel geliştirme için EXPO_PUBLIC_API_URL ile ezilebilir. */
export const API_BASE =
  fromEnv && fromEnv.length > 0
    ? fromEnv.replace(/\/$/, "")
    : "https://medipolmec.com.tr";

/**
 * Ana adres yanıt vermezse denenecek yedekler.
 * cPanel geçici alan adı, DNS yayılmadan önce siteyi erişilebilir tutar.
 * Alan adı DNS'i oturduğunda ilk adres çalışır ve yedekler hiç kullanılmaz.
 */
export const API_FALLBACKS: string[] = fromEnv && fromEnv.length > 0
  ? []
  : [
      "http://courageous-ivory-jaguar.45-151-249-208.cpanel.site",
      "http://45.151.249.208",
    ];

/** API erişilemezse uygulama çevrimdışı moda düşer. */
export const API_TIMEOUT_MS = 8000;
