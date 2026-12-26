"use strict";
// Derin Rota © 2026 Berat Hayta. Tüm hakları saklıdır. Bkz. LICENSE.txt
const $ = s => document.querySelector(s), N = window.Yerel || null;   // Yerel: Android köprüsü
const AD = window.AD, ADRES = window.ADRES;
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
// Aynı GitHub adresindeki öbür uygulamalarla (Balık Havası) karışmasın diye tüm kayıtlar "dr." ile başlar
const oku = (k, y) => { try { return JSON.parse(localStorage.getItem("dr." + k)) ?? y; } catch (e) { return y; } };
const yaz = (k, v) => { try { localStorage.setItem("dr." + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const SAAT = 3600000, sayi = (v, n = 0) => v == null || isNaN(v) ? "–" : v.toFixed(n).replace(".", ",").replace(/^-(?=0(,0+)?$)/, "").replace("-", "−");
const RUZGAR = ["Yıldız", "Poyraz", "Gündoğusu", "Keşişleme", "Kıble", "Lodos", "Günbatısı", "Karayel"], ruzgarAd = d => d == null ? "–" : RUZGAR[Math.round(d / 45) % 8];
const bildir = m => { const b = $("#bildirim"); b.textContent = m; b.classList.add("var"); clearTimeout(bildir.z); bildir.z = setTimeout(() => b.classList.remove("var"), 3500); };
let dilim = "Europe/Istanbul";
const bicim = o => new Intl.DateTimeFormat("tr-TR", { timeZone: dilim, ...o });
const saatYaz = t => t == null ? "–" : bicim({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t);
const gunYaz = t => bicim({ weekday: "long", day: "numeric", month: "long" }).format(t), gunKisa = t => bicim({ weekday: "short", day: "numeric" }).format(t);
const gunAnahtar = t => bicim({ year: "numeric", month: "2-digit", day: "2-digit" }).format(t), saatNo = t => +bicim({ hour: "numeric", hourCycle: "h23" }).format(t);

// ---- ağ: önce tarayıcı, olmazsa Android köprüsü
const bekleyen = {}; let sira = 0;
window.yanit = (id, tamam, metin) => { const b = bekleyen[id]; if (!b) return; delete bekleyen[id]; tamam ? b[0](metin) : b[1](new Error(metin)); };
const yerelAl = url => new Promise((c, r) => { const id = ++sira; bekleyen[id] = [c, r]; N.al(id, url); });
async function al(url) {
  try { const kes = new AbortController(), z = setTimeout(() => kes.abort(), 20000); try { const r = await fetch(url, { signal: kes.signal }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); } finally { clearTimeout(z); } }
  catch (e) { if (!N) throw e; return JSON.parse(await yerelAl(url)); }
}

// ---- yer, deniz, uzaklık
const denizi = (la, lo) => la > 40.28 && la < 41.12 && lo > 26.7 && lo < 29.95 ? "M" : la >= 40.95 && lo > 27.9 ? "K" : (la < 36.95 && lo > 28.0) || la < 35.4 ? "A" : "E";
const DENIZ = { K: "Karadeniz", M: "Marmara", E: "Ege", A: "Akdeniz" };
const icinde = (x, y, h) => { let i = false; for (let a = 0, b = h.length - 1; a < h.length; b = a++) { const [xa, ya] = h[a], [xb, yb] = h[b]; if (ya > y !== yb > y && x < (xb - xa) * (y - ya) / (yb - ya) + xa) i = !i; } return i; };
const karada = (la, lo) => KARA.geometries.some(g => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).some(p => icinde(lo, la, p[0]) && !p.slice(1).some(h => icinde(lo, la, h))));
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) / 2 * R), y = (b.lat - a.lat) * R; return Math.sqrt(x * x + y * y) * 6371; };
const yakinlar = (k, n) => NOKTALAR.map((m, i) => ({ ...m, i, km: km(k, m) })).sort((a, b) => a.km - b.km).slice(0, n);
const ILK = NOKTALAR[0];
let secili = !!oku("yer", null), yer = oku("yer", { ad: ILK.ad, lat: ILK.lat, lon: ILK.lon, i: 0 }), hava = null, yukleniyor = false, sekme = "hava";
const nokta = () => yer.i != null && NOKTALAR[yer.i] && NOKTALAR[yer.i].lat === yer.lat ? NOKTALAR[yer.i] : null;

// ---- dalışa uygunluk: 0 uygun, 1 dikkat, 2 uygun değil
const ESIK = { dalga: [0.6, 1.2], ruzgar: [20, 30], hamle: [35, 45], akinti: [1.0, 2.0] };   // m, km/sa, km/sa, km/sa
function puan(s) {
  const n = [], d = (v, e, ad, b) => { if (v == null) return 0; const p = v >= e[1] ? 2 : v >= e[0] ? 1 : 0; if (p) n.push(ad + " " + b(v)); return p; };
  let p = Math.max(d(s.dalga, ESIK.dalga, "dalga", v => sayi(v, 1) + " m"), d(s.ruzgar, ESIK.ruzgar, "rüzgâr", v => sayi(v) + " km/sa"), d(s.hamle, ESIK.hamle, "hamle", v => sayi(v) + " km/sa"), d(s.akinti, ESIK.akinti, "akıntı", v => sayi(v, 1) + " km/sa"));
  if (s.kod >= 95) { p = 2; n.push("gök gürültülü fırtına"); }
  return { p, n };
}
const DURUM = ["Dalışa uygun", "Dikkatli dal", "Dalış için uygun değil"], DURUM_KISA = ["Uygun", "Dikkat", "Uygun değil"], RENK = ["#1F7A4D", "#C77700", "#B3261E"];
const giysi = t => t == null ? "–" : t >= 26 ? "3 mm ya da şort elbise" : t >= 22 ? "5 mm" : t >= 18 ? "7 mm" : t >= 14 ? "7 mm, başlık ve eldivenle; ya da yarı kuru" : "Kuru elbise";
const suTipi = d => d === "K" || d === "M" ? "EN13319 (Karadeniz ve Marmara az tuzludur)" : "Tuzlu su";
const HAVA_AD = c => c == null ? "" : c === 0 ? "Açık" : c <= 2 ? "Az bulutlu" : c === 3 ? "Kapalı" : c <= 48 ? "Sisli" : c <= 57 ? "Çiseleme" : c <= 67 ? "Yağmurlu" : c <= 77 ? "Kar" : c <= 82 ? "Sağanak" : c <= 86 ? "Kar sağanağı" : "Gök gürültülü";

