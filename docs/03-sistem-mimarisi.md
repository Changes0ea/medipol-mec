# Medipol MEC — 4 Katmanlı Dijital Ekosistem

Tek merkezi API'ye bağlı, yetki sınırları ayrıştırılmış dört modül.

```
┌──────────────────────┐  ┌──────────────────────┐
│ 1. Mobil (Expo)      │  │ 2. Web (statik)      │
│   üye + VIP          │  │   vitrin + başvuru   │
└──────────┬───────────┘  └──────────┬───────────┘
           │                         │
           └────────────┬────────────┘
                        ▼
        ┌──────────────────────────────────┐
        │  Merkezi API (Express + Postgres)│
        │  RBAC · QR bilet · Drive kuyruğu │
        └───────┬──────────────────┬───────┘
                ▼                  ▼
   ┌────────────────────┐  ┌────────────────────┐
   │ 3. İcra Ekibi      │  │ 4. Yönetici /      │
   │    paneli          │  │    Süper Admin     │
   └────────────────────┘  └────────────────────┘
```

| Modül | Klasör | Erişim |
| --- | --- | --- |
| Mobil uygulama | `mec-app/` | `MEMBER`, `VIP` |
| Web sitesi | `medipolmec.com/` | herkes |
| İcra Ekibi paneli | `admin/` | `CREW`, `MANAGER` |
| Yönetim paneli | `admin/` (aynı panel) | `MANAGER`, `SUPER_ADMIN` |
| API | `backend/` | rol/yetenek bazlı |
| Şema | `supabase/` | — |

> Panel tek uygulamadır; menü ve butonlar kullanıcının **yeteneklerine** göre
> çizilir. İcra Ekibi ile Süper Admin aynı arayüzü farklı yetkilerle görür.

---

## 1. Hızlı başlangıç (5 dakika)

```bash
# 1) Postgres (Docker)
docker run -d --name mec-pg -e POSTGRES_PASSWORD=mecpass \
  -e POSTGRES_DB=medipolmec -p 55432:5432 postgres:16-alpine

# 2) API
cd backend
cp .env.example .env          # DATABASE_URL zaten 55432'e bakar
npm install
npm run db:apply              # şema
npm run db:seed               # demo veri + hesaplar
npm run dev                   # http://localhost:4000

# 3) Panel
cd .. && python -m http.server 8120
#   http://localhost:8120/admin/index.html
```

**Demo hesaplar** — şifre `MecDemo!2026`

| E-posta | Rol | Ne yapabilir |
| --- | --- | --- |
| `admin@medipolmec.com` | Süper Admin | her şey, rol atama |
| `yonetim@medipolmec.com` | Yönetici | içerik onayı, Drive, rapor |
| `icra@medipolmec.com` | İcra Ekibi | QR doğrulama, içerik taslağı |
| `private@medipolmec.com` | MEC Private | VIP erişim |
| `uye@medipolmec.com` | Standart Üye | başvuru, bilet |

---

## 2. Veritabanı şeması

`supabase/schema.sql` — 27 KB, idempotent, tekrar çalıştırılabilir.

| Katman | Tablolar |
| --- | --- |
| Kimlik & RBAC | `users`, `user_roles`, `role_permissions`, `audit_logs` |
| Etkinlik | `events`, `event_speakers`, `event_sponsors`, `event_sdgs` |
| Bilet | `registrations`, `checkin_logs` |
| İçerik | `posts`, `reels` |
| Drive | `drive_watch`, `drive_files`, `media_jobs` |
| Ayar | `settings` |
| Görünüm | `v_event_capacity`, `v_dashboard_stats`, `v_role_distribution` |

### Öne çıkan kararlar

- **Tek başvuru havuzu:** web, mobil ve saha aynı `registrations` tablosuna yazar. `ticket_code` benzersiz, `(event_id, user_id)` ve `(event_id, student_no)` çift kaydı engeller.
- **Atomik kontenjan:** `register_for_event()` etkinlik satırını `FOR UPDATE` ile kilitler, doluysa yedek listesine atar.
- **Check-in idempotent değil:** aynı bilet ikinci kez geçmez, her deneme `checkin_logs`'a yazılır.
- **Yetenek tabanlı RBAC:** `role_permissions` tablosu tek doğruluk kaynağı. `has_capability()` fonksiyonu hem RLS'te hem API'de kullanılır.
- **Drive defteri:** `drive_files` her dosyanın durumunu tutar (`pending → processing → published | failed`), böylece aynı video ikinci kez işlenmez.

