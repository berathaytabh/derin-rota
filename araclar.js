"use strict";
// Derin Rota © 2026 Berat Hayta. Tüm hakları saklıdır. Bkz. LICENSE.txt
// Ek özellikler: hesaplayıcı, haftanın en iyi noktaları, internetsiz kullanım, su berraklığı, canlı rehberi,
// dalış merkezi, dönüş alarmı ve basınç odaları, eğitmen QR onayı, defter aktarma (UDDF, Garmin FIT), görüş raporları.
// app.js'den sonra yüklenir; onun yardımcılarını (oku, yaz, esc, sayi, bildir, km, puan ...) kullanır.

// ---- konumu hatırla (haftanın en iyi noktaları ve basınç odası için)
const _konumAl = konumAl;
konumAl = f => _konumAl((k, m) => { yaz("konum", { lat: k.lat, lon: k.lon, at: Date.now() }); f(k, m); });
const merkezNokta = () => { const k = oku("konum", null); return k && Date.now() - k.at < 7 * 864e5 ? k : yer; };
const bekle = ms => new Promise(r => setTimeout(r, ms));
const scriptYukle = src => new Promise((c, r) => { if (document.querySelector(`script[src="${src}"]`)) return c(); const s = document.createElement("script"); s.src = src; s.onload = c; s.onerror = r; document.head.append(s); });

// ---- 1. Bu hafta en iyi 3 nokta (seviye + hava + uzaklık)
let haftaYukleniyor = false;
async function haftaGetir() {
  const h0 = oku("hafta", null); if (haftaYukleniyor || (h0 && Date.now() - h0.at < 3 * SAAT && h0.n === NOKTALAR.length)) return h0;
  haftaYukleniyor = true;
  const la = NOKTALAR.map(m => m.lat.toFixed(3)).join(","), lo = NOKTALAR.map(m => m.lon.toFixed(3)).join(","), z = "&forecast_days=7&timezone=Europe%2FIstanbul";
  try {
    const [h, d] = await Promise.all([al("https://api.open-meteo.com/v1/forecast?latitude=" + la + "&longitude=" + lo + "&daily=wind_speed_10m_max,wind_gusts_10m_max,weather_code" + z), al("https://marine-api.open-meteo.com/v1/marine?latitude=" + la + "&longitude=" + lo + "&daily=wave_height_max&cell_selection=sea" + z).catch(() => null)]);
    const H = Array.isArray(h) ? h : [h], D = d ? (Array.isArray(d) ? d : [d]) : [];
    const v = { at: Date.now(), n: NOKTALAR.length, gun: H[0].daily.time, p: NOKTALAR.map((m, i) => H[i].daily.time.map((t, j) => { const g = H[i].daily, e = D[i] && D[i].daily; return puan({ ruzgar: g.wind_speed_10m_max[j], hamle: g.wind_gusts_10m_max[j], kod: g.weather_code[j], dalga: e ? e.wave_height_max[j] : null }).p; })) };
    yaz("hafta", v); return v;
  } catch (e) { return h0; } finally { haftaYukleniyor = false; }
}
function enIyiUc(v) {
  if (!v) return []; const b = belge(), sev = b && b.s > 0 ? b.s : 1, m0 = merkezNokta();
  return NOKTALAR.map((m, i) => { const p = v.p[i] || [], j = p.indexOf(0), j1 = p.indexOf(1), g = j >= 0 ? j : j1; return { ...m, i, km: km(m0, m), g, pp: j >= 0 ? 0 : j1 >= 0 ? 1 : 2 }; })
    .filter(m => m.s <= sev && m.g >= 0).sort((a, c) => (a.pp - c.pp) * 1e4 + (a.g - c.g) * 40 + (a.km - c.km)).slice(0, 3);
}
const gunAdi = (v, g) => g === 0 ? "bugün" : g === 1 ? "yarın" : new Intl.DateTimeFormat("tr-TR", { weekday: "long" }).format(new Date(v.gun[g] + "T12:00:00"));
function enIyiKutu() {
  const v = oku("hafta", null), l = enIyiUc(v); if (!v || Date.now() - v.at > 3 * SAAT) haftaGetir().then(x => { const k = $("#eniyi"); if (k && x) k.outerHTML = enIyiKutu(); });
  if (!l.length) return `<div id="eniyi"></div>`;
  const b = belge();
  return `<div id="eniyi"><h2>Bu hafta en iyi 3 nokta</h2><p class="soluk">${b && b.s > 0 ? "Seviyene" : "Başlangıç seviyesine"}, dalgaya ve ${oku("konum", null) ? "sana" : "seçtiğin noktaya"} uzaklığa göre.</p>${l.map(m => `<button class="oneriSatir" data-nokta="${m.i}"><span>${sayi(m.km, m.km < 10 ? 1 : 0)} km</span><div><b><i class="nokta" style="background:${RENK[m.pp]}"></i> ${esc(m.ad)}</b><small>${esc(m.yer)} · ${gunAdi(v, m.g)} ${DURUM_KISA[m.pp].toLocaleLowerCase("tr")} · ${m.d} m</small></div></button>`).join("")}</div>`;
}

