# Mobil Yayın Raporu — 1.3.2 (build 6)

Tarih: 10 Aralık 2026
Durum: **Kod hazır, mağaza bilgileri hazır, IPA derlemesi GitHub Actions'ta**

---

## 1. Yapılan düzeltmeler (mobil uygulama)

| Alan | Önce | Sonra |
| --- | --- | --- |
| QR bilet | Sahte `PseudoQR` (kamera okuyamaz) | `react-native-qrcode-svg` — gerçek, okunabilir QR |
| Hesap silme | Yok (App Store 5.1.1(v) ihlali) | Profil → **Hesabımı sil** + `DELETE /api/auth/me` + web sayfası |
| Demo giriş | Üretimde 4 demo hesap, şifre ekranda | Yalnızca `__DEV__`; üretimde görünmez |
| Demo rol değiştirici | Profilde açık | Kaldırıldı |
| "Demo tara" | Scanner'da buton | Kaldırıldı |
| Bilet iptali | Sadece cihazda siliyordu | Sunucuda `DELETE /api/registrations/:id` |
| Geçersiz token | Hayalet kullanıcı kalıyordu | Token + kullanıcı temizleniyor |
| Private içerik | Mentor / kapalı arşiv / dönemlik değerlendirme / taahhüt / referans | 5 ayrıcalık kartı, "Gelecek özel etkinlikler için beklemede kal" + "İlk haberdar ol" |
| Private form | 60 karakter motivasyon + LinkedIn zorunlu hissi | Ad, e-posta, telefon, bölüm + opsiyonel tek dokunuş beklenti |
| Private başvuru | Sadece cihazda | `/api/private/apply` (merkezi) |
| KVKK / çerez | Tıklanamaz satır | `Linking.openURL` ile açılıyor |
| Sürüm etiketi | "1.0.0 (prototip)" | "1.3.2" |

## 2. App Store / Play hazırlığı

- `usesNonExemptEncryption: false` (App Store Connect'te şifreleme sorusu otomatik cevaplanır)
- `privacyManifests`: UserDefaults + FileTimestamp (AsyncStorage için)
- Kamera izni Türkçe, `expo-camera` plugin ile (microphone kapalı)
- Tablet desteği kapatıldı (telefon odaklı, iPad ekran görüntüsü zorunluluğu yok)
- Üçüncü taraf reklam/analitik SDK yok
- Demo hesap: `appreview@medipolmec.com.tr` / `MecReview!2026#Kt9` (canlı doğrulandı)
- Ekran görüntüleri: `mec-app/store-screens/` (1290×2796, 7 adet)
- Mağaza metinleri / gizlilik beyanı: `docs/APP-STORE-YAYIN.md`
- Hazırlık kaydı: `mec-app/.app-review-readiness.json`

## 3. Web tarafı

- `hesap-silme.html` yayınlandı (App Store + Play hesap silme URL'si)
- Tüm sayfaların footer'ına "Hesap Silme" linki eklendi
- `sitemap.xml` güncellendi
- Yanlış alan adı (`medipolmec.com` → `medipolmec.com.tr`) canonical/sitemap/JSON-LD'de düzeltildi
- Mobil: 390 px'te yatay taşma yok, form alanları 16 px, PWA manifest + service worker aktif

## 4. Doğrulamalar

| Kontrol | Sonuç |
| --- | --- |
| `tsc --noEmit` | 0 hata |
| `expo export --platform ios` | başarılı |
| `expo export --platform web` | başarılı |
| Web build tarayıcıda | Akış/Etkinlikler/Reels/Oyunlar/Profil çiziliyor, konsol hatası yok |
| Hesap silme uçtan uca | kayıt → sil (200) → giriş 401 |
| Demo hesap | giriş + `/auth/me` + `/registrations/me` 200 |
| Canlı site | 11 sayfa 200, güvenlik başlıkları tam |
| App store tarayıcısı | kritik 0, yüksek 1 (oyun skoru localStorage — kabul edildi) |

## 5. IPA

- `.github/workflows/ios-ipa.yml` — GitHub macOS runner'da imzasız IPA üretir
- Başarılı derleme otomatik olarak **v1.3.2 GitHub Release**'ine eklenir
- Yerel indirme: `scripts/get-ipa.ps1` veya Release sayfası
- Kurulum: `mec-app/SIDELOADLY.md` (Sideloadly + kendi Apple ID, 7 günlük imza)

## 6. Sıradaki adımlar (kullanıcı)

1. Release'ten `MedipolMEC-unsigned.ipa` indir → Sideloadly ile telefona kur
2. App Store Connect'te uygulama oluştur (`com.medipolmec.app`), metinleri `docs/APP-STORE-YAYIN.md`'den kopyala
3. Ekran görüntülerini `mec-app/store-screens/`'ten yükle
4. İnceleme notuna demo hesabı yaz
5. Google Play için aynı AAB'yi EAS ile üret (yeni kişisel hesapta 12 tester × 14 gün kapalı test)