---

## 3. Google Drive → Reels otomasyonu

### Klasör yapısı

```
MEC/                                 (paylaşılan sürücü)
└── 01-Reels/                        ← DRIVE_FOLDER_ID (izlenen)
    ├── 2026-12-C-Level/
    │   ├── 01-acilis.mp4
    │   └── 02-konusmaci.mp4
    ├── 2026-12-Founders-Night/
    │   └── teaser.mp4
    └── _arsiv/                      ← skipped dosyalar
```

- Alt klasörler **bir seviye** taranır.
- Kabul edilen tipler: `video/mp4`, `video/quicktime`, `video/x-matroska`, `video/webm`.
- Dosya adından başlık türetilir: `03-pazarlama-zirvesi-teaser.mp4` → **"Pazarlama Zirvesi Teaser"**.
- Servis hesabı klasöre **Görüntüleyen** olarak eklenmelidir; paylaşılan sürücüde ayrıca üyelik gerekir (`supportsAllDrives`).

### Akış

```
1. Kullanıcı Drive'a video yükler
        │
        ├── (a) Push: Google → POST /api/drive/webhook   [~saniyeler]
        └── (b) Poll: her 5 dk media_jobs'a 'drive.sync' [yedek]
        │
2. listFolderVideos()  → yeni dosyalar (drive_files ile karşılaştırılır)
        │
3. enqueueDriveFile()  → media_jobs: 'drive.process'
        │
4. Worker:
        ├── downloadDriveFile()      akış olarak indirir (bellek şişmez)
        ├── probe()                  ffprobe: süre, çözünürlük, ses var mı
        ├── transcodeForReels()      9:16 · 720×1280 · H.264 CRF 23 · faststart
        ├── extractPoster()          3. saniyeden kapak
        └── reels kaydı              status='ready' (veya autoPublish → 'published')
        │
5. Panel:
        ├── İcra Ekibi   başlık/açıklama düzenler
        └── Yönetici     yayınlar → mobil Reels akışında görünür
```

### Neden bu tasarım

| Sorun | Çözüm |
| --- | --- |
| Webhook 6 günde dolar | `npm run drive:watch` cron ile 3 günde bir yenilenir |
| Webhook kaçarsa | 5 dakikalık polling yedeği (`DRIVE_POLL_MS`) |
| Aynı dosya iki kez işlenir | `drive_files.drive_file_id` birincil anahtar |
| Büyük video belleği şişirir | stream indirme + dosyaya yazma |
| Yavaş kod dönüşümü istek bloklar | kalıcı kuyruk (`media_jobs` + `SKIP LOCKED`) |
| Hatalı video tekrar denenmeli | üstel geri çekilme, 5 denemede `dead` |
| Drive erişimi sızabilir | servis hesabı salt-okunur scope, panel yalnızca `drive.manage` |

### Uç noktalar

| Metot | Yol | Yetki |
| --- | --- | --- |
| GET | `/api/drive/status` | `drive.manage` |
| POST | `/api/drive/watch` | `drive.manage` |
| DELETE | `/api/drive/watch/:folderId` | `drive.manage` |
| POST | `/api/drive/sync` | `drive.manage` |
| POST | `/api/drive/webhook` | kanal token'ı |
| GET | `/api/drive/files` | `drive.manage` |
| POST | `/api/drive/files/:id/retry` | `drive.manage` |

Kurulum:

```bash
# 1) Google Cloud → servis hesabı → JSON indir → backend/secrets/
# 2) Drive API'yi etkinleştir, klasörü servis hesabıyla paylaş
# 3) .env
DRIVE_ENABLED=true
GOOGLE_SERVICE_ACCOUNT_FILE=./secrets/google-service-account.json
DRIVE_FOLDER_ID=1AbC...
DRIVE_WEBHOOK_URL=https://api.medipolmec.com/api/drive/webhook
DRIVE_WEBHOOK_TOKEN=$(openssl rand -hex 24)

# 4)
npm run drive:watch     # webhook kanalı (cron: her 3 gün)
```

---

## 4. RBAC ve API uç noktaları

Tam matris: `supabase/rbac-politikasi.sql`

### Kimlik

