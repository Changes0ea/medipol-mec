import bcrypt from "bcryptjs";
import { pool, query, queryOne } from "../src/db";

/**
 * Demo veri: 4 modülü denemek için yeterli çekirdek.
 *   - Süper admin + yönetici + icra ekibi + VIP + standart üye
 *   - 3 etkinlik, 6 bilet (biri giriş yapmış)
 *   - 2 blog yazısı, 1 reels
 *
 * Çalıştır: npm run db:seed
 */
const PASSWORD = process.env.SEED_PASSWORD ?? "MecDemo!2026";

type SeedUser = {
  email: string;
  name: string;
  studentNo: string;
  roles: string[];
};

const USERS: SeedUser[] = [
  { email: "admin@medipolmec.com", name: "Süper Admin", studentNo: "0000001", roles: ["SUPER_ADMIN"] },
  { email: "yonetim@medipolmec.com", name: "Yönetim Kurulu", studentNo: "0000002", roles: ["MANAGER", "MEMBER"] },
  { email: "icra@medipolmec.com", name: "İcra Ekibi", studentNo: "0000003", roles: ["CREW", "MEMBER"] },
  { email: "private@medipolmec.com", name: "Private Üye", studentNo: "20240001", roles: ["VIP", "MEMBER"] },
  { email: "uye@medipolmec.com", name: "Standart Üye", studentNo: "20240002", roles: ["MEMBER"] },
];

async function upsertUser(u: SeedUser, hash: string) {
  const existing = await queryOne<{ id: string }>(`select id from users where email = $1`, [u.email]);
  if (existing) {
    await query(
      `update users set full_name = $1, student_no = $2, status = 'active' where id = $3`,
      [u.name, u.studentNo, existing.id]
    );
    return existing.id;
  }
  const rows = await query<{ id: string }>(
    `insert into users (email, password_hash, full_name, student_no, department, email_verified)
     values ($1,$2,$3,$4,'İşletme',true) returning id`,
    [u.email, hash, u.name, u.studentNo]
  );
  return rows[0].id;
}

