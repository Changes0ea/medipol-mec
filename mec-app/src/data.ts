/**
 * Medipol MEC — içerik katmanı
 * Web prototipindeki js/data.js ile aynı içerik; mobil tarafta tiplenmiş hâli.
 * Prototipte statik. Üretimde /api/v1 uç noktalarından beslenecek.
 */

export type EventCategory =
  | "Zirve"
  | "Workshop"
  | "Sohbet"
  | "Kariyer"
  | "Şirket Gezisi"
  | "Private";

export type MecEvent = {
  id: string;
  slug: string;
  title: string;
  category: EventCategory;
  date: string; // ISO
  endDate: string;
  location: string;
  city: string;
  description: string;
  speakers: string[];
  seats: number;
  filled: number;
  price: string;
  private?: boolean;
  saveTheDate?: boolean;
  featured?: boolean;
  cover: number | null;
};

export type MecPost = {
  id: string;
  slug: string;
  title: string;
  category: "Etkinlik" | "Röportaj" | "Rehber" | "Topluluk" | "Hikâye" | "Analiz";
  date: string;
  read: string;
  excerpt: string;
  body: string[];
  image: number | null;
  source: "EDITORIAL" | "INSTAGRAM" | "LINKEDIN";
};

export type MecGame = {
  id: string;
  name: string;
  genre: string;
  desc: string;
  playable: boolean;
  accent: string;
  minutes: number;
};

const IMG = {
  brand01: require("../assets/images/brand-01.jpg"),
  brand02: require("../assets/images/brand-02.jpg"),
  brand03: require("../assets/images/brand-03.jpg"),
  brandHero: require("../assets/images/brand-hero.jpg"),
  privateStory: require("../assets/images/mec-private-story.jpg"),
  privateLogo: require("../assets/images/mec-private-logo.jpg"),
};

export const LOGO = require("../assets/logo-full.png");
export const APP_ICON = require("../assets/icon.png");

