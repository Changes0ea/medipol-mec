# iPhone'a kurulum — Windows + Sideloadly (Mac gerekmez)

Uygulama GitHub Actions'ın ücretsiz macOS sunucusunda **imzasız** olarak derlenir; sen dosyayı
Windows'ta **Sideloadly** ile kendi Apple ID'nle imzalayıp telefona yüklersin.
Apple Developer Program üyeliği gerekmez.

> **Güncel sürüm: 1.3.2 (build 6)**
> GitHub → **Releases → v1.3.2** → `MedipolMEC-unsigned.ipa`
> Yanındaki `sha256.txt` ile bütünlüğü doğrulayabilirsin.

---

## A) IPA'yı indir

1. Deponun **Releases** sayfasını aç (GitHub oturumu açık olmalı):
   `https://github.com/Changes0ea/medipol-mec/releases/tag/v1.3.2`
2. **Assets** altından `MedipolMEC-unsigned.ipa` dosyasını indir.
3. İndirdikten sonra doğrula (PowerShell):

   ```powershell
   Get-FileHash .\MedipolMEC-unsigned.ipa -Algorithm SHA256
   # Releases'teki sha256.txt ile aynı olmalı
   ```

4. Alternatif: **Actions → iOS IPA → son başarılı run → Artifacts → MedipolMEC-ipa**
   (artifact'ler 30 gün sonra silinir; Release kalıcıdır).

---

## B) Windows hazırlığı (tek seferlik)

1. **iTunes** — Apple'ın kendi sitesinden kur (Microsoft Store sürümü **olmaz**):
   https://www.apple.com/itunes/download/win64
   Sideloadly, iPhone'u tanımak için iTunes sürücülerini kullanır.
2. **Sideloadly** — https://sideloadly.io adresinden indir ve kur.
3. iPhone'u **kablo ile** bağla → telefonda **"Bu bilgisayara güven"** → Güven.

---

## C) Yükleme

1. Sideloadly'yi aç, `MedipolMEC-unsigned.ipa` dosyasını pencereye sürükle.
2. **Apple ID** alanına kendi Apple ID e-postanı yaz.
   Şifre yalnızca Sideloadly ↔ Apple arasında gider; bu depoya gelmez.
3. **Start** → Apple ID şifreni gir → iki adımlı doğrulama kodunu gir.
4. İşlem bitince telefonda:
   - **Ayarlar → Genel → VPN ve Cihaz Yönetimi → (Apple ID'n) → Güven**
   - **Ayarlar → Gizlilik ve Güvenlik → Geliştirici Modu → Aç** (telefon yeniden başlar)
5. Ana ekranda **MEC** ikonuna dokun.

---

## D) Bilmen gerekenler

| Konu | Detay |
| --- | --- |
| **7 gün kuralı** | Ücretsiz Apple ID ile imzalanan uygulama 7 gün sonra açılmaz. Aynı IPA'yı Sideloadly ile tekrar **Start** yap — 1 dakika, veriler silinmez. |
| **Uygulama sınırı** | Ücretsiz hesapta aynı anda en fazla **3** kendi yüklediğin uygulama. |
| **Apple Developer (99 $/yıl)** | Aynı IPA 1 yıl çalışır ve App Store'a yüklenebilir. |
| **Bundle ID** | `com.medipolmec.app`. Sideloadly çakışma görürse değiştirir, sorun değil. |
| **Mimari** | arm64, minimum iOS 16.4 (Expo SDK 57 varsayılanı). |
| **İnternet** | Kurulum ve ilk açılış için gerekir; sonrasında oyunlar ve bilet çevrimdışı çalışır. |
| **Veriler** | Hesap, bilet ve başvurular `medipolmec.com.tr` sunucusunda; oturum anahtarı cihazda. |

---

## E) Uygulama içeriği (1.3.2)

| Sekme | Özellik |
| --- | --- |
| **Akış** | Hero, canlı geri sayım, hikâye halkaları, C-LEVEL vitrini, Private bandı, blog |
| **Reels** | Dikey tam ekran akış, geçişler, beğeni/kaydet |
| **Etkinlikler** | Filtre + arama + geri sayım, detay, doğrulamalı başvuru |
| **Oyunlar** | 10 oyun kataloğu; 3 oynanabilir: Pitch Match, 404 Refleks, Founder Quiz |
| **Profil** | Giriş/kayıt, roller, biletlerim (gerçek QR), Private başvurusu, hesap silme, KVKK linkleri |

1.3.2'de düzeltilenler:
- QR bilet artık **gerçek QR** (kamera ile okunur, sahte desen değil)
- **Hesabımı sil** (App Store 5.1.1(v) uyumu) — anında anonimleştirme
- Demo hesaplar / demo rol / "demo tara" üretimden kaldırıldı
- Bilet iptali sunucuda; geçersiz oturumda hayalet kullanıcı temizlenir
- MEC Private web ile aynı: 5 ayrıcalık, bekleme paneli, sade form

---

## F) Derleme hata verirse

Actions'ta kırmızı adımı aç, hata satırlarını kopyala. Bilinen başlıklar:

- **`The job was not acquired by Runner`** → GitHub macOS kapasitesi dolu;
  `gh run rerun <id>` ile tekrar dene (workflow otomatik yeniden dener).
- **`Swift tools version ...`** → Xcode 26 imajı gerekli; workflow uygun Xcode'u seçer.
- **`sending ... risks causing data races`** → `scripts/ci-patch-swift-package.js` bunu kapatır.
- **Artifact boş** → paketleme adımı `.app` bulamamış; log'daki `build/Products` listesine bak.

---

## G) IPA'sız, anında denemek

```powershell
cd C:\Users\Xaser\Documents\Medipolmec\mec-app
npx expo start
```

Telefonda **Expo Go** → QR kodunu okut. Aynı arayüz, 7 gün sınırı yok, mağaza hesabı yok.