// ---- 4. Su berraklığı (uydu, Copernicus Marine WMTS, hesapsız; Akdeniz-Ege ve Karadeniz-Marmara günlük boşluksuz Kd490)
const BERRAK_VERI = [
  "OCEANCOLOUR_MED_BGC_L4_NRT_009_142/cmems_obs-oc_med_bgc-transp_nrt_l4-gapfree-multi-1km_P1D-m_202611/KD490",
  "OCEANCOLOUR_BLK_BGC_L4_NRT_009_152/cmems_obs-oc_blk_bgc-transp_nrt_l4-gapfree-multi-1km_P1D-m_202611/KD490"];
function karoNokta(lat, lon, z) {   // EPSG:3857 karo ve karo içi piksel
  const n = 2 ** z, x = (lon + 180) / 360 * n, r = lat * Math.PI / 180, y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
  return { col: Math.floor(x), row: Math.floor(y), i: Math.floor((x % 1) * 256), j: Math.floor((y % 1) * 256) };
}
async function berraklikGetir() {
  const k = $("#berrak"); if (!k) return; const an = yer, ad = an.lat.toFixed(2) + "," + an.lon.toFixed(2), c = oku("berrak", {});
  const yaz_ = b => { if ($("#berrak") && an === yer) $("#berrak").innerHTML = berrakMetin(b); };
  if (c[ad] && Date.now() - c[ad].at < 12 * SAAT) return yaz_(c[ad]);
  const d = 0.03, noktalar = [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]];   // kıyıda boş piksel olursa çevresine bakar
  const sira = "KM".includes(denizi(an.lat, an.lon)) ? [...BERRAK_VERI].reverse() : BERRAK_VERI;   // Karadeniz ve Marmara önce Karadeniz verisine bakar
  for (const id of sira) {
    const v = (await Promise.all(noktalar.map(async ([a, o]) => {
      try {
        const p = karoNokta(an.lat + a, an.lon + o, 10);
        const j = await al(`https://wmts.marine.copernicus.eu/teroWmts/?service=WMTS&request=GetFeatureInfo&layer=${id}&tilematrixset=EPSG:3857&tilematrix=10&tilerow=${p.row}&tilecol=${p.col}&i=${p.i}&j=${p.j}&INFOFORMAT=application/json`);
        const f = j && j.features && j.features[0]; return f ? f.properties.value : null;
      } catch (e) { return null; }
    }))).filter(x => typeof x === "number" && x > 0);
    if (!v.length) continue;
    const b = { at: Date.now(), kd: v.reduce((a, x) => a + x, 0) / v.length }; c[ad] = b; yaz("berrak", c); return yaz_(b);
  }
  yaz_(null);
}
function berrakMetin(b) {
  if (!b) return `<p class="soluk">Su berraklığı: bu nokta için uydu verisi alınamadı.</p>`;
  const kd = b.kd, s = kd < 0.04 ? "Çok berrak" : kd < 0.07 ? "Berrak" : kd < 0.12 ? "Orta" : kd < 0.25 ? "Bulanık" : "Çok bulanık";
  const a = Math.round(1 / kd), u = Math.round(1.7 / kd), g = a >= 40 ? "40 m'den fazla" : `${a}–${Math.min(u, 40)}${u > 40 ? "+" : ""} m`;
  return `<div class="madde"><b>Su berraklığı: ${s}</b>Uydu tahmini, açık sudaki kaba görüş ${g}. Son günün verisi (Copernicus Marine). Kıyıda, dipte ve dalgadan sonra görüş daha düşük olabilir; dalış merkezine sor.</div>`;
}

// ---- 3. Dalıcı görüş raporları (ücretsiz Firebase; proje açılınca doldurulur)
const GORUS = { proje: "derin-rota", anahtar: "AIzaSyAOyg7uw30t0TEzAnoKYowWjfSV-GIVAsM" };   // Firebase proje kimliği ve web API anahtarı. Boşken özellik kapalıdır.
const fsAdres = yol => `https://firestore.googleapis.com/v1/projects/${GORUS.proje}/databases/(default)/documents/${yol}?key=${GORUS.anahtar}`;
// Nokta kimliği adından üretilir (sıra numarası değil), noktalar yeniden sıralansa da raporlar yerinde kalır.
const noktaKimlik = n => (n.ad + "-" + n.yer.split(",")[0]).toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
async function gorusGetir() {
  const k = $("#gorus"), n = nokta(); if (!k || !n) return;
  if (!GORUS.proje) { k.innerHTML = `<p class="soluk">Dalıcıların görüş raporları yakında burada olacak.</p>`; return; }
  try {
    const j = await fetch(fsAdres(`noktalar/${noktaKimlik(nokta())}/gorus`) + "&orderBy=ts%20desc&pageSize=8").then(r => r.json()), l = (j.documents || []).map(d => { const f = d.fields; return { ts: +f.ts.integerValue, g: +f.gorus.integerValue, a: f.akinti ? f.akinti.stringValue : "", n: f.not ? f.not.stringValue : "" }; }).filter(r => Date.now() - r.ts < 7 * 864e5);
    k.innerHTML = `<h2>Dalıcıların raporları</h2>${l.length ? l.map(r => `<div class="madde"><b>Görüş ${r.g} m${r.a ? " · akıntı " + esc(r.a) : ""}</b>${new Date(r.ts).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}${r.n ? " · " + esc(r.n) : ""}</div>`).join("") : '<p class="soluk">Son 7 günde rapor yok.</p>'}
      <details><summary>Bugünkü görüşü bildir</summary><div><div class="ikili"><label>Görüş (m)<input id="gG" type="number" inputmode="numeric" min="0" max="60"></label><label>Akıntı<select id="gA"><option>yok</option><option>hafif</option><option>orta</option><option>güçlü</option></select></label></div><label>Not<input id="gN" maxlength="120"></label><button class="dugme" style="margin-top:12px" data-a="gorusGonder">Gönder</button><p class="soluk">Rapor herkese açık görünür; adın gönderilmez.</p></div></details>`;
  } catch (e) { k.innerHTML = '<p class="soluk">Görüş raporları alınamadı.</p>'; }
}