export const EVENTS: MecEvent[] = [
  {
    id: "evt-001",
    slug: "c-level-26",
    title: "MEC Talks C-LEVEL'26",
    category: "Zirve",
    date: "2026-12-03T11:00:00+03:00",
    endDate: "2026-12-03T16:00:00+03:00",
    location: "Güney Kampüs · Fuaye Alanı",
    city: "Beykoz, İstanbul",
    description:
      "Havacılıktan e-ticarete, perakendeden hızlı tüketime uzanan beş C-level yönetici; marka kurma, finansal dönüşüm ve büyüme stratejilerini öğrencilerle paylaştı. 50'den fazla marka stant açtı.",
    speakers: ["THY", "PIN Drinks", "Boyner", "Doğanay", "HepsiJET"],
    seats: 600,
    filled: 600,
    price: "Ücretsiz",
    featured: true,
    cover: IMG.brand01,
  },
  {
    id: "evt-002",
    slug: "founders-night-marka",
    title: "Founders Night: Sıfırdan Marka",
    category: "Sohbet",
    date: "2026-12-18T18:30:00+03:00",
    endDate: "2026-12-18T21:00:00+03:00",
    location: "Güney Kampüs · Giriş Kat",
    city: "Beykoz, İstanbul",
    description:
      "PIN Drinks Genel Müdürü Emre Sever ile 'Türkiye'de yapılmayanı yapma' üzerine samimi bir akşam sohbeti. Sektörde büyük markalarla rekabet, e-ticaret ve cesaret üzerine notlar.",
    speakers: ["Emre Sever · PIN Drinks"],
    seats: 120,
    filled: 84,
    price: "Ücretsiz",
    featured: true,
    cover: IMG.brand02,
  },
  {
    id: "evt-003",
    slug: "mec-in-business-mavi",
    title: "MEC in Business · Mavi",
    category: "Şirket Gezisi",
    date: "2027-01-09T10:00:00+03:00",
    endDate: "2027-01-09T14:00:00+03:00",
    location: "Mavi Genel Merkez",
    city: "İstanbul",
    description:
      "Perakendenin dijital dönüşümünü yerinde gör. Mavi ekibinin marka, e-ticaret ve müşteri deneyimi ekipleriyle atölye formatında bir gün. Kontenjan sınırlıdır.",
    speakers: ["Mavi yönetim ekibi"],
    seats: 40,
    filled: 31,
    price: "Ücretsiz",
    cover: IMG.brand03,
  },
  {
    id: "evt-004",
    slug: "girisimcilik-101",
    title: "Girişimcilik 101: Fikirden Prototipe",
    category: "Workshop",
    date: "2027-01-15T17:00:00+03:00",
    endDate: "2027-01-15T20:00:00+03:00",
    location: "Kuzey Kampüs · MEC Lab",
    city: "Beykoz, İstanbul",
    description:
      "İki saatte problem tanımı, müşteri görüşmesi ve tıklanabilir prototip. Ekipler halinde çalışıyoruz; laptop ve merak getirmen yeterli. Çıktı: yatırımcıya anlatılabilir tek sayfalık fikir.",
    speakers: ["MEC Girişimcilik Ekibi", "Konuk mentor"],
    seats: 90,
    filled: 61,
    price: "Ücretsiz",
    cover: IMG.brandHero,
  },
  {
    id: "evt-005",
    slug: "private-founder-dinner",
    title: "MEC Private · Founder Dinner",
    category: "Private",
    date: "2027-01-22T19:30:00+03:00",
    endDate: "2027-01-22T22:30:00+03:00",
    location: "Konum onay sonrası paylaşılır",
    city: "İstanbul",
    description:
      "12 kişilik kapalı masa. Erken aşama kurucular, aile şirketi temsilcileri ve yatırımcılarla yemek eşliğinde yapılandırılmış networking. Yalnızca MEC Private üyelerine açıktır.",
    speakers: ["MEC Private Circle"],
    seats: 12,
    filled: 9,
    price: "Private",
    private: true,
    cover: IMG.privateStory,
  },
  {
    id: "evt-006",
    slug: "cv-linkedin-lab",
    title: "CV & LinkedIn Lab",
    category: "Kariyer",
    date: "2027-02-05T16:00:00+03:00",
    endDate: "2027-02-05T18:00:00+03:00",
    location: "Online · Zoom",
    city: "Her yerden",
    description:
      "İK uzmanlarının gözünden CV taraması, LinkedIn profil optimizasyonu ve 30 saniyelik kendini anlatma egzersizi. Etkinlik öncesi CV'ni yükleyebilirsin.",
    speakers: ["Kurumsal İK profesyonelleri"],
    seats: 300,
    filled: 122,
    price: "Ücretsiz",
    cover: null,
  },
  {
    id: "evt-007",
    slug: "c-level-27",
    title: "MEC Talks C-LEVEL'27",
    category: "Zirve",
    date: "2027-12-02T10:00:00+03:00",
    endDate: "2027-12-02T16:00:00+03:00",
    location: "Güney Kampüs · Kongre Merkezi",
    city: "Beykoz, İstanbul",
    description:
      "Yılın imza etkinliği geri dönüyor. Yeni dönemin C-level konuşmacıları, marka stantları ve kariyer görüşmeleriyle Türkiye'nin iş dünyasını kampüse taşıyoruz. Kontenjanlar açıldığında ilk sen haberdar ol.",
    speakers: ["Açıklanacak"],
    seats: 800,
    filled: 0,
    price: "Ücretsiz",
    featured: true,
    saveTheDate: true,
    cover: IMG.brand01,
  },
];