| Metot | Yol | Yetki |
| --- | --- | --- |
| POST | `/api/auth/login` | — (10/dk limit) |
| GET | `/api/auth/me` | giriş |
| POST | `/api/auth/password` | giriş |
| GET | `/api/health` | — |

### Etkinlik

| Metot | Yol | Yetki |
| --- | --- | --- |
| GET | `/api/events` | — |
| GET | `/api/events/:slug` | — |
| POST | `/api/events` | `event.write` |
| PATCH | `/api/events/:id` | `event.write` |
| POST | `/api/events/:id/publish` | `event.publish` |
| DELETE | `/api/events/:id` | `event.delete` |
| POST | `/api/events/:id/registrations` | — (20/dk limit) |
| GET | `/api/events/:id/registrations` | `ticket.scan` |
| GET | `/api/events/:id/stats` | `stats.read_event` |

### Bilet

| Metot | Yol | Yetki |
| --- | --- | --- |
| POST | `/api/tickets/verify` | `ticket.scan` |
| POST | `/api/tickets/:id/undo` | `ticket.revoke` |
| GET | `/api/tickets/:code` | sahibi veya `ticket.scan` |
| GET | `/api/tickets/me/list` | giriş |

### İçerik

| Metot | Yol | Yetki |
| --- | --- | --- |
| GET | `/api/posts` · `/api/posts/:slug` | — |
| POST | `/api/posts` | `post.write` |
| POST | `/api/posts/:id/publish` · `/reject` | `post.publish` |
| DELETE | `/api/posts/:id` | `post.delete` |
| GET | `/api/reels` | — |
| POST | `/api/reels` · PATCH `/api/reels/:id` | `reel.write` |
| POST | `/api/reels/:id/publish` | `reel.publish` |
| POST | `/api/reels/:id/archive` | `reel.write` |
| DELETE | `/api/reels/:id` | `reel.delete` |

### Kullanıcı & yönetim

| Metot | Yol | Yetki |
| --- | --- | --- |
| GET | `/api/users` | `role.assign_member` |
| POST | `/api/users` | `role.assign_member` |
| POST | `/api/users/:id/roles` | `role.assign_member` |
| DELETE | `/api/users/:id/roles/:role` | `role.assign_member` |
| PATCH | `/api/users/:id/status` | `role.assign_member` |
| GET | `/api/users/roles/catalog` | `role.assign_member` |
| GET | `/api/stats/overview` | `stats.read_all` |
| GET | `/api/stats/checkins` | `stats.read_all` |
| GET | `/api/stats/audit` | `audit.read` |

### Yanıt sözleşmesi

```jsonc
// başarı
{ "data": {...}, "meta": { "count": 12 } }

// hata
{ "error": { "code": "FORBIDDEN", "message": "Bu işlem için yetkiniz yok.", "details": {} } }
```

Hata kodları: `UNAUTHENTICATED` 401 · `FORBIDDEN` 403 · `ROLE_ESCALATION` 403 ·
`EVENT_NOT_FOUND` 404 · `ALREADY_REGISTERED` 409 · `REGISTRATION_CLOSED` 409 ·
`LAST_SUPER_ADMIN` 409 · `VALIDATION_ERROR` 422 · `RATE_LIMITED` 429.

---

## 5. Panel kurgusu

`admin/` — tek sayfa, hash router, **yetenek bazlı menü**.

| Sayfa | Görünür olduğu roller | İçerik |
| --- | --- | --- |
| **Genel bakış** | MANAGER, SUPER_ADMIN | kullanıcı/başvuru/check-in sayıları, yaklaşan etkinlikler, son başvurular, rol dağılımı |
| **Bilet doğrulama** | CREW+ | kamera QR + manuel kod, anlık sonuç, giriş geri alma |
| **Başvurular** | CREW+ | etkinlik seç, arama, check-in durumu, CSV |
| **Etkinlikler** | CREW+ | liste, filtre, yeni etkinlik, yayınla (yalnızca MANAGER), sil |
| **Blog** | CREW+ | yazı listesi, yeni yazı, onay/yayın, sil |
| **Reels · Drive** | CREW+ | Drive klasör ekle/senkron, dosya defteri, retry, başlık düzenle, yayınla |
| **Kullanıcı & Rol** | MANAGER+ | kullanıcı listesi, rol atama, askıya alma, **rol/yetenek matrisi** |
| **Denetim kaydı** | MANAGER+ | kim, ne zaman, hangi varlık, hangi meta |