// ---- 9. Canlı rehberi ve istilacı tür kaydı
const denizKod = () => denizi(yer.lat, yer.lon);
function canliOzet() { const d = denizKod(), l = CANLILAR.filter(c => c.d.includes(d)); return `<p class="soluk">Bu denizde görebileceklerin: ${l.slice(0, 5).map(c => esc(c.ad)).join(", ")}… <button class="baglanti" data-a="canliGit">Canlı rehberi</button></p>`; }
function canliRehberi() {
  const d = denizKod(), l = CANLILAR.filter(c => c.d.includes(d)), g = oku("gozlem", []);
  return `<h2 id="canlilar">Canlı rehberi: ${DENIZ[d]}</h2><p class="soluk">Kırmızı etiketliler tehlikeli, yeşiller koruma altında, turuncular istilacı.</p>
    ${l.map(c => `<details><summary>${esc(c.ad)} ${c.k ? '<small class="etk iyi">korunan</small>' : ""}${c.t ? '<small class="etk kotu">tehlikeli</small>' : ""}${c.i ? '<small class="etk ist">istilacı</small>' : ""}</summary><div><p><i>${esc(c.bl)}</i></p><p>${esc(c.n)}</p>${c.i || c.k ? `<button class="dugme ikinci" data-a="gordum" data-c="${esc(c.ad)}">Gördüm, kaydet</button>` : ""}</div></details>`).join("")}
    ${g.length ? `<h2>Kayıtlı gözlemlerin (${g.length})</h2>${g.slice(0, 10).map(x => `<div class="madde"><b>${esc(x.c)}</b>${new Date(x.at).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })} · ${esc(x.yer)} (${x.lat.toFixed(4)}, ${x.lon.toFixed(4)})</div>`).join("")}<div class="ikili"><button class="dugme ikinci" data-a="gozlemPaylas">Gözlemleri paylaş</button><a class="dugme ikinci" style="display:grid;place-items:center;text-decoration:none" href="https://www.inaturalist.org/observations/upload">iNaturalist'e yükle</a></div><p class="soluk">İstilacı tür ve korunan canlı gözlemleri bilim insanlarının işine yarar. iNaturalist ücretsiz bir vatandaş bilimi sitesidir, hesap ister.</p>` : ""}`;
}

// ---- 11. Dalış merkezi araması
const merkezAra = () => `<p class="soluk"><a href="https://www.google.com/maps/search/dal%C4%B1%C5%9F+merkezi/@${yer.lat.toFixed(4)},${yer.lon.toFixed(4)},12z">Yakındaki dalış merkezlerini haritada gör</a>. Merkezin ve eğitmenin TSSF yetkisini <a href="https://www.turkiye.gov.tr/turkiye-sualti-sporlari-federasyonu">e-Devlet'te</a> (Yetkili Dalış Merkezi ve Eğitmen Bilgileri Sorgulama) kontrol edebilirsin.</p>`;

