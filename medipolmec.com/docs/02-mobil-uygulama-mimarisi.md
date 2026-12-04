# Medipol MEC — Mobil Uygulama Mimarisi

Sürüm: 1.0 (prototip planı) · Kapsam: iOS + Android · Dil: Türkçe

Bu doküman; Medipol MEC mobil uygulamasının teknik mimarisini, rol modelini, veritabanı
şemasını, ekran akışlarını ve uygulama içi modülleri tanımlar. Web prototipindeki tüm
içerik ve tasarım tokenları bu yapının ilk sürümüyle uyumludur.

---

## 1. Ürün hedefi

Tek uygulamada:

- Kulüp akışı (Instagram + LinkedIn gönderileri otomatik blog formatında)
- Dikey video (reels) akışı
- Etkinlik duyurusu, tek tıkla başvuru, dijital bilet ve takvim hatırlatması
- MEC Private: erken erişim, kapalı içerik, mentorluk
- İndirme sonrası internetsiz çalışan 10 mini oyun
- Role göre yetkilendirilmiş yönetim araçları

**Kuzey yıldızı metrikleri:** etkinlik başvuru dönüşümü, etkinlik katılım oranı,
Private başvuru kalitesi, 7 günlük geri dönüş oranı, offline oyun oturumu.

---

## 2. Teknoloji seçimi

| Katman | Seçim | Gerekçe |
| --- | --- | --- |
| Mobil | **React Native + Expo (TypeScript)** | Tek kod tabanı, OTA güncelleme, hızlı MVP, web ile ortak tip/token paylaşımı |
| Navigasyon | Expo Router | Dosya tabanlı, deep link desteği güçlü |
| Durum | TanStack Query + Zustand | Sunucu durumu / yerel UI durumu ayrımı |
| Yerel depo | MMKV + SQLite (op-sqlite) | Hızlı anahtar-değer + offline içerik/oyun skoru |
| Medya | expo-video, expo-image | Reels performansı, disk cache |
| Backend | **NestJS (Node 22, TypeScript)** | Modüler yapı, DI, OpenAPI üretimi |
| Veritabanı | **PostgreSQL 16** + Prisma | İlişkisel bütünlük, güçlü sorgu |
| Kuyruk | Redis + BullMQ | Sosyal senkron, bildirim, e-posta işleri |
| Dosya | S3 uyumlu depolama + CloudFront | Görsel/video teslimi |
| Arama | PostgreSQL `tsvector` (MVP) → Meilisearch | Türkçe içerik araması |
| Bildirim | Firebase Cloud Messaging + APNs | iOS/Android tek kanal |
| Admin | Next.js panel (aynı API) | İçerik, başvuru, check-in yönetimi |
| Gözlem | Sentry + OpenTelemetry + Better Stack | Hata, iz, log |
| CI/CD | GitHub Actions + EAS Build | Otomatik test ve mağaza dağıtımı |

> Alternatif: Flutter + Firebase. Ancak web prototipi TypeScript olduğu için tip ve
> tasarım tokenlarını React Native tarafıyla paylaşmak maliyeti düşürür.

---

## 3. Sistem mimarisi

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  Mobil (React Native/Expo)  │        │  Web (statik / Next.js)      │
│  iOS · Android              │        │  medipolmec.com              │
└──────────────┬──────────────┘        └──────────────┬───────────────┘
               │ HTTPS / JSON (JWT, refresh)           │
               ▼                                       ▼
        ┌──────────────────────────────────────────────────┐
        │                API Gateway (NestJS)              │
        │  auth · feed · events · private · games · admin  │
        └───┬───────────┬────────────┬────────────┬────────┘
            │           │            │            │
            ▼           ▼            ▼            ▼
      PostgreSQL     Redis       S3/Media     FCM / APNs
         (Prisma)   (cache/queue)  (video)     (push)
            │
            ▼
   ┌─────────────────────────────────────────────┐
   │  Zamanlanmış işler (BullMQ workers)         │
   │  · Instagram/LinkedIn senkron               │
   │  · etkinlik hatırlatma (T-24s, T-2s)        │
   │  · Private erken erişim açma/kapama         │
   │  · haftalık özet e-posta                    │
   └─────────────────────────────────────────────┘
