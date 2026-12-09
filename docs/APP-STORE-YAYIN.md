# App Store / Google Play Yayın Bilgileri — Medipol MEC

Sürüm: **1.3.2** · Bundle ID: `com.medipolmec.app` · Build: iOS 6 / Android 6

---

## 1. Mağaza metinleri (Türkçe — birincil dil)

### Uygulama adı (30 karakter sınırı)
```
Medipol MEC
```

### Alt başlık / kısa açıklama (30 karakter)
```
Kulüp cebinde.
```
Alternatif: `Etkinlik, bilet, MEC Private`

### Anahtar kelimeler (100 karakter, virgülle, boşluksuz)
```
medipol,mec,üniversite,öğrenci,kulüp,etkinlik,bilet,qr,zirve,girişimcilik,kariyer,network
```

### Kısa açıklama (Google Play, 80 karakter)
```
Etkinlik başvurusu, QR bilet ve MEC Private — Medipol MEC kulüp uygulaması.
```

### Tam açıklama
```
Medipol MEC, İstanbul Medipol Üniversitesi Management and Economics Club'ın resmî uygulamasıdır.

Etkinlikleri keşfet, başvur, dijital biletini al. C-Level zirvelerinden atölyelere, şirket
gezilerinden sosyal etki projelerine kadar kulübün tüm programı tek yerde.

ÖNE ÇIKANLAR

• Etkinlik takvimi — yaklaşan, kategorili ve aranabilir etkinlik listesi
• Tek dokunuşla başvuru — form doldur, yerini ayır
• QR dijital bilet — telefonunda saklanır, girişte okutulur
• Biletlerim — tüm başvuruların ve durumları tek ekranda
• MEC Private — ayrıcalıklı üyelik katmanı ve başvurusu
• MEC Journal — kulübün yazıları ve etkinlik notları
• Oyunlar — çevrimdışı oynanabilen mini oyunlar
• Reels — etkinliklerden kısa videolar

HESAP

Etkinliklere başvurmak ve bilet almak için ücretsiz hesap oluştur. Hesabını uygulama
içinden istediğin zaman silebilirsin; kişisel verilerin kaldırılır.

GİZLİLİK

Kişisel verilerin KVKK kapsamında işlenir. Aydınlatma metni, çerez politikası ve hesap
silme bilgileri uygulama içinden erişilebilir:
https://medipolmec.com.tr/kvkk-aydinlatma.html
https://medipolmec.com.tr/hesap-silme.html

İletişim: info@medipolmec.com.tr
```

### Destek / pazarlama URL'leri
- Destek: `https://medipolmec.com.tr/hakkimizda.html`
- Pazarlama: `https://medipolmec.com.tr/`
- Gizlilik: `https://medipolmec.com.tr/kvkk-aydinlatma.html`
- Hesap silme: `https://medipolmec.com.tr/hesap-silme.html`

---

## 2. App Store Connect — manuel alanlar

| Alan | Değer |
| --- | --- |
| Birincil kategori | Eğitim (Education) |
| İkincil kategori | Etkinlikler (Events) |
| Yaş sınırı | 4+ (şiddet/kumar/uygunsuz içerik yok) |
| Fiyat | Ücretsiz |
| Uygulama içi satın alma | Yok |
| Reklam | Yok |
| Şifreleme | Yalnızca muaf (HTTPS) — `usesNonExemptEncryption=false` |
| Giriş gerekli mi | Evet (etkinlik/başvuru/bilet için) |
| Demo hesap | `appreview@medipolmec.com.tr` / `MecReview!2026#Kt9` |

### İnceleme notları (App Review Notes)
```
Uygulama bir üniversite öğrenci kulübünün resmî uygulamasıdır.

Hesap gerekli alanlar: etkinlik başvurusu, QR bilet, MEC Private başvurusu, hesap silme.
Etkinlik listesi, MEC Journal ve Reels hesap olmadan da görüntülenebilir.

Demo hesap:
  E-posta: appreview@medipolmec.com.tr
  Şifre:   MecReview!2026#Kt9
(Canlı sunucuda çalışır: https://medipolmec.com.tr)

Hesap silme: Profil → Hesabımı sil. Anında anonimleştirilir.
Web: https://medipolmec.com.tr/hesap-silme.html
```

### Gizlilik beyanı (App Privacy / Data Safety)

Toplanan veriler (hepsi kullanıcı hesabıyla ilişkili, reklam amaçlı kullanılmaz):

| Veri türü | Amaç | İlişkili mi | Takip |
| --- | --- | --- | --- |
| Ad, soyad | Hesap, bilet | Evet | Hayır |
| E-posta | Hesap, iletişim | Evet | Hayır |
| Telefon | Etkinlik iletişimi | Evet | Hayır |
| Öğrenci numarası, bölüm | Etkinlik kaydı / doğrulama | Evet | Hayır |
| Kamera | Yalnızca QR bilet okutma (yalnızca ekip rolleri) | Hayır (cihazda) | Hayır |

- Üçüncü taraf reklam/analitik SDK'sı **yok**
- Veriler cihazda `AsyncStorage`'da (oturum anahtarı, kaydedilenler, oyun skorları)
- Sunucu: `medipolmec.com.tr` (Türkiye)

---

## 3. Ekran görüntüleri

`store-screens/` klasöründe, 1290 × 2796 px (iPhone 6.7" — App Store zorunlu boyut):

| Dosya | Ekran |
| --- | --- |
| `01-akis.png` | Akış (ana sayfa) |
| `02-reels.png` | Reels |
| `03-etkinlikler.png` | Etkinlikler + geri sayım |
| `04-oyunlar.png` | Oyunlar |
| `05-profil.png` | Profil |
| `06-profil-private.png` | Profil → MEC Private |
| `07-akis-alt.png` | Akış (aşağı kaydırma) |

Android Play Console: aynı 9:16 görseller kullanılabilir (1080 × 1920'e ölçekle) veya Play
Console telefon ekran görüntüsü alanına doğrudan yüklenebilir.

---

## 4. Google Play ek alanlar

| Alan | Değer |
| --- | --- |
| Uygulama türü | Uygulama (oyun değil) |
| Kategori | Eğitim |
| İçerik derecelendirme | Herkes |
| Data Safety | Yukarıdaki tablo |
| Target API | Expo SDK 57 varsayılanı |
| Reklam kimliği | Kullanılmıyor |

---

## 5. Yayın öncesi son kontrol listesi

- [x] Canlı API çalışıyor (`/api/health` 200)
- [x] Demo hesap oluşturuldu ve doğrulandı
- [x] Hesap silme uygulama içinde + web sayfası
- [x] Gizlilik politikası ve KVKK linkleri
- [x] `usesNonExemptEncryption=false`
- [x] `privacyManifests` (UserDefaults, FileTimestamp)
- [x] Kamera izni metni Türkçe
- [x] Demo/test metinleri temizlendi
- [x] Gerçek QR kod (kamera ile okunabilir)
- [x] Ekran görüntüleri hazır
- [ ] Apple Developer hesabı + App Store Connect kaydı (kullanıcı)
- [ ] İmzalı IPA / AAB (EAS veya Sideloadly)
- [ ] Play Console 12 tester × 14 gün kapalı test (yeni kişisel hesap için)
