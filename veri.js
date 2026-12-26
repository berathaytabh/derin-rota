// © 2026 Berat Hayta. Tüm hakları saklıdır. Bkz. LICENSE.txt
// Dalış noktaları. Konumlar yaklaşıktır (yüzlerce metre şaşabilir); tam iniş noktasını dalış merkezi verir.
// d: en çok derinlik (m), s: 1 başlangıç (Open Water), 2 orta (Advanced), 3 ileri / izinli, g: giriş (k kıyı, t tekne)
// t: resif, duvar, batık, mağara, kanyon, ada
const NOKTALAR = [
  // Akdeniz: Kaş ve çevresi
  { ad: "Kanyon", yer: "Kaş", lat: 36.1880, lon: 29.6140, d: 40, s: 2, g: "t", t: "kanyon", n: "Kayalık bir yarıktan aşağı inilir, sonunda açık maviye çıkılır." },
  { ad: "Büyük Çakıl", yer: "Kaş", lat: 36.1868, lon: 29.6260, d: 30, s: 1, g: "t", t: "resif", n: "Sığdan derine inen kayalık yamaç. Eğitim dalışlarında sık kullanılır." },
  { ad: "Uçak Batığı (C-47 Dakota)", yer: "Kaş", lat: 36.1905, lon: 29.6316, d: 22, s: 2, g: "t", t: "batık", n: "Dalış için batırılmış askerî kargo uçağı." },
  { ad: "Güvercin Adası", yer: "Kaş", lat: 36.1903, lon: 29.6319, d: 25, s: 1, g: "t", t: "ada", n: "Korunaklı, sakin, kalabalık balık sürüleri." },
  { ad: "Limanağzı Feneri", yer: "Kaş", lat: 36.1842, lon: 29.6371, d: 35, s: 2, g: "t", t: "duvar", n: "Burnun önünde dik duvar. Rüzgârlı günde akıntı olabilir." },
  { ad: "Uçan Balık", yer: "Kaş", lat: 36.1840, lon: 29.6050, d: 30, s: 2, g: "t", t: "resif", n: "Açıkta kayalık sırt, iri balık görme şansı yüksek." },
  { ad: "Yılan Adası", yer: "Kalkan", lat: 36.2540, lon: 29.4030, d: 30, s: 1, g: "t", t: "ada", n: "Kalkan'ın önündeki küçük ada, mağaracıklar." },
  // Akdeniz: Kemer, Antalya, Alanya, Mersin
  { ad: "Üç Adalar", yer: "Kemer", lat: 36.5150, lon: 30.5780, d: 40, s: 2, g: "t", t: "ada", n: "Üç kayalık adacık, duvar ve geçitler." },
  { ad: "Paris II Batığı", yer: "Kemer", lat: 36.6150, lon: 30.5760, d: 12, s: 1, g: "t", t: "batık", n: "1917'de batan Fransız gemisi, sığda." },
  { ad: "Ayışığı Koyu", yer: "Kemer", lat: 36.6330, lon: 30.5720, d: 25, s: 1, g: "t", t: "resif", n: "Korunaklı koy, ilk dalış için uygun." },
  { ad: "Fosforlu Mağara", yer: "Alanya", lat: 36.5400, lon: 31.9870, d: 15, s: 1, g: "t", t: "mağara", n: "Kale yarımadasının dibinde, girişi denizden." },
  { ad: "Kale Burnu", yer: "Alanya", lat: 36.5290, lon: 31.9950, d: 30, s: 2, g: "t", t: "duvar", n: "Kalenin altındaki burun, dik kayalıklar." },
  { ad: "Kızkalesi", yer: "Erdemli, Mersin", lat: 36.4570, lon: 34.1480, d: 20, s: 1, g: "k", t: "resif", n: "Ada kalesinin çevresi, sığ ve kumluk." },
  // Ege güneyi: Fethiye, Göcek, Marmaris
  { ad: "Gemiler Adası", yer: "Fethiye", lat: 36.5525, lon: 29.0645, d: 25, s: 1, g: "t", t: "ada", n: "Bizans kalıntılı ada, sakin koylar." },
  { ad: "Afkule", yer: "Fethiye", lat: 36.5170, lon: 29.0980, d: 35, s: 2, g: "t", t: "duvar", n: "Dik kayalıkların dibi, açık denize bakar." },
  { ad: "Kızılada Feneri", yer: "Fethiye", lat: 36.5880, lon: 29.0080, d: 30, s: 1, g: "t", t: "ada", n: "Körfez ağzındaki fener adası." },
  { ad: "Yassıca Adaları", yer: "Göcek", lat: 36.6930, lon: 28.9230, d: 20, s: 1, g: "t", t: "ada", n: "Sığ, korunaklı adalar; şnorkel de olur." },
  { ad: "Kadırga Koyu", yer: "Marmaris", lat: 36.8000, lon: 28.3150, d: 30, s: 1, g: "t", t: "resif", n: "Körfez çıkışında kayalık koy." },
  { ad: "Keçi Adası", yer: "Marmaris", lat: 36.8080, lon: 28.2630, d: 25, s: 1, g: "t", t: "ada", n: "Körfez ağzında küçük ada." },
  // Ege: Bodrum
  { ad: "Karaada", yer: "Bodrum", lat: 37.0080, lon: 27.4420, d: 30, s: 1, g: "t", t: "ada", n: "Kaplıca mağarası olan büyük ada, çevresinde çok nokta var." },
  { ad: "Orak Adası", yer: "Bodrum", lat: 37.0600, lon: 27.2120, d: 40, s: 2, g: "t", t: "ada", n: "Berrak su, dik yamaçlar." },
  { ad: "Akyarlar Resifi", yer: "Bodrum", lat: 36.9621, lon: 27.3022, d: 25, s: 1, g: "t", t: "resif", n: "Yarımadanın güney ucunda resif." },
  { ad: "Pabuç Burnu", yer: "Bodrum", lat: 37.0060, lon: 27.3750, d: 30, s: 1, g: "t", t: "resif", n: "Burun önünde kayalık, eğitim noktası." },
  // Ege: Kuşadası, İzmir
  { ad: "Güvercinada", yer: "Kuşadası", lat: 37.8697, lon: 27.2426, d: 20, s: 1, g: "k", t: "ada", n: "Kale adasının önü, kıyıdan girilir." },
  { ad: "Sığacık Açıkları", yer: "Seferihisar", lat: 38.1850, lon: 26.7650, d: 25, s: 1, g: "t", t: "resif", n: "Körfez dışında kayalıklar." },
  { ad: "Çeşme Fener Adası", yer: "Çeşme", lat: 38.3270, lon: 26.2750, d: 25, s: 1, g: "t", t: "ada", n: "Çeşme'nin batısında kayalıklar." },
  { ad: "Karaburun Kuzey Ucu", yer: "Karaburun", lat: 38.7020, lon: 26.4620, d: 40, s: 2, g: "t", t: "duvar", n: "Akıntı alan uç; mercan ve sünger kaplı duvarlar." },
  { ad: "Orak Adası (Foça)", yer: "Foça", lat: 38.6700, lon: 26.6990, d: 30, s: 1, g: "t", t: "ada", n: "Özel çevre koruma bölgesi. Akdeniz foku yaşar, rahatsız etme." },
  // Ege kuzeyi: Ayvalık, Çanakkale
  { ad: "Taşlı Ada", yer: "Ayvalık", lat: 39.3350, lon: 26.6350, d: 30, s: 2, g: "t", t: "resif", n: "Ayvalık kırmızı mercan noktalarından biri." },
  { ad: "Kerbela Kayalığı", yer: "Ayvalık", lat: 39.3050, lon: 26.6000, d: 35, s: 2, g: "t", t: "resif", n: "Kırmızı mercan ve gorgonyalar, derinlerde." },
  { ad: "Yumurta Adası", yer: "Ayvalık", lat: 39.3350, lon: 26.6020, d: 25, s: 1, g: "t", t: "ada", n: "Adalar arasında korunaklı nokta." },
  { ad: "Yıldız Koyu Sualtı Parkı", yer: "Gökçeada", lat: 40.2380, lon: 25.9500, d: 25, s: 1, g: "k", t: "resif", n: "Türkiye'nin ilk sualtı millî parkı. Kurallara uy." },
  { ad: "HMS Majestic Batığı", yer: "Seddülbahir, Çanakkale", lat: 40.0470, lon: 26.1830, d: 18, s: 3, g: "t", t: "batık", n: "Çanakkale Tarihi Sualtı Parkı. Yalnızca izinli merkezle." },
  { ad: "Arıburnu Batıkları", yer: "Eceabat, Çanakkale", lat: 40.2368, lon: 26.2683, d: 15, s: 3, g: "t", t: "batık", n: "Çanakkale Tarihi Sualtı Parkı. Yalnızca izinli merkezle." },
  { ad: "İbrice Limanı", yer: "Saros, Keşan", lat: 40.6030, lon: 26.5240, d: 30, s: 1, g: "k", t: "resif", n: "Saros'un dalış merkezi. Berrak su, zengin canlı." },
  { ad: "Kuşkaya", yer: "Saros", lat: 40.6128, lon: 26.4708, d: 35, s: 2, g: "t", t: "duvar", n: "Körfezin kuzeyinde kayalık." },
  // Marmara ve Karadeniz
  { ad: "Paşalimanı Adası", yer: "Erdek, Balıkesir", lat: 40.4750, lon: 27.6387, d: 25, s: 1, g: "t", t: "ada", n: "Marmara'da korunaklı adalar. Görüş Ege'den düşüktür." },
  { ad: "Şile Adası", yer: "Şile, İstanbul", lat: 41.1810, lon: 29.6120, d: 20, s: 1, g: "t", t: "ada", n: "Karadeniz. Su yazın bile serindir." },
  { ad: "Kefken Adası", yer: "Kandıra, Kocaeli", lat: 41.1830, lon: 30.2330, d: 25, s: 2, g: "t", t: "ada", n: "Karadeniz'in bilinen dalış noktası. Dalga çabuk büyür." },
  { ad: "Tavşan Adası", yer: "Amasra, Bartın", lat: 41.7580, lon: 32.3860, d: 20, s: 1, g: "t", t: "ada", n: "Amasra limanının önü." }
];
const BOLGE = [["Kaş", 36.2, 29.64], ["Bodrum", 37.03, 27.43], ["Fethiye", 36.62, 29.1], ["Kemer", 36.6, 30.56], ["Ayvalık", 39.32, 26.69], ["Saros", 40.6, 26.55], ["Çanakkale", 40.15, 26.4], ["İzmir", 38.42, 27.14], ["Alanya", 36.54, 31.99], ["İstanbul", 41.01, 28.98]];
const TUR_AD = { resif: "Resif", duvar: "Duvar", batik: "Batık", "batık": "Batık", "mağara": "Mağara", kanyon: "Kanyon", ada: "Ada" };
const SEVIYE = ["", "Başlangıç (OWD, 18 m)", "Orta (AOWD, 30 m)", "İleri / izinli"];