```

### 3.1. Ortamlar

`local` → `staging` → `production`. Her ortam ayrı veritabanı, ayrı S3 bucket ve ayrı
FCM projesi kullanır. Secret'lar Doppler / AWS Secrets Manager üzerinde tutulur; repoya
anahtar commit edilmez.

---

## 4. Roller ve yetkiler

| Rol | Kod | Erişim |
| --- | --- | --- |
| Misafir | `GUEST` | Herkese açık akış, etkinlik listesi, oyun tanıtımı |
| Standart Üye | `MEMBER` | Akış, reels, başvuru, bilet, oyunlar, profil |
| MEC Private (VIP) | `VIP` | Standart + erken erişim, kapalı arşiv, mentor ofis saati, Founder Dinner |
| Yönetim Kurulu | `BOARD` | Standart + etkinlik/içerik/başvuru yönetimi, check-in, duyuru gönderimi |
| Sistem Yöneticisi | `ADMIN` | Tümü + rol atama, denetim kaydı, entegrasyon ayarları |

**Kurallar**

- Bir kullanıcı aynı anda `MEMBER` + `VIP` + `BOARD` olabilir; yetkiler birleşir.
- `VIP` statüsü ayrı bir `private_memberships` kaydıyla, dönem bazlı yönetilir.
- `BOARD` rolü dönem başında atanır, dönem sonunda otomatik düşer (cron).
- Kritik işlemler (Private onayı, toplu bildirim, silme) `audit_logs`'a yazılır.
- İçerik erişimi API'de kontrol edilir; istemci tarafı gizleme güvenlik sayılmaz.

### 4.1. İzin matrisi (özet)

| Yetenek | GUEST | MEMBER | VIP | BOARD | ADMIN |
| --- | :-: | :-: | :-: | :-: | :-: |
| Akış / reels izleme | ✓ | ✓ | ✓ | ✓ | ✓ |
| Etkinliğe başvuru | – | ✓ | ✓ | ✓ | ✓ |
| Dijital bilet | – | ✓ | ✓ | ✓ | ✓ |
| Kapalı arşiv | – | – | ✓ | ✓ | ✓ |
| Mentor randevusu | – | – | ✓ | ✓ | ✓ |
| Check-in tarama | – | – | – | ✓ | ✓ |
| İçerik yayınlama | – | – | – | ✓ | ✓ |
| Rol / Private onayı | – | – | – | – | ✓ |

---

## 5. Modüller

### 5.1. Kimlik ve profil

- E-posta + şifre, Google ve Apple ile giriş (Apple girişi iOS'ta zorunlu).
- Üniversite e-postası (`@medipol.edu.tr`) doğrulaması; alternatifte öğrenci belgesi
  yükleme ve manuel onay.
- Profil: ad, bölüm, sınıf, ilgi alanları, LinkedIn, avatar, bildirim tercihleri.
- Oturum: kısa ömürlü access token (15 dk) + rotasyonlu refresh token (30 gün).
- Cihaz kaydı: `devices` tablosunda push token, platform, uygulama sürümü.

### 5.2. Akış (blog + sosyal senkron)

- Kaynak üç tip: `EDITORIAL` (kulüp ekibi), `INSTAGRAM`, `LINKEDIN`.
- Instagram Graph API ve LinkedIn Marketing API'den çekilen gönderiler bir kuyruğa
  düşer; medya S3'e kopyalanır, metin normalize edilir, **moderatör onayı** sonrası
  yayınlanır.
- Kartta kaynak etiketi ve orijinal gönderi bağlantısı korunur (atıf zorunlu).
- Zengin metin: paragraf, alıntı, görsel, video, bağlantı önizlemesi.
- Etkileşim: beğeni, kaydet, paylaş, yorum (MVP'de yorum kapalı olabilir).

### 5.3. Reels

- Dikey tam ekran `FlatList` / `FlashList` ile sayfalama; aynı anda en fazla 3 video
  önceden yüklenir.
- Video 720p–1080p HLS, `expo-video`; sessiz otomatik oynatma, dokunarak ses.
- Etkileşim: beğeni, kaydet, paylaş, etkinliğe git.
- Yayın öncesi moderasyon; telif riski olan müzikler kullanılmaz.

### 5.4. Etkinlikler ve başvuru

- Liste: yaklaşan / geçmiş / kategori / Private filtreleri, arama.
- Detay: açıklama, konuşmacı, konum, kontenjan, program, SSS.
- Başvuru: ad, e-posta, telefon, bölüm, KVKK onayı; Private etkinlikte motivasyon.
- Kontenjan ve yedek listesi transaction içinde yönetilir; çift kayıt engellenir.
- Dijital bilet: `MEC-XXXXXX` kodu + QR; check-in anında doğrulanır.
- Takvim: `.ics` indirme ve cihaz takvimine ekleme.
- Hatırlatma: T-24 saat ve T-2 saat push; katılım iptali için son 24 saat kuralı.

### 5.5. MEC Private

- Başvuru formu (motivasyon, referans, etkinlik geçmişi) → `PENDING`.
- Değerlendirme: form incelemesi → kısa görüşme → `APPROVED` / `WAITLIST` / `REJECTED`.
- Onayda `VIP` rolü ve dönem kaydı açılır; uygulamada "Private" sekmesi görünür.
- Erken erişim: etkinlik `private_opens_at` zamanı geldiğinde yalnızca VIP'lere görünür;
  genel açılış `public_opens_at` ile 48 saat sonra.
- Kapalı arşiv: video, konuşma notu, vaka çalışması; imzalı URL ile stream.
- Mentorluk: mentor profili, 20 dk'lık slotlar, randevu ve hatırlatma.

### 5.6. Offline oyunlar

- 10 oyun paket hâlinde uygulamayla indirilir (ya da ilk açılışta "Oyun paketini indir").
- Oyun motoru hafif: React Native + Skia / Reanimated; ağır 3D yok.
- Skorlar cihazda SQLite'ta tutulur; çevrimiçi olunca `game_scores`'a gönderilir.
- Liderlik tablosu yalnızca çevrimiçi; oyun oynanışı tamamen offline.
- Oyun kataloğu (`games`) sunucudan güncellenebilir; paket sürümü imzalıdır.

### 5.7. Bildirimler

| Tür | Tetikleyici | Kanal |
| --- | --- | --- |
| Etkinlik hatırlatma | T-24s / T-2s | Push |
| Kontenjan uyarısı | %80 doluluk | Push (ilgi alanına göre) |
| Yeni içerik | Moderatör onayı | Push (haftalık özet opsiyonel) |
| Private erken erişim | `private_opens_at` | Push + uygulama içi |
| Başvuru sonucu | Durum değişimi | Push + e-posta |
| Check-in | Etkinlik günü | Uygulama içi |

Kullanıcı bazlı sessiz saat (22:00–09:00) ve kategori bazlı opt-out desteklenir.

### 5.8. Yönetim (BOARD)

- Etkinlik CRUD, kontenjan, yedek listesi, iptal.
- Başvuru listesi, CSV dışa aktarma, e-posta filtreleme.
- QR check-in tarayıcı (kamera) ve manuel kod girişi.
- İçerik moderasyonu: sosyal medyadan gelen taslakları onaylama/reddetme.
- Private başvuru değerlendirme ve dönem yönetimi.
- Duyuru gönderimi: segment (tüm üyeler, VIP, etkinlik katılımcıları).

---

## 6. Ekran akışları

### 6.1. İlk açılış ve kimlik

```
Splash
  └─► Karşılama (3 slayt, atla)
        └─► Giriş / Kayıt
              ├─ E-posta + şifre ─► Doğrulama e-postası ─► Profil tamamla
              ├─ Google ───────────► Profil tamamla
              └─ Apple ────────────► Profil tamamla