// ---- hava ve deniz verisi (Open-Meteo, ücretsiz, anahtarsız)
const HAVA_URL = y => "https://api.open-meteo.com/v1/forecast?latitude=" + y.lat.toFixed(4) + "&longitude=" + y.lon.toFixed(4) + "&hourly=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation_probability,visibility&daily=sunrise,sunset&forecast_days=7&timezone=auto&timeformat=unixtime";
const DENIZ_URL = y => "https://marine-api.open-meteo.com/v1/marine?latitude=" + y.lat.toFixed(4) + "&longitude=" + y.lon.toFixed(4) + "&hourly=wave_height,wave_period,wave_direction,swell_wave_height,sea_surface_temperature,ocean_current_velocity,ocean_current_direction&forecast_days=7&timezone=auto&timeformat=unixtime&cell_selection=sea";
async function yukle(zorla) {
  if (yukleniyor) return; const an = yer, eski = oku("hava", null);
  if (!zorla && eski && eski.lat === an.lat && eski.lon === an.lon && Date.now() - eski.at < 30 * 60000) { hava = eski; return cizHava(); }
  yukleniyor = true; if (!hava || hava.lat !== an.lat) { hava = eski && eski.lat === an.lat && eski.lon === an.lon ? eski : null; cizHava(true); }
  try {
    const [h, d] = await Promise.all([al(HAVA_URL(an)), al(DENIZ_URL(an)).catch(() => null)]);
    if (an !== yer) { yukleniyor = false; return yukle(); }   // yükleme sürerken nokta değiştiyse yenisini yükle
    const s = h.hourly, m = d && d.hourly, saat = s.time.map((t, k) => {
      const j = m ? m.time.indexOf(t) : -1, g = (a, x) => j >= 0 && m[a] ? m[a][j] ?? null : null;
      return { t: t * 1000, hava: s.temperature_2m[k], kod: s.weather_code[k], ruzgar: s.wind_speed_10m[k], yon: s.wind_direction_10m[k], hamle: s.wind_gusts_10m[k], yagis: s.precipitation_probability[k], gorus: s.visibility ? s.visibility[k] : null,
        dalga: g("wave_height"), periyot: g("wave_period"), dyon: g("wave_direction"), soluk: g("swell_wave_height"), su: g("sea_surface_temperature"), akinti: g("ocean_current_velocity"), ayon: g("ocean_current_direction") };
    });
    hava = { lat: an.lat, lon: an.lon, at: Date.now(), dilim: h.timezone, saat, gun: h.daily.time.map((t, k) => ({ t: t * 1000, dogus: h.daily.sunrise[k] * 1000, batis: h.daily.sunset[k] * 1000 })), denizYok: !m || !saat.some(x => x.dalga != null) };
    yaz("hava", hava);
  } catch (e) { yukleniyor = false; if (an !== yer) return yukle(); { if (eski && eski.lat === an.lat && eski.lon === an.lon) { hava = eski; cizHava(); bildir("İnternet yok: " + saatYaz(eski.at) + " verisi gösteriliyor"); } else cizHava(false, true); } return; }
  yukleniyor = false; if (an === yer) cizHava();
}
const simdiki = () => { if (!hava) return null; const n = Date.now(); let b = hava.saat[0]; for (const s of hava.saat) if (s.t <= n) b = s; return b; };
function enIyi(gunT) {   // o gün 07-19 arası en uzun uygun dilim
  const g = gunAnahtar(gunT), l = hava.saat.filter(s => gunAnahtar(s.t) === g && saatNo(s.t) >= 7 && saatNo(s.t) <= 19 && s.t > Date.now() - SAAT);
  let en = null, bas = null; l.forEach((s, k) => { const ok = puan(s).p === 0; if (ok && bas == null) bas = k; if ((!ok || k === l.length - 1) && bas != null) { const son = ok ? k : k - 1; if (!en || son - bas > en[1] - en[0]) en = [bas, son]; bas = null; } });
  return en ? [l[en[0]].t, l[en[1]].t + SAAT] : null;
}
function egri(l) {   // 48 saatlik dalga yüksekliği çizgisi
  const v = l.map(s => s.dalga ?? 0), en = Math.max(1.5, ...v), W = 320, H = 90, x = k => k / (l.length - 1) * W, y = d => H - 6 - d / en * (H - 16);
  const yol = v.map((d, k) => (k ? "L" : "M") + x(k).toFixed(1) + " " + y(d).toFixed(1)).join(""), es = [ESIK.dalga[0], ESIK.dalga[1]].filter(e => e < en);
  return `<svg class="egri" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${es.map(e => `<path d="M0 ${y(e)}H${W}" stroke="#ffffff55" stroke-dasharray="4 4" stroke-width="1"/>`).join("")}<path d="${yol}L${W} ${H}L0 ${H}Z" fill="#ffffff22" stroke="none"/><path d="${yol}" stroke="#fff" stroke-width="2.2"/></svg>`;
}
function cizHava(bekle, hata) {
  const E = $("#s-hava"), n = nokta(); $("#yerAd").textContent = yer.ad; $("#yerAlt").textContent = n ? n.yer + " · " + n.d + " m · " + SEVIYE[n.s].split(" (")[0] : DENIZ[denizi(yer.lat, yer.lon)] + " · seçtiğin nokta";
  if (!hava || hava.lat !== yer.lat || hava.lon !== yer.lon) { E.innerHTML = `<div class="kahraman"><p style="padding-top:18px">${hata ? "Hava alınamadı. İnterneti kontrol edip yenile." : "Hava ve deniz yükleniyor…"}</p></div>${hata ? '<button class="dugme genis" style="margin-top:16px" data-is="yenile">Yeniden dene</button>' : ""}${rehber()}`; return; }
  dilim = hava.dilim || dilim; const s = simdiki(), p = puan(s), ny = Date.now(), iyi = enIyi(ny), l48 = hava.saat.filter(x => x.t >= s.t).slice(0, 48);
  const bugun = gunAnahtar(ny), gunler = hava.gun.map(g => { const l = hava.saat.filter(x => gunAnahtar(x.t) === gunAnahtar(g.t) && saatNo(x.t) >= 7 && saatNo(x.t) <= 19); const pp = l.map(puan), en = (a) => Math.max(...l.map(x => x[a] ?? 0)); return { ...g, p: pp.length ? Math.min(...pp.map(x => x.p)) : 0, kotu: pp.length ? Math.max(...pp.map(x => x.p)) : 0, dalga: en("dalga"), ruzgar: en("ruzgar"), su: l.length ? l[Math.floor(l.length / 2)].su : null, iyi: enIyi(g.t) }; });
  const bg = hava.gun.find(g => gunAnahtar(g.t) === bugun) || hava.gun[0];
  E.innerHTML = `<div class="kahraman">
    <div class="ust"><div><b class="p" id="durum" style="font-size:34px">${DURUM[p.p]}</b><span class="yon">${p.n.length ? "Şu an " + esc(p.n.join(", ")) : hava.denizYok ? "Bu nokta için deniz verisi yok, yalnızca rüzgâra bakıldı" : "Dalga, rüzgâr ve akıntı sakin"}</span></div>
    <div class="suKutu"><b>${sayi(s.su, 1)}<i>°C</i></b><small>su</small></div></div>
    ${egri(l48)}<div class="eksen"><span>Şimdi</span><span>Dalga, 48 saat</span><span>${saatYaz(l48[l48.length - 1].t)}</span></div>
    <p class="iyiSaat">${iyi ? "Bugün en iyi saatler: <b>" + saatYaz(iyi[0]) + "–" + saatYaz(iyi[1]) + "</b>" : "Bugün gündüz uygun saat görünmüyor" + (gunler.find(g => g.t > ny && g.iyi) ? ". En yakın uygun gün: <b>" + gunYaz(gunler.find(g => g.t > ny && g.iyi).t) + "</b>" : "")}</p></div>
  ${(() => { const h = hatirlatma(); return h ? `<button class="hatir${h.uyari ? " uyar" : ""}" data-s="${h.git}"${h.beceri ? ` data-acbec="${h.beceri}"` : ""}>${esc(h.m)}</button>` : ""; })()}
  ${enIyiKutu()}
  <div class="degerler" id="degerler">
    <div><span>Su sıcaklığı</span><b>${sayi(s.su, 1)} °C</b></div><div><span>Giysi</span><b>${giysi(s.su)}</b></div>
    <div><span>Dalga</span><b>${sayi(s.dalga, 1)} m${s.periyot ? ", " + sayi(s.periyot) + " sn" : ""}</b></div><div><span>Dalga yönü</span><b>${ruzgarAd(s.dyon)}</b></div>
    <div><span>Rüzgâr</span><b>${sayi(s.ruzgar)} km/sa ${ruzgarAd(s.yon)}</b></div><div><span>Hamle</span><b>${sayi(s.hamle)} km/sa</b></div>
    <div><span>Akıntı</span><b>${sayi(s.akinti, 1)} km/sa</b></div><div><span>Hava</span><b>${sayi(s.hava)} °C, ${HAVA_AD(s.kod)}</b></div>
    <div><span>Gün doğumu</span><b>${saatYaz(bg.dogus)}</b></div><div><span>Gün batımı</span><b>${saatYaz(bg.batis)}</b></div>
  </div>
  <p class="soluk" style="margin-top:10px">Su sıcaklığı yüzeyindir; derinde birkaç derece daha soğuk olabilir. Görüş tahmini kabadır, dalış merkezine de sor.</p>
  <h2>Önümüzdeki günler</h2>
  ${gunler.map(g => `<div class="renkli"><i style="background:${RENK[g.p]}"></i><div style="flex:1"><b>${gunAnahtar(g.t) === bugun ? "Bugün" : gunYaz(g.t)}</b><small class="soluk" style="display:block">${g.iyi ? "Uygun: " + saatYaz(g.iyi[0]) + "–" + saatYaz(g.iyi[1]) : DURUM_KISA[g.p]} · dalga en çok ${sayi(g.dalga, 1)} m · rüzgâr ${sayi(g.ruzgar)} km/sa${g.su != null ? " · su " + sayi(g.su) + " °C" : ""}</small></div></div>`).join("")}
  <h2 id="saatler">Saat saat</h2>
  <div class="kay"><table><thead><tr><th>Saat</th><th></th><th>Dalga</th><th>Rüzgâr</th><th>Akıntı</th><th>Su</th></tr></thead><tbody>${l48.filter((x, k) => k < 36).map((x, k, a) => { const pp = puan(x).p, yeni = k === 0 || gunAnahtar(x.t) !== gunAnahtar(a[k - 1].t); return (yeni ? `<tr class="gun"><td colspan="6">${gunAnahtar(x.t) === bugun ? "Bugün" : gunYaz(x.t)}</td></tr>` : "") + `<tr><td>${saatYaz(x.t)}</td><td><i class="nokta" style="background:${RENK[pp]}" title="${DURUM_KISA[pp]}"></i></td><td>${sayi(x.dalga, 1)} m</td><td>${sayi(x.ruzgar)} ${ruzgarAd(x.yon).slice(0, 3)}</td><td>${sayi(x.akinti, 1)}</td><td>${sayi(x.su)}°</td></tr>`; }).join("")}</tbody></table></div>
  <p class="soluk">Dalga metre, rüzgâr ve akıntı km/sa. Yeşil uygun, turuncu dikkat, kırmızı uygun değil. Güncelleme: ${saatYaz(hava.at)}${bekle ? " (yenileniyor)" : ""}.</p>
  ${n ? `<h2>${esc(n.ad)}</h2><p>${esc(n.n)}</p><p class="soluk">${esc(n.yer)} · en çok ${n.d} m · ${SEVIYE[n.s]} · ${TUR_AD[n.t]} · ${n.g === "k" ? "kıyıdan girilir" : "tekneyle gidilir"}</p>` : ""}
  <div id="berrak"><p class="soluk">Su berraklığı uydu verisinden yükleniyor…</p></div>${canliOzet()}${merkezAra()}<div id="gorus"></div>
  ${rehber()}`;
  if (N && N.yerKaydet) N.yerKaydet(yer.lat, yer.lon, yer.ad);
  berraklikGetir(); gorusGetir();
}
const kaynaklar = () => `<details><summary>Uygulama ve kaynaklar</summary><div><p>Hava ve deniz: Open-Meteo (CC BY 4.0). Harita: OpenStreetMap katkıcıları. Derinlik: EMODnet. Kıyı çizgisi: GSHHG. Noktalar: dalış merkezlerinin ve turizm kaynaklarının bilinen noktaları; konumlar yaklaşıktır.</p><p>Seçimlerin ve defterin yalnızca bu cihazda durur.</p>${N && N.surum ? `<p>Sürüm ${esc(N.surum())}. Yeni sürüm günde bir kez kendiliğinden aranır.</p><button class="dugme ikinci" data-is="guncelBak">Güncelleme ara</button>` : `<p><b>iPhone:</b> Safari'de Paylaş, sonra Ana Ekrana Ekle. <b>Android:</b> <a href="${ADRES}${window.APK}">APK'yı indir</a>; ana ekran widget'ı APK'da var.</p>`}<p class="soluk" style="margin-top:12px">${AD} © 2026 Berat Hayta. Tüm hakları saklıdır.</p></div></details>`;
const rehber = () => `<h2>Güvenli dalış</h2>
  <details><summary>Dalıştan önce</summary><div>
    <div class="madde"><b>Eşinle kontrol</b>Yelek (BCD), ağırlık, tokalar, hava, son bakış. Tüpün açık olduğunu ikiniz de görün.</div>
    <div class="madde"><b>Brövenin sınırında kal</b>Open Water 18 m, Advanced 30 m. Batık ve mağaraya içine girmek ayrı eğitim ister.</div>
    <div class="madde"><b>Dalış bayrağı</b>Kıyıdan dalışta kırmızı-beyaz dalgıç şamandırası ya da tekne üstünde Alfa bayrağı kullan.</div>
    <div class="madde"><b>Rüzgâr ve dalga yükseliyorsa</b>Çıkış yerini girişten önce düşün. Dalgalı kıyıdan çıkmak girmekten zordur.</div>
  </div></details>
  <details><summary>Dalıştan sonra</summary><div>
    <div class="madde"><b>Güvenlik durağı</b>5 metrede 3 dakika, yavaş çıkış (dakikada 9 metreden az).</div>
    <div class="madde"><b>Uçak ve yükseklik</b>Tek dalıştan sonra en az 12 saat, art arda dalışlardan sonra en az 18 saat uçma. Dağ yolları da yükseklik sayılır.</div>
  </div></details>
  <details><summary>Acil durum</summary><div>
    <div class="madde"><b>112</b>Ambulans ve basınç odası yönlendirmesi. Vurgun şüphesinde hemen ara, saf oksijen ver.</div>
    <div class="madde"><b>158 Sahil Güvenlik</b>Denizde kaybolma ve kaza.</div>
  </div></details>
  <details><summary>Kurallar</summary><div>
    <div class="madde"><b>İzinli yer ve belgeli merkez</b>Türkiye'de tüplü dalış izinli alanlarda, belgeli dalgıçla ya da dalış merkeziyle yapılır.</div>
    <div class="madde"><b>Batık ve eserler</b>Tarihî eser almak, kırmak, yerini değiştirmek suçtur. Çanakkale Tarihi Sualtı Parkı'na izinli merkezle girilir.</div>
    <div class="madde"><b>Korunan canlılar</b>Mercan, pina, deniz kaplumbağası ve Akdeniz fokuna dokunma, besleme.</div>
  </div></details>
  ${kaynaklar()}
  <p class="soluk" style="margin-top:14px">Hava ve deniz bilgisi tahmindir. Son kararı dalış merkezi ve dalış lideri verir.</p>`;