// ---- 10. Nitrox ve hava hesaplayıcı
function hesapHTML() {
  return `<h2 id="hesap">Nitrox ve hava hesaplayıcı</h2><p class="soluk">Planlama içindir; nitrox ancak nitrox eğitimiyle, tüpü kendin analiz ederek kullanılır.</p>
  <div class="ikili"><label>Oksijen oranı (%)<input id="hO2" type="number" inputmode="decimal" value="32" min="21" max="40"></label><label>En çok ppO2<select id="hPP"><option value="1.4">1,4 (normal)</option><option value="1.6">1,6 (en üst sınır)</option></select></label></div>
  <label>Planlanan derinlik (m)<input id="hD" type="number" inputmode="decimal" value="25" min="1" max="60"></label>
  <div class="degerler tek" id="hSonuc1"></div>
  <h2>Hava tüketimi</h2><div class="ikili"><label>Tüp hacmi (L)<input id="hT" type="number" value="12"></label><label>Süre (dk)<input id="hS" type="number" value="40"></label></div>
  <div class="ikili"><label>Başlangıç (bar)<input id="hB1" type="number" value="200"></label><label>Bitiş (bar)<input id="hB2" type="number" value="70"></label></div>
  <label>Ortalama derinlik (m)<input id="hO" type="number" value="12"></label>
  <div class="degerler tek" id="hSonuc2"></div>`;
}
function hesapla() {
  const v = id => parseFloat(($(id) || {}).value), fo = v("#hO2") / 100, pp = v("#hPP"), d = v("#hD"), k = $("#hSonuc1"); if (!k) return;
  const mod = (pp / fo - 1) * 10, ead = ((1 - fo) * (d + 10) / 0.79) - 10, en = Math.min(.40, Math.floor((pp / (d / 10 + 1)) * 100) / 100), ppd = fo * (d / 10 + 1);
  k.innerHTML = fo >= .21 && fo <= .40 && d > 0 ? `<div><span>En çok derinlik (MOD)</span><b>${sayi(mod, 1)} m</b></div><div><span>${sayi(d)} m'de ppO2</span><b class="${ppd > pp ? "kotu" : ""}">${sayi(ppd, 2)}${ppd > pp ? " (sınırın üstünde!)" : ""}</b></div><div><span>Eşdeğer hava derinliği (EAD)</span><b>${sayi(Math.max(0, ead), 1)} m</b></div><div><span>${sayi(d)} m için en iyi karışım</span><b>%${Math.round(en * 100)}</b></div>` : '<p class="soluk">Oksijen %21-40 arası, derinlik 0\'dan büyük olmalı.</p>';
  const t = v("#hT"), s = v("#hS"), b1 = v("#hB1"), b2 = v("#hB2"), o = v("#hO"), k2 = $("#hSonuc2"), sac = (b1 - b2) * t / s / (o / 10 + 1);
  k2.innerHTML = sac > 0 && isFinite(sac) ? `<div><span>Yüzey tüketimin (SAC)</span><b>${sayi(sac, 1)} L/dk</b></div>${[10, 18, 30].map(x => `<div><span>${x} m'de ${t} L tüp, 50 bar yedekle</span><b>${sayi((b1 - 50) * t / (sac * (x / 10 + 1)), 0)} dk</b></div>`).join("")}<p class="soluk">Süreler dekompresyonsuz sınırı hesaba katmaz; bilgisayarına uy.</p>` : '<p class="soluk">Değerleri gir.</p>';
}

// ---- 5. Dönüş alarmı ve basınç odaları
const telTemiz = t => { let s = String(t || "").replace(/[^\d+]/g, ""); if (s.startsWith("+")) return s.slice(1); if (s.startsWith("00")) return s.slice(2); if (s.startsWith("0")) return "90" + s.slice(1); if (s.length === 10) return "90" + s; return s; };
function alarmHTML() {
  const c = oku("cikis", null), y = oku("yakin", {}), d = new Date(Date.now() + 3 * SAAT);
  if (c) return `<h2 id="alarm">Dalıştasın</h2><div class="hatir uyar">Dönüş: <b>${new Date(c.donus).toLocaleString("tr-TR", { weekday: "long", hour: "2-digit", minute: "2-digit" })}</b> · ${esc(c.yer)}</div>
    <p class="soluk">${N && N.alarmKur ? "Dönüş saatinde telefon çalar." + (c.sms ? " 30 dakika içinde \"Döndüm\" demezsen yakınına SMS gider." : "") : "Web sürümü uygulama kapalıyken çalamaz; telefonuna ayrıca alarm kur."}</p>
    <div class="ikili"><button class="dugme" data-a="dondum">Döndüm</button><button class="dugme ikinci" data-a="uzat">1 saat uzat</button></div>`;
  return `<h2 id="alarm">Dalışa çıkıyorum</h2><p class="soluk">Dönüş saatini gir. ${N && N.alarmKur ? "O saatte telefon çalar; istersen dönmezsen yakınına konumunla SMS gider." : "Yakınına konumunla haber bırak."}</p>
    <div class="ikili"><label>Dönüş saati<input id="cSaat" type="time" value="${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}"></label><label>Yakınının telefonu<input id="cTel" type="tel" value="${esc(y.tel || "")}" placeholder="05xx…"></label></div>
    ${N && N.alarmKur ? `<label class="isaret" style="margin-top:8px"><input type="checkbox" id="cSms" ${y.sms ? "checked" : ""}>Dönmezsem yakınıma SMS at</label>` : ""}
    <button class="dugme genis" style="margin-top:12px" data-a="cikisBasla">Başlat ve yakınıma haber ver</button>`;
}
function basincHTML() {
  const m0 = merkezNokta(), l = BASINC.map(b => ({ ...b, km: km(m0, b) })).sort((a, b) => a.km - b.km), tel = t => t.length === 7 ? t : t.replace(/^0?(\d{3})(\d{3})(\d{2})(\d{2})$/, "0$1 $2 $3 $4");
  return `<h2 id="acil">Acil durum</h2><div class="ikili"><a class="dugme" style="display:grid;place-items:center;text-decoration:none;background:#B3261E" href="tel:112">112 Acil</a><a class="dugme ikinci" style="display:grid;place-items:center;text-decoration:none" href="tel:158">158 Sahil Güvenlik</a></div>
    <p class="soluk" style="margin-top:8px">Vurgun şüphesinde önce 112'yi ara; hasta oksijenle basınç odasına yönlendirilir. Odayı doğrudan aramadan önce 112'ye haber ver.</p>
    <h2>En yakın basınç odaları</h2>${l.slice(0, 3).map(b => `<div class="madde"><b>${esc(b.ad)}</b>${esc(b.il)} · yaklaşık ${sayi(b.km)} km · <a href="tel:${b.tel}">${tel(b.tel)}</a></div>`).join("")}
    <details><summary>Tüm liste (${BASINC.length})</summary><div>${l.slice(3).map(b => `<div class="madde"><b>${esc(b.ad)}</b>${esc(b.il)} · <a href="tel:${b.tel}">${tel(b.tel)}</a></div>`).join("")}</div></details>
    <p class="soluk">Kaynak: Türkiye Sualtı Sporları Federasyonu basınç odaları listesi. Son kontrol: ${BASINC_KONTROL}. Bilgiler değişmiş olabilir.</p>`;
}

