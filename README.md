# Medipol MEC — Dijital Ekosistem

İstanbul Medipol Üniversitesi **Management & Economics Club (MEC)** için marka kimliğine sadık
şekilde hazırlanmış web sitesi prototipi ve **çalışan React Native (Expo) mobil uygulaması**.

| Klasör | İçerik |
| --- | --- |
| `medipolmec.com/` | Tanıtım sitesi: ana sayfa, etkinlikler, blog, MEC Private (HTML/CSS/JS) |
| `mec-app/` | iOS + Android mobil uygulama (Expo SDK 58, TypeScript) |
| `medipolmec.com/docs/` | Marka araştırması ve mobil mimari / veritabanı şeması |

---

## 1. Mobil uygulama (`mec-app/`)

### Ekranlar

| Sekme | İçerik |
| --- | --- |
| **Akış** | Hero, canlı geri sayım, hikâye halkaları, C-LEVEL vitrini, Private bandı, öne çıkan yazı, partner şeridi |
| **Reels** | Dikey tam ekran akış, sayfalama, beğeni, kaydet, paylaş, yazıya/etkinliğe geçiş |
| **Etkinlikler** | Yaklaşan/tümü/kategori/geçmiş filtreleri, arama, geri sayım, kontenjan çubuğu |
| **Oyunlar** | 10 oyun kataloğu + **3 oynanabilir çevrimdışı oyun** (Pitch Match, 404 Refleks, Founder Quiz) |
| **Profil** | Giriş/kayıt, roller, dijital biletler, Private durumu, ayarlar |

Ekranlar: Etkinlik detayı, başvuru formu (doğrulamalı), QR dijital bilet, yazı detayı,
kaydedilenler, MEC Private tanıtımı ve başvuru formu, oyun oynama ekranı.

### Roller

`MEMBER` (standart üye) · `VIP` (MEC Private) · `BOARD` (yönetim) — Private etkinlikler
VIP olmayan kullanıcıya kilitli görünür ve erken erişim akışına yönlendirilir.

### Veri ve durum

- `src/data.ts` — 7 etkinlik, 6 yazı, 10 oyun, Private ayrıcalıkları (web ile aynı içerik)
- `src/context/AppContext.tsx` — kullanıcı, başvurular, biletler, Private başvurusu, kayıtlı
  yazılar ve oyun skorları; `AsyncStorage` ile kalıcı
- Prototipte sunucu yok: formlar cihazda saklanır, bilet kodu ve QR cihazda üretilir
- `src/theme.ts` — web'deki `:root` tokenlarının birebir React Native karşılığı
  (`#04070F`, `#2F6BFF`, `#7FB4FF`, `#46E0A8`; Sora + Inter)

### Çalıştırma

```bash
cd mec-app
npm install
npx expo start
```

Telefonda **Expo Go** uygulamasını açıp terminaldeki QR kodu okut — uygulama anında açılır
(mağaza hesabı, IPA veya Mac gerekmez).

Tarayıcıda denemek için:

```bash
npx expo start --web
```

### Doğrulama

```bash
npx tsc --noEmit          # tip kontrolü (hatasız)
npx expo export --platform web
```

---

## 2. iOS IPA ve mağaza dağıtımı

Projede `eas.json` hazır: `development`, `preview`, `production` ve `simulator` profilleri.
IPA üretmek için **Apple Developer Program üyeliği (yıllık 99 USD)** ve bir macOS/CI ortamı
gerekir; EAS bunu bulutta yapar, Mac'e ihtiyaç duymaz.

```bash
cd mec-app
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform ios --profile preview      # internal dağıtım IPA
npx eas-cli submit --platform ios --profile production  # App Store Connect
```

- `preview` profili **ad-hoc / internal** IPA üretir; cihaz UDID'leri EAS'a kaydedilmelidir.
- `production` profili App Store Connect'e yüklenir, TestFlight ile telefona kurulur.
- `eas.json` içindeki `REPLACE_WITH_APP_STORE_CONNECT_APP_ID` ve `REPLACE_WITH_APPLE_TEAM_ID`
  alanları Apple hesabından doldurulur.
- Android için: `npx eas-cli build --platform android --profile preview` → APK.

**Mac olmadan iPhone'a kurmanın en hızlı yolu** mağaza hesabı gerektirmeyen **Expo Go**'dur:
`npx expo start` → QR → telefonda çalışır. IPA yalnızca Apple hesabı ve imzalama sertifikası
ile üretilebilir.

---

## 3. Web prototipi (`medipolmec.com/`)

`index.html` dosyasını açmak yeterlidir. Sayfalar: ana sayfa, etkinlikler, blog, MEC Private.
Formlar `localStorage`'a yazar; `?etkinlik=` ve `?yazi=` parametreleriyle modal açılır.

Yerel sunucu:

```bash
python -m http.server 8080 --directory medipolmec.com
```

Detaylar: [`medipolmec.com/README.md`](medipolmec.com/README.md)

---

## 4. Marka

- **Palet:** gece lacivert `#04070F`, kraliyet `#123C8C`, elektrik `#2F6BFF`,
  gökyüzü `#7FB4FF`, buz `#CFE1FF`; onay rengi `#46E0A8`
- **Tipografi:** Sora (başlık) + Inter (gövde)
- **Logo:** `medipolmec.com/assets/logo-full.png` — orijinal logo, kırpılmadan, tam kanvas
  (1080×577); uygulamada `mec-app/assets/logo-full.png` olarak aynı dosya kullanılır
- **Uygulama ikonu:** aynı logo, kırpılmadan koyu mavi gradyan tuval içinde
- **Sıcak renk kullanılmaz** (altın/turuncu yok); premium his cam panel + ince mavi çizgi +
  kontrollü ışıma ile kurulur

Marka analizi: [`medipolmec.com/docs/01-marka-ve-arastirma.md`](medipolmec.com/docs/01-marka-ve-arastirma.md)
Mobil mimari: [`medipolmec.com/docs/02-mobil-uygulama-mimarisi.md`](medipolmec.com/docs/02-mobil-uygulama-mimarisi.md)

---

## 5. Prototip sınırları

- Sunucu, kimlik doğrulama servisi ve ödeme akışı yok; tüm veri cihazda.
- Sosyal medya senkronu, push bildirim ve QR check-in yalnızca mimari dokümanında tanımlı.
- 10 oyundan 3'ü oynanabilir; kalan 7'si "yakında" durumunda.
- C-LEVEL'27 tarihi ve kontenjanı "yakında" olarak modellendi; doğrulanmamış bilgi üretilmedi.