export const POSTS: MecPost[] = [
  {
    id: "post-001",
    slug: "c-level-26-50-marka",
    title: "C-LEVEL'26: 50'den fazla marka aynı çatı altında",
    category: "Etkinlik",
    date: "2026-12-04",
    read: "4 dk",
    excerpt:
      "Türk Hava Yolları'ndan HepsiJET'e, Boyner'den Doğanay'a uzanan beş güçlü isim; tek bir gün, tek bir soru etrafında buluştu: değişen iş dünyasında nasıl kalıcı değer üretilir?",
    image: IMG.brand01,
    source: "EDITORIAL",
    body: [
      "İstanbul Medipol Üniversitesi Güney Kampüsü, 3 Aralık'ta iş dünyasının üst düzey yöneticilerini ağırladı. MEC'in imza etkinliği C-LEVEL'26, 50'den fazla markanın stant açtığı fuaye alanı ve beş ayrı oturumla tamamlandı.",
      "Türk Hava Yolları Mali İşler Genel Müdür Yardımcısı Doç. Dr. Zekeriya Demir havacılıkta kurumsal finans liderliğini; PIN Drinks Genel Müdürü Emre Sever sıfırdan marka kurmayı; Boyner Büyük Mağazacılık Mali İşler Genel Müdür Yardımcısı Emel Sayınataç perakendede finansal dönüşümü anlattı.",
      "Doğanay Genel Müdürü Ege Ermeç hızlı tüketimde köklü marka yönetimini, HepsiJET Genel Müdürü Atilla Alver ise e-ticaret lojistiğinde büyüme stratejilerini öğrencilerle paylaştı.",
      "Etkinliğin en güçlü çıktısı, oturum aralarında kurulan doğrudan temaslar oldu. Öğrenciler stantlarda marka temsilcileriyle görüşerek staj ve kariyer fırsatlarını ilk ağızdan dinledi.",
    ],
  },
  {
    id: "post-002",
    slug: "emre-sever-egitim-sinirlamasin",
    title: "Emre Sever: “Eğitiminizin sizi sınırlamasına izin vermeyin”",
    category: "Röportaj",
    date: "2026-12-02",
    read: "6 dk",
    excerpt:
      "PIN Drinks'in kurucusu, büyük markalarla rekabet etmenin tek yolunu anlattı: Türkiye'de yapılmayanı yapmak, uçlarda dolaşmak ve risk almaktan korkmamak.",
    image: IMG.brand02,
    source: "LINKEDIN",
    body: [
      "“Türkiye'de yapılmayanı yapma” mottosuyla yola çıktık. Sektördeki büyük markalarla aynı oyunu oynayarak kazanamazdık; bu yüzden e-ticaret üzerinden satış yapmaya karar verdik ve kısa sürede pek çok şehirde ürün satışı gerçekleştirdik.",
      "Öğrencilere en net tavsiyesi şuydu: “Eğitiminizin sizi sınırlamasına izin vermeyin, uçlarda dolaşın. Sizi kısıtlayan hiçbir şeye izin vermeyin ve risk almaktan korkmayın.”",
      "Sever'e göre girişimcilik bir fikir yarışı değil, uygulama disiplini. Hızlı denemek, geri bildirimi dinlemek ve ürünü pazara en yakın noktada kurmak; markanın ilk yılındaki en kritik üç karar.",
      "Söyleşinin tamamı ve öğrenci sorularına verdiği yanıtlar, MEC Private üyeleri için uygulama içindeki özel içerik arşivinde yayınlanacak.",
    ],
  },
  {
    id: "post-003",
    slug: "7-gunluk-fikir-dogrulama",
    title: "Girişimcinin 7 günlük fikir doğrulama çerçevesi",
    category: "Rehber",
    date: "2026-11-28",
    read: "8 dk",
    excerpt:
      "Bir haftada fikrini test etmenin, yanlış varsayımları erken öldürmenin ve doğru müşteriyle konuşmanın uygulanabilir planı.",
    image: null,
    source: "EDITORIAL",
    body: [
      "Girişimcilikte en pahalı hata, kimsenin istemediği bir ürünü mükemmelleştirmek. Bu yüzden ilk haftanın hedefi kod yazmak değil; doğru soruları sormak.",
      "1. Gün: Problemi tek cümlede yaz. 2. Gün: Bu problemden en çok etkilenen 10 kişiyi listele. 3. Gün: Beş kişiyle 20 dakikalık görüşme yap, çözümünü değil problemini anlat.",
      "4. Gün: Mevcut alternatifleri ve maliyetlerini haritalandır. 5. Gün: En riskli varsayımını seç ve onu test edecek en küçük deneyi tasarla. 6. Gün: Landing page, anket veya manuel hizmetle talebi ölç.",
      "7. Gün: Öğrendiklerini tek sayfada topla. Devam kararı net olsun: pivot, ısrar veya bırak. MEC Girişimcilik 101 atölyesinde bu çerçeveyi ekipler halinde uyguluyoruz.",
    ],
  },
  {
    id: "post-004",
    slug: "mec-private-erken-erisim",
    title: "MEC Private: erken erişimin perde arkası",
    category: "Topluluk",
    date: "2026-11-21",
    read: "3 dk",
    excerpt:
      "Kapalı devre etkinlikler, kontenjan önceliği ve mentorluk ağı. MEC Private tam olarak kime, nasıl açılıyor?",
    image: IMG.privateStory,
    source: "INSTAGRAM",
    body: [
      "MEC Private, kulübün en yoğun dönemlerinde bile küçük ve nitelikli bir çevre korumak için tasarlandı. Üyelik; başvuru, referans ve dönemlik değerlendirme ile ilerliyor.",
      "Ayrıcalıkların ilk katmanı erken erişim: C-LEVEL ve Founders Night gibi etkinliklerde kontenjanlar genel katılıma açılmadan 48 saat önce Private üyelerine açılıyor.",
      "İkinci katman kapalı içerik: konuşmacı oturumlarının tam kayıtları, vaka çalışmaları ve mentor ofis saatleri uygulama içinde yalnızca Private sekmesinde yayınlanıyor.",
      "Üçüncü katman ise ağ: her dönem 12 kişilik Founder Dinner masaları, sektör bazlı küçük buluşmalar ve mezun-mentör eşleşmeleri. Başvuru formu mec-private sayfasında.",
    ],
  },
  {
    id: "post-005",
    slug: "kampusden-sahaya-3-girisim",
    title: "Kampüsten sahaya: üç öğrenci girişimi",
    category: "Hikâye",
    date: "2026-11-14",
    read: "5 dk",
    excerpt:
      "MEC atölyelerinden çıkıp ilk müşterisini bulan üç ekip; neyi yanlış yaptıklarını ve neyi erken fark ettiklerini anlatıyor.",
    image: IMG.brand03,
    source: "EDITORIAL",
    body: [
      "Üç ekip de aynı yerden başladı: bir problem, birkaç kullanıcı görüşmesi ve çok fazla belirsizlik. Ortak noktaları, ilk sürümü küçük tutmalarıydı.",
      "Birinci ekip kampüs içi kargo teslimatını manuel yürüttü; ikinci ekip ders notu paylaşımını WhatsApp grubuyla test etti; üçüncü ekip ise yerel kahveciler için dijital sadakat kartını tek sayfalık bir formla doğruladı.",
      "Üçünün de söylediği aynı: 'Fikri anlatmak kolay, ilk on kullanıcıyı bulmak zor.' Bu yüzden MEC mentorluk masalarında önce dağıtım kanalını konuşuyoruz, ürün özelliklerini sonra.",
    ],
  },
  {
    id: "post-006",
    slug: "c-level-nedir",
    title: "C-Level nedir? Kurumsal liderlik merdiveni",
    category: "Analiz",
    date: "2026-11-07",
    read: "4 dk",
    excerpt:
      "CEO, CFO, COO ve CMO… Unvanların ötesinde bu rollerin günlük işi ne, kariyer basamakları nasıl işliyor?",
    image: IMG.brandHero,
    source: "LINKEDIN",
    body: [
      "C-Level (Chief Level), bir şirketin en üst yönetim katmanını tanımlar. CEO strateji ve bütünün sorumluluğunu taşırken CFO sermaye ve finansal disiplini, COO operasyonu, CMO ise pazar ve marka büyümesini yönetir.",
      "Bu rollere giden yol tek bir merdiven değil. Finanstan gelen bir profesyonel CFO koltuğuna ilerlerken, üründen gelen bir lider CPO veya CEO koltuğuna oturabiliyor. Ortak payda: P&L okuryazarlığı, ekip kurma ve belirsizlik altında karar verme.",
      "C-LEVEL etkinliklerinin öğrenciler için değeri tam burada başlıyor: unvanın değil kararın nasıl alındığını, gerçek vaka ve kırılma anları üzerinden dinlemek.",
    ],
  },
];