// ---- 2. Eğitmen QR onayı (dalıcı QR gösterir, eğitmen imzalar, dalıcı imzayı okutur)
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))), b64c = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const dalisMetni = r => ["DR1", "D", r.at, r.derin ?? "", r.sure ?? "", (r.yer || "").replace(/\|/g, "/").slice(0, 40)].join("|");
async function egitmenAnahtar() {
  let e = oku("egitmen", null); if (e && e.ozel) return e;
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  e = { ...(e || {}), ozel: await crypto.subtle.exportKey("jwk", k.privateKey), acik: b64(await crypto.subtle.exportKey("raw", k.publicKey)) }; yaz("egitmen", e); return e;
}
function qrGoster(metin, baslik, alt) {
  return scriptYukle("lib/qr.js").then(() => { const q = qrcode(0, "M"); q.addData(metin); q.make();
    perde(`<h1>${esc(baslik)}</h1><div class="qrKutu">${q.createSvgTag({ cellSize: 5, margin: 3, scalable: true })}</div><p class="soluk">${esc(alt)}</p><details><summary>Kod metni</summary><div><textarea readonly>${esc(metin)}</textarea><button class="dugme ikinci" data-a="koduKopyala">Kopyala</button></div></details>`); perde.metin = metin; });
}
function perde(html) { let p = $("#perde"); if (!p) { p = document.createElement("div"); p.id = "perde"; p.setAttribute("role", "dialog"); document.body.append(p); } p.innerHTML = `<button class="ikon perdeKapat" data-a="perdeKapat" aria-label="Kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="perdeIc">${html}</div>`; p.hidden = false; }
function perdeKapat() { taramaDur(); const p = $("#perde"); if (p) p.hidden = true; }
let akis = null, tarama = 0;
function taramaDur() { cancelAnimationFrame(tarama); tarama = 0; if (akis) akis.getTracks().forEach(t => t.stop()); akis = null; }
async function qrTara(baslik, sonuc) {
  perde(`<h1>${esc(baslik)}</h1><video id="kamera" playsinline muted></video><p class="soluk">QR kodu çerçeveye getir. Kamera açılmazsa kodu metin olarak yapıştır:</p><textarea id="elleKod"></textarea><button class="dugme" data-a="elleKodTamam">Kodu kullan</button>`);
  qrTara.sonuc = sonuc;
  try {
    await scriptYukle("lib/jsqr.js"); akis = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const v = $("#kamera"); v.srcObject = akis; await v.play(); const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
    const dongu = () => { if (!akis) return; if (v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; x.drawImage(v, 0, 0); const r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); if (r && r.data.startsWith("DR1|")) { taramaDur(); return sonuc(r.data); } } tarama = requestAnimationFrame(dongu); };
    dongu();
  } catch (e) { bildir("Kamera açılamadı; kodu yapıştırabilirsin"); }
}
async function egitmenImzala(kod) {
  const p = kod.split("|"); if (p[1] !== "D" || p.length < 6) return bildir("Bu bir dalış kodu değil");
  const e = oku("egitmen", {});
  perde(`<h1>Dalışı onayla</h1><div class="degerler tek"><div><span>Nokta</span><b>${esc(p[5])}</b></div><div><span>Tarih</span><b>${new Date(+p[2]).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}</b></div><div><span>En çok derinlik</span><b>${esc(p[3] || "–")} m</b></div><div><span>Süre</span><b>${esc(p[4] || "–")} dk</b></div></div>
    <label>Adın soyadın<input id="eAd" value="${esc(e.ad || "")}" maxlength="40"></label><label>TSSF eğitmen numaran<input id="eNo" value="${esc(e.no || "")}" maxlength="20"></label>
    <button class="dugme genis" style="margin-top:12px" data-a="imzaVer">Bu dalışa tanıklık ettim, onayla</button><p class="soluk">Onay, bu telefona özel bir anahtarla imzalanır. Yalnızca gerçekten eşlik ettiğin dalışı onayla.</p>`);
  egitmenImzala.kod = kod;
}
async function imzaVer() {
  const ad = $("#eAd").value.trim().replace(/\|/g, "/"), no = $("#eNo").value.trim().replace(/\|/g, "/"); if (!ad || !no) return bildir("Adını ve eğitmen numaranı yaz");
  const e = await egitmenAnahtar(); e.ad = ad; e.no = no; yaz("egitmen", e);
  const k = await crypto.subtle.importKey("jwk", e.ozel, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]), mesaj = egitmenImzala.kod + "|" + ad + "|" + no;
  const imza = b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, new TextEncoder().encode(mesaj))), p = egitmenImzala.kod.split("|");
  qrGoster(["DR1", "O", p[2], ad, no, e.acik, imza].join("|"), "Onay kodu", "Dalıcı bu kodu kendi Derin Rota'sında okutsun.");
}
async function onayOku(kod) {
  const p = kod.split("|"); if (p[1] !== "O" || p.length < 7) return bildir("Bu bir onay kodu değil");
  const l = defter(), r = l.find(x => String(x.at) === p[2]); if (!r) return bildir("Bu onay defterindeki bir dalışa ait değil");
  try {
    const k = await crypto.subtle.importKey("raw", b64c(p[5]), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, b64c(p[6]), new TextEncoder().encode(dalisMetni(r) + "|" + p[3] + "|" + p[4]));
    if (!ok) return bildir("İmza tutmadı; dalış bilgileri değişmiş olabilir");
    const iz = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b64c(p[5]))).slice(0, 4)).map(x => x.toString(16).padStart(2, "0")).join("");
    r.onay = { ad: p[3], no: p[4], iz, t: Date.now() }; yaz("defter", l); perdeKapat(); cizDefter(); bildir("Dalış onaylandı: " + p[3]);
  } catch (e) { bildir("Onay okunamadı"); }
}