İcra Ekibi giriş yaptığında Genel bakış, Kullanıcı & Rol ve Denetim menüleri
**hiç görünmez** — yalnızca API değil, arayüz de yeteneğe göre çizilir.

---

## 6. Test sonuçları

Backend `tsc --noEmit` temiz. Uçtan uca doğrulanan senaryolar:

| Senaryo | Sonuç |
| --- | --- |
| 5 rol ile giriş | ✓ yetenek sayıları: 28 / 26 / 13 / 6 / 4 |
| Üye QR doğrularsa | ✓ `403 FORBIDDEN` |
| Üye kullanıcı listesi | ✓ `403 FORBIDDEN` |
| İcra Ekibi QR doğrular | ✓ `200 ok` |
| Aynı bilet ikinci kez | ✓ `409 already_checked_in` |
| Yönetici VIP atar | ✓ `200` |
| Yönetici SUPER_ADMIN atar | ✓ `403 ROLE_ESCALATION` |
| Public başvuru | ✓ `201` + `MEC-XXXXXXXX` |
| Aynı öğrenci no ile ikinci başvuru | ✓ `409 ALREADY_REGISTERED` |
| İcra Ekibi istatistik | ✓ `403 FORBIDDEN` |
| Süper Admin istatistik | ✓ `200` |

Panelde görsel doğrulama: giriş, tüm menüler, kullanıcı tablosu, QR doğrulama
(geçerli / mükerrer / geçersiz), etkinlik ve başvuru listeleri.

---

## 7. Üretime alma

```bash
# API
cd backend && npm run build
NODE_ENV=production JWT_SECRET=... TICKET_SECRET=... node dist/index.js

# Panel + site
# Cloudflare Pages → kök dizin, build yok
# /admin ve /medipolmec.com aynı origin'de yayınlanır
# API ayrı subdomain: api.medipolmec.com (CORS_ORIGINS'e ekle)
```

Üretim kontrol listesi:

- [ ] `JWT_SECRET` ve `TICKET_SECRET` rastgele üretildi
- [ ] `CORS_ORIGINS` yalnızca gerçek domainler
- [ ] Postgres yedeği (günlük, 7 gün saklama)
- [ ] `DRIVE_WEBHOOK_TOKEN` ayarlandı, cron ile kanal yenileniyor
- [ ] `REEL_AUTO_PUBLISH=false` (yönetici onayı korunuyor)
- [ ] HTTPS + HSTS, `trust proxy` doğru
- [ ] `audit_logs` saklama süresi KVKK ile uyumlu
- [ ] Rate limit ters proxy'de de aktif

---

## 8. Dosya haritası

```
backend/
├── src/
│   ├── index.ts            uygulama girişi, middleware, statik medya
│   ├── env.ts              doğrulanmış ortam değişkenleri
│   ├── db.ts               havuz, transaction, RLS aktörü
│   ├── rbac.ts             yetenek yükleme, rol mirası, koruma
│   ├── http.ts             ApiError, audit, sayfalama
│   ├── routes/
│   │   ├── auth.ts         giriş, oturum, şifre
│   │   ├── events.ts       etkinlik CRUD + başvuru + istatistik
│   │   ├── tickets.ts      QR doğrulama, geri alma, bilet sorgu
│   │   ├── posts.ts        blog yaşam döngüsü
│   │   ├── reels.ts        reels yaşam döngüsü
│   │   ├── users.ts        kullanıcı ve rol yönetimi
│   │   ├── stats.ts        panel metrikleri, denetim
│   │   └── drive.ts        Drive klasör, senkron, webhook
│   └── services/
│       ├── drive.ts        Drive istemcisi, klasör tarama, kanal
│       ├── media.ts        ffprobe/ffmpeg transcode + poster
│       └── jobs.ts         kalıcı kuyruk, worker, retry
├── scripts/
│   ├── apply-schema.ts     şema uygula
│   ├── seed.ts             demo veri
│   └── drive-watch.ts      webhook kanalı yenile
├── .env.example
└── tsconfig.json

supabase/
├── schema.sql              tablolar, fonksiyonlar, RLS
└── rbac-politikasi.sql     yetenek matrisi + iş kuralları

admin/
├── index.html
├── css/panel.css
├── js/api.js               API istemcisi (panel + site + mobil aynı sözleşme)
├── js/panel.js             router + 8 sayfa + QR okuyucu
└── vendor/jsQR.js
```
