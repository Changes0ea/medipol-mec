# iPhone'a kurulum — Windows + Sideloadly (Mac gerekmez)

Uygulama GitHub'ın ücretsiz macOS sunucusunda **imzasız** olarak derlendi; sen dosyayı
Windows'ta **Sideloadly** ile kendi Apple ID'nle imzalayıp telefona yüklersin.
Apple Developer Program üyeliği gerekmez.

> **Hazır IPA:** [v1.0.0-ipa sürümü](https://github.com/Changes0ea/medipol-mec/releases/tag/v1.0.0-ipa)
> — `MedipolMEC-unsigned.ipa` · 10,3 MB · SHA-256 `3e474bb3…cef251a`

---

## A) IPA'yı indir

1. https://github.com/Changes0ea/medipol-mec/releases/tag/v1.0.0-ipa adresini aç
   (depo private olduğu için GitHub oturumun açık olmalı).
2. **Assets** altından `MedipolMEC-unsigned.ipa` dosyasını indir.
3. İsteğe bağlı doğrulama (PowerShell):

   ```powershell
   Get-FileHash .\MedipolMEC-unsigned.ipa -Algorithm SHA256
   # 3E474BB3849F073E2A1ED9BB4B3A4D8D6A505ADF36406E792BBD71427CEF251A
   ```

IPA'yı yeniden üretmek istersen: **Actions → iOS IPA → Run workflow**.
Derleme ~15–25 dakika sürer, sonunda `MedipolMEC-ipa` artifact'ı çıkar.

---

## B) Windows hazırlığı (tek seferlik)

1. **iTunes** — Apple'ın kendi sitesinden kur (Microsoft Store sürümü **olmaz**):
   https://www.apple.com/itunes/download/win64
   Sideloadly, iPhone'u tanımak için iTunes sürücülerini kullanır.
2. **Sideloadly** — https://sideloadly.io adresinden indir ve kur.
3. iPhone'u **kablo ile** bağla → telefonda **“Bu bilgisayara güven”** → Güven.

---

## C) Yükleme

1. Sideloadly'yi aç, `MedipolMEC-unsigned.ipa` dosyasını pencereye sürükle.
2. **Apple ID** alanına kendi Apple ID e-postanı yaz.
   Şifre yalnızca Sideloadly ↔ Apple arasında gider; bu depoya veya bana hiçbir zaman gelmez.
3. **Start** → Apple ID şifreni gir → iki adımlı doğrulama kodunu gir.
4. İşlem bitince telefonda:
   - **Ayarlar → Genel → VPN ve Cihaz Yönetimi → (Apple ID'n) → Güven**
   - **Ayarlar → Gizlilik ve Güvenlik → Geliştirici Modu → Aç** (telefon yeniden başlar)
5. Ana ekranda **MEC** ikonuna dokun.

---

## D) Bilmen gerekenler

| Konu | Detay |
| --- | --- |
| **7 gün kuralı** | Ücretsiz Apple ID ile imzalanan uygulama 7 gün sonra açılmaz. Aynı IPA'yı Sideloadly ile tekrar **Start** yap — 1 dakika, veriler silinmez. **Automatic refresh** ile otomatikleştirilebilir. |
| **Uygulama sınırı** | Ücretsiz hesapta aynı anda en fazla **3** kendi yüklediğin uygulama. |
| **Apple Developer (99 $/yıl)** | Aynı IPA 1 yıl çalışır. |
| **Bundle ID** | `com.medipolmec.app`. Sideloadly çakışma görürse değiştirir, sorun değil. |
| **Mimari** | arm64, minimum iOS 16.4 (Expo SDK 57 varsayılanı). |
| **İnternet** | Kurulum ve ilk açılış için gerekir; sonrasında oyunlar ve bilet çevrimdışı çalışır. |
| **Veriler** | Tüm başvuru/bilet/skor verisi cihazda (`AsyncStorage`) tutulur, sunucuya gitmez. |

---

## E) Uygulama içeriği (IPA'da ne var)

| Sekme | Özellik |
| --- | --- |
| **Akış** | Hero, canlı geri sayım, hikâye halkaları, C-LEVEL vitrini, Private bandı, blog |
| **Reels** | Dikey tam ekran akış, geçişler, beğeni/kaydet |
| **Etkinlikler** | Filtre + arama + geri sayım, detay, doğrulamalı başvuru, QR dijital bilet |
| **Oyunlar** | 10 oyun kataloğu; **3 oynanabilir**: Pitch Match (hafıza), 404 Refleks, Founder Quiz |
| **Profil** | Giriş, roller (Üye/VIP/Yönetim), biletlerim, Private başvurusu, ayarlar |

---

## F) Derleme hata verirse

Actions'ta kırmızı adımı aç, hata satırlarını kopyala ve gönder. Bilinen başlıklar:

- **`Swift tools version 6.2.0 but installed 6.1.0`** → Xcode 26 imajı gerekli.
- **`sending ... risks causing data races`** → `expo-modules-jsi` paketinin
  `-enable-library-evolution` bayrağı sorunlu; `mec-app/scripts/ci-patch-swift-package.js`
  bunu kapatıyor (workflow içinde otomatik çalışır).
- **`The job was not acquired by Runner`** → GitHub macOS kapasitesi dolu;
  `gh run rerun <id>` ile tekrar dene.
- **Artifact boş** → paketleme adımı `.app` bulamamış; log'daki `build/Products` listesine bak.

---

## G) IPA'sız, anında denemek

```powershell
cd C:\Users\Xaser\Documents\Medipolmec\mec-app
npx expo start
```

Telefonda **Expo Go** → QR kodunu okut. Aynı arayüz, 7 gün sınırı yok, mağaza hesabı yok.
