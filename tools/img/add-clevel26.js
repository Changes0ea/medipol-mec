const fs = require("fs");
const p = "C:/Users/Xaser/Documents/Medipolmec/medipolmec.com/js/data.js";
let s = fs.readFileSync(p, "utf8");

if (s.includes('slug: "c-level-26"')) {
  console.log("C-LEVEL'26 zaten var, atlanıyor.");
  process.exit(0);
}

const eventBlock = `    {
      id: "evt-01b",
      slug: "c-level-26",
      title: "MECTalks C-LEVEL'26",
      category: "Zirve",
      date: "2026-12-03T10:00:00+03:00",
      endDate: "2026-12-03T16:00:00+03:00",
      status: "past",
      location: "Güney Kampüs · Kongre Merkezi",
      city: "Beykoz, İstanbul",
      social: { platform: "instagram", url: "https://www.instagram.com/p/DgUkFurISQu/", handle: "@medipolmec" },
      cover: "assets/img/ig-c-level-26.jpg",
      description:
        "Zirveyi ilk kez kampüsün kalbine taşıdık. Türkiye'nin önde gelen şirketlerinden beş C-level yönetici; havacılıkta kurumsal finans, perakendede dönüşüm, hızlı tüketimde marka yönetimi ve e-ticaret lojistiğinde büyümeyi öğrencilerle paylaştı. 50'den fazla marka stant açtı.",
      highlights: [
        "Medipol tarihinde bir ilk: zirve Güney Kampüs'te",
        "5 C-level konuşmacı · 50+ marka standı",
        "600+ öğrenci katılımı",
      ],
      speakers: [
        { name: "Doç. Dr. Zekeriya Demir", title: "Türk Hava Yolları · Mali İşler Genel Müdür Yardımcısı" },
        { name: "Emre Sever", title: "PIN Drinks · Genel Müdür" },
        { name: "Emel Sayınataç", title: "Boyner Büyük Mağazacılık · Mali İşler Genel Müdür Yardımcısı" },
        { name: "Ege Ermeç", title: "Doğanay · Genel Müdür" },
        { name: "Atilla Alver", title: "HepsiJET · Genel Müdür" },
      ],
      sponsors: [
        { name: "Türk Hava Yolları", role: "Konuşmacı" },
        { name: "PIN Drinks", role: "Konuşmacı" },
        { name: "Boyner", role: "Konuşmacı" },
        { name: "Doğanay", role: "Konuşmacı" },
        { name: "HepsiJET", role: "Konuşmacı" },
      ],
      sdg: [17, 10],
      seats: 600,
      filled: 600,
      price: "Ücretsiz",
      featured: true,
    },
`;

const anchor = '    {\n      id: "evt-02",\n      slug: "liderlikte-ve-ekonomide-kadin",';
if (!s.includes(anchor)) {
  console.error("Ekleme noktası bulunamadı!");
  process.exit(1);
}
s = s.replace(anchor, eventBlock + anchor);

/* Blog yazısı */
const postBlock = `    {
      id: "post-01b",
      slug: "c-level-26-ziyve-kampusun-kalbinde",
      eventSlug: "c-level-26",
      title: "C-LEVEL'26: zirve ilk kez kampüsün kalbinde",
      category: "Etkinlik",
      date: "2026-12-05",
      read: "5 dk",
      cover: "assets/img/ig-c-level-26.jpg",
      excerpt:
        "Medipol tarihinde bir ilk: MECTalks C-LEVEL'26, Güney Kampüs'te 5 C-level yönetici ve 50'den fazla marka standıyla gerçekleşti. Havacılıktan e-ticarete uzanan beş oturum.",
      sdg: [17, 10],
      social: { platform: "instagram", url: "https://www.instagram.com/p/DgUkFurISQu/", handle: "@medipolmec" },
      body: [
        "3 Aralık 2026'da Güney Kampüs Kongre Merkezi'nde düzenlenen MECTalks C-LEVEL'26, kulübün imza etkinliğini ilk kez kampüsün merkezine taşıdı. Gün boyunca 600'ü aşkın öğrenci beş oturumu takip etti, 50'den fazla marka stant açtı.",
        "Türk Hava Yolları Mali İşler Genel Müdür Yardımcısı Doç. Dr. Zekeriya Demir, havacılık gibi sermaye yoğun bir sektörde kurumsal finansın nasıl bir kaldıraç işlevi gördüğünü anlattı.",
        "PIN Drinks Genel Müdürü Emre Sever sıfırdan marka kurmayı; Boyner Büyük Mağazacılık Mali İşler Genel Müdür Yardımcısı Emel Sayınataç perakendede finansal dönüşümü; Doğanay Genel Müdürü Ege Ermeç hızlı tüketimde köklü marka yönetimini aktardı.",
        "HepsiJET Genel Müdürü Atilla Alver ise e-ticaret lojistiğinde büyümenin operasyonel sınırlarını ve son kilometre maliyetini öğrencilerle paylaştı.",
        "Günün en güçlü çıktısı oturumlar değil, aralarda kurulan temaslar oldu: öğrenciler stantlarda marka temsilcileriyle doğrudan görüşerek staj ve kariyer fırsatlarını ilk ağızdan dinledi.",
      ],
    },
`;

const postAnchor = '    {\n      id: "post-02",';
if (s.includes(postAnchor)) {
  s = s.replace(postAnchor, postBlock + postAnchor);
} else {
  console.error("Blog ekleme noktası bulunamadı, sadece etkinlik eklendi.");
}

fs.writeFileSync(p, s, "utf8");
console.log("C-LEVEL'26 etkinliği ve blog yazısı eklendi.");