// ---- seçim
function sec(la, lo, ad, i) {
  yer = { ad: ad || "Seçtiğin nokta", lat: +la.toFixed(4), lon: +lo.toFixed(4), i: i ?? null }; secili = true; yaz("yer", yer); hava = null;
  if (N && N.yerKaydet) N.yerKaydet(yer.lat, yer.lon, yer.ad); $("#yerAd").textContent = yer.ad; if (igne) igne.setLatLng([yer.lat, yer.lon]); if (sekme === "hava") yukle(false); else cizHava();
}
const secNokta = i => { const m = NOKTALAR[i]; sec(m.lat, m.lon, m.ad, i); };

// ---- harita
let harita = null, igne = null, katNokta = null, katDerin = null, derinAcik = false, renkler = oku("renkler", null);
function haritaKur() {
  if (harita) { setTimeout(() => harita.invalidateSize(), 0); return; }
  harita = L.map("harita", { zoomControl: false, minZoom: 5, maxZoom: 17 }).setView([yer.lat, yer.lon], secili ? 11 : 6);
  const kara = L.geoJSON(KARA, { style: { color: "#7FA9BD", weight: 1, fillColor: "#E8EFE6", fillOpacity: 1 } }).addTo(harita);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(harita).once("tileload", () => kara.remove());
  igne = L.marker([yer.lat, yer.lon], { zIndexOffset: 1000, interactive: false, icon: L.divIcon({ className: "pim", iconSize: [36, 44], iconAnchor: [18, 43], html: '<svg viewBox="0 0 36 44"><path d="M18 42S33 27 33 16A15 15 0 0 0 3 16C3 27 18 42 18 42z"/><circle cx="18" cy="16" r="5" style="fill:#fff"/></svg>' }) }).addTo(harita);
  katNokta = L.layerGroup().addTo(harita); noktaCiz();
  harita.on("click", e => { const { lat, lng } = e.latlng; if (karada(lat, lng)) return bildir("Orası kara. Denize dokun."); L.popup().setLatLng(e.latlng).setContent(`<b>Seçtiğin nokta</b><br>${sayi(lat, 4)} K, ${sayi(lng, 4)} D<br><button class="dugme" style="margin-top:8px;min-height:40px" data-serbest="${lat.toFixed(4)},${lng.toFixed(4)}">Bu noktanın havası</button>`).openOn(harita); });
  renkGetir();
}
function noktaCiz() {
  if (!katNokta) return; katNokta.clearLayers();
  NOKTALAR.forEach((m, i) => { const r = renkler && renkler.p ? renkler.p[i] : null;
    L.marker([m.lat, m.lon], { title: m.ad, icon: L.divIcon({ className: "dnok", iconSize: [26, 26], iconAnchor: [13, 13], html: `<span style="background:${r == null ? "#0A3D5C" : RENK[r]}">${m.t === "batık" ? "B" : m.t === "mağara" || m.t === "kanyon" ? "M" : ""}</span>` }) })
      .bindPopup(`<b>${esc(m.ad)}</b><br>${esc(m.yer)} · ${m.d} m · ${SEVIYE[m.s].split(" (")[0]}<br>${esc(m.n)}${r != null ? `<br><b style="color:${RENK[r]}">Şu an: ${DURUM_KISA[r]}</b>` : ""}<br><button class="dugme" style="margin-top:8px;min-height:40px" data-nokta="${i}">Bu noktayı seç</button>`).addTo(katNokta); });
  const ra = $("#haritaRenk"); if (ra) ra.innerHTML = `${RENK.map((c, k) => `<span><i style="background:${c}"></i>${DURUM_KISA[k]}</span>`).join("")}<span><i style="background:#0A3D5C"></i>Bilinmiyor</span><span>B batık, M mağara</span>`;
}
async function renkGetir() {   // tüm noktaların şu anki durumu, iki istekte
  if (renkler && Date.now() - renkler.at < 30 * 60000 && renkler.p.length === NOKTALAR.length) return;
  const la = NOKTALAR.map(m => m.lat.toFixed(3)).join(","), lo = NOKTALAR.map(m => m.lon.toFixed(3)).join(",");
  try {
    const [h, d] = await Promise.all([al("https://api.open-meteo.com/v1/forecast?latitude=" + la + "&longitude=" + lo + "&current=wind_speed_10m,wind_gusts_10m,weather_code"), al("https://marine-api.open-meteo.com/v1/marine?latitude=" + la + "&longitude=" + lo + "&current=wave_height,ocean_current_velocity&cell_selection=sea").catch(() => null)]);
    const H = Array.isArray(h) ? h : [h], D = d ? (Array.isArray(d) ? d : [d]) : [];
    renkler = { at: Date.now(), p: NOKTALAR.map((m, i) => { const c = H[i] && H[i].current, e = D[i] && D[i].current; return c ? puan({ ruzgar: c.wind_speed_10m, hamle: c.wind_gusts_10m, kod: c.weather_code, dalga: e ? e.wave_height : null, akinti: e ? e.ocean_current_velocity : null }).p : null; }) };
    yaz("renkler", renkler); noktaCiz(); if (sekme === "noktalar") cizNoktalar();
  } catch (e) {}
}
function derinlikKat() {
  if (!katDerin) { const w = "https://ows.emodnet-bathymetry.eu/wms", o = { format: "image/png", transparent: true, attribution: "Derinlik: EMODnet" }; katDerin = L.layerGroup([L.tileLayer.wms(w, { ...o, layers: "emodnet:mean_multicolour", opacity: .55 }), L.tileLayer.wms(w, { ...o, layers: "emodnet:contours" })]); }
  derinAcik ? katDerin.addTo(harita) : katDerin.remove(); $("#derinlik").classList.toggle("acik", derinAcik); $("#derinlik").setAttribute("aria-pressed", derinAcik);
}
async function yerAra() {
  const q = $("#araMetin").value.trim(); if (!q) return;
  const yerel = NOKTALAR.map((m, i) => ({ m, i })).filter(x => (x.m.ad + " " + x.m.yer).toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr")));
  let dis = []; try { const r = await al("https://geocoding-api.open-meteo.com/v1/search?count=5&language=tr&format=json&countryCode=TR&name=" + encodeURIComponent(q)); dis = r.results || []; } catch (e) {}
  yerAra.l = dis; $("#araSonuc").innerHTML = yerel.length + dis.length ? yerel.slice(0, 6).map(x => `<button class="satir" data-nokta="${x.i}">${esc(x.m.ad)}<small>Dalış noktası · ${esc(x.m.yer)}</small></button>`).join("") + dis.map((k, j) => `<button class="satir" data-ara="${j}">${esc(k.name)}<small>${esc([k.admin2, k.admin1].filter(Boolean).join(", "))} · çevredeki noktaları göster</small></button>`).join("") : '<p class="soluk">Bulunamadı.</p>';
}
function cizHaritaAlt() {
  const l = yakinlar(yer, 5);
  $("#haritaAlt").innerHTML = `<p class="soluk" style="margin-top:10px">Renkli daireler dalış noktaları; renk şu anki durumu gösterir. Denizde boş bir yere dokunursan orayı da seçebilirsin.</p><h2>Seçtiğin yere yakın noktalar</h2>${l.map(m => `<button class="oneriSatir" data-nokta="${m.i}"><span>${sayi(m.km, m.km < 10 ? 1 : 0)} km</span><div><b>${esc(m.ad)}</b><small>${esc(m.yer)} · ${m.d} m · ${TUR_AD[m.t]}</small></div></button>`).join("")}`;
}

// ---- noktalar listesi
let nSuz = "hepsi", nMerkez = null, nTur = "";
const SUZ = [["hepsi", "Hepsi"], ["bas", "Başlangıç"], ["batık", "Batık"], ["mağara", "Mağara, kanyon"], ["k", "Kıyıdan"], ["uygun", "Şu an uygun"], ["seviye", "Seviyeme uygun"]];
function cizNoktalar() {
  const m0 = nMerkez || yer, l = NOKTALAR.map((m, i) => ({ ...m, i, km: km(m0, m), r: renkler && renkler.p ? renkler.p[i] : null }))
    .filter(m => nSuz === "hepsi" || (nSuz === "bas" && m.s === 1) || (nSuz === "batık" && m.t === "batık") || (nSuz === "mağara" && (m.t === "mağara" || m.t === "kanyon")) || (nSuz === "k" && m.g === "k") || (nSuz === "uygun" && m.r === 0) || (nSuz === "seviye" && belge() != null && belge().s > 0 && m.s <= belge().s) || (nSuz === "tur" && m.t === nTur)).sort((a, b) => a.km - b.km);
  $("#s-noktalar").innerHTML = `<h2>${NOKTALAR.length} dalış noktası</h2><p class="soluk">${nSuz === "seviye" && sinirim() == null ? "Önce Eğitim sekmesinde belgeni ekle. " : ""}${nMerkez ? "Sana en yakından uzağa." : "Seçtiğin noktaya en yakından uzağa."} Birine dokun, havasını göster.</p>
    <button class="dugme genis" data-is="yakinim">${nMerkez ? "Konumum yenilensin" : "Bana en yakınları göster"}</button>
    <div class="cipler">${SUZ.map(([k, a]) => `<button class="cip${nSuz === k ? " acik" : ""}" data-suz="${k}">${a}</button>`).join("")}</div>
    ${l.length ? l.map(m => `<button class="oneriSatir" data-nokta="${m.i}"><span>${sayi(m.km, m.km < 10 ? 1 : 0)} km</span><div><b>${m.r != null ? `<i class="nokta" style="background:${RENK[m.r]}"></i> ` : ""}${esc(m.ad)}</b><small>${esc(m.yer)} · ${m.d} m · ${SEVIYE[m.s].split(" (")[0]} · ${TUR_AD[m.t]}${m.g === "k" ? " · kıyıdan" : ""}${belge() && m.s > belge().s ? ` · <b class="kotu" style="display:inline;font-size:14px">seviyeni aşar</b>` : ""}</small></div></button>`).join("") : '<p class="soluk" style="margin-top:12px">Bu süzgece uyan nokta yok.</p>'}
    <p class="soluk" style="margin-top:14px">Konumlar yaklaşıktır, birkaç yüz metre şaşabilir. Tam iniş noktasını dalış merkezi verir. Eksik nokta varsa haritada denize dokunup kendin seçebilirsin.</p>`;
}
function konumAl(f) {
  if (!navigator.geolocation) return bildir("Konum bu cihazda yok"); bildir("Konum aranıyor");
  navigator.geolocation.getCurrentPosition(p => f({ lat: p.coords.latitude, lon: p.coords.longitude }, Math.round(p.coords.accuracy)), () => bildir("Konum alınamadı. İzni ve GPS'i kontrol et."), { enableHighAccuracy: true, timeout: 20000, maximumAge: 120000 });
}

// ---- dalış bilgisayarına aktarma
function kartMetni() {
  const s = simdiki(), n = nokta(); if (!s) return null; const p = puan(s), d = denizi(yer.lat, yer.lon), iyi = enIyi(Date.now());
  return `${AD} · ${yer.ad}${n ? " (" + n.yer + ")" : ""}
${gunYaz(Date.now())} ${saatYaz(Date.now())}
Konum: ${yer.lat.toFixed(4)}, ${yer.lon.toFixed(4)} (yaklaşık)
Durum: ${DURUM[p.p]}${p.n.length ? " (" + p.n.join(", ") + ")" : ""}
Su: ${sayi(s.su, 1)} °C · Giysi: ${giysi(s.su)}
Dalga: ${sayi(s.dalga, 1)} m · Rüzgâr: ${sayi(s.ruzgar)} km/sa ${ruzgarAd(s.yon)} · Akıntı: ${sayi(s.akinti, 1)} km/sa
${iyi ? "En iyi saatler: " + saatYaz(iyi[0]) + "–" + saatYaz(iyi[1]) + "\n" : ""}Bilgisayar: ${suTipi(d)}, rakım deniz seviyesi${n ? ", derinlik alarmı " + Math.min(n.d, sinirim() || (n.s === 1 ? 18 : 30)) + " m" : ""}
Harita: https://www.openstreetmap.org/?mlat=${yer.lat.toFixed(5)}&mlon=${yer.lon.toFixed(5)}#map=15/${yer.lat.toFixed(5)}/${yer.lon.toFixed(5)}`;
}
const xml = s => String(s).replace(/[<>&"']/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]);
function gpx() {
  const n = nokta(), s = simdiki(), ac = n ? n.n + " En çok " + n.d + " m." : "Seçilen dalış noktası.", ek = s ? " Su " + sayi(s.su, 1) + " °C, dalga " + sayi(s.dalga, 1) + " m (" + saatYaz(s.t) + ")." : "";
  // Garmin Connect parkur olarak içe alsın diye nokta, iki noktalı kısa bir parkurla birlikte verilir
  const b = yer.lat.toFixed(6), o = yer.lon.toFixed(6), o2 = (yer.lon + 0.00005).toFixed(6);
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="${xml(AD)}" xmlns="http://www.topografix.com/GPX/1/1">
 <metadata><name>${xml(yer.ad)}</name><desc>${xml(ac + ek)}</desc></metadata>
 <wpt lat="${b}" lon="${o}"><name>${xml(yer.ad)}</name><desc>${xml(ac + ek)}</desc><sym>Diver Down Flag 1</sym></wpt>
 <trk><name>${xml(yer.ad)}</name><trkseg><trkpt lat="${b}" lon="${o}"></trkpt><trkpt lat="${b}" lon="${o2}"></trkpt></trkseg></trk>
</gpx>
`;
}
const dosyaAdi = () => yer.ad.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, c => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "dalis-noktasi";
function dosyaVer(ad, tur, icerik) {
  if (N && N.dosya) return N.dosya(ad, tur, icerik);
  const u = URL.createObjectURL(new Blob([icerik], { type: tur })), a = document.createElement("a"); a.href = u; a.download = ad; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); bildir(ad + " indirildi");
}
function cizAktar() {
  const n = nokta(), s = simdiki(), d = denizi(yer.lat, yer.lon), sm = sinirim(), sinir = n ? Math.min(n.d, sm || (n.s === 1 ? 18 : 30)) : (sm || 18);
  $("#s-aktar").innerHTML = `<h2>Dalış bilgisayarına aktar</h2>
  <p>Dalış bilgisayarları hava ve dalga bilgisini kendileri almaz. Bu yüzden ${esc(yer.ad)} için üç şey hazırladım: bilgisayarına girmen gereken ayarlar, saatine gönderebileceğin nokta dosyası (GPX) ve paylaşılabilir dalış kartı.</p>
  <h2>1. Bilgisayar ayarları</h2>
  <div class="degerler tek">
    <div><span>Su tipi</span><b>${suTipi(d)}</b></div>
    <div><span>Rakım</span><b>Deniz seviyesi (0 m)</b></div>
    <div><span>Derinlik alarmı</span><b>${sinir} m</b></div>
    <div><span>Gaz</span><b>Hava (%21). Nitrox varsa tüpteki oranı gir</b></div>
    <div><span>Güvenlik durağı</span><b>5 m, 3 dk</b></div>
    <div><span>Giysi</span><b>${giysi(s ? s.su : null)}</b></div>
  </div>
  <p class="soluk" style="margin-top:8px">Derinlik alarmı noktanın derinliğine ve ${sm ? "belgendeki " + sm + " m sınırına" : (n && n.s > 1 ? "Advanced" : "Open Water") + " sınırına (Eğitim sekmesinde belgeni girersen sana göre ayarlanır)"} göre önerildi.</p>
  <h2>2. Noktayı saatine gönder (GPX)</h2>
  <button class="dugme genis" data-is="gpxVer">GPX dosyasını al</button>
  <div class="madde"><b>Garmin Descent, Fenix, Forerunner</b>Bilgisayarda connect.garmin.com'a gir: Antrenman ve Planlama, Parkurlar, İçe Aktar. Dosyayı seç, kaydet, "Cihaza Gönder" de. Saatte Navigasyon, Parkurlar menüsünde çıkar.</div>
  <div class="madde"><b>Suunto</b>Suunto uygulamasında Harita, Rotalar, İçe aktar ile GPX'i seç. Saatle eşitlenince rota gelir.</div>
  <div class="madde"><b>Shearwater, Mares, Cressi, Scubapro ve diğerleri</b>Bu cihazlar dışarıdan nokta almaz. Dalıştan sonra kendi uygulamalarındaki dalış kaydına noktanın adını ve aşağıdaki kartı yapıştır.</div>
  <p class="soluk">Garmin Fenix 7 dalış bilgisayarı değildir, tüplü dalışta derinlik ve dekompresyon için kullanılmaz. Tekneyle ya da yüzerek noktaya gitmek için GPX işe yarar.</p>
  <h2>3. Dalış kartı</h2>
  <pre class="kart">${s ? esc(kartMetni()) : "Önce hava yüklensin."}</pre>
  <div class="ikili"><button class="dugme" data-is="kartPaylas">Paylaş</button><button class="dugme ikinci" data-is="kartKopyala">Kopyala</button></div>
  <p class="soluk" style="margin-top:10px">Kartı dalış eşine, dalış merkezine ya da dalış kaydının not alanına gönderebilirsin.</p>
  ${alarmHTML()}${basincHTML()}${hesapHTML()}`;
  hesapla();
}
async function paylas(metin) { if (N && N.paylas) return N.paylas(metin); if (navigator.share) try { await navigator.share({ text: metin }); return; } catch (e) { return; } kopyala(metin); }
async function kopyala(metin) { try { await navigator.clipboard.writeText(metin); bildir("Kopyalandı"); } catch (e) { bildir("Kopyalanamadı"); } }

// ---- dalış defteri
const defter = () => oku("defter", []);
function cizDefter() {
  const l = defter(), s = simdiki(), simdi = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const top = l.reduce((a, r) => a + (r.sure || 0), 0), enD = l.reduce((a, r) => Math.max(a, r.derin || 0), 0);
  $("#s-defter").innerHTML = `<h2>Dalış defteri</h2><p class="soluk">${l.length ? l.length + " dalış (" + l.filter(r => r.onay).length + " onaylı) · toplam " + top + " dakika · en derin " + sayi(enD) + " m" : "İlk dalışını kaydet. Su sıcaklığı ve dalga kendiliğinden eklenir."}</p>
  <label>Nokta<input id="dYer" value="${esc(yer.ad)}"></label>
  <div class="ikili"><label>Tarih ve saat<input id="dZaman" type="datetime-local" value="${simdi}"></label><label>En çok derinlik (m)<input id="dDerin" type="number" inputmode="decimal" min="0" max="150" step="0.1"></label></div>
  <div class="ikili"><label>Süre (dakika)<input id="dSure" type="number" inputmode="numeric" min="1" max="400"></label><label>Görüş (m)<input id="dGorus" type="number" inputmode="numeric" min="0" max="60"></label></div>
  <label>Dalış eşi<input id="dEs" autocomplete="off"></label>
  <label>Not (ne gördün, tüp basıncı, ağırlık)<textarea id="dNot"></textarea></label>
  <button class="dugme genis" style="margin-top:12px" data-is="dalisKaydet">Dalışı kaydet</button>
  ${l.length ? "<h2>Dalışlarım</h2>" + l.map((r, k) => `<div class="kayit"><div><b>${l.length - k}. ${esc(r.yer)}</b><small class="soluk" style="display:block">${new Date(r.at).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })} · ${r.derin != null ? sayi(r.derin, 1) + " m" : "–"} · ${r.sure ? r.sure + " dk" : "–"}${r.su != null ? " · su " + sayi(r.su, 1) + " °C" : ""}${r.dalga != null ? " · dalga " + sayi(r.dalga, 1) + " m" : ""}${r.gorus ? " · görüş " + r.gorus + " m" : ""}${r.es ? " · eş: " + esc(r.es) : ""}</small>${r.not ? `<p style="margin:4px 0 0">${esc(r.not)}</p>` : ""}${profilSVG(r.profil)}${r.onay ? `<small class="iyi" style="display:block">✓ Onaylayan: ${esc(r.onay.ad)} (TSSF ${esc(r.onay.no)})</small>` : `<button class="baglanti" data-a="onayIste" data-at="${r.at}">Onay iste</button>`}</div><button data-dsil="${r.at}">Sil</button></div>`).join("") : ""}
  ${defterEk()}
  <h2>Yedek</h2><p class="soluk">Defter yalnızca bu cihazda durur. Telefon değiştirmeden önce yedeğini al.</p>
  <div class="ikili"><button class="dugme ikinci" data-is="yedekVer">Yedeği paylaş</button><button class="dugme ikinci" data-is="yedekAc">Yedeği yükle</button></div><div id="yedekAl"></div>`;
}

// ---- belge (sertifika) ve eğitim
const belge = () => oku("belge", null), sinirim = () => { const b = belge(); return b ? SEVIYELER[b.s].d : null; };
const BUGUN = () => new Date().toISOString().slice(0, 10), AY = 30 * 864e5;
const beceriTarih = () => oku("beceri", {}), dersBitti = () => oku("ders", {});
const tazelenecek = () => { const t = beceriTarih(), b = belge(); if (!b || b.s === 0) return []; return BECERI.filter(x => !t[x.id] || Date.now() - t[x.id] > x.ay * AY); };
const onerilen = () => { const b = belge(); if (!b) return []; const v = new Set(b.uzm || []); return UZMANLIK.filter(u => u.o <= b.s && !v.has(u.id)); };
function hatirlatma() {   // Dalış ekranındaki ve günün ilk açılışındaki kısa öneri
  const b = belge(), n = nokta(), l = defter(), son = l.length ? l[0].at : null, sin = sinirim();
  if (!b) return { m: "Eğitim sekmesinde belgeni ekle; derinlik sınırını, uygun noktaları ve çalışman gereken becerileri sana göre ayarlayayım.", git: "egitim" };
  if (b.s === 0) return { m: "Belgen yok: tüplü dalışı yalnızca eğitmenle, deneme dalışı olarak yap. Eğitim sekmesindeki derslerle başlayabilirsin.", git: "egitim" };
  if (n && n.s === 3 && b.s < 3) return { m: "Bu nokta yalnızca izinli merkezle ve deneyimli dalıcılarla gezilir. Dalış merkezine sor.", git: "egitim", uyari: 1 };
  if (n && n.s > b.s) return { m: `Bu nokta ${SEVIYE[n.s].split(" (")[0].toLocaleLowerCase("tr")} seviye için. Senin belgenle eğitmen ya da daha deneyimli bir dalıcıyla dal.`, git: "egitim", uyari: 1 };
  if (n && sin != null && n.d > sin) return { m: `Bu nokta ${n.d} m'ye iniyor. Sen ${sin} metrede kal; bilgisayarının derinlik alarmını ${sin} m'ye kur.`, git: "aktar" };
  if (son && Date.now() - son > 6 * AY) return { m: "Son kayıtlı dalışının üzerinden 6 aydan fazla geçmiş. Önce bir tazeleme dalışı (eğitmenle, sığ suda) öneririm.", git: "egitim" };
  const z = tazelenecek(); if (z.length) return { m: `Tazeleme zamanı: ${z[0].ad}. Adımları görmek için dokun.`, git: "egitim", beceri: z[0].id };
  const u = onerilen()[0]; if (u) return { m: `Deneyebileceğin yeni beceri: ${u.ad}. ${u.n}`, git: "egitim" };
  return null;
}
function fotoKucult(dosya, f) {   // belge fotoğrafını 900 px'e küçültüp yalnızca bu cihazda saklar
  const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const o = Math.min(1, 900 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = Math.round(i.width * o); c.height = Math.round(i.height * o); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); f(c.toDataURL("image/jpeg", .8)); }; i.onerror = () => bildir("Fotoğraf açılamadı"); i.src = r.result; }; r.readAsDataURL(dosya);
}
let belgeDuzen = false;
function cizEgitim() {
  const b = belge(), l = defter(), bt = beceriTarih(), db = dersBitti(), E = $("#s-egitim");
  const belgeForm = () => `<h2>Belgem</h2><p class="soluk">Seviyeni seç. Uygulama derinlik sınırını, uygun noktaları ve önerileri buna göre ayarlar.</p>
    <label>Seviyem<select id="bSeviye">${SEVIYELER.map(v => `<option value="${v.s}" ${b && b.s === v.s ? "selected" : ""}>${esc(v.ad)}${v.es ? " · " + esc(v.es) : ""}</option>`).join("")}</select></label>
    <label>Belgeyi veren kurum<input id="bKurum" placeholder="TSSF, CMAS, PADI, SSI…" value="${esc(b && b.kurum || "")}"></label>
    <p class="soluk" style="margin:14px 0 4px">Aldığın uzmanlıklar</p>${UZMANLIK.map(u => `<label class="isaret"><input type="checkbox" data-uzm="${u.id}" ${b && (b.uzm || []).includes(u.id) ? "checked" : ""}>${esc(u.ad)}</label>`).join("")}
    <label>Belge fotoğrafı (isteğe bağlı)<input id="bFoto" type="file" accept="image/*"></label>
    <button class="dugme genis" style="margin-top:14px" data-is="belgeKaydet">Kaydet</button>
    <p class="soluk" style="margin-top:10px">Uygulama belgeni kurumla doğrulayamaz; bu senin beyanındır ve yalnızca bu cihazda durur. TSSF belgeni <a href="https://www.turkiye.gov.tr/turkiye-sualti-sporlari-federasyonu">e-Devlet'te</a> (Sertifika Sorgulama) görebilirsin. Dalış merkezi her zaman belgenin aslını ister.</p>`;
  let ust;
  if (!b || belgeDuzen) ust = belgeForm();
  else {
    const v = SEVIYELER[b.s], sonraki = SEVIYELER[b.s + 1], gerek = b.s === 1 ? 20 : b.s === 2 ? 50 : null, say = l.filter(r => r.onay && (!b.tarih || r.at >= Date.parse(b.tarih))).length;
    const z = tazelenecek(), o = onerilen();
    ust = `<h2>Belgem</h2><div class="belgeKart">${b.foto ? `<img src="${b.foto}" alt="Belge fotoğrafı">` : ""}<div><b>${esc(v.ad)}</b><small>${esc(b.kurum || v.es || "")}</small><small>${v.d ? "Derinlik sınırın: " + v.d + " m" : "Tüplü dalış yalnızca eğitmenle"} · kendi beyanın</small></div></div>
      <p class="soluk">${esc(v.not)}</p><button class="dugme ikinci" data-is="belgeDegis">Belgemi değiştir</button>
      <h2>Bu seviyede yapabileceklerin</h2>${v.yapar.map(y => `<div class="madde">${esc(y)}</div>`).join("")}
      ${sonraki && gerek ? `<h2>Sonraki seviye: ${esc(sonraki.ad.split(" (")[0])}</h2><p>TSSF'ye göre bu belgeyi aldıktan sonra en az <b>${gerek}</b> onaylı dalış gerekir${b.s === 2 ? "; ayrıca 18 yaş, ilkyardım, yön bulma ve derin dalış uzmanlıkları" : "; ayrıca 15 yaş"}. Defterinde bu belgeden sonra eğitmen onaylı ${say} dalış var.</p><div class="ilerleme"><i style="width:${Math.min(100, say / gerek * 100)}%"></i></div>` : ""}
      ${z.length ? `<h2>Tazeleme zamanı gelen beceriler</h2>${z.map(x => `<button class="oneriSatir" data-beceri="${x.id}"><span>${bt[x.id] ? Math.floor((Date.now() - bt[x.id]) / AY) + " ay" : "hiç"}</span><div><b>${esc(x.ad)}</b><small>${x.ay} ayda bir çalışılmalı</small></div></button>`).join("")}` : ""}
      ${o.length ? `<h2>Deneyebileceğin yeni beceriler</h2>${o.slice(0, 5).map(u => `<div class="madde"><b>${esc(u.ad)}</b>${esc(u.n)}${u.t ? ` <button class="baglanti" data-suzt="${u.t[0]}">İlgili noktalar</button>` : ""}</div>`).join("")}<p class="soluk">Uzmanlıklar dalış merkezlerinde birkaç günlük kurslarla alınır.</p>` : ""}`;
  }
  const dersSay = DERSLER.filter(d => db[d.id]).length;
  E.innerHTML = `<p class="tehlike" style="font-weight:500;margin-top:14px">Bu bölüm bilgi içindir, eğitmenin yerini tutmaz. Becerileri önce havuzda, eğitmen gözetiminde çalış.</p>${ust}
    <h2 id="dersler">A'dan Z'ye dalış eğitimi</h2><p class="soluk">${dersSay} / ${DERSLER.length} ders tamamlandı. Her dersin sonundaki soruları doğru yanıtlayınca ders tamamlanır.</p>
    ${DERSLER.map(d => `<details data-ders="${d.id}"><summary>${db[d.id] ? "✓ " : ""}${esc(d.ad)}</summary><div>${d.k.map(([b1, m]) => `<div class="madde"><b>${esc(b1)}</b>${esc(m)}</div>`).join("")}
      <div class="sinav">${d.q.map((q, i) => `<fieldset><legend>${esc(q[0])}</legend>${q[1].map((c, j) => `<label class="isaret"><input type="radio" name="${d.id}-${i}" value="${j}">${esc(c)}</label>`).join("")}</fieldset>`).join("")}
      <button class="dugme" data-sinav="${d.id}">Yanıtlarımı kontrol et</button><p class="soluk" id="sonuc-${d.id}"></p></div></div></details>`).join("")}
    <h2 id="beceriler">Beceriler</h2><p class="soluk">Adımlar hatırlatma içindir. Çalıştığında işaretle; zamanı gelince sana hatırlatırım.</p>
    ${BECERI.map(x => `<details data-bec="${x.id}"><summary>${esc(x.ad)}</summary><div><ol class="adimlar">${x.a.map(a => `<li>${esc(a)}</li>`).join("")}</ol><p class="soluk">${esc(x.ip)}</p><p class="soluk">${bt[x.id] ? "Son çalışma: " + new Date(bt[x.id]).toLocaleDateString("tr-TR") : "Henüz işaretlemedin"} · ${x.ay} ayda bir</p><button class="dugme ikinci" data-calistim="${x.id}">Bugün çalıştım</button></div></details>`).join("")}
    ${canliRehberi()}
    <p class="soluk" style="margin-top:14px">Seviye sınırları TSSF Donanımlı Dalış Talimatı'na ve PADI/SSI eşdeğerlerine göredir; güncel kurallar için federasyona ve dalış merkezine danış.</p>`;
}

// ---- ilk açılış: nokta seçimi
let basNokta = [];
function basAc() {
  $("#basla").hidden = false; $("#basKapat").hidden = !secili;
  $("#basIc").innerHTML = `<h1>Nerede dalacaksın?</h1><p>${AD} dalış noktalarının dalgasını, su sıcaklığını ve akıntısını gösterir, A'dan Z'ye dalış eğitimi verir ve belgene göre öneri yapar. Önce sana en yakın noktaları bulayım ya da bir bölge seç.</p><button class="dugme genis" data-is="basKonum">Konumumu kullan</button><h2>Bölgeler</h2><div class="cipler" style="flex-wrap:wrap">${BOLGE.map((b, i) => `<button class="cip" data-bolge="${i}">${b[0]}</button>`).join("")}</div><p class="soluk" style="margin-top:16px">Konumun yalnızca en yakın noktaları bulmak için kullanılır, bir yere gönderilmez.</p>`;
}
function basListe(k, baslik) {
  basNokta = yakinlar(k, 8);
  $("#basIc").innerHTML = `<h1>${esc(baslik)}</h1><p>Birini seç. Sonra istediğin zaman değiştirebilirsin.</p>${basNokta.map((m, j) => `<button class="oneriSatir" data-basla="${j}"><span>${sayi(m.km, m.km < 10 ? 1 : 0)} km</span><div><b>${esc(m.ad)}</b><small>${esc(m.yer)} · ${m.d} m · ${SEVIYE[m.s].split(" (")[0]}</small></div></button>`).join("")}<button class="dugme ikinci genis" style="margin-top:16px" data-is="basAc">Geri</button>`; $("#basla").scrollTop = 0;
}

// ---- öğretici tur
const TUR = [
  ["hava", "#durum", "Dalabilir miyim?", "En üstte bugünün kararı var: yeşil uygun, turuncu dikkat, kırmızı uygun değil. Dalga, rüzgâr ve akıntıya bakar."],
  ["hava", "#degerler", "Su ve deniz", "Su sıcaklığı, hangi kalınlıkta elbise gerektiği, dalga, rüzgâr ve akıntı burada."],
  ["hava", "#yer", "Nokta değiştir", "Buraya dokununca haritaya gidersin. Türkiye'nin dört denizindeki noktalar orada."],
  ["harita", "#harita", "Harita", "Daireler dalış noktaları, rengi şu anki durumdur. Birine dokun, Bu noktayı seç de. Denizde boş bir yere dokunursan orası da seçilir."],
  ["noktalar", "#s-noktalar .dugme", "Yakınındakiler", "Konumuna en yakın noktaları sırayla görürsün. Başlangıç, batık ya da şu an uygun olanlara göre süzebilirsin."],
  ["egitim", "#s-egitim h2", "Eğitim ve belgen", "A'dan Z'ye dalış dersleri, beceriler ve kısa sınavlar burada. Belgeni (kaç yıldız olduğunu) girersen derinlik sınırını, uygun noktaları ve deneyebileceğin yeni becerileri sana göre gösteririm."],
  ["aktar", "#s-aktar h2", "Araçlar", "Dalış bilgisayarı ayarları, saatine gönderilecek GPX, dalış kartı, dönüş alarmı, en yakın basınç odaları ve nitrox hesaplayıcı burada."],
  ["defter", "#s-defter h2", "Defter", "Dalışlarını kaydet. Su sıcaklığı ve dalga kendiliğinden yazılır. Yedeğini almayı unutma."]
];
let turNo = -1;
function turGoster(n) {
  turNo = n; const K = $("#tur"); if (n < 0 || n >= TUR.length) { K.hidden = true; yaz("turTamam", 1); turNo = -1; return ac("hava"); }
  const [s, sec1, bas, anlat] = TUR[n]; if (sekme !== s) ac(s); const E = $(sec1); if (!E) return turGoster(n + 1);
  const M = $("main"); if (M.contains(E)) { const r = E.getBoundingClientRect(), q = M.getBoundingClientRect(); M.scrollTop += r.top - q.top - 16; }
  const r = E.getBoundingClientRect(), H = innerHeight, D = $("#turDelik"), P = $("#turKart"), ust = Math.max(4, r.top - 6), alt = Math.min(H - 4, r.bottom + 6); K.hidden = false;
  D.style.cssText = `top:${ust}px;left:${Math.max(4, r.left - 6)}px;width:${Math.min(innerWidth - 8, r.width + 12)}px;height:${Math.min(alt - ust, H * .5)}px`;
  $("#turBas").textContent = bas; $("#turYazi").textContent = anlat; $("#turSay").textContent = (n + 1) + " / " + TUR.length; $("#turGeri").hidden = n === 0; $("#turIleri").textContent = n === TUR.length - 1 ? "Başla" : "İleri";
  const dip = ust + Math.min(alt - ust, H * .5) + 12, yuk = P.offsetHeight; P.style.top = (dip + yuk < H - 8 ? dip : ust - yuk - 12 > 8 ? ust - yuk - 12 : H - yuk - 8) + "px"; $("#turIleri").focus({ preventScroll: true });
}

// ---- gezinme ve olaylar
function ac(s) {
  sekme = s; document.querySelectorAll("nav button").forEach(b => { const bu = b.dataset.s === s; b.classList.toggle("acik", bu); b.setAttribute("aria-current", bu ? "page" : "false"); });
  ["hava", "harita", "noktalar", "egitim", "aktar", "defter"].forEach(k => { $("#s-" + k).hidden = k !== s; }); $("main").scrollTop = 0;
  if (s === "harita") { haritaKur(); cizHaritaAlt(); } if (s === "noktalar") { cizNoktalar(); renkGetir(); } if (s === "aktar") cizAktar(); if (s === "egitim") { belgeDuzen = false; cizEgitim(); } if (s === "defter") cizDefter(); if (s === "hava") yukle(false);
}
window.guncelVar = (ad, not) => { $("#guncelYazi").textContent = "Yeni sürüm " + ad + " hazır." + (not ? " " + not : ""); $("#guncel").hidden = false; };
window.bildir = bildir;
window.geri = () => { if (!$("#basla").hidden) { if (!secili) return false; $("#basla").hidden = true; return true; } if (turNo >= 0) { turGoster(turNo > 0 ? turNo - 1 : TUR.length); return true; } if (sekme !== "hava") { ac("hava"); return true; } return false; };   // Android geri tuşu
const ISLER = {
  basAc, basKapat: () => { $("#basla").hidden = true; }, basKonum: () => konumAl(k => basListe(k, "Sana en yakın noktalar")),
  yakinim: () => konumAl(k => { nMerkez = k; cizNoktalar(); }),
  turBasla: () => turGoster(0), turGeri: () => turGoster(turNo - 1), turIleri: () => turGoster(turNo + 1), turKapat: () => turGoster(TUR.length),
  yenile: () => yukle(true), guncelle: () => { N.guncelle(); bildir("Güncelleme kuruluyor"); }, guncelBak: () => { bildir("Denetleniyor"); N.guncelBak(true); },
  gpxVer: () => dosyaVer(dosyaAdi() + ".gpx", "application/gpx+xml", gpx()),
  kartPaylas: () => { const m = kartMetni(); m ? paylas(m) : bildir("Önce hava yüklensin"); }, kartKopyala: () => { const m = kartMetni(); m ? kopyala(m) : bildir("Önce hava yüklensin"); },
  dalisKaydet: () => {
    const v = id => $(id).value.trim(), sayiAl = id => { const x = parseFloat(v(id).replace(",", ".")); return isNaN(x) ? null : x; }, z = Date.parse(v("#dZaman")) || Date.now();
    if (!v("#dYer")) return bildir("Noktanın adını yaz");
    const h = hava && hava.lat === yer.lat ? hava.saat.reduce((a, s) => Math.abs(s.t - z) < Math.abs(a.t - z) ? s : a, hava.saat[0]) : null, yakin = h && Math.abs(h.t - z) < 3 * SAAT;
    const l = defter(); l.unshift({ at: z, yer: v("#dYer"), lat: yer.lat, lon: yer.lon, derin: sayiAl("#dDerin"), sure: Math.round(sayiAl("#dSure") || 0) || null, gorus: Math.round(sayiAl("#dGorus") || 0) || null, es: v("#dEs"), not: v("#dNot"), su: yakin ? h.su : null, dalga: yakin ? h.dalga : null });
    l.sort((a, b) => b.at - a.at); if (!yaz("defter", l)) return bildir("Kaydedilemedi"); cizDefter(); bildir("Dalış kaydedildi");
  },
  yedekVer: () => paylas(JSON.stringify({ uygulama: "dalis", defter: defter(), belge: belge() ? { ...belge(), foto: undefined } : null, beceri: beceriTarih(), ders: dersBitti() })),
  belgeDegis: () => { belgeDuzen = true; cizEgitim(); },
  belgeKaydet: () => {
    const eski = belge() || {}, s = +$("#bSeviye").value, uzm = [...document.querySelectorAll("[data-uzm]:checked")].map(x => x.dataset.uzm), f = $("#bFoto").files[0];
    const bitir = foto => { const b = { s, kurum: $("#bKurum").value.trim(), uzm, foto: foto || eski.foto || null, tarih: eski.s === s && eski.tarih ? eski.tarih : BUGUN() }; if (!yaz("belge", b)) { b.foto = null; yaz("belge", b); bildir("Fotoğraf çok büyük, belge fotoğrafsız kaydedildi"); } else bildir("Belgen kaydedildi"); belgeDuzen = false; cizEgitim(); $("main").scrollTop = 0; };
    f ? fotoKucult(f, bitir) : bitir(null);
  },
  yedekAc: () => { $("#yedekAl").innerHTML = '<label>Yedek metnini yapıştır<textarea id="yedekMetin"></textarea></label><button class="dugme" style="margin-top:12px" data-is="yedekYukle">Yükle</button>'; },
  yedekYukle: () => { try { const v = JSON.parse($("#yedekMetin").value.trim()); if (v.uygulama !== "dalis" || !Array.isArray(v.defter)) throw 0; const l = defter(), var_ = new Set(l.map(r => r.at)); v.defter.forEach(r => { if (r && r.at && !var_.has(r.at)) l.push(r); }); l.sort((a, b) => b.at - a.at); yaz("defter", l); if (v.belge && !belge()) yaz("belge", v.belge); if (v.beceri) yaz("beceri", { ...v.beceri, ...beceriTarih() }); if (v.ders) yaz("ders", { ...v.ders, ...dersBitti() }); cizDefter(); bildir("Yedek yüklendi"); } catch (e) { bildir("Bu metin bir yedek değil"); } }
};
document.addEventListener("click", e => {
  const b = e.target.closest("button,a"); if (!b) return; const d = b.dataset;
  if (d.s) ac(d.s); else if (d.is) ISLER[d.is]();
  else if (d.nokta) { const i = +d.nokta; if (harita) { harita.closePopup(); } $("#araSonuc").innerHTML = ""; secNokta(i); bildir(NOKTALAR[i].ad + " seçildi"); ac("hava"); }
  else if (d.serbest) { const [a, o] = d.serbest.split(",").map(Number); harita.closePopup(); sec(a, o); ac("hava"); }
  else if (d.ara) { const k = yerAra.l[+d.ara]; $("#araSonuc").innerHTML = ""; $("#araMetin").value = ""; harita.setView([k.latitude, k.longitude], 10); }
  else if (d.suz) { nSuz = d.suz; cizNoktalar(); if (nSuz === "uygun") renkGetir(); }
  else if (d.bolge) { const [ad, lat, lon] = BOLGE[+d.bolge]; basListe({ lat, lon }, ad + " çevresi"); }
  else if (d.basla) { const m = basNokta[+d.basla]; $("#basla").hidden = true; secNokta(m.i); if (harita) harita.setView([m.lat, m.lon], 12); ac("hava"); }
  else if (d.sinav) { const D = DERSLER.find(x => x.id === d.sinav); let dogru = 0; D.q.forEach((q, i) => { const s = document.querySelector(`input[name="${D.id}-${i}"]:checked`); if (s && +s.value === q[2]) dogru++; }); const tamam = dogru === D.q.length; if (tamam) { const o = dersBitti(); o[D.id] = Date.now(); yaz("ders", o); } const y = $("main").scrollTop; if (tamam) { cizEgitim(); const k = document.querySelector(`details[data-ders="${D.id}"]`); if (k) k.open = true; $("main").scrollTop = y; } $("#sonuc-" + D.id).textContent = tamam ? "Hepsi doğru, ders tamamlandı." : `${D.q.length} sorudan ${dogru} doğru. Konuları bir daha okuyup dene.`; }
  else if (d.calistim) { const o = beceriTarih(); o[d.calistim] = Date.now(); yaz("beceri", o); bildir("İşaretlendi"); const y = $("main").scrollTop; cizEgitim(); $("main").scrollTop = y; }
  else if (d.beceri || d.acbec) { if (sekme !== "egitim") ac("egitim"); const k = document.querySelector(`details[data-bec="${d.beceri || d.acbec}"]`); if (k) { k.open = true; k.scrollIntoView({ block: "start" }); } }
  else if (d.suzt) { nSuz = "tur"; nTur = d.suzt; ac("noktalar"); }
  else if (d.dsil) { if (d.emin) { yaz("defter", defter().filter(r => r.at !== +d.dsil)); cizDefter(); } else { d.emin = 1; b.textContent = "Emin misin?"; } }
});
$("#yardim").onclick = () => turGoster(Math.max(0, TUR.findIndex(t => t[0] === sekme)));
addEventListener("resize", () => { if (turNo >= 0) turGoster(turNo); });
$("#yer").onclick = () => ac("harita"); $("#yenile").onclick = () => { yukle(true); if (renkler) { renkler.at = 0; if (harita) renkGetir(); } }; $("#araGit").onclick = yerAra; $("#araMetin").onkeydown = e => { if (e.key === "Enter") yerAra(); };
$("#paylas").onclick = () => { const m = kartMetni(); m ? paylas(m) : bildir("Önce hava yüklensin"); };
$("#derinlik").onclick = () => { derinAcik = !derinAcik; derinlikKat(); };
$("#konumum").onclick = () => konumAl(k => { harita.setView([k.lat, k.lon], 11); cizHaritaAlt.k = k; const y = yakinlar(k, 1)[0]; bildir(y.km < 60 ? "En yakın nokta: " + y.ad + ", " + sayi(y.km, y.km < 10 ? 1 : 0) + " km" : "Yakınında kayıtlı nokta yok; denize dokunup seçebilirsin"); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && sekme === "hava") yukle(false); });
if (!secili) basAc();
ac("hava");
if (N && N.guncelBak) N.guncelBak(false);
if (secili && oku("hatirGun", "") !== BUGUN()) { const h = hatirlatma(); if (h && belge()) { yaz("hatirGun", BUGUN()); setTimeout(() => bildir(h.m), 2500); } }
$("#apk").hidden = !!N || !/Android/i.test(navigator.userAgent) || oku("apkKapali", false);
$("#apkKapat").onclick = () => { yaz("apkKapali", true); $("#apk").hidden = true; };
$("#apkIndir").onclick = () => bildir("İnince dosyaya dokun, sorulursa kuruluma izin ver");
if (!oku("turTamam", 0)) { let d = 0; const z = setInterval(() => { if ($("#basla").hidden && ($("#durum") || ++d > 25)) { clearInterval(z); if (turNo < 0 && sekme === "hava") turGoster(0); } }, 400); }
if (!N && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