export const GAMES: MecGame[] = [
  { id: "g01", name: "MEC Run", genre: "Sonsuz koşu", desc: "Kampüste engelleri aş, ipucu topla.", playable: false, accent: "#2F6BFF", minutes: 3 },
  { id: "g02", name: "Pitch Match", genre: "Hafıza", desc: "Yatırımcı–girişimci eşlerini eşleştir.", playable: true, accent: "#7FB4FF", minutes: 4 },
  { id: "g03", name: "Bütçe Ustası", genre: "Strateji", desc: "Kısıtlı bütçeyle ayı kapat.", playable: false, accent: "#46E0A8", minutes: 5 },
  { id: "g04", name: "Unicorn Merge", genre: "Bulmaca", desc: "Aynı fikirleri birleştir, unicorn yap.", playable: false, accent: "#8E7BFF", minutes: 4 },
  { id: "g05", name: "Kule Kur", genre: "Fizik", desc: "Dengeli bir ekip kulesi inşa et.", playable: false, accent: "#5AC8FA", minutes: 3 },
  { id: "g06", name: "Fikir Labirenti", genre: "Labirent", desc: "Doğru sorularla çıkışı bul.", playable: false, accent: "#FFB35C", minutes: 4 },
  { id: "g07", name: "404 Refleks", genre: "Refleks", desc: "Bozulan sunucuyu zamanında düzelt.", playable: true, accent: "#FF6B81", minutes: 2 },
  { id: "g08", name: "Kelime Borsası", genre: "Kelime", desc: "Harflerle en değerli terimi üret.", playable: false, accent: "#C8A2FF", minutes: 4 },
  { id: "g09", name: "Kargo Kaçış", genre: "Aksiyon", desc: "Paketleri süre dolmadan teslim et.", playable: false, accent: "#FFD166", minutes: 3 },
  { id: "g10", name: "Founder Quiz", genre: "Bilgi", desc: "Girişimcilik tarihinden 60 soru.", playable: true, accent: "#46E0A8", minutes: 5 },
];