Profil tamamla (bölüm, sınıf, ilgi alanları, KVKK)
  └─► Ana Sekmeler (Akış · Reels · Etkinlikler · Oyun · Profil)
```

- Doğrulanmamış kullanıcı etkinlik başvurusu yapamaz; gezinebilir.
- Profil tamamlama atlanabilir; başvuru anında zorunlu alanlar istenir.

### 6.2. Akış → yazı

```
Akış
  ├─ Hikâye halkası ─► Hikâye görüntüleyici (ilerleme, kapat)
  ├─ Öne çıkan kart ─► Yazı detayı ─► Kaydet / Paylaş / Etkinliğe git
  ├─ Gönderi kartı ──► Yazı detayı
  └─ Sonsuz kaydırma ─► sonraki sayfa (cursor)
```

### 6.3. Etkinlik → başvuru → bilet

```
Etkinlikler
  └─ Filtre / arama
      └─ Etkinlik detayı
            ├─ Takvime ekle (.ics)
            └─ Başvur
                  ├─ Giriş yapılmamış ─► Giriş ─► forma dön
                  ├─ Form (ad, e-posta, telefon, bölüm, KVKK)
                  │     └─ Doğrulama hatası ─► alan bazlı mesaj
                  └─ Başarılı ─► Dijital bilet (QR + kod)
                        ├─ Takvime ekle
                        ├─ Biletlerim
                        └─ İptal (son 24 saat)
