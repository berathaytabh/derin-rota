// © 2026 Berat Hayta. Tüm hakları saklıdır. Bkz. LICENSE.txt
// Basınç odaları: TSSF'nin "Basınç odaları" sayfasındaki liste (sayfadaki not: Haziran 2021 itibarıyla).
// 26 Aralık 2026'da tssf.gov.tr/basinc-odalari sayfasından okundu. Kıyıya yakın iller seçildi; telefonlar sayfadaki gibidir.
// Muğla Sıtkı Koçman Üniversitesi listede "basınç odası faal değil" diye geçtiği için alınmadı.
// lat/lon: ilin merkezi (yaklaşık), yalnızca en yakını sıralamak için.
const BASINC_KONTROL = "26 Aralık 2026 (TSSF listesi, Haziran 2021 tarihli)";
const BASINC = [
  { ad: "Özel Adana Hiperbarik Oksijen Tedavi Merkezi", il: "Adana", tel: "03222488530", lat: 37.00, lon: 35.32 },
  { ad: "Adana Şehir Eğitim Araştırma Hastanesi", il: "Adana", tel: "03224559000", lat: 37.00, lon: 35.32 },
  { ad: "Özel Hiperox Hiperbarik Oksijen Tedavi Merkezi", il: "Antalya", tel: "02423220099", lat: 36.89, lon: 30.70 },
  { ad: "SBÜ Antalya Eğitim ve Araştırma Hastanesi", il: "Antalya", tel: "02422494400", lat: 36.89, lon: 30.70 },
  { ad: "Balıkesir Atatürk Şehir Hastanesi Hiperbarik Oksijen Tedavi Merkezi", il: "Balıkesir", tel: "02664604000", lat: 39.65, lon: 27.88 },
  { ad: "Bursa Yüksek İhtisas Eğitim ve Araştırma Hastanesi, Sualtı Hekimliği", il: "Bursa", tel: "02243605050", lat: 40.19, lon: 29.06 },
  { ad: "Çanakkale On Sekiz Mart Üniversitesi Tıp Fakültesi Hastanesi", il: "Çanakkale", tel: "02862635950", lat: 40.15, lon: 26.41 },
  { ad: "İskenderun Devlet Hastanesi, Sualtı Hekimliği", il: "Hatay", tel: "03266182424", lat: 36.59, lon: 36.17 },
  { ad: "İstanbul Tıp Fakültesi (Çapa), Sualtı Hekimliği ve Hiperbarik Tıp", il: "İstanbul", tel: "02124142234", lat: 41.01, lon: 28.94 },
  { ad: "Haydarpaşa Sultan Abdülhamit EAH, Sualtı Hekimliği", il: "İstanbul", tel: "02165422020", lat: 41.00, lon: 29.02 },
  { ad: "Dr. Lütfi Kırdar Kartal EAH, Sualtı Hekimliği", il: "İstanbul", tel: "02164583000", lat: 40.90, lon: 29.17 },
  { ad: "Özel Neoks Hiperbarik Oksijen Tedavi Merkezi (Bornova)", il: "İzmir", tel: "02323747222", lat: 38.45, lon: 27.21 },
  { ad: "İzmir Bozyaka Eğitim Araştırma Hastanesi", il: "İzmir", tel: "02322505050", lat: 38.40, lon: 27.11 },
  { ad: "Bakırçay Üniversitesi Çiğli Eğitim ve Araştırma Hastanesi", il: "İzmir", tel: "02323983700", lat: 38.49, lon: 27.07 },
  { ad: "Özel Can Hiperbarik Oksijen Tedavi Merkezi (Buca)", il: "İzmir", tel: "02324409010", lat: 38.39, lon: 27.17 },
  { ad: "Oksimed Hiperbarik Oksijen Tedavi Merkezi", il: "Kocaeli", tel: "02623111100", lat: 40.77, lon: 29.92 },
  { ad: "Mersin Şehir Eğitim Araştırma Hastanesi, Sualtı Hekimliği", il: "Mersin", tel: "03242251000", lat: 36.81, lon: 34.64 },
  { ad: "Özel Mersin Hiperbarik Oksijen Merkezi", il: "Mersin", tel: "03243260094", lat: 36.81, lon: 34.64 },
  { ad: "Özel Oksibar Hiperbarik Oksijen Merkezi", il: "Samsun", tel: "03624379595", lat: 41.29, lon: 36.33 },
  { ad: "Sakarya Üniversitesi Eğitim ve Araştırma Hastanesi", il: "Sakarya", tel: "4445400", lat: 40.78, lon: 30.40 }
];

