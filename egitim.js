// © 2026 Berat Hayta. Tüm hakları saklıdır. Bkz. LICENSE.txt
// Dalış eğitimi içeriği. Bilgi amaçlıdır; eğitmenin yerini tutmaz. Beceriler yalnızca eğitmen gözetiminde, önce havuzda ya da sığ, sakin suda çalışılır.
// Seviye sınırları: TSSF Donanımlı Dalış Talimatı (1★ 18 m, 2★ 30 m, 3★ 30 m; eğitimde eğitmenle 42 m) ve PADI/SSI eşdeğerleri (Open Water 18 m, Advanced 30 m, Deep uzmanlığıyla 40 m).

// s: seviye numarası (0-4), d: bu seviyede önerilen en çok derinlik (m)
const SEVIYELER = [
  { s: 0, ad: "Belgem yok", es: "Şnorkel, deneme dalışı", d: 0, not: "Tüplü dalış yalnızca eğitmenle, deneme dalışı (Discover Scuba, Try Scuba) olarak yapılır; genelde 12 metreyi geçmez.", yapar: ["Şnorkelle yüzey gezisi", "Eğitmenle deneme dalışı", "Bu uygulamadaki Temeller ve Ekipman derslerini okumak"] },
  { s: 1, ad: "Bir yıldız (CMAS / TSSF 1★)", es: "PADI Open Water, SSI Open Water, NAUI Scuba Diver", d: 18, not: "En çok 18 m. TSSF'ye göre yanında üç yıldız dalıcı ya da eğitmen olmalı, gece dalışı yapılmaz.", yapar: ["Eşinle (TSSF'de 3★ ya da eğitmen eşliğinde) 18 metreye kadar gündüz dalışı", "Dalış merkeziyle tekne dalışları", "Kıyıdan sakin, sığ noktalarda dalış"] },
  { s: 2, ad: "İki yıldız (CMAS / TSSF 2★)", es: "PADI Advanced Open Water, SSI Advanced Adventurer", d: 30, not: "En çok 30 m. Gece dalışı yapılabilir. Eğitim amacıyla eğitmenle 42 metreye inilebilir. 18 yaşından küçükler en çok 24 m.", yapar: ["30 metreye kadar dalış", "Gece dalışı", "Batıkların çevresinde (içine girmeden) dalış", "Pusula ile yön bularak dalış"] },
  { s: 3, ad: "Üç yıldız (CMAS / TSSF 3★)", es: "PADI Rescue + Master Scuba Diver, SSI Stress & Rescue", d: 30, not: "TSSF'de en çok 30 m'de dalar ve dalış yaptırır; eğitimde asistan olarak eğitmenle 42 m. PADI/SSI'da Deep uzmanlığıyla 40 m.", yapar: ["Bir ve iki yıldızlarla dalış yaptırmak (TSSF)", "Kurtarma ve ilkyardımda öncülük", "Dalış merkezinde gönüllü yardımcılık"] },
  { s: 4, ad: "Eğitmen / rehber dalıcı", es: "CMAS Eğitmen, PADI Divemaster ve üstü, SSI Dive Guide ve üstü", d: 30, not: "Profesyonel seviye. Türkiye'de rehberlik ve eğitim için TSSF yetki belgesi ve yıllık vize gerekir.", yapar: ["Dalış rehberliği (TSSF yetkisiyle)", "Eğitime asistanlık ya da eğitim verme", "Dalış merkezinde çalışma"] }
];