```

Kontenjan doluysa: `YEDEK` kaydı, sıra numarası ve bilgilendirme push'u.

### 6.4. MEC Private

```
Private sekmesi
  ├─ Üye değil ─► Tanıtım ─► Başvuru ─► PENDING ekranı (durum takibi)
  ├─ Onaylı ───► Erken erişim listesi · Kapalı arşiv · Mentorlar
  │                 ├─ Erken etkinlik ─► başvuru (genel açılıştan 48s önce)
  │                 ├─ Video ─► oynatıcı (imzalı URL, indirme yok)
  │                 └─ Mentor ─► slot seç ─► onay ─► takvim
  └─ Reddedildi ─► geri bildirim + sonraki dönem hatırlatması
```

### 6.5. Oyunlar

```
Oyun sekmesi
  └─ Katalog (10 oyun, indirme durumu)
        └─ Oyun ─► oyna (offline) ─► skor
              ├─ Yerel skor kaydı (SQLite)
              └─ Çevrimiçi ─► senkron ─► liderlik tablosu
```

### 6.6. Yönetim

```
Yönetim (yalnızca BOARD/ADMIN)
  ├─ Panel: başvuru, doluluk, check-in özeti
  ├─ Etkinlikler: oluştur / düzenle / iptal
  ├─ Başvurular: liste, filtre, CSV, e-posta
  ├─ Check-in: QR tara ─► doğrula ─► başarılı/uyarı
  ├─ İçerik: sosyal taslaklar ─► onayla / reddet
  ├─ Private: başvuru değerlendir ─► rol ata
  └─ Duyuru: segment seç ─► önizleme ─► gönder
```

---

## 7. Veritabanı şeması

PostgreSQL, UUID birincil anahtarlar, `timestamptz`, `citext` (e-posta), yumuşak silme
(`deleted_at`) ve `created_at/updated_at` tüm tablolarda ortaktır. Aşağıda MVP için
çekirdek şema yer alır.

```sql
-- ---------- Kimlik ----------
CREATE TYPE user_status AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE role_code   AS ENUM ('GUEST', 'MEMBER', 'VIP', 'BOARD', 'ADMIN');

CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          citext UNIQUE NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  password_hash  text,                          -- sosyal girişte NULL
  status         user_status NOT NULL DEFAULT 'ACTIVE',
  last_login_at  timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz
);

CREATE TABLE profiles (
  user_id        uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name      text NOT NULL,
  department     text,
  class_year     smallint CHECK (class_year BETWEEN 1 AND 8),
  student_no     text,
  linkedin_url   text,
  avatar_key     text,
  bio            text,
  interests      text[] NOT NULL DEFAULT '{}',
  push_opt_in    boolean NOT NULL DEFAULT true,
  quiet_hours    int4range,                     -- örn. [22,9)
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_roles (
  user_id    uuid REFERENCES users(id) ON DELETE CASCADE,
  role       role_code NOT NULL,
  granted_by uuid REFERENCES users(id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  PRIMARY KEY (user_id, role)
);

CREATE TABLE devices (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform    text NOT NULL CHECK (platform IN ('ios','android')),
  push_token  text NOT NULL,
  app_version text,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, push_token)
);

-- ---------- İçerik ----------
CREATE TYPE post_source AS ENUM ('EDITORIAL','INSTAGRAM','LINKEDIN');
CREATE TYPE post_status AS ENUM ('DRAFT','PENDING','PUBLISHED','ARCHIVED');

CREATE TABLE posts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text UNIQUE NOT NULL,
  title         text NOT NULL,
  excerpt       text,
  body          jsonb NOT NULL DEFAULT '[]',    -- blok dizisi
  cover_key     text,
  category      text NOT NULL,
  source        post_source NOT NULL DEFAULT 'EDITORIAL',
  source_url    text,
  source_id     text,
  status        post_status NOT NULL DEFAULT 'DRAFT',
  published_at  timestamptz,
  author_id     uuid REFERENCES users(id),
  reading_min   smallint,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX posts_feed_idx ON posts (status, published_at DESC);
CREATE INDEX posts_search_idx ON posts
  USING gin (to_tsvector('turkish', coalesce(title,'') || ' ' || coalesce(excerpt,'')));

CREATE TABLE social_accounts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform      text NOT NULL CHECK (platform IN ('instagram','linkedin')),
  external_id   text NOT NULL,
  access_token  text NOT NULL,                  -- şifreli saklanır
  refresh_token text,
  expires_at    timestamptz,
  last_synced_at timestamptz,
  UNIQUE (platform, external_id)
);