// Canlı rehberi. d: hangi denizlerde (A Akdeniz, E Ege, M Marmara, K Karadeniz), k: korunan, t: tehlikeli, i: istilacı
const CANLILAR = [
  { ad: "Akdeniz foku", bl: "Monachus monachus", d: "AE", k: 1, n: "Dünyanın en nadir foklarından. Görürsen uzak dur, kovalama, fotoğraf için yaklaşma. Gördüğün yeri ve saati not et." },
  { ad: "İribaş deniz kaplumbağası", bl: "Caretta caretta", d: "AE", k: 1, n: "Kumsallarda yumurtlar. Dokunma, besleme, yolunu kesme." },
  { ad: "Yeşil deniz kaplumbağası", bl: "Chelonia mydas", d: "A", k: 1, n: "Daha çok doğu Akdeniz'de. Koruma altındadır." },
  { ad: "Orfoz", bl: "Epinephelus marginatus", d: "AE", k: 1, n: "Kayalık oyuklarda yaşayan iri levrek akrabası. Avı kısıtlıdır; yaklaştıkça meraklanır." },
  { ad: "Pina", bl: "Pinna nobilis", d: "AEM", k: 1, n: "Dev midye. Hastalık yüzünden neredeyse yok oldu; canlısını görürsen dokunma, yerini bildir." },
  { ad: "Kırmızı mercan", bl: "Corallium rubrum", d: "E", k: 1, n: "Ayvalık ve Kuzey Ege'nin derin duvarlarında. Çok yavaş büyür; dokunma, paletini çarpma." },
  { ad: "Ahtapot", bl: "Octopus vulgaris", d: "AEM", n: "Gece dalışının yıldızı. Yuvasının önünde kabuk yığını olur." },
  { ad: "Mürekkep balığı", bl: "Sepia officinalis", d: "AEMK", n: "Rengini saniyede değiştirir. Kumlu ve deniz çayırlı diplerde." },
  { ad: "Müren", bl: "Muraena helena", d: "AE", t: 1, n: "Kaya oyuklarında. Saldırgan değildir ama elini deliğe sokma; ısırığı derindir." },
  { ad: "Çarpan (iskorpit)", bl: "Scorpaena spp.", d: "AEMK", t: 1, n: "Kayaya benzer, kımıldamaz. Dikenleri zehirli; dibe dayanırken bak." },
  { ad: "Trakonya", bl: "Trachinus spp.", d: "AEMK", t: 1, n: "Kuma gömülür. Sığ kumda yürürken batarsa çok acıtır; yarayı dayanılabilecek sıcak suya tut ve hekime göster." },
  { ad: "Deniz kestanesi", bl: "Paracentrotus lividus", d: "AEM", t: 1, n: "Sığ kayalarda. Dikeni batarsa zorla çıkarma, hekime göster." },
  { ad: "Aslan balığı", bl: "Pterois miles", d: "AE", t: 1, i: 1, n: "Kızıldeniz'den gelen istilacı tür; Akdeniz'de hızla çoğalıyor, Ege'ye ulaştı. Dikenleri çok zehirli. Gördüğünü kaydet." },
  { ad: "Balon balığı", bl: "Lagocephalus sceleratus", d: "AE", t: 1, i: 1, n: "İstilacı. Eti öldürücü zehir taşır, asla yenmez. Dişleri keskin, olta ve ağa zarar verir." },
  { ad: "Tavşan balığı", bl: "Siganus luridus / rivulatus", d: "AE", t: 1, i: 1, n: "İstilacı otçul balık. Sırt dikenleri zehirli." },
  { ad: "Mavi yengeç", bl: "Callinectes sapidus", d: "AEM", i: 1, n: "İstilacı yengeç, kıskaçları güçlü." },
  { ad: "Denizanası (yanan türler)", bl: "Pelagia noctiluca, Rhopilema nomadica", d: "AEMK", t: 1, n: "Bazı yıllar çoğalır. Dokunursa yanık yapar; sirke ya da deniz suyuyla yıka, tatlı su dökme." },
  { ad: "Deniz çayırı (Posidonia)", bl: "Posidonia oceanica", d: "AE", k: 1, n: "Denizin akciğeri, balık yuvası. Çapa atma, üstüne basma." },
  { ad: "Barbunya ve tekir", bl: "Mullus spp.", d: "AEMK", n: "Bıyıklarıyla kumu karıştırır; arkalarından başka balıklar gelir." },
  { ad: "Mezgit ve istavrit sürüleri", bl: "Merlangius, Trachurus", d: "MK", n: "Karadeniz ve Marmara'nın sürü balıkları." },
  { ad: "Midye yatakları", bl: "Mytilus galloprovincialis", d: "MK", n: "Karadeniz ve Marmara'da kayaları kaplar; çevresinde yengeç ve küçük balıklar." }
];
