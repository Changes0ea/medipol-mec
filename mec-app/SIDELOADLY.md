# iPhone'a kurulum — Windows + Sideloadly (Mac gerekmez)

StudioKick deposundaki yöntemin aynısı: uygulama GitHub'ın **ücretsiz macOS sunucusunda
imzasız** olarak derlenir, sen dosyayı Windows'ta **Sideloadly** ile kendi Apple ID'nle
imzalayıp telefona yüklersin. Apple Developer Program üyeliği gerekmez.

---

## A) IPA'yı indir (tek seferlik)

1. https://github.com/Changes0ea/medipol-mec/actions adresini aç.
2. Soldaki **“iOS IPA (imzasız — Sideloadly için)”** akışına tıkla.
3. En üstteki yeşil ✓ işaretli çalıştırmayı aç (derleme yoksa **Run workflow** → `main` → çalıştır).
4. Sayfanın altındaki **Artifacts** bölümünden **`MedipolMEC-ipa`** dosyasını indir.
5. Zip'i aç → içinde:
   - `MedipolMEC-unsigned.ipa` ← telefona yükleyeceğin dosya
   - `sha256.txt` ← bütünlük doğrulaması (opsiyonel)

Derleme süresi ilk seferde ~15–25 dakika (CocoaPods + RN derlemesi), sonrakiler önbellekle daha kısa.

---

## B) Windows hazırlığı (tek seferlik)

1. **iTunes** — Apple'ın kendi sitesinden kur (Microsoft Store sürümü **olmaz**):
   https://www.apple.com/itunes/download/win64
   Sideloadly, iPhone'u tanımak için iTunes'un sürücülerini kullanır.
2. **Sideloadly** — https://sideloadly.io adresinden indir ve kur.
3. iPhone'u **kablo ile** bağla → telefonda **“Bu bilgisayara güven”** → Güven.

---

## C) Yükleme

1. Sideloadly'yi aç, `MedipolMEC-unsigned.ipa` dosyasını pencereye sürükle.
2. **Apple ID** alanına kendi Apple ID e-postanı yaz (**şifre Sideloadly'ye girilir,
   Apple'a gider; bize hiçbir zaman gelmez**).
3. **Start** → Apple ID şifreni gir → 2FA kodu istenirse gir.
4. İşlem bitince telefonda:
   - **Ayarlar → Genel → VPN ve Cihaz Yönetimi → (Apple ID'n) → Güven**
   - **Ayarlar → Gizlilik ve Güvenlik → Geliştirici Modu → Aç** (telefon yeniden başlar)
     *(iOS 16+ için gerekli; ilk kurulumda görünür.)*
5. Ana ekranda **Medipol MEC** ikonuna dokun, uygulama açılır.

---

## D) Bilmen gerekenler

| Konu | Detay |
| --- | --- |
| **7 gün kuralı** | Ücretsiz Apple ID ile imzalanan uygulama 7 gün sonra açılmaz. Aynı IPA'yı Sideloadly ile tekrar **Start** yap — 1 dakika sürer, uygulama verileri silinmez. Sideloadly'de **Automatic refresh** ile otomatikleştirebilirsin. |
| **Uygulama sınırı** | Ücretsiz hesapla aynı anda en fazla **3** kendi yüklediğin uygulama. |
| **99 $/yıl Apple Developer** | Hesabın varsa aynı IPA 1 yıl çalışır (sertifika 1 yıl geçerli). |
| **Bundle ID** | `com.medipolmec.app`. Sideloadly çakışma görürse kendisi değiştirir; sorun değil. |
| **İnternet** | Kurulum ve ilk açılış için gerekir; oyunlar ve bilet sonrasında çevrimdışı çalışır. |

---

## E) Derleme hata verirse

Actions'ta kırmızı adımı aç, hata satırlarını kopyala ve bana gönder. Sık görülenler:

- **`Swift tools version 6.2.0 but installed 6.1.0`** → Xcode 26 imajı gerekli; `macos-26`
  runner sırası yoğun olabilir, tekrar denenir.
- **`pod install` hatası** → CocoaPods deposu geçici olarak yavaş; tekrar çalıştır.
- **Artifact boş** → derleme başarılı ama paketleme adımı düşmüş; log'daki `build/Products`
  listesine bak.

---

## F) Doğrudan cihazda denemek (IPA'sız, anında)

Mağaza hesabı ve imzalama olmadan uygulamayı görmek için:

```powershell
cd C:\Users\Xaser\Documents\Medipolmec\mec-app
npx expo start
```

Telefonda **Expo Go** → QR kodunu okut. Bu yol 7 gün sınırı olmadan çalışır ama yalnızca
geliştirme sırasında kullanılır.