CREATE TABLE reels (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title        text,
  caption      text,
  video_key    text NOT NULL,
  poster_key   text,
  duration_ms  integer NOT NULL,
  event_id     uuid,                            -- etkinlikle ilişki (opsiyonel)
  status       post_status NOT NULL DEFAULT 'DRAFT',
  published_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- ---------- Etkinlikler ----------
CREATE TYPE event_visibility AS ENUM ('PUBLIC','PRIVATE');
CREATE TYPE registration_status AS ENUM
  ('PENDING','CONFIRMED','WAITLIST','CANCELLED','ATTENDED','NO_SHOW');

CREATE TABLE events (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             text UNIQUE NOT NULL,
  title            text NOT NULL,
  description      text,
  category         text NOT NULL,
  starts_at        timestamptz NOT NULL,
  ends_at          timestamptz,
  location_name    text NOT NULL,
  address          text,
  city             text,
  capacity         integer NOT NULL CHECK (capacity >= 0),
  visibility       event_visibility NOT NULL DEFAULT 'PUBLIC',
  private_opens_at timestamptz,                 -- VIP erken erişim
  public_opens_at  timestamptz,                 -- genel kayıt
  applications_open boolean NOT NULL DEFAULT true,
  cover_key        text,
  created_by       uuid REFERENCES users(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz
);
CREATE INDEX events_calendar_idx ON events (starts_at) WHERE deleted_at IS NULL;

CREATE TABLE event_speakers (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id   uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name       text NOT NULL,
  title      text,
  company    text,
  avatar_key text,
  sort_order smallint NOT NULL DEFAULT 0
);

CREATE TABLE registrations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id      uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status        registration_status NOT NULL DEFAULT 'CONFIRMED',
  waitlist_rank integer,
  ticket_code   text UNIQUE,
  qr_secret     text,
  answers       jsonb NOT NULL DEFAULT '{}',    -- Private motivasyon vb.
  checked_in_at timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
CREATE INDEX registrations_event_idx ON registrations (event_id, status);

-- ---------- MEC Private ----------
CREATE TYPE private_status AS ENUM ('PENDING','REVIEW','INTERVIEW','APPROVED','WAITLIST','REJECTED','EXPIRED');

CREATE TABLE private_memberships (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term          text NOT NULL,                  -- '2026-2027'
  status        private_status NOT NULL DEFAULT 'PENDING',
  motivation    text,
  reference     text,
  score         smallint,
  reviewed_by   uuid REFERENCES users(id),
  reviewed_at   timestamptz,
  starts_at     timestamptz,
  ends_at       timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, term)
);
CREATE INDEX private_queue_idx ON private_memberships (status, created_at);

CREATE TABLE private_contents (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title        text NOT NULL,
  kind         text NOT NULL CHECK (kind IN ('VIDEO','NOTE','CASE','DECK')),
  body         jsonb,
  media_key    text,
  published_at timestamptz,
  min_role     role_code NOT NULL DEFAULT 'VIP',
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE mentors (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES users(id),
  full_name   text NOT NULL,
  title       text,
  company     text,
  expertise   text[] NOT NULL DEFAULT '{}',
  bio         text,
  avatar_key  text,
  is_active   boolean NOT NULL DEFAULT true
);

CREATE TABLE mentor_slots (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id  uuid NOT NULL REFERENCES mentors(id) ON DELETE CASCADE,
  starts_at  timestamptz NOT NULL,
  ends_at    timestamptz NOT NULL,
  is_open    boolean NOT NULL DEFAULT true,
  UNIQUE (mentor_id, starts_at)
);

CREATE TABLE mentor_bookings (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id    uuid UNIQUE NOT NULL REFERENCES mentor_slots(id),
  user_id    uuid NOT NULL REFERENCES users(id),
  topic      text,
  status     text NOT NULL DEFAULT 'CONFIRMED'
             CHECK (status IN ('CONFIRMED','CANCELLED','COMPLETED','NO_SHOW')),
  meeting_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- Oyunlar ----------
CREATE TABLE games (
  id          text PRIMARY KEY,                 -- 'mec-word', 'budget-run'
  name        text NOT NULL,
  description text,
  genre       text,
  version     text NOT NULL,
  asset_key   text,
  is_active   boolean NOT NULL DEFAULT true
);

CREATE TABLE game_scores (
  id         bigserial PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id    text NOT NULL REFERENCES games(id),
  score      integer NOT NULL,
  duration_ms integer,
  played_at  timestamptz NOT NULL,
  synced_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, game_id, played_at)
);
CREATE INDEX scores_board_idx ON game_scores (game_id, score DESC);

-- ---------- Bildirim & denetim ----------
CREATE TABLE notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       text NOT NULL,
  title      text NOT NULL,
  body       text,
  data       jsonb NOT NULL DEFAULT '{}',
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id         bigserial PRIMARY KEY,
  actor_id   uuid REFERENCES users(id),
  action     text NOT NULL,
  entity     text NOT NULL,
  entity_id  text,
  meta       jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- İş ortakları ----------
CREATE TABLE partners (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  category   text,
  logo_key   text,
  website    text,
  is_active  boolean NOT NULL DEFAULT true
);
```

### 7.1. Kontenjan ve yedek mantığı

Başvuru `SERIALIZABLE` ya da `SELECT ... FOR UPDATE` ile etkinlik satırı kilitlenerek
alınır:

1. `capacity` sayısına göre `CONFIRMED` sayısı kontrol edilir.
2. Boşsa `CONFIRMED` + bilet kodu üretilir.
3. Doluysa `WAITLIST` + sıra numarası verilir.
4. İptalde ilk yedek `CONFIRMED`'a yükseltilir ve push/e-posta gönderilir.

Aynı kullanıcı–etkinlik çifti `UNIQUE` kısıtıyla korunur; istemci hatası veri bozamaz.

### 7.2. Private erken erişim kuralı

```sql
-- Görünürlük: PUBLIC ise public_opens_at, PRIVATE ise private_opens_at
-- VIP kullanıcı, public_opens_at'ten 48 saat önce görebilir.
```

API katmanında `canViewEvent(user, event)` fonksiyonu tek noktadan uygulanır; mobil,
web ve admin aynı kuralı kullanır.

---

## 8. API taslağı (v1)

| Metot | Yol | Açıklama | Yetki |
| --- | --- | --- | --- |
| POST | `/auth/register` | Kayıt | – |
| POST | `/auth/login` | Giriş | – |
| POST | `/auth/refresh` | Token yenile | Refresh |
| POST | `/auth/verify-email` | E-posta doğrula | – |
| GET | `/me` | Profil + roller | Üye |
| PATCH | `/me` | Profil güncelle | Üye |
| GET | `/feed?cursor=` | Akış | – |
| GET | `/posts/:slug` | Yazı detayı | – |
| GET | `/reels?cursor=` | Reels | – |
| POST | `/reels/:id/like` | Beğeni | Üye |
| GET | `/events?filter=&q=` | Etkinlik listesi | – |
| GET | `/events/:slug` | Etkinlik detayı | – |
| POST | `/events/:id/registrations` | Başvuru | Üye |
| DELETE | `/registrations/:id` | İptal | Sahip |
| GET | `/me/tickets` | Biletler | Üye |
| POST | `/check-in` | QR doğrula | BOARD |
| POST | `/private/applications` | Private başvuru | Üye |
| GET | `/private/me` | Başvuru durumu | Üye |
| GET | `/private/contents` | Kapalı arşiv | VIP |
| GET | `/mentors` | Mentor listesi | VIP |
| POST | `/mentors/:id/bookings` | Randevu | VIP |
| GET | `/games` | Oyun kataloğu | – |
| POST | `/games/scores` | Skor senkron | Üye |
| POST | `/devices` | Push token kaydı | Üye |
| GET | `/admin/registrations` | Başvuru listesi | BOARD |
| POST | `/admin/events` | Etkinlik oluştur | BOARD |
| POST | `/admin/broadcasts` | Duyuru gönder | BOARD |
| POST | `/admin/private/:id/decision` | Private karar | ADMIN |

- Tüm yanıtlar `{ data, meta? }`, hatalar `{ error: { code, message, fields? } }`.
- Sayfalama: cursor tabanlı (`?cursor=...&limit=20`).
- Idempotency: başvuru ve ödeme benzeri POST'larda `Idempotency-Key` başlığı.
- OpenAPI 3.1 sözleşmesi NestJS decorator'larından üretilir; mobil tipler buradan
  codegen ile çıkarılır.

---

## 9. Sosyal medya senkron hattı

```
[Instagram Graph API] ─┐
                       ├─► BullMQ "social-sync" (15 dk)
[LinkedIn Marketing] ──┘        │
                                ├─ yeni gönderi var mı? (source_id)
                                ├─ medya indir → S3 (webp/jpg + poster)
                                ├─ metni normalize et (başlık, excerpt, gövde)
                                ├─ taslak oluştur (status = PENDING)
                                └─ moderatöre bildir
                                          │
                                    onay / red
                                          │
                                    PUBLISHED → feed cache invalidate
```

- API anahtarları şifreli saklanır, yenileme işi ayrı bir worker'dadır.
- Rate limit ve hata durumunda üstel geri çekilme.
- Telif: yalnızca kulübün kendi hesabından gelen içerik alınır; kaynak bağlantısı korunur.
- Instagram "stories" içerikleri arşivlenmez (API kısıtı); yalnızca feed gönderileri.

---

## 10. Offline-first stratejisi

| Veri | Depo | TTL / kural |
| --- | --- | --- |
| Akış ilk 20 gönderi | SQLite + görsel disk cache | 15 dk, arka planda tazele |
| Etkinlik listesi | SQLite | 10 dk, pull-to-refresh |
| Biletler | SQLite (şifreli) | Süresiz; iptalde sil |
| Reels | Yalnızca son 3 video önizleme | 24 saat |
| Oyunlar | Paket + skorlar | Süresiz |
| Profil | MMKV | Oturum boyunca |

- **Outbox deseni:** Çevrimdışıyken oluşan başvuru/skor işlemleri kuyruğa alınır,
  bağlantı gelince sırayla gönderilir. Aynı istek iki kez gitse bile `UNIQUE` ve
  idempotency anahtarı korur.
- **Çakışma:** Sunucu kazanır; yerel taslak kullanıcıya "gönderilemedi" olarak gösterilir.
- **Bilet:** QR, cihazda imzalı olarak saklanır; etkinlik alanında internet olmasa da
  gösterilebilir. Check-in cihazı çevrimdışıysa kayıt kuyruğa alınır.

---

## 11. Güvenlik ve KVKK

- Şifreler Argon2id; e-posta ve telefon alanları veritabanında şifreli (pgcrypto).
- JWT imzası RS256; refresh token rotasyonu ve cihaz bazlı iptal.
- Yetkilendirme API'de; istemci yalnızca UI'ı gizler.
- Rate limit: auth 5/dk, başvuru 10/dk, genel 120/dk (IP + kullanıcı).
- Medya erişimi imzalı URL (5 dk) ve Private içerikte indirme kapalı.
- KVKK: açık rıza kaydı, aydınlatma metni sürümü, silme talebi (30 gün içinde),
  veri işleme envanteri, yurt dışı aktarım (S3/FCM) için hukuki dayanak.
- Loglarda PII maskelenir; `audit_logs` 2 yıl saklanır.
- Mağaza gereksinimleri: Apple gizlilik etiketleri, hesap silme akışı, yaş sınırı.

---

## 12. Performans hedefleri

| Metrik | Hedef |
| --- | --- |
| Soğuk açılış | < 2,0 sn (orta segment Android) |
| Akış ilk kart | < 1,2 sn |
| Reels ilk kare | < 1,0 sn |
| Başvuru yanıtı (p95) | < 400 ms |
| API hata oranı | < %0,5 |
| Çökme oranı | < %0,3 oturum |
| Ortalama paket boyutu | < 90 MB (oyun paketi hariç) |

- Görseller AVIF/WebP, `expo-image` placeholder + blurhash.
- Liste sanallaştırma (`FlashList`), gereksiz re-render engeli.
- API'de N+1 yok; kritik sorgular `EXPLAIN` ile doğrulanır.

---

## 13. Test ve dağıtım

- **Birim:** iş kuralları (kontenjan, erken erişim, rol kontrolü) — Vitest/Jest.
- **Entegrasyon:** API + PostgreSQL (Testcontainers).
- **E2E:** Maestro ile kritik akışlar (giriş, başvuru, bilet, Private).
- **Sözleşme:** OpenAPI şema testi; mobil codegen uyuşmazlığı CI'da kırılır.
- **Dağıtım:** EAS Build → TestFlight / Play Internal → kademeli yayın (%10 → %100).
- **Geri alma:** OTA güncelleme geri alınabilir; sunucu şeması geriye uyumlu migration.

---

## 14. Yol haritası

| Faz | Süre | Kapsam |
| --- | --- | --- |
| **0 — Keşif** | 1 hafta | Marka tokenları, API sözleşmesi, veri modeli, tasarım onayı |
| **1 — MVP** | 6 hafta | Auth, akış, etkinlik listesi/detay, başvuru, bilet, profil, push |
| **2 — Topluluk** | 4 hafta | Reels, sosyal senkron + moderasyon, oyun kataloğu (10 oyun), arama |
| **3 — Private** | 3 hafta | Private başvuru/değerlendirme, erken erişim, kapalı arşiv, mentorluk |
| **4 — Yönetim** | 3 hafta | Board paneli, QR check-in, duyuru, CSV, denetim kaydı |
| **5 — Ölçek** | sürekli | Liderlik tablosu, kişiselleştirme, analitik, A/B test |

**MVP çıkış kriteri:** Bir öğrenci kayıt olup etkinliğe başvuruyor, dijital biletini
görüyor, etkinlik günü QR ile giriş yapıyor. Yönetim başvuruyu ve check-in'i panelden
izleyebiliyor.

---

## 15. Riskler ve önlemler

| Risk | Etki | Önlem |
| --- | --- | --- |
| Instagram/LinkedIn API kısıtı | Akış boş kalır | Editöryel içerik her zaman birincil; sosyal senkron opsiyonel katman |
| Private erken erişim sızıntısı | Üyelik değeri düşer | API'de görünürlük kontrolü, imzalı medya, denetim kaydı |
| Kontenjan yarışı | Çift kayıt / negatif kontenjan | Satır kilidi + UNIQUE + idempotency |
| Offline bilet doğrulama | Giriş kuyruğu | İmzalı QR, çevrimdışı check-in kuyruğu, manuel kod |
| Bildirim yorgunluğu | Opt-out artışı | Segment, sessiz saat, haftalık özet tercihi |
| Mağaza reddi | Gecikme | Hesap silme, gizlilik etiketleri, yaş ve içerik politikası önceden |

---

## 16. Web prototipi ile eşleşme

| Web (mevcut) | Mobil (hedef) |
| --- | --- |
| `js/data.js` → `EVENTS` | `events` + `event_speakers` tabloları, `/events` |
| Başvuru modalı + `localStorage` | `/events/:id/registrations`, `registrations` |
| `MEC-XXXX` bilet kodu | `ticket_code` + imzalı QR |
| Blog kartları + modal | `posts`, `/feed`, `/posts/:slug` |
| Private formu | `private_memberships`, `/private/applications` |
| 10 oyun kartı | `games`, offline paket, `game_scores` |
| Tasarım tokenları (`:root`) | React Native tema dosyası (aynı palet ve ölçek) |

Böylece web prototipi; mobil uygulamanın içerik, dil ve görsel sözleşmesinin çalışan
bir referansı olarak kullanılabilir.