// ---- 8. Dalış bilgisayarından defter aktarma (UDDF ve Garmin FIT)
function seyrelt(p, n = 60) { if (p.length <= n) return p; const a = []; for (let i = 0; i < n; i++) a.push(p[Math.round(i * (p.length - 1) / (n - 1))]); return a; }
function uddfOku(metin) {
  const x = new DOMParser().parseFromString(metin, "application/xml"), g = (e, s) => { const t = e.getElementsByTagName(s)[0]; return t ? t.textContent.trim() : null; }, siteAd = {};
  [...x.getElementsByTagName("site")].forEach(s => { siteAd[s.getAttribute("id")] = g(s, "name"); });
  return [...x.getElementsByTagName("dive")].map(d => {
    const w = [...d.getElementsByTagName("waypoint")].map(p => [parseFloat(g(p, "divetime")), parseFloat(g(p, "depth")), parseFloat(g(p, "temperature"))]).filter(p => !isNaN(p[0]) && !isNaN(p[1]));
    const dt = g(d, "datetime"), en = parseFloat(g(d, "greatestdepth")) || Math.max(0, ...w.map(p => p[1])), sure = parseFloat(g(d, "diveduration")) || (w.length ? w[w.length - 1][0] : 0);
    const ts = w.map(p => p[2]).filter(t => !isNaN(t)), lt = parseFloat(g(d, "lowesttemperature")) || (ts.length ? Math.min(...ts) : NaN), sl = d.getElementsByTagName("link")[0];
    return { at: dt ? Date.parse(dt) : NaN, derin: +en.toFixed(1), sure: Math.round(sure / 60), su: isNaN(lt) ? null : +(lt > 200 ? lt - 273.15 : lt).toFixed(1), yer: (sl && siteAd[sl.getAttribute("ref")]) || "İçe aktarılan dalış", profil: seyrelt(w.map(p => [Math.round(p[0]), +p[1].toFixed(1)])), kaynak: "UDDF" };
  }).filter(r => !isNaN(r.at));
}
function fitOku(buf) {   // en küçük FIT okuyucu: kayıt (record) mesajlarındaki zaman, derinlik ve sıcaklık
  const v = new DataView(buf), hl = v.getUint8(0), son = hl + v.getUint32(4, true), tanim = {}, kayit = []; let i = hl, sonZ = 0;
  if (String.fromCharCode(v.getUint8(8), v.getUint8(9), v.getUint8(10), v.getUint8(11)) !== ".FIT") throw new Error("FIT değil");
  const oku_ = (tip, o, le) => { const b = tip & 0x1f; switch (b) { case 0: case 2: case 10: case 13: return v.getUint8(o); case 1: return v.getInt8(o); case 3: return v.getInt16(o, le); case 4: case 11: return v.getUint16(o, le); case 5: return v.getInt32(o, le); case 6: case 12: return v.getUint32(o, le); default: return null; } };
  while (i < son) {
    const h = v.getUint8(i++);
    if (h & 0x80) { const t = tanim[(h >> 5) & 3], z = (sonZ & ~0x1f) + (h & 0x1f) + ((h & 0x1f) < (sonZ & 0x1f) ? 0x20 : 0); sonZ = z; i = veri(t, z); continue; }
    if (h & 0x40) { const le = v.getUint8(i + 1) === 0, g = v.getUint16(i + 2, le), n = v.getUint8(i + 4), f = []; i += 5; for (let k = 0; k < n; k++, i += 3) f.push([v.getUint8(i), v.getUint8(i + 1), v.getUint8(i + 2)]); let dev = []; if (h & 0x20) { const m = v.getUint8(i++); for (let k = 0; k < m; k++, i += 3) dev.push(v.getUint8(i + 1)); } tanim[h & 0xf] = { le, g, f, dev }; continue; }
    i = veri(tanim[h & 0xf], null);
  }
  function veri(t, z) {
    if (!t) throw new Error("FIT okunamadı"); let o = i; const m = { z };
    for (const [no, boy, tip] of t.f) { if (boy === 1 || boy === 2 || boy === 4) { const x = oku_(tip, o, t.le); m[no] = x; } o += boy; }
    for (const b of t.dev) o += b;
    if (t.g === 20) { const ts = m[253] != null ? m[253] : z; if (m[253] != null) sonZ = m[253]; if (m[92] != null && m[92] !== 0xffffffff) kayit.push([ts, m[92] / 1000, m[13] != null && m[13] !== 0x7f ? m[13] : null]); }
    else if (m[253] != null) sonZ = m[253];
    return o;
  }
  if (!kayit.length) throw new Error("Bu FIT dosyasında derinlik kaydı yok");
  const t0 = kayit[0][0], ts = kayit.map(k => k[2]).filter(x => x != null);
  return [{ at: (t0 + 631065600) * 1000, derin: +Math.max(...kayit.map(k => k[1])).toFixed(1), sure: Math.round((kayit[kayit.length - 1][0] - t0) / 60), su: ts.length ? Math.min(...ts) : null, yer: "Garmin dalışı", profil: seyrelt(kayit.map(k => [k[0] - t0, +k[1].toFixed(1)])), kaynak: "FIT" }];
}
async function zipFit(buf) {   // Garmin'in zip'indeki ilk .fit dosyasını açar
  const v = new DataView(buf); let i = 0;
  while (i + 30 < buf.byteLength && v.getUint32(i, true) === 0x04034b50) {
    const yon = v.getUint16(i + 8, true), boy = v.getUint32(i + 18, true), an = v.getUint16(i + 26, true), ek = v.getUint16(i + 28, true), ad = new TextDecoder().decode(new Uint8Array(buf, i + 30, an)), bas = i + 30 + an + ek;
    if (/\.fit$/i.test(ad)) { const ham = buf.slice(bas, bas + boy); if (yon === 0) return ham; return await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer(); }
    i = bas + boy;
  }
  throw new Error("zip içinde .fit yok");
}
async function dosyaAktar(f) {
  try {
    const l = /\.(fit|zip)$/i.test(f.name) ? fitOku(/\.zip$/i.test(f.name) ? await zipFit(await f.arrayBuffer()) : await f.arrayBuffer()) : uddfOku(await f.text()); if (!l.length) return bildir("Dosyada dalış bulunamadı");
    const d = defter(), var_ = new Set(d.map(r => r.at)); let n = 0; l.forEach(r => { if (!var_.has(r.at)) { d.push(r); n++; } }); d.sort((a, b) => b.at - a.at); yaz("defter", d); cizDefter(); bildir(n ? n + " dalış eklendi" : "Bu dalışlar zaten defterde");
  } catch (e) { bildir("Dosya okunamadı: " + e.message); }
}
function profilSVG(p) {
  if (!p || p.length < 2) return ""; const W = 300, H = 70, tm = p[p.length - 1][0] || 1, dm = Math.max(5, ...p.map(x => x[1]));
  return `<svg class="profil" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Dalış profili"><path d="${p.map((x, k) => (k ? "L" : "M") + (x[0] / tm * W).toFixed(1) + " " + (x[1] / dm * (H - 4) + 2).toFixed(1)).join("")}"/></svg>`;
}