// Uzmanlıklar: o: ön koşul seviye, t: bağlantılı nokta türleri, n: neden önerilir
const UZMANLIK = [
  { id: "nitrox", ad: "Nitrox (zenginleştirilmiş hava)", o: 1, n: "Aynı derinlikte daha uzun dipte kalma süresi, art arda dalışlarda daha az yorgunluk." },
  { id: "yuzerlik", ad: "Yüzerlik ustalığı", o: 1, n: "Daha az hava, mercana ve batığa zarar vermeden süzülme. Her dalışı güzelleştirir." },
  { id: "yon", ad: "Sualtı yön bulma (navigasyon)", o: 1, n: "Pusula ve doğal işaretlerle kaybolmadan tekneye dönme. TSSF üç yıldız için gerekli." },
  { id: "ilkyardim", ad: "İlkyardım ve oksijen", o: 0, n: "Vurgun şüphesinde ilk dakikalar önemlidir. TSSF üç yıldız için gerekli." },
  { id: "gece", ad: "Gece dalışı", o: 2, n: "Gündüz görmediğin canlılar: ahtapot, mürekkep balığı, ışıldayan plankton." },
  { id: "derin", ad: "Derin dalış", o: 2, n: "30 metre altı için planlama, narkoz farkındalığı. TSSF üç yıldız için gerekli.", t: ["duvar", "kanyon"] },
  { id: "batik", ad: "Batık dalışı", o: 2, n: "Batıkları güvenle gezmek; içine girmek ayrı ve ileri bir eğitimdir.", t: ["batık"] },
  { id: "kuru", ad: "Kuru elbise", o: 1, n: "Karadeniz, Marmara ve kış dalışları için sıcak kalmak." },
  { id: "foto", ad: "Sualtı fotoğrafı", o: 1, n: "Önce yüzerliği oturtmak gerekir; sonra en çok keyif veren uzmanlıklardan biri." },
  { id: "kurtarma", ad: "Kurtarma dalıcılığı", o: 2, n: "Kendi ve eşinin güvenliği için en değerli kurs. Üç yıldızın bir parçası." },
  { id: "sidemount", ad: "Yan tüp (sidemount)", o: 2, n: "Tüpleri yanda taşımak; dar yerlerde ve uzun dalışlarda rahatlık." },
  { id: "magara", ad: "Mağara ve kapalı alan", o: 3, n: "En riskli dalış türü. Ayrı, aşamalı ve uzun bir eğitim ister; mağara ağzı dışına eğitimsiz girilmez.", t: ["mağara"] }
];

