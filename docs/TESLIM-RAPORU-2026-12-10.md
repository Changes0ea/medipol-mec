# 10 Aralık 2026 — Mobil + Mağaza Teslim Raporu

Durum: **TAMAM** · IPA hazır ve doğrulandı · site canlıda

---

## 1. Teslim edilen IPA

| Alan | Değer |
| --- | --- |
| Dosya | `MedipolMEC-unsigned.ipa` |
| Yerel kopya | `C:\Users\Xaser\Downloads\MedipolMEC-unsigned.ipa` |
| Yedek | GitHub Release **v1.3.2** (aynı SHA256) |
| Boyut | 16.3 MB |
| SHA256 | `bdd8ec22b18d9fb9380e2981ad241e1c60bc1d6c9aa783537a4a0ff6d3649ed2` |
| Bundle ID | `com.medipolmec.app` |
| Sürüm | 1.3.2 (build 6) |
| Min iOS | 16.4 |
| Cihaz | iPhone (iPad desteği kapalı) |
| Mimari | arm64 |
| Kamera izni | Türkçe metin pakette |
| PrivacyInfo.xcprivacy | Pakette |
| Derleme | GitHub Actions `macos-15-intel`, 27 dk 54 sn |

Doğrulama: IPA açıldı, `Info.plist` okundu, Mach-O arm64 kontrol edildi,
Release varlığının SHA256'sı yerel dosyayla birebir eşleşti.

---

## 2. Yapılan düzeltmeler

### Mobil uygulama
1. **Gerçek QR** — sahte `PseudoQR` yerine `react-native-qrcode-svg`
2. **Hesap silme** — Profil → Hesabımı sil → `DELETE /api/auth/me` (canlı test: 200 → giriş 401)
3. **Demo temizliği** — demo hesaplar, demo rol, "Demo tara" üretimden kaldırıldı
4. **Bilet iptali** — sunucuya gidiyor, hata yutulmuyor
5. **Auth** — geçersiz token'da hayalet kullanıcı temizleniyor
6. **API adresi** — `loadBase()` yarış hatası düzeltildi (promise memo)
7. **MEC Private** — mentor / kapalı arşiv / dönemlik değerlendirme / taahhüt / referans kaldırıldı;
   5 ayrıcalık kartı, "Gelecek özel etkinlikler için beklemede kal" + "İlk haberdar ol",
   sade form (ad, e-posta, telefon, bölüm + opsiyonel beklenti), `/api/private/apply`'a bağlı
8. **Gizlilik** — `privacyManifests`, `usesNonExemptEncryption=false`, KVKK/çerez linkleri
9. **Deep link** — kullanılmayan custom scheme kaldırıldı (guard uyarısı)
10. **Kamera plugin** — `expo-camera` ile izin metni, mikrofon kapalı
11. **Sürüm etiketi** — "1.0.0 (prototip)" → "1.3.2"

### Web
- `hesap-silme.html` yayınlandı, tüm footer'lara link eklendi, sitemap güncellendi
- `medipolmec.com` → `medipolmec.com.tr` (canonical, sitemap, JSON-LD)
- PWA (manifest + service worker), mobil taşma/zoom/safe-area düzeltmeleri

### CI
- macOS arm64 kapasitesi tıkandığı için `macos-15-intel` matrisine geçildi
- Başarılı derleme IPA'yı **GitHub Release'e otomatik** ekliyor
- Xcode seçimi kurulu en yeni sürüme düşecek şekilde sağlamlaştırıldı

---

## 3. Doğrulamalar

| Kontrol | Sonuç |
| --- | --- |
| `tsc --noEmit` | 0 hata |
| `expo export --platform ios` | başarılı |
| `expo export --platform web` | başarılı, akış ekranı çiziliyor |
| iOS IPA build | **başarılı** (27m54s) |
| IPA plist | doğru (ID, sürüm, izinler) |
| Hesap silme uçtan uca | 200 → 401 |
| Demo hesap | giriş + /auth/me + /registrations/me 200 |
| Site 11 sayfa | 200 |
| Güvenlik başlıkları | HSTS, nosniff, X-Frame, Referrer, Permissions |
| App store guard | kritik 0; yüksek 1 (oyun skoru localStorage — kabul edildi, belgelendi) |
| Manuel kontroller | **7/7 işaretli** |

---

## 4. Mağaza için hazır dosyalar

| Dosya | İçerik |
| --- | --- |
| `docs/APP-STORE-YAYIN.md` | Mağaza metinleri, anahtar kelimeler, App Privacy/Data Safety, inceleme notu, demo hesap |
| `mec-app/store-screens/` | 7 ekran görüntüsü (1290×2796) |
| `mec-app/.app-review-readiness.json` | Guard şemasına uygun, 7/7 manuel kontrol |
| `docs/IPA-BILGI.txt` | IPA teknik künyesi |
| `mec-app/SIDELOADLY.md` | Adım adım iPhone kurulumu |
| `scripts/verify-ipa.ps1` | Indirilen IPA'yı açıp doğrulayan betik |
| `scripts/wait-ipa.ps1` | Build bitince IPA'yı indiren betik |

---

## 5. Sıradaki adımlar (senin yapman gerekenler)

1. **Telefona kur** — Sideloadly, `Downloads\MedipolMEC-unsigned.ipa`
2. **App Store Connect** — uygulama kaydı (`com.medipolmec.app`), metinleri kopyala,
   ekran görüntülerini yükle, inceleme notuna demo hesabı yaz
3. **Apple Developer Program** (99 $/yıl) — imzalı build + TestFlight + mağaza yüklemesi için
4. **Google Play** — EAS ile AAB üret; yeni kişisel hesapta 12 tester × 14 gün kapalı test

---

## 6. Commit'ler (bu tur)

```
cb860f1 chore(ios): IPA 1.3.2 build 6 uretildi ve dogrulandi
fb22586 ci(ios): macOS Intel imajina gec (arm64 runner kapasitesi tikali)
07ac86b fix(mobil): API adresi okumasini promise ile tekillestir
c167b9e docs(mobil): Sideloadly kilavuzu 1.3.2 build 6, otomatik IPA bekleme betigi
8f6d952 mobil: URL semasini kaldir, gizlilik etiketini netlestir, Xcode secimini duzelt
4d45672 docs(mobil): 1.3.2 yayin raporu
a4fd175 ci(ios): release notlarini 1.3.2 build 6 icerigine gore guncelle
ef4c580 ci(ios): basarili derlemede IPA'yi GitHub Release'e otomatik ekle
495fd21 docs(appstore): yayin bilgileri, magaza metinleri, ekran goruntuleri
8299a84 mobil: gercek QR, hesap silme, demo temizligi, Private hizalamasi
```

Tümü `Changes0ea/medipol-mec` → `main` dalına gönderildi.