// ---- ekranlara ekler
function defterEk() {
  return `<h2>Dalış bilgisayarından aktar</h2><p class="soluk">UDDF dosyası (Subsurface ve birçok kayıt programı dışa verir) ya da Garmin'in FIT dosyası. Garmin Connect'te dalışı aç, ayarlar menüsünden "Orijinali Dışa Aktar" de; zip içindeki .fit dosyasını seç.</p>
    <label>Dosya seç<input id="dosyaAl" type="file" accept=".uddf,.xml,.fit,.zip,application/xml"></label>
    <h2>Eğitmen onayı</h2><p class="soluk">Bir dalışın altındaki "Onay iste"ye bas, eğitmenin QR'ı kendi ${AD}'sıyla okutup onaylasın, sonra onun gösterdiği kodu "Onay kodunu okut" ile okut. Onaylı dalışlar sonraki yıldız için sayılır.</p>
    <div class="ikili"><button class="dugme ikinci" data-a="onayKoduOkut">Onay kodunu okut</button><button class="dugme ikinci" data-a="egitmenOnayla">Eğitmenim: dalış onayla</button></div>
    <p class="soluk">Onay, eğitmenin telefonundaki anahtarla imzalanır ve değiştirilemez. Uygulama eğitmenin TSSF yetkisini doğrulayamaz; yetkisini e-Devlet'te sorgulayabilirsin.</p>`;
}
const ARAC = {
  canliGit: () => { ac("egitim"); const k = $("#canlilar"); if (k) k.scrollIntoView({ block: "start" }); },
  gordum: b => { const g = oku("gozlem", []); g.unshift({ c: b.dataset.c, at: Date.now(), yer: yer.ad, lat: yer.lat, lon: yer.lon }); yaz("gozlem", g); bildir("Kaydedildi"); const y = $("main").scrollTop; cizEgitim(); $("main").scrollTop = y; },
  gozlemPaylas: () => paylas("Derin Rota gözlemlerim:\n" + oku("gozlem", []).map(x => `${x.c} · ${new Date(x.at).toLocaleString("tr-TR")} · ${x.yer} (${x.lat.toFixed(4)}, ${x.lon.toFixed(4)})`).join("\n")),
  cikisBasla: () => {
    const [s, dk] = $("#cSaat").value.split(":").map(Number), t = new Date(); t.setHours(s, dk, 0, 0); if (t < Date.now()) t.setDate(t.getDate() + 1);
    const tel = telTemiz($("#cTel").value), sms = !!($("#cSms") && $("#cSms").checked); yaz("yakin", { tel: $("#cTel").value.trim(), sms });
    const c = { donus: +t, yer: yer.ad, lat: yer.lat, lon: yer.lon, sms }; yaz("cikis", c);
    if (N && N.alarmKur) N.alarmKur(c.donus, tel ? "+" + tel : "", `${AD} otomatik mesajı: ${saatYaz(c.donus)} gibi dalıştan dönecektim, uygulamada "Döndüm" demedim. Yerim: ${c.yer} https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=15/${c.lat}/${c.lon} Beni ara, ulaşamazsan 158 ve 112'yi ara.`, sms);
    const m = `Dalışa çıkıyorum: ${c.yer}. Dönüşüm ${saatYaz(c.donus)} gibi. Konum: https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=15/${c.lat}/${c.lon}`;
    tel ? disariAc("https://wa.me/" + tel + "?text=" + encodeURIComponent(m)) : paylas(m); cizAktar();
  },
  dondum: () => { yaz("cikis", null); if (N && N.alarmIptal) N.alarmIptal(); bildir("Hoş geldin. Yakınına da haber ver."); cizAktar(); },
  uzat: () => { const c = oku("cikis", null); if (!c) return; c.donus = Math.max(c.donus, Date.now()) + SAAT; yaz("cikis", c); if (N && N.alarmKur) N.alarmKur(c.donus, "+" + telTemiz(oku("yakin", {}).tel || ""), `${AD} otomatik mesajı: ${saatYaz(c.donus)} gibi dalıştan dönecektim, dönmedim. Yerim: ${c.yer} https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}`, c.sms); bildir("Dönüş 1 saat uzatıldı"); cizAktar(); },
  perdeKapat, koduKopyala: () => kopyala(perde.metin),
  onayIste: b => { const r = defter().find(x => x.at === +b.dataset.at); if (r) qrGoster(dalisMetni(r), "Eğitmene okut", "Eğitmenin, kendi Derin Rota'sında Defter > Eğitmenim: dalış onayla ile bu kodu okutsun."); },
  egitmenOnayla: () => qrTara("Dalıcının QR kodunu okut", egitmenImzala), imzaVer,
  onayKoduOkut: () => qrTara("Eğitmenin onay kodunu okut", onayOku),
  elleKodTamam: () => { const k = $("#elleKod").value.trim(); if (k.startsWith("DR1|")) { taramaDur(); qrTara.sonuc(k); } else bildir("Kod DR1| ile başlamalı"); },
  gorusGonder: async () => {
    const g = parseInt($("#gG").value); if (!(g >= 0 && g <= 60)) return bildir("Görüşü metre olarak yaz");
    const f = { ts: { integerValue: String(Date.now()) }, gorus: { integerValue: String(g) }, akinti: { stringValue: $("#gA").value }, not: { stringValue: $("#gN").value.trim().slice(0, 120) } };
    try { const r = await fetch(fsAdres(`noktalar/${noktaKimlik(nokta())}/gorus`), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: f }) }); if (!r.ok) throw 0; bildir("Teşekkürler, raporun eklendi"); gorusGetir(); } catch (e) { bildir("Gönderilemedi"); }
  }
};
const disariAc = u => { const a = document.createElement("a"); a.href = u; if (!N) { a.target = "_blank"; a.rel = "noopener"; } document.body.append(a); a.click(); a.remove(); };
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && ARAC[b.dataset.a]) { e.stopPropagation(); ARAC[b.dataset.a](b); } }, true);
document.addEventListener("input", e => { if (e.target.closest("#hesap") || /^h/.test(e.target.id || "")) hesapla(); });
document.addEventListener("change", e => { if (e.target.id === "dosyaAl" && e.target.files[0]) dosyaAktar(e.target.files[0]); if (e.target.id === "hPP") hesapla(); });
// web: dönüş saati geçtiyse uygulama açılınca uyar
(() => { const c = oku("cikis", null); if (c && !N && Date.now() > c.donus) setTimeout(() => { ac("aktar"); bildir("Dönüş saatin geçti. Döndüysen \"Döndüm\"e bas."); }, 1500); })();
// Android geri tuşu perdeyi de kapatsın
const _geri = window.geri; window.geri = () => { const p = $("#perde"); if (p && !p.hidden) { perdeKapat(); return true; } return _geri(); };