// Beceriler: adımlar havuzda, eğitmenle çalışılır. ay: kaç ayda bir tazelenmeli
const BECERI = [
  { id: "maske", ad: "Maske suyu boşaltma", ay: 3, a: ["Başını hafif yukarı kaldır.", "Maskenin üst çerçevesine avucunla bastır.", "Burnundan sürekli, yavaş nefes ver.", "Su alttan çıkınca normal nefese dön."], ip: "Paniğe kapılma; regülatörden ağızla nefes almaya devam edebilirsin." },
  { id: "regulator", ad: "Regülatörü bulma ve takma", ay: 3, a: ["Ağzından çıkarken hafif hafif \"aaa\" diyerek nefes ver.", "Sağ omzuna doğru kolunu geriye uzat, dizine kadar süpürerek getir.", "Regülatörü ağzına tak.", "Ya temizleme düğmesine bas ya da bir nefes verip boşalt, sonra dikkatle nefes al."], ip: "Ağzında regülatör yokken nefesini asla tutma." },
  { id: "alternatif", ad: "Eşinin yedek havasını kullanma", ay: 3, a: ["\"Havam yok\" işaretini ver (eli boğazda yatay hareket).", "Eşin yedek regülatörünü (oktopus) verir ya da sen alırsın.", "Birbirinizin yeleğinden ya da kolundan tutun.", "Birlikte, yavaşça yükselin; güvenlik durağı yapabiliyorsanız yapın."], ip: "Dalıştan önce eşinin yedek regülatörünün yerini gör." },
  { id: "yuzerlik", ad: "Nötr yüzerlik (paletle denge)", ay: 3, a: ["Dipte yüzüstü yat, yeleğe kısa kısa hava ver.", "Derin nefes alınca yükseldiğini, verince alçaldığını gör.", "Sadece nefesle yükselip alçalabildiğinde yüzerliğin doğru.", "Yüzeyde ağırlığını gözden geçir: boş yelek ve normal nefesle göz hizasında kalmalısın."], ip: "Fazla ağırlık en sık hatadır; hava tüketimini artırır." },
  { id: "yukselis", ad: "Kontrollü yükselme ve güvenlik durağı", ay: 3, a: ["Eşinle \"yukarı\" işaretleşin.", "Bilgisayara bak, dakikada 9 metreden yavaş çık.", "5 metrede 3 dakika dur.", "Elini başının üstünde tut, yüzeye yaklaşırken etrafı dinle (tekne sesi)."], ip: "Yükselirken yelekten hava boşalt; havası genleşir ve hızlandırır." },
  { id: "esitleme", ad: "Kulak eşitleme", ay: 6, a: ["Dalmadan önce yüzeyde bir kez eşitle.", "İnişe ayakların aşağıda başla.", "Her 1 metrede bir burnunu kapatıp hafifçe üfle ya da yutkun.", "Acı olursa biraz yüksel, tekrar dene; zorlamaz, iniş durdurulur."], ip: "Nezleyken dalış yapma; ters sıkışma ve kulak yaralanması olur." },
  { id: "isaret", ad: "El işaretleri", ay: 6, a: ["Tamam: başparmak ve işaret parmağıyla halka.", "Sorun var: el yatay, sallanır, sonra sorunlu yeri gösterir.", "Havam az: yumruk göğse.", "Havam yok: el boğazda yatay hareket.", "Yukarı / aşağı: başparmak yukarı / aşağı."], ip: "Başparmak yukarı sualtında \"tamam\" değil, \"yükseliyoruz\" demektir." },
  { id: "kontrol", ad: "Dalış öncesi eş kontrolü", ay: 1, a: ["Yelek: şişiyor ve iniyor mu?", "Ağırlık: yerinde mi, gerekirse hızlı bırakılıyor mu?", "Tokalar: hepsi takılı mı?", "Hava: tüp tam açık mı, basınç yeterli mi, iki regülatör de çalışıyor mu?", "Son bakış: maske, palet, bilgisayar."], ip: "Her dalışta, deneyimli olsan da yap." },
  { id: "pusula", ad: "Pusula ile gidip dönme", ay: 6, a: ["Hedefe doğru pusulayı ayarla, yön çizgisini gövdenle hizala.", "Palet vuruşlarını say.", "Dönüşte yönü 180 derece çevir.", "Aynı sayıda vuruşla başlangıca dön."], ip: "Pusulayı metal eşyalardan uzak tut." },
  { id: "acil", ad: "Kontrollü acil yüzme yükselişi", ay: 12, a: ["Yalnızca eğitmenle ve sığ suda çalışılır.", "Regülatör ağzında, yüzeye doğru yüz.", "Sürekli \"aaa\" diyerek nefes ver.", "Yüzeyde yeleği ağızla ya da şişirme düğmesiyle şişir."], ip: "Son çare. Eşinin yedek havası her zaman önce gelir." }
];

