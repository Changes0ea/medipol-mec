# Medipol MEC — Dijital Deneyim Prototipi

İstanbul Medipol Üniversitesi **Management & Economics Club (MEC)** için marka kimliğine
sadık kalınarak hazırlanmış web prototipi ve mobil uygulama ürün planı.

Bu klasördeki site; tanıtım, C-Level vitrini, etkinlik takvimi, blog akışı, MEC Private
başvurusu ve uygulama indirme çağrılarını tek bir tasarım dilinde birleştirir. Mobil
uygulamanın teknik mimarisi, veritabanı şeması ve ekran akışları `docs/` altındadır.

---

## 1. Klasör yapısı

```
medipolmec.com/
├── index.html              # Ana sayfa: hero, kulüp, C-Level, etkinlik önizleme,
│                           # uygulama, MEC Private, oyunlar, blog, bülten
├── etkinlikler.html        # Takvim, geri sayım, filtre + arama, başvuru modalı,
│                           # dijital bilet, .ics indirme, SSS
├── blog.html               # Öne çıkan yazı, kategori + arama, yazı modalı, bülten
├── mec-private.html        # Private hikâyesi, ayrıcalıklar, kriterler,
│                           # erken erişim vitrini, başvuru formu, SSS
├── css/
│   └── style.css           # Tasarım sistemi + tüm sayfa/section/modal/responsive stilleri
├── js/
│   ├── data.js             # window.MEC_DATA: etkinlikler, yazılar, oyunlar, partnerler
│   └── app.js              # Navigasyon, render, filtre, form, modal, bilet, .ics, toast
├── assets/
│   ├── logo.svg            # MEC monogramı (header/footer)
│   ├── favicon.png
│   └── img/                # Marka ve etkinlik görselleri (optimize edilmiş)
├── robots.txt
├── sitemap.xml
└── docs/
    ├── 01-marka-ve-arastirma.md
    └── 02-mobil-uygulama-mimarisi.md
```

## 2. Çalıştırma

Bağımlılık yoktur; `index.html` dosyasını tarayıcıda açmak yeterlidir. Tüm sayfalar
`file://` üzerinden çalışacak şekilde klasik `<script>` etiketleri kullanır (ES module yok).

İsteğe bağlı yerel sunucu:

```bash
# Python 3
python -m http.server 8080 --directory medipolmec.com

# veya Node.js
npx serve medipolmec.com
```

Ardından `http://localhost:8080` adresini aç.

## 3. Sayfa özellikleri

| Sayfa | Öne çıkan davranışlar |
| --- | --- |
| `index.html` | Sabit header + scroll durumu, mobil menü, sayaç animasyonları, sonsuz partner şeridi, CSS telefon mockup'ları, JS ile render edilen etkinlik/blog/oyun kartları, bülten formu |
| `etkinlikler.html` | Canlı geri sayım, kategori filtreleri, Türkçe uyumlu arama, `?etkinlik=slug` ile modal açma, doğrulamalı başvuru formu, `MEC-XXXX` bilet kodu, `localStorage` kaydı, `.ics` takvim çıktısı |
| `blog.html` | Öne çıkan yazı, kategori + arama, `?yazi=slug` ile makale modalı, gövde metni render, bülten formu |
| `mec-private.html` | Private görsel vitrini, 6 ayrıcalık, başvuru kriterleri, erken erişim programları, motivasyon doğrulamalı başvuru, `MECP-XXXX` takip kodu |

Ortak davranışlar: IntersectionObserver ile `reveal` animasyonları, `Escape` ve arka plan
tıklamasıyla kapanan modallar, odak tuzağı, canlı form doğrulama, toast bildirimleri,
`aria-*` durumları ve `prefers-reduced-motion` desteği.

> **Prototip sınırı:** Form verileri yalnızca tarayıcıdaki `localStorage` içinde tutulur
> (`mec_applications`, `mec_private_applications`, `mec_newsletter`). Gerçek yayında bu
> katman `docs/02-mobil-uygulama-mimarisi.md` içindeki API uç noktalarına bağlanır.

## 4. Tasarım sistemi

Marka görsellerinden örneklenen palet ve tipografi:

| Token | Değer | Kullanım |
| --- | --- | --- |
| `--bg` | `#04070f` | Sayfa zemini (gece lacivert) |
| `--royal` / `--royal-deep` | `#123c8c` / `#0b2457` | Derin kraliyet mavisi paneller |
| `--blue` / `--blue-bright` | `#2f6bff` / `#4f86ff` | Ana aksiyon, vurgu, gradyanlar |
| `--blue-soft` / `--ice` | `#7fb4ff` / `#cfe1ff` | İkincil metin, ince çizgiler, ışık |
| `--text` / `--muted` | `#edf3ff` / `#93a4c2` | Gövde ve yardımcı metin |
| `--green` | `#46e0a8` | Onay, kontenjan, "tamamlandı" |
| `--danger` | `#ff6b81` | Form hatası |

- **Display:** Sora (600) — başlıklar, sayılar, etiketler
- **Body:** Inter (400–600) — paragraf, form, arayüz metni
- Yarıçap ölçeği `12 / 18 / 26 / 34 px`, cam panel, ince mavi çizgi, yumuşak mavi gölge.
- Sıcak renk (altın, turuncu, kırmızı) bilinçli olarak kullanılmaz; marka soğuk
  mavi/lacivert ekseninde tutulur.

Detaylı marka gerekçesi: [`docs/01-marka-ve-arastirma.md`](docs/01-marka-ve-arastirma.md)

## 5. İçerik katmanı (`js/data.js`)

```js
window.MEC_DATA = {
  EVENTS: [{
    id, slug, title, category, date, endDate, location, city,
    description, speakers[], seats, filled, price, tone,
    featured, private, saveTheDate, past
  }],
  POSTS: [{
    id, slug, title, category, date, read, excerpt, body[],
    image, source, sourceUrl, featured
  }],
  GAMES: [{ id, name, desc, genre, offline: true }],
  PARTNERS: [{ name, category }]
};
```

Yeni etkinlik veya yazı eklemek için yalnızca bu dosyayı güncellemek yeterlidir; tüm
sayfalar aynı veriyi kullanır. `slug` alanları URL parametreleriyle birebir eşleşir.

## 6. Erişilebilirlik ve performans notları

- Anlamsal başlık hiyerarşisi, `skip-link`, `aria-current`, `aria-pressed`, `aria-live`.
- Modal açıldığında odak taşınır, `Tab` döngüsü modal içinde kalır, kapanınca odak geri döner.
- Form hataları alan bazında ve `aria-invalid` ile duyurulur.
- Görseller `loading="lazy"`, sabit `width`/`height` ve sıkıştırılmış JPG/PNG.
- JS kapalıyken etkinlik listesi için `noscript` bilgi mesajı bulunur.
- Harici bağımlılık yalnızca Google Fonts; kritik CSS ve JS yereldir.

## 7. Sonraki adımlar

1. `docs/02` içindeki API sözleşmesine göre formları gerçek backend'e bağla.
2. Etkinlik ve blog içeriklerini CMS'e (Strapi / Sanity) taşı; `data.js` yerine `fetch`.
3. Instagram Graph API + LinkedIn API senkron işini kuyruğa al ve moderasyon onayı ekle.
4. Mobil uygulamayı React Native (Expo) ile başlat; ortak tasarım tokenlarını paketle.
5. KVKK aydınlatma metni, çerez politikası ve açık rıza kayıtlarını hukuk onayına sun.
