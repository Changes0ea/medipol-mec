# Medipol MEC — Mobil Uygulama

Expo SDK 58 · React Native 0.88 · TypeScript · iOS + Android

## Hızlı başlangıç

```bash
npm install
npx expo start
```

Telefonda **Expo Go** → QR kodunu okut. Uygulama anında açılır.

Tarayıcı: `npx expo start --web`

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm start` | Geliştirme sunucusu |
| `npm run ios` | iOS simülatörü (yalnızca macOS) |
| `npm run android` | Android emülatörü |
| `npm run web` | Web önizleme |
| `npx tsc --noEmit` | Tip kontrolü |
| `npx expo export --platform web` | Statik web çıktısı |

## iOS IPA

```bash
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform ios --profile preview
```

Apple Developer Program üyeliği gerekir. `eas.json` içindeki App Store Connect kimliklerini
doldur. Alternatif: `production` profili + TestFlight.

## Yapı

```
src/
├── theme.ts              # palet, tipografi, ölçek (web tokenlarıyla aynı)
├── data.ts               # etkinlikler, yazılar, oyunlar, Private içerikleri
├── context/AppContext.tsx# kullanıcı, başvuru, bilet, skor, kayıtlı yazılar
├── lib/format.ts         # tarih, geri sayım, doğrulama
├── lib/storage.ts        # AsyncStorage yardımcıları
├── navigation/types.ts   # rota tipleri
├── components/ui.tsx     # Button, Pill, Card, Field, Icon, Progress, PseudoQR
├── components/Screen.tsx # arka plan, header, scroll sarmalayıcı
└── screens/              # 15 ekran
```

## Açılış animasyonu

`assets/splash/launch.mp4` (1080×1920, 3.6 sn, sessiz H.264) uygulama açılırken
tam ekran oynatılır (`src/components/LaunchSplash.tsx`, `expo-video`).

- Yerel splash, videonun **ilk karesi çizilene kadar** ekranda kalır (`expo-splash-screen`);
  böylece beyaz/siyah parlama olmaz.
- Video sessiz, tek seferlik, `cover` yerleşimle oynar; dokununca atlanır.
- Bitince 420 ms fade ile uygulamaya geçer.
- Video oynatılamazsa 9 sn, genel güvenlik ağı 12 sn sonra devam eder.
- `app.json` → `expo-splash-screen` eklentisi `#04070F` zemin + logo kullanır;
  `expo-video` arka plan oynatma/PiP kapalıdır.

Videoyu değiştirmek için aynı yola yeni bir MP4 koyup sürümü artırın; kod değişmez.

## Tasarım

- Palet: `#04070F` zemin, `#2F6BFF` ana aksiyon, `#7FB4FF` ikincil, `#46E0A8` onay
- Font: Sora (display), Inter (gövde) — `assets/fonts/` içinde yerel
- Logo: `assets/logo-full.png` — orijinal, kırpılmamış
- Koyu tema sabit (`userInterfaceStyle: dark`)

## Veri kalıcılığı

`AsyncStorage` anahtarları:

- `mec.user.v1`, `mec.applications.v1`, `mec.private.v1`
- `mec.saved.v1`, `mec.scores.v1`

Üretimde `src/data.ts` yerine `/api/v1` uç noktaları kullanılacak; ekranlar aynı kalır.