// Dersler: Temelden ileri. Her dersin sonunda kısa sınav
const DERSLER = [
  { id: "temel", ad: "1. Su altında vücut", k: [
    ["Basınç", "Her 10 metrede bir atmosfer basınç eklenir. 10 metrede 2, 30 metrede 4 atmosferdesin. En büyük hacim değişimi yüzeye yakın, ilk 10 metrededir."],
    ["Hava hacmi", "Basınç artınca havanın hacmi azalır, yükselince genleşir. Bu yüzden nefesini asla tutmazsın: yükselirken genleşen hava akciğere zarar verebilir."],
    ["Kulak ve sinüsler", "İnerken kulak zarına su basar. Erken ve sık eşitle. Acı, durman gerektiğini söyler."],
    ["Azot", "Derinde vücuda azot yüklenir. Yavaş çıkış ve güvenlik durağı onu güvenle atmana yardım eder. Hızlı çıkış vurguna (dekompresyon hastalığı) yol açabilir."],
    ["Isı", "Su ısıyı havadan yaklaşık 25 kat hızlı çeker. 24 °C su bile uzun dalışta üşütür; elbiseyi suya göre seç."]
  ], q: [
    ["30 metrede basınç kaç atmosferdir?", ["2", "3", "4"], 2],
    ["Nefes tutarak yükselirsen ne olur?", ["Hiçbir şey", "Akciğer zarar görebilir", "Daha hızlı çıkarsın"], 1],
    ["Hacim değişimi en çok hangi derinlikte olur?", ["0-10 m", "20-30 m", "30-40 m"], 0]
  ] },
  { id: "ekipman", ad: "2. Ekipman", k: [
    ["Maske, şnorkel, palet", "Maske burnu da kapatır, eşitleme için burna erişilmelidir. Paletler geniş ve sert olunca güçlü ama yorucudur."],
    ["Elbise", "Islak elbise (3, 5, 7 mm) içindeki ince su tabakasını ısıtarak korur. Yarı kuru ve kuru elbise soğuk suda kullanılır; kuru elbise ayrı eğitim ister."],
    ["Yelek (BCD)", "Yüzerliği ayarlar. İnflatörle hava verilir, boşaltma valfleriyle alınır."],
    ["Regülatör", "Birinci kademe tüpe takılır, ikinci kademe ağızdadır. Yedek ikinci kademe (oktopus) sarı ve göğüs bölgesinde durur."],
    ["Bilgisayar ve göstergeler", "Derinlik, süre, dekompresyonsuz kalma süresi ve yükselme hızını gösterir. Basınç göstergesi tüpte kalan havayı söyler."],
    ["Bakım", "Her dalıştan sonra tatlı suyla yıka, gölgede kurut. Regülatörü yılda bir yetkili servise ver."]
  ], q: [
    ["Yedek regülatör (oktopus) genelde hangi renktedir?", ["Siyah", "Sarı", "Kırmızı"], 1],
    ["Islak elbise nasıl ısıtır?", ["Su geçirmez", "İçindeki ince su tabakası ısınır", "Isıtıcısı vardır"], 1]
  ] },
  { id: "plan", ad: "3. Dalışı planlamak", k: [
    ["Hava ve deniz", "Dalga, rüzgâr ve akıntıya bak. Bu uygulamadaki yeşil, turuncu, kırmızı karar bunun içindir. Görüş mesafesini dalış merkezine sor."],
    ["Derinlik ve süre", "Brövenin sınırını aşma. Bilgisayarın gösterdiği dekompresyonsuz süreye yaklaşmadan dönüşe geç."],
    ["Hava planı", "Basitçe: tüpün üçte birini gidişe, üçte birini dönüşe, üçte birini yedek ayır. En geç 50 bar ile yüzeyde ol."],
    ["Eş sistemi", "Asla yalnız dalma. Kaybolursan en fazla 1 dakika etrafına bak, sonra yavaşça yüzeye çık; eşin de aynısını yapar."],
    ["Art arda dalışlar", "Dalışlar arasında en az 1 saat yüzey aralığı bırak. İkinci dalışı birinciden sığ yap."]
  ], q: [
    ["200 barla başladın, üçte bir kuralına göre kaç barda dönüşe geçersin?", ["150 civarı", "100 civarı", "50"], 0],
    ["Eşini kaybedersen kaç dakika ararsın?", ["1 dakika", "5 dakika", "Hava bitene kadar"], 0]
  ] },
  { id: "beceri", ad: "4. Temel beceriler", k: [
    ["Nasıl çalışılır", "Aşağıdaki Beceriler bölümündeki adımları önce havuzda, eğitmenle çalış. Uygulama sana hangi beceriyi tazeleme zamanının geldiğini hatırlatır."],
    ["Öncelik", "En önemli üçü: regülatörü bulmak, maske boşaltmak ve eşinin yedek havasını kullanmak. Bunlar refleks olmalı."]
  ], q: [
    ["Regülatör ağzında değilken ne yapmalısın?", ["Nefesimi tutarım", "Yavaşça nefes veririm", "Hemen yüzeye fırlarım"], 1]
  ] },
  { id: "sorun", ad: "5. Sorunlar ve acil durumlar", k: [
    ["Vurgun (dekompresyon hastalığı)", "Belirtiler dalıştan sonra 24 saate kadar çıkabilir: eklem ağrısı, uyuşma, karıncalanma, aşırı yorgunluk, baş dönmesi, nefes darlığı. 112'yi ara, saf oksijen ver, yatır ve basınç odasına yönlendir."],
    ["Narkoz", "30 metre altında sarhoşluk hissi, karar zayıflaması. Fark edince birkaç metre yüksel, geçer."],
    ["Sıkışma (barotravma)", "Kulak, sinüs ve maske sıkışması. Eşitle; olmuyorsa dur ya da yüksel. Maskeye burundan hava ver."],
    ["Havam bitiyor", "Göstergeye sık bak. Az kaldıysa eşine işaret ver, birlikte yükselin. Bitti ise eşinin yedek havası, o yoksa kontrollü acil yükseliş."],
    ["Yorgunluk ve akıntı", "Akıntıya karşı uzun süre çabalama. Dur, dibe tutun ya da yükselip tekneye işaret ver. Dalgıç şamandıran (SMB) yanında olsun."]
  ], q: [
    ["Vurgun belirtisi görünce ilk ne yapılır?", ["Su içip dinlenmek", "112'yi aramak ve oksijen vermek", "Tekrar dalıp yavaş çıkmak"], 1],
    ["Narkoz hissedince ne yaparsın?", ["Biraz yükselirim", "Daha derine inerim", "Hiçbir şey"], 0]
  ] },
  { id: "cevre", ad: "6. Türkiye denizleri ve canlılar", k: [
    ["Dört deniz", "Ege ve Akdeniz tuzlu, berrak; Akdeniz yazın 28 °C'ye çıkar. Marmara ve Karadeniz az tuzlu, daha soğuk ve görüşü düşük. Bilgisayarında su tipini buna göre seç."],
    ["Korunan canlılar", "Akdeniz foku, deniz kaplumbağaları, pina (büyük midye), kırmızı mercan ve orfoz koruma altındadır. Dokunma, besleme, kovalama."],
    ["Tehlikeli canlılar", "Aslan balığı (zehirli dikenler, Akdeniz'de giderek çoğalıyor), deniz kestanesi, çarpan (iskorpit) ve bazı denizanaları. Dibe çökmeden, elle dokunmadan yüz."],
    ["Eserler", "Türk sularında batık, amfora ve tarihî eserleri almak, yerini değiştirmek suçtur. Bulduğunu yerinde bırak, dalış merkezine bildir."]
  ], q: [
    ["Karadeniz için bilgisayarda hangi su tipi uygundur?", ["Tuzlu su", "EN13319", "Fark etmez"], 1],
    ["Bir amfora bulursan ne yaparsın?", ["Hatıra olarak alırım", "Yerinde bırakır, bildiririm", "Yerini değiştiririm"], 1]
  ] },
  { id: "kural", ad: "7. Türkiye'de kurallar", k: [
    ["Belge ve izin", "Türkiye'de tüplü dalış belgeli dalıcılarla, izinli alanlarda yapılır. Yabancı belgeler (PADI, SSI) dalış merkezlerince kabul edilir; TSSF belgesine denklik federasyona başvurularak alınır."],
    ["Belgeni sorgulama", "TSSF belgelerin e-Devlet'te Türkiye Sualtı Sporları Federasyonu hizmetlerinden (Sertifika Sorgulama, Sertifika Doğrulama) görülür."],
    ["Yasak alanlar", "Askerî alanlar, limanlar, gemi yolları ve sit alanlarında dalış yasaktır ya da izne bağlıdır. Çanakkale Tarihi Sualtı Parkı'na izinli merkezlerle girilir."],
    ["Sağlık", "Dalış için sağlık raporu istenir. Kalp, akciğer, kulak sorunu, gebelik ve bazı ilaçlar dalışa engel olabilir; dalış hekimine danış."]
  ], q: [
    ["Çanakkale Tarihi Sualtı Parkı'na nasıl dalınır?", ["Serbestçe", "İzinli dalış merkeziyle", "Yalnızca gece"], 1]
  ] }
];
