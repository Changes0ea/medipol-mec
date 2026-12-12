import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "mec.device.id.v1";

function randomId(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < 24; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return "mec-" + out;
}

let cached: string | null = null;

/**
 * Giriş yapmadan da haftalık oyun sıralamasına katılabilmek için kalıcı
 * cihaz kimliği. Kişisel veri içermez; yalnızca skor eşlemesinde kullanılır.
 */
export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  try {
    const existing = await AsyncStorage.getItem(KEY);
    if (existing && existing.length >= 8) {
      cached = existing;
      return existing;
    }
    const fresh = randomId();
    await AsyncStorage.setItem(KEY, fresh);
    cached = fresh;
    return fresh;
  } catch {
    if (!cached) cached = randomId();
    return cached;
  }
}