export const PARTNERS = [
  "Türkiye Sigorta", "Türk Hava Yolları", "Boyner", "HepsiJET", "PIN Drinks",
  "Doğanay", "PwC Türkiye", "BYD", "Microsoft", "Eczacıbaşı", "Mavi", "pladis",
];

export const PRIVATE_PERKS = [
  { title: "48 saat erken erişim", desc: "Kontenjanlar genel katılıma açılmadan önce Private üyelerine açılır.", icon: "clock" as const },
  { title: "Kapalı içerik arşivi", desc: "Konuşma kayıtları, vaka çalışmaları ve mentor notları.", icon: "play" as const },
  { title: "Mentor ofis saatleri", desc: "Her ay 20 dakikalık birebir mentorluk görüşmeleri.", icon: "users" as const },
  { title: "Founder Dinner", desc: "12 kişilik kapalı masalarda kurucu ve yatırımcılarla ağ.", icon: "spark" as const },
];

export const PRIVATE_EARLY = [
  { day: "22", month: "OCA", title: "Founder Dinner · Kış Masası", meta: "12 kişi · konum onay sonrası" },
  { day: "05", month: "ŞUB", title: "CV & LinkedIn Lab · Private tur", meta: "20 kişi · online" },
  { day: "19", month: "ŞUB", title: "Startup Hukuku · Kapalı oturum", meta: "30 kişi · MEC Lab" },
];

export const QUIZ = [
  {
    q: "Bir girişimcinin ilk yatırım turu genellikle hangi aşamada gelir?",
    options: ["Seed / Pre-seed", "Series C", "IPO", "Buyout"],
    answer: 0,
  },
  {
    q: "C-Level unvanlardan hangisi şirketin finansal disiplininden sorumludur?",
    options: ["CMO", "CFO", "CPO", "CHRO"],
    answer: 1,
  },
  {
    q: "MEC'in imza etkinliğinin adı nedir?",
    options: ["MEC Summit", "C-LEVEL", "Founders Week", "Business Camp"],
    answer: 1,
  },
  {
    q: "Ürün–pazar uyumunu ölçmenin en güçlü sinyali hangisidir?",
    options: ["Logo tasarımı", "Organik tekrar kullanım", "Çalışan sayısı", "Ofis büyüklüğü"],
    answer: 1,
  },
  {
    q: "“Runway” neyi ifade eder?",
    options: ["Nakitin kaç ay yettiği", "Pazar büyüklüğü", "Ekip sayısı", "Marka bilinirliği"],
    answer: 0,
  },
];
