import AsyncStorage from "@react-native-async-storage/async-storage";

export async function loadJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function saveJSON(key: string, value: unknown) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Depolama kapalıysa sessizce geç: prototip oturum belleğiyle devam eder.
  }
}

export const KEYS = {
  user: "mec.user.v1",
  applications: "mec.applications.v1",
  privateApplication: "mec.private.v1",
  savedPosts: "mec.saved.v1",
  scores: "mec.scores.v1",
  onboarding: "mec.onboarding.v1",
} as const;