async function main() {
  const hash = await bcrypt.hash(PASSWORD, 12);

  const ids: Record<string, string> = {};
  for (const u of USERS) {
    const id = await upsertUser(u, hash);
    ids[u.email] = id;
    for (const role of u.roles) {
      await query(
        `insert into user_roles (user_id, role, granted_by) values ($1,$2::app_role,$3)
         on conflict (user_id, role) do nothing`,
        [id, role, ids["admin@medipolmec.com"] ?? id]
      );
    }
    console.log(`[seed] ${u.email} → ${u.roles.join(", ")}`);
  }

  // Etkinlikler
  const events = [
    {
      slug: "c-level-27",
      title: "MECTalks C-LEVEL'27",
      summary: "Yılın imza zirvesi: 5 C-level konuşmacı, 50+ marka standı.",
      category: "Zirve",
      startsAt: "2027-12-02T10:00:00+03:00",
      endsAt: "2027-12-02T16:00:00+03:00",
      location: "Güney Kampüs · Kongre Merkezi",
      capacity: 800,
      status: "published",
      sdgs: [17, 10],
    },
    {
      slug: "pazarlama-zirvesi",
      title: "MEC-Talks Pazarlama Zirvesi",
      summary: "Beş CMO; veri, sadakat ve yeni tüketici.",
      category: "Zirve",
      startsAt: "2026-04-22T11:00:00+03:00",
      endsAt: "2026-04-22T16:00:00+03:00",
      location: "Güney Kampüs · Konferans Salonu",
      capacity: 450,
      status: "published",
      sdgs: [17],
    },
    {
      slug: "founders-night",
      title: "Founders Night: Sıfırdan Marka",
      summary: "PIN Drinks Genel Müdürü Emre Sever ile samimi bir akşam.",
      category: "Sohbet",
      startsAt: "2026-12-18T18:30:00+03:00",
      endsAt: "2026-12-18T21:00:00+03:00",
      location: "Güney Kampüs · Giriş Kat",
      capacity: 120,
      status: "pending", // İcra Ekibi oluşturdu, yönetici onayı bekliyor
      sdgs: [17],
    },
  ];

  const adminId = ids["admin@medipolmec.com"];
  const crewId = ids["icra@medipolmec.com"];

  for (const e of events) {
    const existing = await queryOne<{ id: string }>(`select id from events where slug = $1`, [e.slug]);
    let eventId = existing?.id;

    if (!eventId) {
      const rows = await query<{ id: string }>(
        `insert into events
           (slug, title, summary, category, starts_at, ends_at, location_name, city,
            capacity, status, created_by, approved_by, approved_at)
         values ($1,$2,$3,$4,$5,$6,$7,'Beykoz, İstanbul',$8,$9::content_status,$10,$11,$12)
         returning id`,
        [
          e.slug,
          e.title,
          e.summary,
          e.category,
          e.startsAt,
          e.endsAt,
          e.location,
          e.capacity,
          e.status,
          crewId,
          e.status === "published" ? adminId : null,
          e.status === "published" ? new Date().toISOString() : null,
        ]
      );
      eventId = rows[0].id;
      for (const sdg of e.sdgs) {
        await query(`insert into event_sdgs (event_id, sdg_no) values ($1,$2) on conflict do nothing`, [
          eventId,
          sdg,
        ]);
      }
      console.log(`[seed] etkinlik: ${e.title} (${e.status})`);
    }
  }

  const cLevel = await queryOne<{ id: string }>(`select id from events where slug = 'c-level-27'`);

  // Biletler
  const tickets = [
    { name: "Elif Yalçın", email: "elif@medipol.edu.tr", no: "20240112", vip: false, checkedIn: false },
    { name: "Mert Aydın", email: "mert@medipol.edu.tr", no: "20230884", vip: true, checkedIn: true },
    { name: "Zeynep Kara", email: "zeynep@medipol.edu.tr", no: "20241205", vip: true, checkedIn: false },
    { name: "Kerem Şahin", email: "kerem@medipol.edu.tr", no: "20230047", vip: false, checkedIn: false },
  ];

  if (cLevel) {
    for (const t of tickets) {
      const exists = await queryOne(`select id from registrations where ticket_code = $1`, [
        `DEMO-${t.no}`,
      ]);
      if (exists) continue;
      const rows = await query<{ id: string }>(
        `insert into registrations
           (event_id, ticket_code, holder_name, holder_email, holder_phone, holder_student_no,
            holder_department, is_vip, status, source, qr_payload, checked_in_at, checked_in_by)
         values ($1,$2,$3,$4,'05551112233',$5,'İşletme',$6,$7::registration_status,'import',$8,$9,$10)
         returning id`,
        [
          cLevel.id,
          `DEMO-${t.no}`,
          t.name,
          t.email,
          t.no,
          t.vip,
          t.checkedIn ? "checked_in" : "confirmed",
          "demo-payload",
          t.checkedIn ? new Date().toISOString() : null,
          t.checkedIn ? crewId : null,
        ]
      );
      if (t.checkedIn) {
        await query(
          `insert into checkin_logs (registration_id, action, actor_id, note)
           values ($1,'checked_in',$2,'Seed verisi')`,
          [rows[0].id, crewId]
        );
      }
    }
    console.log("[seed] biletler hazır");
  }

  // Blog
  const posts = [
    {
      slug: "c-level-26-ziyve-kampusun-kalbinde",
      title: "C-LEVEL'26: zirve ilk kez kampüsün kalbinde",
      excerpt: "5 C-level yönetici, 800+ katılımcı ve 50+ marka standı.",
      body: [
        "Güney Kampüs Kongre Merkezi'nde düzenlenen C-LEVEL'26, imza etkinliği ilk kez kampüsün merkezine taşıdı.",
        "THY, PIN Drinks, Boyner, Doğanay ve HepsiJET yöneticileri oturumlarda konuştu.",
      ],
      sdgs: [17, 10],
    },
    {
      slug: "case-challenge-48-saat",
      title: "Case Challenge: 48 saatte gerçek bir marka problemi",
      excerpt: "Takımlar Pin Drinks'in gerçek iş problemine çözüm üretti.",
      body: ["İki günlük vaka yarışmasında jüri uygulanabilirliği ölçtü."],
      sdgs: [17],
    },
  ];

  for (const p of posts) {
    await query(
      `insert into posts (slug, title, excerpt, body, category, sdgs, status, author_id, approved_by, approved_at, published_at)
       values ($1,$2,$3,$4::jsonb,'Etkinlik',$5,'published',$6,$6,now(),now())
       on conflict (slug) do nothing`,
      [p.slug, p.title, p.excerpt, JSON.stringify(p.body), p.sdgs, adminId]
    );
  }
  console.log("[seed] blog yazıları hazır");

  // Demo reels (Drive olmadan akışı görmek için)
  await query(
    `insert into reels (title, caption, source, video_url, poster_url, duration_ms, width, height, aspect, status, published_at)
     values ('Sahne arkası: C-LEVEL', 'MEC Reels demo kaydı', 'manual',
             'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
             null, 15000, 1280, 720, '16:9', 'published', now())
     on conflict do nothing`
  );

  const admin = await queryOne(`select count(*)::int as c from users`);
  console.log(`\n[seed] bitti. ${admin?.c} kullanıcı. Giriş şifresi: ${PASSWORD}`);
  console.log("  admin@medipolmec.com    → süper admin");
  console.log("  yonetim@medipolmec.com  → yönetici");
  console.log("  icra@medipolmec.com     → icra ekibi");
  console.log("  private@medipolmec.com  → VIP");
  console.log("  uye@medipolmec.com      → standart üye\n");

  await pool.end();
}

void main().catch(async (err) => {
  console.error("[seed] hata:", err);
  await pool.end().catch(() => undefined);
  process.exit(1);
});
