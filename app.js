"use strict";
// Balık Havası © 2026 Berat Hayta. Tüm hakları saklıdır. Bkz. LICENSE.txt
const $ = s => document.querySelector(s), N = window.Yerel || null;   // Yerel: Android köprüsü
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const oku = (k, y) => { try { return JSON.parse(localStorage.getItem(k)) ?? y; } catch (e) { return y; } };
const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const SAAT = 3600000, sayi = (v, n = 0) => v == null || isNaN(v) ? "–" : v.toFixed(n).replace(".", ",").replace(/^-(?=0(,0+)?$)/, "").replace("-", "−");
const RUZGAR = ["Yıldız", "Poyraz", "Gündoğusu", "Keşişleme", "Kıble", "Lodos", "Günbatısı", "Karayel"], ruzgarAd = d => d == null ? "–" : RUZGAR[Math.round(d / 45) % 8];
const AYLAR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"], AYUZUN = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
const DENIZ = { K: "Karadeniz", M: "Marmara", E: "Ege", A: "Akdeniz" };
// Yalnızca iç başlangıç değeri; kullanıcı yerini seçmeden gösterilmez
const ILK = { ad: HIZLI[0][0], lat: HIZLI[0][1], lon: HIZLI[0][2] };
let secili = !!oku("yer", null), yer = oku("yer", ILK), hava = null, yukleniyor = false, hataVar = false;
if (yer.ad === "İzmir" && yer.lat === 38.42 && yer.lon === 26.95) yer = ILK;   // eski sürümün açılış yeri
let dilim = "Europe/Istanbul", sekme = "hava";
const bicim = o => new Intl.DateTimeFormat("tr-TR", { timeZone: dilim, ...o });
const saatYaz = t => t == null ? "–" : bicim({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t), gunYaz = t => bicim({ weekday: "long", day: "numeric", month: "long" }).format(t);
const bildir = m => { const b = $("#bildirim"); b.textContent = m; b.classList.add("var"); clearTimeout(bildir.z); bildir.z = setTimeout(() => b.classList.remove("var"), 3500); };

// ---- ağ: önce tarayıcı, olmazsa Android köprüsü
const bekleyen = {}; let sira = 0;
window.yanit = (id, tamam, metin) => { const b = bekleyen[id]; if (!b) return; delete bekleyen[id]; tamam ? b[0](metin) : b[1](new Error(metin)); };
const yerelAl = url => new Promise((c, r) => { const id = ++sira; bekleyen[id] = [c, r]; N.al(id, url); });
async function al(url) {
  try { const kes = new AbortController(), z = setTimeout(() => kes.abort(), 20000); try { const r = await fetch(url, { signal: kes.signal }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); } finally { clearTimeout(z); } }
  catch (e) { if (!N) throw e; return JSON.parse(await yerelAl(url)); }
}

// ---- hangi deniz
const denizi = (la, lo) => la > 40.28 && la < 41.12 && lo > 26.7 && lo < 29.95 ? "M" : la >= 40.95 && lo > 27.9 ? "K" : (la < 36.95 && lo > 28.0) || la < 35.4 ? "A" : "E";
const icinde = (x, y, halka) => { let i = false; for (let a = 0, b = halka.length - 1; a < halka.length; b = a++) { const [xa, ya] = halka[a], [xb, yb] = halka[b]; if (ya > y !== yb > y && x < (xb - xa) * (y - ya) / (yb - ya) + xa) i = !i; } return i; };
const karada = (la, lo) => { const cok = KARA.type === "GeometryCollection" ? KARA.geometries : KARA.features.map(f => f.geometry); return cok.some(g => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).some(p => icinde(lo, la, p[0]) && !p.slice(1).some(h => icinde(lo, la, h)))); };

// ---- ay ve güneş (kısa astronomi formülleri; dakikalar yaklaşıktır)
const R = Math.PI / 180, EGIM = R * 23.4397, gunler = t => t / 86400000 - 10957.5;
const ayYeri = t => { const d = gunler(t), L = R * (218.316 + 13.176396 * d), Ma = R * (134.963 + 13.064993 * d), F = R * (93.272 + 13.229350 * d), l = L + R * 6.289 * Math.sin(Ma), b = R * 5.128 * Math.sin(F); return { ra: Math.atan2(Math.sin(l) * Math.cos(EGIM) - Math.tan(b) * Math.sin(EGIM), Math.cos(l)), dec: Math.asin(Math.sin(b) * Math.cos(EGIM) + Math.cos(b) * Math.sin(EGIM) * Math.sin(l)), l }; };
const gunesBoylam = t => { const d = gunler(t), Ma = R * (357.5291 + 0.98560028 * d); return Ma + R * (1.9148 * Math.sin(Ma) + 0.02 * Math.sin(2 * Ma)) + R * 102.9372 + Math.PI; };
const ayYukseklik = (t, la, lo) => { const c = ayYeri(t), H = R * (280.16 + 360.9856235 * gunler(t)) + R * lo - c.ra; return Math.asin(Math.sin(R * la) * Math.sin(c.dec) + Math.cos(R * la) * Math.cos(c.dec) * Math.cos(H)); };
function ayEvre(t) {
  const u = (((ayYeri(t).l - gunesBoylam(t)) / (2 * Math.PI)) % 1 + 1) % 1, ad = u < .02 || u > .98 ? "Yeni ay" : u < .23 ? "Hilal, büyüyor" : u < .27 ? "İlk dördün" : u < .48 ? "Şişkin, büyüyor" : u < .52 ? "Dolunay" : u < .73 ? "Şişkin, küçülüyor" : u < .77 ? "Son dördün" : "Hilal, küçülüyor";
  return { u, ad, isik: Math.round((1 - Math.cos(u * 2 * Math.PI)) * 50) };
}
function ayGunu(bas, la, lo) {   // bir gün içinde doğuş, batış, tepe, dip
  const s = { dogus: null, batis: null, tepe: null, dip: null }, f = t => ayYukseklik(t, la, lo) - R * .125; let a = f(bas - 6e5), b = f(bas);
  for (let t = bas; t < bas + 24 * SAAT; t += 6e5) { const c = f(t + 6e5); if (b < 0 && c >= 0) s.dogus = t + 6e5 * (-b / (c - b)); if (b >= 0 && c < 0) s.batis = t + 6e5 * (b / (b - c)); if (b > a && b >= c) s.tepe = t; if (b < a && b <= c) s.dip = t; a = b; b = c; }
  return s;
}

// ---- hava verisi
const HAVA_URL = y => "https://api.open-meteo.com/v1/forecast?latitude=" + y.lat.toFixed(3) + "&longitude=" + y.lon.toFixed(3) + "&hourly=temperature_2m,pressure_msl,precipitation,precipitation_probability,weather_code,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,weather_code&past_days=1&forecast_days=7&timezone=auto&timeformat=unixtime";
const DENIZ_URL = y => "https://marine-api.open-meteo.com/v1/marine?latitude=" + y.lat.toFixed(3) + "&longitude=" + y.lon.toFixed(3) + "&hourly=wave_height,wave_period,wave_direction,sea_surface_temperature,ocean_current_velocity,ocean_current_direction&past_days=1&forecast_days=7&timezone=auto&timeformat=unixtime";
const kelime = c => c == null ? "–" : c === 0 ? "Açık" : c <= 2 ? "Parçalı bulutlu" : c === 3 ? "Kapalı" : c <= 48 ? "Sis" : c <= 57 ? "Çisenti" : c <= 67 ? "Yağmur" : c <= 77 ? "Kar" : c <= 82 ? "Sağanak" : c <= 86 ? "Kar sağanağı" : "Gök gürültülü";
async function yukle(zorla) {
  if (!secili) return;
  if (yukleniyor) return;
  const an = yer, eski = oku("hava", null); hava = eski && eski.lat === an.lat && eski.lon === an.lon ? eski : null;
  if (hava) dilim = hava.h.timezone || dilim;
  cizHava(); if (!zorla && hava && Date.now() - hava.at < 15 * 6e4) return;
  yukleniyor = true; hataVar = false; if (!hava) cizHava();
  try {
    const [h, d] = await Promise.all([al(HAVA_URL(an)), al(DENIZ_URL(an)).catch(() => null)]);
    if (!h.hourly || !h.hourly.time) throw new Error("boş");
    if (an === yer) { hava = { lat: an.lat, lon: an.lon, at: Date.now(), h, d }; dilim = h.timezone || dilim; yaz("hava", hava); }
  } catch (e) { hataVar = true; }
  yukleniyor = false; if (an !== yer) return yukle(true);
  cizHava(); if (zorla) bildir(hataVar ? "Bağlantı yok, son veri gösteriliyor" : "Güncellendi");
}
const saatler = () => { const h = hava.h.hourly, m = hava.d && hava.d.hourly, mi = m ? new Map(m.time.map((t, i) => [t, i])) : null;
  return h.time.map((t, i) => { const j = mi ? mi.get(t) : undefined, dz = k => j === undefined || !m[k] ? null : m[k][j]; return { t: t * 1000, p: h.pressure_msl[i], c: h.temperature_2m[i], w: h.wind_speed_10m[i], yon: h.wind_direction_10m[i], kod: h.weather_code[i], bulut: h.cloud_cover[i], gorus: h.visibility[i],
    hamle: h.wind_gusts_10m[i + 1] ?? h.wind_gusts_10m[i], yag: h.precipitation[i + 1] ?? 0, olas: h.precipitation_probability[i + 1] ?? null, dalga: dz("wave_height"), per: dz("wave_period"), dyon: dz("wave_direction"), su: dz("sea_surface_temperature"), akinti: dz("ocean_current_velocity"), ayon: dz("ocean_current_direction") }; }).filter(x => x.p != null); };
const simdiIdx = l => { let i = 0; l.forEach((x, k) => { if (x.t <= Date.now()) i = k; }); return i; };
function guvenlik(l) {   // önümüzdeki 12 saatin en kötüsü. Eşikler küçük tekne ve kaya avı için temkinli seçildi
  const enb = k => Math.max(0, ...l.map(x => x[k] ?? 0)), w = enb("w"), g = enb("hamle"), d = enb("dalga"), f = l.some(x => x.kod >= 95), sis = l.some(x => x.gorus != null && x.gorus < 1000);
  const ne = [f && "gök gürültüsü", g >= 45 && "hamle " + sayi(g) + " km/sa", w >= 30 && "rüzgâr " + sayi(w) + " km/sa", d >= 1 && "dalga " + sayi(d, 1) + " m", sis && "sis"].filter(Boolean).join(", ");
  if (f || w >= 39 || g >= 60 || d >= 1.5) return ["kotu", "Küçük tekneyle çıkma, kayalıktan uzak dur", "12 saat içinde: " + ne];
  if (ne) return ["orta", "Dikkatli ol", "12 saat içinde: " + ne];
  return ["", "Belirgin bir hava engeli görünmüyor", "12 saatte rüzgâr en çok " + sayi(w) + ", hamle " + sayi(g) + " km/sa"];
}
// "Bugün ne yapayım?": saat, balık, yem ve yer önerisi
function oneri(l, i, g) {
  const G = hava.h.daily, n = Date.now(), b = Math.max(0, G.time.findLastIndex(t => t * 1000 <= n)), aday = [[G.sunrise[b], "Bugün şafakta"], [G.sunset[b], "Bugün akşamüstü"], [G.sunrise[b + 1], "Yarın şafakta"]].find(([t]) => t && t * 1000 + SAAT > n);
  const z = aday ? aday[0] * 1000 : null, o = z && l.reduce((a, x) => Math.abs(x.t - z) < Math.abs(a.t - z) ? x : a, l[i]), ay = new Date(n).getMonth() + 1, dz = denizi(yer.lat, yer.lon);
  const uygun = t => t && t.ay.includes(ay) && t.deniz.includes(dz) && !t.tehlike && !bugunYasak(t) && t.yem[0] !== "—", zs = z ? l.filter(x => Math.abs(x.t - z) <= 2 * SAAT) : [], yakin = [...MERALAR.map(([ad, lat, lon, tur], i) => ({ ad, lat, lon, tur, no: KIYILAR.length + i })), ...KIYILAR.filter(k => k.tip !== "batik" && k.tip !== "tas" && k.tip !== "ciftlik")].map(m => ({ ...m, km: uzaklik(yer, m) })).filter(m => m.km < 40).map(m => ({ ...m, k: kuytuluk(m.no, zs) }));
  const puan = m => (m.k ? [0, -2, -14][m.k.s] : 0) + m.tur.filter(a => uygun(TURLER.find(t => t.ad === a))).length * 3 - m.km - (MERALAR.some(k => k[0] === m.ad) ? 0 : 6), yerler = yakin.filter(m => !/Tekneyle/.test((MERALAR.find(k => k[0] === m.ad) || [])[4] || "")).sort((a, b) => puan(b) - puan(a)), m = yerler[0];
  const tur = [...new Set([...(m ? m.tur : []), ...TURLER.map(t => t.ad)])].map(a => TURLER.find(t => t.ad === a)).filter(uygun).slice(0, 3), yem = [...new Set(tur.map(t => t.yem[0]).concat(tur.map(t => t.yem[1])).filter(Boolean))].slice(0, 3);
  const S = (is, a, v, alt) => `<button class="oneriSatir" ${is}><span>${a}</span><div><b>${v}</b>${alt ? `<small>${alt}</small>` : ""}</div></button>`;
  return `<div id="oneri"><h2>Bugün ne yapayım?</h2>${g[0] === "kotu" ? '<p class="kotu" style="font-weight:600">Hava sert. Aşağıdakiler hava düzelince işine yarar.</p>' : ""}${z ? S('data-is="saatGit"', "Ne zaman", aday[1] + ", " + saatYaz(z - SAAT) + "–" + saatYaz(z + SAAT), o ? `${ruzgarAd(o.yon)} ${sayi(o.w)} km/sa, ${o.olas != null ? "yağış %" + o.olas : sayi(o.yag, 1) + " mm yağış"}` : "") : ""}${m ? S(`data-oneriyer="${m.lat},${m.lon}"`, "Nereye", esc(m.ad), sayi(m.km, m.km < 10 ? 1 : 0) + " km uzakta" + (m.k ? ", " + ["rüzgâra kuytu", "az dalgalı", "dalga alıyor, dikkat"][m.k.s] : ", haritada gör")) : S('data-s="harita"', "Nereye", "Haritadan seç", "Yakında işaretli yer yok")}${tur.length ? S(`data-tur="${esc(tur[0].ad)}"`, "Ne tutulur", tur.map(t => esc(t.ad)).join(", "), "Mevsimi olanlar") + S('data-is="yemGit"', "Hangi yem", yem.map(esc).join(", "), "Nasıl takılır, öğren") : ""}${S('data-is="kuytuGit"', "Kuytu kıyı", "Haritada göster", "Rüzgâr almayan yerler yeşil")}</div>`;
}
const BALIK = '<svg class="balik" viewBox="0 0 100 56" style="stroke:none" role="img" aria-label="Balık"><path fill="#F0965A" d="M66 28L94 7Q99 5 97 11Q91 28 97 45Q99 51 94 49ZM30 14Q42-1 60 5Q58 12 62 18Z"/><path fill="#FFC79A" d="M2 29C14 12 28 7 42 7C58 7 70 17 78 28C70 40 58 50 42 50C28 50 14 45 2 29Z"/><path fill="#F0965A" d="M40 30Q54 28 58 36Q48 43 40 38Z"/><circle cx="20" cy="24" r="3.2" fill="#0B2C40"/></svg>';
function egri(l, i) {
  const s = l.slice(Math.max(0, i - 6), i + 37), n = Math.min(6, i), ps = s.map(x => x.p), lo = Math.min(...ps) - 1, hi = Math.max(...ps) + 1, X = k => (k / (s.length - 1) * 340 + 5).toFixed(1), Y = p => (90 - (p - lo) / (hi - lo) * 80).toFixed(1), yol = (a, b) => s.slice(a, b).map((x, k) => (k ? "L" : "M") + X(a + k) + " " + Y(x.p)).join("");
  return `<svg class="egri" viewBox="0 0 350 96" preserveAspectRatio="none" role="img" aria-label="Basınç eğrisi, ${sayi(Math.min(...ps))} ile ${sayi(Math.max(...ps))} hPa arası"><path d="M${X(n)} 4V92" stroke="#ffffff55" stroke-width="1"/><path d="${yol(0, n + 1)}" stroke="#FFC79A" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="${yol(n, s.length)}" stroke="#C9DEEA" stroke-width="2.5" stroke-dasharray="1 6" vector-effect="non-scaling-stroke"/></svg><div class="eksen"><span>${saatYaz(s[0].t)}</span><span>şimdi ${sayi(s[n].p)}, sonra en az ${sayi(Math.min(...ps.slice(n)))} en çok ${sayi(Math.max(...ps.slice(n)))}</span><span>+${s.length - 1 - n} sa</span></div>`;
}
function cizHava() {
  if (sekme === "harita" && kip === "kuytu" && harita) cizHaritaAlt();
  $("#yerAd").textContent = yer.ad; const E = $("#s-hava");
  $("#yerAlt").textContent = DENIZ[denizi(yer.lat, yer.lon)] + (hava ? " · " + (Date.now() - hava.at < 9e5 ? "güncel" : Math.max(1, Math.round((Date.now() - hava.at) / 6e4)) < 90 ? Math.round((Date.now() - hava.at) / 6e4) + " dk önce" : Math.round((Date.now() - hava.at) / SAAT) + " saat önce") : "");
  if (!hava) { E.innerHTML = `<div class="kahraman"><div class="ust"><div><b class="p" style="font-size:28px">${hataVar ? "Veri alınamadı" : "Hava yükleniyor"}</b><span class="yon">${hataVar ? "İnternet bağlantını kontrol et." : "Basınç, rüzgâr, dalga"}</span></div>${BALIK}</div></div>${hataVar ? '<p style="margin-top:16px"><button class="dugme genis" data-is="yenile">Yeniden dene</button></p>' : ""}`; return; }
  const l = saatler(), i = simdiIdx(l), x = l[i], u = l[i - 3], f = u ? Math.round(x.p - u.p) : 0, s6 = l.slice(i, i + 6), g = guvenlik(l.slice(i, i + 12)), G = hava.h.daily, bugun = Math.max(0, G.time.findLastIndex(t => t * 1000 <= Date.now()));
  const ol = s6.some(k => k.olas != null) ? Math.max(...s6.map(k => k.olas ?? 0)) : null, ay = ayEvre(Date.now()), ag = ayGunu(G.time[bugun] * 1000, yer.lat, yer.lon), dog = G.sunrise[bugun] * 1000, bat = G.sunset[bugun] * 1000;
  const D = (a, b, v) => `<div><span>${a}</span><b class="${v ? "lit" : ""}">${b}</b></div>`;
  let onceki = "";
  const saatlik = l.slice(i, i + 48).filter((k, n) => n < 12 || n % 3 === 0).map(k => { const gn = gunYaz(k.t), b = gn !== onceki ? `<tr class="gun"><td colspan="6">${gn}</td></tr>` : ""; onceki = gn; return b + `<tr><td>${saatYaz(k.t)}</td><td class="${k.olas >= 50 ? "lit" : ""}">${k.olas != null ? "%" + k.olas : sayi(k.yag, 1) + " mm"}</td><td class="${k.w >= 30 ? "lit" : ""}">${sayi(k.w)} <small>${ruzgarAd(k.yon)}</small></td><td>${sayi(k.dalga, 1)}</td><td>${sayi(k.c)}°</td><td>${sayi(k.p)}</td></tr>`; }).join("");
  const gunluk = G.time.map((t, n) => n < bugun ? "" : `<tr><td>${n === bugun ? "Bugün" : bicim({ weekday: "short", day: "numeric" }).format(t * 1000)}</td><td>${kelime(G.weather_code[n])}</td><td class="${G.precipitation_probability_max[n] >= 50 ? "lit" : ""}">${G.precipitation_probability_max[n] != null ? "%" + G.precipitation_probability_max[n] : "–"}</td><td class="${G.wind_speed_10m_max[n] >= 30 ? "lit" : ""}">${sayi(G.wind_speed_10m_max[n])} <small>${ruzgarAd(G.wind_direction_10m_dominant[n])}</small></td><td>${sayi(G.temperature_2m_min[n])}–${sayi(G.temperature_2m_max[n])}°</td></tr>`).join("");
  const a1 = t => t == null ? "" : saatYaz(t - SAAT) + "–" + saatYaz(t + SAAT), a2 = t => t == null ? "" : saatYaz(t - SAAT / 2) + "–" + saatYaz(t + SAAT / 2);
  E.innerHTML = `<div class="kahraman"><div class="ust"><div><b class="p">${sayi(x.p)} <i>hPa</i></b><span class="yon">${f ? (f > 0 ? "Yükseliyor" : "Düşüyor") + ", 3 saatte " + (f > 0 ? "+" : "−") + Math.abs(f) : "Basınç sabit"}</span></div>${BALIK}</div>${egri(l, i)}</div>
  <div class="uyari ${g[0]}"><i></i><div><b>${g[1]}</b>${g[2]}</div></div>
  ${cikisKart()}
  ${oneri(l, i, g)}
  ${haftaCiz(l, bugun)}
  <h2 id="suan">Şu an, ${kelime(x.kod).toLocaleLowerCase("tr")}</h2><div class="degerler">${D("Yağış, 6 sa", ol != null ? "%" + ol : sayi(s6.reduce((a, k) => a + k.yag, 0), 1) + " mm", ol >= 50)}${D("Rüzgâr", sayi(x.w) + " km/sa", x.w >= 30)}${D("Yön", ruzgarAd(x.yon))}${D("Hamle", sayi(x.hamle) + " km/sa", x.hamle >= 45)}${x.dalga != null ? D("Dalga", sayi(x.dalga, 1) + " m", x.dalga >= 1) : ""}${x.per != null ? D("Dalga arası", sayi(x.per, 0) + " sn") : ""}${x.su != null ? D("Deniz suyu", sayi(x.su) + "°C") : ""}${x.akinti != null ? D("Akıntı", sayi(x.akinti, 1) + " km/sa") : ""}${D("Hava", sayi(x.c) + "°C")}${D("Bulut", "%" + sayi(x.bulut))}${D("Gün doğumu", saatYaz(dog))}${D("Gün batımı", saatYaz(bat))}</div>
  ${x.dalga == null ? '<p class="soluk" style="margin-top:8px">Bu nokta için dalga verisi yok. Haritadan biraz daha açık denize dokun.</p>' : ""}
  <h2>Avın hareketli saatleri</h2><div class="degerler">${D("Sabah", a1(dog))}${D("Akşam", a1(bat))}${ag.tepe ? D("Ay tepede", a1(ag.tepe)) : ""}${ag.dip ? D("Ay altta", a1(ag.dip)) : ""}${ag.dogus ? D("Ay doğuşu", a2(ag.dogus)) : ""}${ag.batis ? D("Ay batışı", a2(ag.batis)) : ""}</div><p class="soluk" style="margin-top:8px">${ay.ad}, yüzde ${ay.isik} aydınlık. Ay saatleri balıkçı geleneğidir (solunar), kesin bilim değildir.</p>
  <h2 id="saatler">Saat saat</h2><div class="kay"><table><thead><tr><th>Saat</th><th>Yağış</th><th>Rüzgâr</th><th>Dalga m</th><th>Hava</th><th>hPa</th></tr></thead><tbody>${saatlik}</tbody></table></div>
  <h2>7 gün</h2><div class="kay"><table><thead><tr><th>Gün</th><th>Hava</th><th>Yağış</th><th>Rüzgâr</th><th>Sıcaklık</th></tr></thead><tbody>${gunluk}</tbody></table></div>
  <p class="soluk" style="margin-top:14px">Veri: Open-Meteo (CC BY 4.0). Tahmindir, seyir için kullanılmaz. Denize çıkmadan <a href="https://www.mgm.gov.tr/deniz/">MGM denizcilik uyarısına</a> bak.</p>`;
}

// ---- harita
let harita, igne, katRota, katKayit, kip = "mera", hAy = new Date().getMonth() + 1, turSec = "", katDerin, derinAcik = false;
function haritaKur() {
  if (harita) { harita.invalidateSize(); return; }
  harita = L.map("harita", { zoomControl: false, minZoom: 5, maxZoom: 16 }).setView([yer.lat, yer.lon], 11);
  harita.attributionControl.setPrefix(false);
  const kara = L.geoJSON(KARA, { interactive: false, pane: "tilePane", style: { color: "#9BA88C", weight: 1, fillColor: "#EDEAD9", fillOpacity: 1 } }).addTo(harita);   // internetsiz yedek
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(harita).once("tileload", () => { kara.remove(); });
  katRota = L.layerGroup().addTo(harita); katKayit = L.layerGroup().addTo(harita);
  igne = L.marker([yer.lat, yer.lon], { draggable: true, zIndexOffset: 1000, title: "Avlanma yeri", icon: L.divIcon({ className: "pim", iconSize: [36, 44], iconAnchor: [18, 43], html: '<svg viewBox="0 0 36 44"><path d="M18 42S33 27 33 16A15 15 0 0 0 3 16C3 27 18 42 18 42z"/><circle cx="18" cy="16" r="5" style="fill:#fff"/></svg>' }) }).addTo(harita);
  igne.on("dragend", () => { const p = igne.getLatLng(); sec(p.lat, p.lng); }); harita.on("zoomend", () => katRota.eachLayer(k => { if (k.options.meraBilinen === false) k.setRadius(harita.getZoom() < 9 ? 4 : 7); })); harita.on("click", e => sec(e.latlng.lat, e.latlng.lng));
}
async function sec(la, lo, ad) {
  secili = true;
  lo = ((lo + 180) % 360 + 360) % 360 - 180;
  yer = { ad: ad || la.toFixed(3) + ", " + lo.toFixed(3), lat: +la.toFixed(4), lon: +lo.toFixed(4) }; const an = yer;
  yaz("yer", yer); if (N) N.yerKaydet(yer.lat, yer.lon, yer.ad); if (igne) igne.setLatLng([la, lo]);
  cizHaritaCip(); cizHaritaAlt(); yukle(false);
  if (!ad) try { const r = await al("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=13&accept-language=tr&lat=" + yer.lat + "&lon=" + yer.lon), a = r.address || {}, n = a.village || a.town || a.city_district || a.suburb || a.county || a.city || a.province || a.state;
    if (n && an === yer) { yer.ad = n + (karada(la, lo) ? "" : " açığı"); yaz("yer", yer); if (N) N.yerKaydet(yer.lat, yer.lon, yer.ad); $("#yerAd").textContent = yer.ad; cizHaritaAlt(); } } catch (e) {}
}
function yerListe() { const l = oku("yerler", []); return l; }
function cizHaritaCip() {
  cizHaritaCip.h = hizliYer(); $("#hizli").innerHTML = '<button class="cip" data-is="basAc">Bana yakın</button>' + cizHaritaCip.h.map(([ad], i) => `<button class="cip ${yer.ad === ad ? "acik" : ""}" data-hizli="${i}">${esc(ad)}</button>`).join("");
  $("#haritaCip").innerHTML = [["mera", "Meralar"], ["kuytu", "Kuytu kıyılar"], ["rota", "Göç yolları"], ["kayit", "Tür kayıtları"], ["yerler", "Yerlerim"]].map(([k, a]) => `<button class="cip ${kip === k ? "acik" : ""}" data-kip="${k}">${a}</button>`).join("");
  $("#turSec").innerHTML = `<option value="">Tüm balıklar</option>` + TURLER.filter(t => t.sinir !== "yasak" && t.sinir !== "yeme").map(t => `<option ${t.ad === turSec ? "selected" : ""}>${esc(t.ad)}</option>`).join("");
}
const okYonu = (a, b) => { const p = harita.latLngToLayerPoint(a), q = harita.latLngToLayerPoint(b); return Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI; };
function rotaCiz(rotalar) {
  katRota.clearLayers();
  rotalar.forEach(r => {
    (r.yol || []).forEach(y => { L.polyline(y, { color: "#fff", weight: 8, opacity: .8 }).addTo(katRota); L.polyline(y, { color: r.renk, weight: 4, dashArray: "10 7" }).addTo(katRota).bindPopup(`<b>${esc(r.tur)}</b><br>${esc(r.yon)}<br>${esc(r.bilgi)}`);
      const adim = Math.max(1, Math.floor(y.length / 4)); for (let k = 0; k < y.length - 1; k += adim) { const a = y[k], b = y[k + 1], o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; L.marker(o, { interactive: false, icon: L.divIcon({ className: "ok", html: `<svg viewBox="0 0 22 22" style="transform:rotate(${okYonu(a, b)}deg)"><path d="M3 3L20 11L3 19L7 11Z" fill="${r.renk}"/></svg>` }) }).addTo(katRota); } });
    (r.nokta || []).forEach(([ad, la, lo]) => L.circleMarker([la, lo], { radius: 9, color: "#fff", weight: 2, fillColor: r.renk, fillOpacity: 1 }).addTo(katRota).bindPopup(`<b>${esc(ad)}</b><br>${esc(r.tur)}: ${esc(r.yon.toLocaleLowerCase("tr"))}`));
  });
}
const aySecici = () => `<div class="cipler">${AYLAR.map((a, i) => `<button class="cip ${hAy === i + 1 ? "acik" : ""}" data-hay="${i + 1}">${a}</button>`).join("")}</div>`;
// ---- meralar
const uzaklik = (a, b) => Math.hypot((a.lat - b.lat) * 111.2, (a.lon - b.lon) * 111.2 * Math.cos(R * a.lat));   // km
const KIYITUR = { m: "mendirek", i: "iskele", b: "burun", t: "tas", w: "batik", k: "kumsal", c: "ciftlik" };
const KIYILAR = KIYI.split("\n").map((s, no) => { const [t, ad, la, lo] = s.split("|"), tip = KIYITUR[t]; return { ad: ad || MERATUR[tip][0], lat: +la, lon: +lo, tip, no, tur: MERATUR[tip][2], not: MERATUR[tip][3] }; });   // no: KORUNAK sırası
let meralar = [];
function meraListe() {
  const bil = MERALAR.map(([ad, lat, lon, tur, not], i) => ({ ad, lat, lon, tur, not, tip: "bilinen", no: KIYILAR.length + i }));
  return [...bil, ...KIYILAR].filter(m => !turSec || m.tur.includes(turSec)).map(m => ({ ...m, km: uzaklik(yer, m) })).sort((a, b) => a.km - b.km);
}
function meraCiz() {
  katRota.clearLayers(); meralar = meraListe();
  const cizici = meraCiz.c || (meraCiz.c = L.canvas({ padding: .3, tolerance: 8 }));
  for (let i = meralar.length - 1; i >= 0; i--) { const m = meralar[i], b = m.tip === "bilinen"; L.circleMarker([m.lat, m.lon], { renderer: cizici, radius: b ? 10 : harita.getZoom() < 9 ? 4 : 7, meraBilinen: b, color: "#fff", weight: b ? 2 : 1.5, fillColor: MERATUR[m.tip][1], fillOpacity: 1 }).addTo(katRota).bindPopup(`<b>${esc(m.ad)}</b><br>${m.ad === MERATUR[m.tip][0] ? "" : esc(MERATUR[m.tip][0]) + "<br>"}${esc(m.tur.slice(0, 6).join(", "))}${m.not ? "<br>" + esc(m.not) : ""}<br><button data-mera="${i}" style="min-height:44px;color:#B4481C;font-weight:600">Avlanma yerim yap</button>`); }
}
function derinlikKat() {
  if (!katDerin) { const w = "https://ows.emodnet-bathymetry.eu/wms", o = { format: "image/png", transparent: true, attribution: "Derinlik: EMODnet" }; katDerin = L.layerGroup([L.tileLayer.wms(w, { ...o, layers: "emodnet:mean_multicolour", opacity: .55 }), L.tileLayer.wms(w, { ...o, layers: "emodnet:contours" })]); }
  derinAcik ? katDerin.addTo(harita) : katDerin.remove(); $("#derinlik").classList.toggle("acik", derinAcik); $("#derinlik").setAttribute("aria-pressed", derinAcik);
}
async function derinlikSor() {
  const an = yer, k = yer.lat + "," + yer.lon; if (derinlikSor.k === k) return derinlikYaz(); derinlikSor.k = k; derinlikSor.m = null; derinlikSor.d = "Derinliğe bakılıyor…"; derinlikYaz();
  try { const r = await al("https://rest.emodnet-bathymetry.eu/depth_sample?geom=" + encodeURIComponent(`POINT(${yer.lon} ${yer.lat})`)); if (an.lat === yer.lat && an.lon === yer.lon && Number.isFinite(r.avg)) derinlikSor.m = r.avg; if (an === yer || an.lat === yer.lat && an.lon === yer.lon) derinlikSor.d = "Derinlik bilinmiyor"; } catch (e) { if (derinlikSor.k !== k) return; derinlikSor.k = ""; derinlikSor.d = "Derinlik alınamadı"; } derinlikYaz();
}
function derinlikYaz() { const E = $("#derinYaz"), m = derinlikSor.m; if (E) E.textContent = m == null ? "" : m < -.5 ? `, yaklaşık ${sayi(-m)} m derin` : ", kıyı ya da kara";
  if (!igne) return; const y = m == null ? derinlikSor.d || "" : m < -.5 ? `<b>${sayi(-m)} m</b> derin` : "Kıyı ya da kara";   // iğnenin üstündeki etiket
  if (igne.getTooltip()) igne.setTooltipContent(y); else igne.bindTooltip(y, { permanent: true, direction: "top", offset: [0, -42], className: "derinEt" }); }
const rotaUyar = r => { if (!turSec) return true; const a = turSec.toLocaleLowerCase("tr"); return r.tur.toLocaleLowerCase("tr").split(", ").some(k => a.includes(k)); };
function cizHaritaAlt() {
  if (!harita) return; const E = $("#haritaAlt"); katKayit.clearLayers();
  const ust = `<p class="soluk" style="margin-top:10px">Haritaya dokunduğun yer avlanma yerin olur: <b>${esc(yer.ad)}</b><span id="derinYaz"></span></p>`; setTimeout(derinlikSor, 0);
  if (kip === "mera") { meraCiz(); const yakin = meralar.filter(m => m.km < 60).slice(0, 20), tipler = [...new Set(meralar.map(m => m.tip))];
    E.innerHTML = ust + `<h2>${turSec ? esc(turSec) + " için meralar" : "Yakındaki meralar"}</h2>` + (yakin.length ? yakin.map(m => `<button class="satir" data-meragit="${meralar.indexOf(m)}"><b>${esc(m.ad)}</b><small>${m.ad === MERATUR[m.tip][0] ? "" : esc(MERATUR[m.tip][0]) + ", "}${sayi(m.km, m.km < 10 ? 1 : 0)} km. ${esc(m.tur.slice(0, 5).join(", "))}</small></button>`).join("") : `<p>${turSec ? "Bu balık için 60 km içinde işaretli yer yok." : "60 km içinde işaretli yer yok."} Haritada başka bir kıyıya dokun.</p>`)
      + `<div class="renkAcik">${tipler.map(t => `<span><i style="background:${MERATUR[t][1]}"></i>${MERATUR[t][0]}</span>`).join("")}</div><p class="soluk">Bilinen ${MERALAR.length} mera belediye, haber ve balıkçı sitelerinden derlendi, konumları yaklaşıktır. Diğer ${KIYILAR.length} nokta OpenStreetMap'teki mendirek, iskele, burun, kumsal, taşlık ve batıklardan. Balıklar o tür yerde beklenenlerdir, garanti değildir. Liman, marina, askerî ve koruma alanlarında levhalara uy. Derinlik kabadır, seyir için kullanma.</p>`; }
  else if (kip === "kuytu") kuytuCiz(E, ust);
  else if (kip === "rota") { const tum = ROTALAR.filter(rotaUyar), r = tum.filter(k => k.ay.includes(hAy)); rotaCiz(r);
    E.innerHTML = ust + aySecici() + (r.length ? r.map((k, i) => `<div class="renkli"><i style="background:${k.renk}"></i><div><h3>${esc(k.tur)}</h3>${esc(k.yon)}. ${esc(k.bilgi)}<br><button data-git="${ROTALAR.indexOf(k)}" style="min-height:44px;color:var(--vurgu);font-weight:600">Haritada göster</button><div class="soluk">Kaynak: ${esc(k.kaynak)}</div></div></div>`).join("") : `<p>${turSec && !tum.length ? esc(turSec) + " için kaynaklarda göç yolu yok; daha çok yerleşik ya da verisi az bir tür." : AYUZUN[hAy - 1][0].toLocaleUpperCase("tr") + AYUZUN[hAy - 1].slice(1) + " ayı için belirgin bir geçiş yok." + (tum.length && turSec ? " Geçiş ayları: " + [...new Set(tum.flatMap(k => k.ay))].sort((a, b) => a - b).map(a => AYLAR[a - 1]).join(", ") + "." : "")}</p>`) + `<p class="soluk" style="margin-top:12px">Çizgiler bilimsel yayınlardaki genel geçiş yönüdür, sürünün o anki yeri değildir. Canlı sürü takibi yapan açık bir sistem yok. Büyük balıkçı teknelerinin son günlerde nerede çalıştığını <a href="https://globalfishingwatch.org/map">Global Fishing Watch haritasında</a> görebilirsin.</p>`; const c = E.querySelector(".cipler"), v = c.querySelector(".acik"); c.scrollLeft = v.offsetLeft - c.clientWidth / 2 + v.clientWidth / 2; }
  else if (kip === "kayit") { katRota.clearLayers();
    E.innerHTML = ust + `<div class="ikili" style="margin-top:12px"><button class="dugme" data-is="kayitAra">Kayıtları göster</button><button class="dugme ikinci" data-is="bolgeTur">Buradaki türler</button></div><div id="kayitSonuc"></div><p class="soluk" style="margin-top:12px">Bilimsel gözlem kayıtları: OBIS. Yıllar içinde bildirilen noktalardır, canlı değildir; kayıt olmaması balık olmadığını göstermez.</p>`; }
  else { katRota.clearLayers(); const l = yerListe(); l.forEach(y => L.circleMarker([y.lat, y.lon], { radius: 8, color: "#fff", weight: 2, fillColor: "#0E4A6B", fillOpacity: 1 }).addTo(katRota).bindPopup(esc(y.ad)));
    E.innerHTML = ust + `<label>Bu yere isim ver<input id="yerIsim" maxlength="40" value="${esc(yer.ad)}"></label><button class="dugme genis" style="margin-top:12px" data-is="yerEkle">Yerlerime kaydet</button><div style="margin-top:12px">${l.length ? l.map((y, i) => `<div class="kayit"><button data-yer="${i}" style="flex:1;color:inherit;font-size:16px;text-align:left"><b>${esc(y.ad)}</b><br><span class="soluk">${y.lat.toFixed(3)}, ${y.lon.toFixed(3)}</span></button><button data-yersil="${i}" aria-label="${esc(y.ad)} yerini sil">Sil</button></div>`).join("") : "<p>Kayıtlı yer yok. Gizli meralarını buraya ekleyebilirsin; yalnızca bu telefonda durur.</p>"}</div>`; }
}
const poligon = d => { const a = yer.lon - d, b = yer.lon + d, c = yer.lat - d * .8, e = yer.lat + d * .8, f = v => v.toFixed(2); return encodeURIComponent(`POLYGON((${f(a)} ${f(c)},${f(b)} ${f(c)},${f(b)} ${f(e)},${f(a)} ${f(e)},${f(a)} ${f(c)}))`); };
async function kayitAra() {
  if (!turSec) return bildir("Önce haritanın üstünden balık seç"); const t = TURLER.find(k => k.ad === turSec), S = $("#kayitSonuc"); S.innerHTML = "<p>Kayıtlar aranıyor…</p>"; katKayit.clearLayers();
  try { const r = await al("https://api.obis.org/v3/occurrence?scientificname=" + encodeURIComponent(t.latin) + "&geometry=" + encodeURIComponent("POLYGON((22 34,42 34,42 47,22 47,22 34))") + "&size=1000&fields=decimalLatitude,decimalLongitude,eventDate,date_year"), l = r.results || [], ayS = Array(12).fill(0);
    if (!$("#kayitSonuc") || turSec !== t.ad) return;
    l.forEach(k => { const m = /^\d{4}-(\d{2})(?!.*\/)/.exec(k.eventDate || ""), a = m ? +m[1] : 0; if (a >= 1 && a <= 12) ayS[a - 1]++; L.circleMarker([k.decimalLatitude, k.decimalLongitude], { radius: 6, color: "#fff", weight: 1.5, fillColor: "#B4481C", fillOpacity: .85 }).addTo(katKayit).bindPopup(`<b>${esc(t.ad)}</b><br>${esc(a ? AYUZUN[a - 1] + " " + (k.date_year || "") : k.date_year || "tarih yok")}`); });
    const en = Math.max(...ayS); S.innerHTML = l.length ? `<h2>${r.total} kayıt</h2><div class="aylar">${ayS.map((n, i) => `<span class="${n && n >= en / 2 ? "v" : ""}">${AYLAR[i]}<br>${n}</span>`).join("")}</div><p class="soluk" style="margin-top:6px">Aya göre kayıt sayısı. Araştırma yapılan aylar fazla görünebilir.</p>` : "<p>Bu tür için Türkiye çevresinde kayıt yok.</p>";
    if (l.length) harita.fitBounds(L.latLngBounds(l.map(k => [k.decimalLatitude, k.decimalLongitude])), { padding: [24, 24], maxZoom: 9 });
  } catch (e) { S.innerHTML = "<p>Kayıtlar alınamadı. Bağlantını kontrol edip yeniden dene.</p>"; }
}
async function bolgeTur() {
  const S = $("#kayitSonuc"); S.innerHTML = "<p>Çevredeki türler aranıyor…</p>";
  try { const r = await al("https://api.obis.org/v3/checklist?taxonid=10194&geometry=" + poligon(.5) + "&size=300"), l = (r.results || []).filter(k => !k.taxonRank || k.taxonRank === "Species"); if (!$("#kayitSonuc")) return;
    const ad = k => TURLER.find(t => t.latin === k.scientificName), bil = l.filter(ad), diger = l.filter(k => !ad(k));
    S.innerHTML = l.length ? `<h2>Bu çevrede ${l.length} kayıtlı balık türü</h2>${bil.map(k => `<button class="satir" data-tur="${esc(ad(k).ad)}">${esc(ad(k).ad)}<small>${esc(k.scientificName)}, ${k.records} kayıt</small></button>`).join("")}<details><summary>Diğer ${diger.length} tür (bilimsel adıyla)</summary><div>${diger.map(k => esc(k.scientificName) + " (" + k.records + ")").join(", ")}</div></details>` : "<p>Bu çevrede kayıt yok.</p>";
  } catch (e) { S.innerHTML = "<p>Tür listesi alınamadı. Bağlantını kontrol edip yeniden dene.</p>"; }
}
async function yerAra() {
  const q = $("#araMetin").value.trim(), S = $("#araSonuc"); if (q.length < 2) { S.innerHTML = ""; return; } S.innerHTML = "<p>Aranıyor…</p>"; $("#araMetin").blur();
  try { const r = await al("https://geocoding-api.open-meteo.com/v1/search?count=6&language=tr&format=json&name=" + encodeURIComponent(q)), l = r.results || []; yerAra.l = l;
    S.innerHTML = l.length ? l.map((k, i) => `<button class="satir" data-ara="${i}">${esc(k.name)}<small>${esc([k.admin2, k.admin1, k.country].filter(Boolean).join(", "))}</small></button>`).join("") : "<p>Bulunamadı. Haritaya dokunarak da seçebilirsin.</p>";
  } catch (e) { S.innerHTML = "<p>Arama yapılamadı. Haritaya dokunarak seçebilirsin.</p>"; }
}

// ---- balıklar
const SEKIL = { yuksek: "M3 20C10 5 26 1 36 6C42 9 46 15 48 18L61 7Q57 18 61 31L48 21C46 25 40 33 32 34C20 35 9 30 3 20Z", uzun: "M2 19C10 10 24 8 36 11C43 13 48 16 50 18L62 9Q58 18 62 28L50 20C46 24 38 28 28 28C16 28 7 25 2 19Z", torpil: "M2 18C12 9 28 8 42 13L52 17L62 7Q57 18 62 29L52 19L42 23C28 28 12 27 2 18Z", igne: "M1 18L18 17C30 13 44 14 52 17L62 11Q58 18 62 25L52 19C44 22 30 23 18 19Z", yassi: "M3 18C10 4 40 1 50 16L61 11V25L50 20C40 35 10 32 3 18Z", kalamar: "M62 18L48 6L46 12C32 9 22 13 17 17L2 11L15 19L1 19L15 21L3 28L18 22C24 26 34 27 46 24L48 30Z", balon: "M3 18C5 5 34 1 42 14L50 17L61 11V25L50 20L42 22C34 35 5 31 3 18Z" };
const bugunYasak = (t, d = new Date()) => { if (!t.yasak) return false; const g = (d.getMonth() + 1) * 100 + d.getDate(), [a, b] = t.yasak.map(k => k[0] * 100 + k[1]); return g >= a && g <= b; };
const yasakYaz = t => t.yasak ? t.yasak.map(k => k[1] + " " + AYUZUN[k[0] - 1]).join(" – ") : "";
let bDeniz = null, bSuz = "simdi", bAra = "", bAcik = "";
function cizBalik() {
  const dz = bDeniz || denizi(yer.lat, yer.lon), ay = new Date().getMonth() + 1, q = bAra.toLocaleLowerCase("tr");
  let l = TURLER.filter(t => q ? (t.ad + " " + t.latin + " " + t.yem.join(" ")).toLocaleLowerCase("tr").includes(q) : t.deniz.includes(dz) && (bSuz === "hepsi" || (bSuz === "tehlike" ? t.tehlike : t.ay.includes(ay) && t.sinir !== "yasak")));
  $("#s-balik").innerHTML = `<div class="ara"><input id="balikAra" type="search" placeholder="Balık ya da yem ara" aria-label="Balık ya da yem ara" value="${esc(bAra)}"></div>${bAra ? "" : kararKutu()}
  <div class="cipler">${Object.entries(DENIZ).map(([k, a]) => `<button class="cip ${dz === k ? "acik" : ""}" data-deniz="${k}">${a}</button>`).join("")}</div>
  <div class="cipler" style="margin-top:0">${[["simdi", AYUZUN[ay - 1][0].toLocaleUpperCase("tr") + AYUZUN[ay - 1].slice(1) + " ayında"], ["hepsi", "Tüm yıl"], ["tehlike", "Tehlikeli ve yasak"]].map(([k, a]) => `<button class="cip ${bSuz === k ? "acik" : ""}" data-suz="${k}">${a}</button>`).join("")}</div>
  <div id="turListe">${turListe(l, ay)}</div><p class="soluk" style="margin-top:14px">Boy ve sınırlar: 6/2 Amatör Avcılık Tebliği (2024/21, 16 Eylül 2026 değişikliğiyle), 31 Ağustos 2028'e kadar. Değişiklikleri Resmî Gazete'den izle. Aylar ve yemler yaygın amatör bilgisidir, bölgene göre değişir.</p>`; kararYaz();
}
function turListe(l, ay) {
  return l.length ? l.map(t => { const y = bugunYasak(t), durum = t.sinir === "yasak" ? ["kotu", "Tamamen yasak"] : t.sinir === "yeme" ? ["kotu", "Zehirli"] : y ? ["kotu", "Şu an yasak"] : t.ay.includes(ay) ? ["iyi", "Mevsimi"] : ["", ""], a = bAcik === t.ad;
    return `<div class="tur"><button data-ac="${esc(t.ad)}" aria-expanded="${a}"><svg class="sekil" viewBox="0 0 64 36" aria-hidden="true"><path d="${SEKIL[t.sekil]}"/></svg><span class="orta"><h3>${esc(t.ad)}</h3><em>${t.yem[0] !== "—" ? esc(t.yem.slice(0, 3).join(", ")) : esc(t.yapay !== "—" ? t.yapay : t.latin)}</em></span><span class="durum ${durum[0]}">${durum[1]}</span></button>${a ? `<div class="ayrinti">${t.tehlike ? `<div class="tehlike">${esc(t.tehlike)}</div>` : ""}<dl><dt>Yem</dt><dd>${esc(t.yem.join(", ")).replace(/^—$/, "Doğal yem kullanılmaz")}</dd><dt>Yapay</dt><dd>${esc(t.yapay)}</dd><dt>Takım</dt><dd>${esc(t.takim)}</dd><dt>Nerede</dt><dd>${esc(t.yer)}</dd><dt>En az boy</dt><dd>${t.boy ? t.boy + " cm" : t.sinir === "yasak" || t.sinir === "yeme" ? "–" : "Listede ayrı boy bilgisi yok, tebliğe bak"}</dd><dt>Sınır</dt><dd>${t.sinir === "kg" ? "Toplam 5 kg" : t.sinir === "yasak" ? "Avlanamaz" : t.sinir === "yeme" ? "Tüketilemez" : esc(t.sinir)}</dd>${t.yasak ? `<dt>Yasak</dt><dd>${yasakYaz(t)}</dd>` : ""}<dt>İpucu</dt><dd>${esc(t.not)}</dd><dt>Latince</dt><dd><i>${esc(t.latin)}</i></dd></dl>${t.ay.length ? `<div class="aylar" style="margin-top:12px">${AYLAR.map((x, i) => `<span class="${t.ay.includes(i + 1) ? "v " : ""}${i + 1 === ay ? "simdi" : ""}">${x}</span>`).join("")}</div>` : ""}<p style="margin:12px 0 0"><button class="dugme ikinci" data-kayit="${esc(t.ad)}">Haritada kayıtları</button></p></div>` : ""}</div>`; }).join("") : "<p>Eşleşen tür yok.</p>";
}

// ---- rehber
function cizRehber() {
  const c = oku("canta", {}), m = l => l.map(([a, b, d]) => `<div class="madde"><b>${esc(a)}</b>${d ? `<span class="soluk">${esc(b)}</span><br>${esc(d)}` : esc(b)}</div>`).join("");
  $("#s-rehber").innerHTML = `<h2>Rehber</h2>
  <details open><summary>Nasıl kullanılır</summary><div>${m([["1. Hava", "Renkli işarete bak: kırmızıysa çıkma. \"Bugün ne yapayım?\" sana saat, yer, balık ve yem önerir."], ["2. Harita", "\"Bana yakın\" düğmesi en yakın noktaları listeler. Ya da denizde bir yere dokun; iğne oraya gider, üstünde derinliği yazar. Üstteki listeden balığını seç, noktalar ona göre süzülür."], ["3. Balıklar", "Balığa dokun; yemini, takımını ve yasal boyunu gör. Yeşil \"Mevsimi\" yazısı bu ay uygun demek."], ["4. Kuytu kıyı", "Harita, Kuytu kıyılar: yeşil noktalar rüzgâr ve dalga almayan yerler. Şimdi, akşam ya da sabah için bak."], ["5. Balığa çıkıyorum", "Hava sayfasındaki düğmeye bas. Dönüş saatin ve yerin yakınına gider. Dönünce Döndüm'e bas."], ["6. Alabilir miyim?", "Balıklar sayfasının üstünde balığı seç, boyunu yaz."], ["7. Defter", "Tuttuğunu kaydet. Beş kayıttan sonra senin için hangi rüzgâr, saat ve yemin iyi olduğunu söyler."]])}<button class="dugme genis" style="margin-top:12px" data-is="turBasla">Adım adım göster</button></div></details>
  <details><summary>Çanta kontrolü (${CANTA.filter(k => c[k]).length} / ${CANTA.length})</summary><div>${CANTA.map(k => `<label class="isaret"><input type="checkbox" data-canta="${esc(k)}" ${c[k] ? "checked" : ""}>${esc(k)}</label>`).join("")}<button class="dugme ikinci" style="margin-top:12px" data-is="cantaSil">İşaretleri temizle</button></div></details>
  <details id="yemler"><summary>Yemler: hazırlama ve saklama</summary><div>${m(YEMLER)}</div></details>
  <details><summary>Takımlar: nasıl bağlanır</summary><div>${m(TAKIMLAR)}</div></details>
  <details><summary>Hava balığı nasıl etkiler</summary><div>${m([["Basınç düşerken", "Birçok balıkçı fırtına öncesinde balığın iştahlandığını söyler. Ama kötü hava yaklaşıyordur, dönüşünü planla."], ["Basınç aniden yükselince", "Soğuk cephe sonrası parlak, durgun günlerde balık genelde nazlanır; ince takım ve küçük yem dene."], ["Rüzgâr kıyıya vururken", "Köpük ve bulanıklık levrek, sargos ve minekop için iyidir; kayalıkta güvenlik önce gelir."], ["Şafak ve alacakaranlık", "Avcı balıkların en hareketli zamanı."], ["Su sıcaklığı", "Mevsim geçişini belirler: su soğuyunca palamut ve lüfer güneye iner, ısınınca kıyı balığı sığa gelir."]])}<p class="soluk" style="margin-top:8px">Bunların bir kısmı balıkçı deneyimidir. Kendi yerin için en doğrusunu Defter gösterir.</p></div></details>
  <details><summary>Kurallar ve sınırlar</summary><div>${KURALLAR.map(k => `<div class="madde">${esc(k)}</div>`).join("")}<p class="soluk" style="margin-top:8px">6/2 Amatör Avcılık Tebliği, no 2024/21, 16 Eylül 2026 değişikliğiyle, 1 Eylül 2024 – 31 Ağustos 2028. İl müdürlükleri ek yasak koyabilir.</p></div></details>
  <details><summary>Yasal boy listesi</summary><div class="kay"><table><thead><tr><th>Tür</th><th>En az</th><th>Sınır</th><th>Yasak dönem</th></tr></thead><tbody>${TURLER.filter(t => t.boy).map(t => `<tr><td>${esc(t.ad)}</td><td>${t.boy} cm</td><td>${t.sinir === "kg" ? "5 kg" : esc(t.sinir)}</td><td>${t.yasak ? t.yasak.map(k => k[1] + " " + AYLAR[k[0] - 1]).join("–") : "–"}</td></tr>`).join("")}</tbody></table></div></details>
  <details><summary>İlk yardım</summary><div>${m(ILKYARDIM)}<p style="margin-top:12px"><a class="dugme" style="display:inline-flex;align-items:center;text-decoration:none" href="tel:112">112'yi ara</a></p><p class="soluk">Genel bilgidir, doktor yerine geçmez.</p></div></details>
  <details><summary>Uygulama ve kaynaklar</summary><div><p>Hava ve deniz: Open-Meteo. Harita, yer adı ve kıyı bilgisi: OpenStreetMap. Derinlik: EMODnet. Tür kayıtları: OBIS. Göç bilgisi: TrJFAS, FAO, Frontiers in Marine Science, ICES, MDPI ve DergiPark yayınları. Yemler ve aylar: yaygın amatör bilgisi.</p><p>Yerlerin, defterin ve çantan yalnızca bu telefonda durur. Uygulamayı silersen onlar da silinir; Defter'den yedek al.</p>${N && N.surum ? `<p>Sürüm ${esc(N.surum())}. Yeni sürüm günde bir kez kendiliğinden aranır.</p><button class="dugme ikinci" data-is="guncelBak">Güncelleme ara</button>` : `<p><b>iPhone:</b> Safari'de Paylaş düğmesi, sonra Ana Ekrana Ekle. <b>Android:</b> <a href="https://berathaytabh.github.io/balik-havasi/BalikHavasi.apk">APK'yı indir</a>; ana ekran widget'ı yalnızca APK'da var.</p>`}<p class="soluk" style="margin-top:12px">Balık Havası © 2026 Berat Hayta. Tüm hakları saklıdır.</p></div></details>`;
}

// ---- av defteri
const defter = () => oku("defter", []);
function anlik() { if (!hava) return null; const l = saatler(), x = l[simdiIdx(l)]; return Math.abs(Date.now() - x.t) < 2 * SAAT ? { p: Math.round(x.p), w: Math.round(x.w), yon: ruzgarAd(x.yon), f: l[simdiIdx(l) - 3] ? Math.round(x.p - l[simdiIdx(l) - 3].p) : null, su: x.su == null ? null : Math.round(x.su), dalga: x.dalga, ay: ayEvre(Date.now()).ad } : null; }
function cizDefter() {
  const l = defter(), say = k => { const m = {}; l.forEach(r => { if (r[k]) m[r[k]] = (m[r[k]] || 0) + (+r.adet || 1); }); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, n]) => esc(a) + " (" + n + ")").join(", "); }, bs = l.filter(r => r.hava);
  $("#s-defter").innerHTML = `<h2>Yeni av</h2><label>Tür<select id="dTur">${TURLER.filter(t => t.sinir !== "yasak" && t.sinir !== "yeme").map(t => `<option>${esc(t.ad)}</option>`).join("")}<option>Diğer</option></select></label><div class="ikili"><label>Adet<input id="dAdet" type="number" inputmode="numeric" min="1" value="1"></label><label>Boy, cm<input id="dBoy" type="number" inputmode="decimal" min="1"></label></div><div id="dUyari"></div><label>Yem<input id="dYem" list="yemL" maxlength="40"><datalist id="yemL">${YEMLER.map(y => `<option value="${esc(y[0])}">`).join("")}</datalist></label><label>Not<textarea id="dNot" maxlength="300"></textarea></label><p class="soluk" style="margin-top:8px">Yer (${esc(yer.ad)}), saat ve o anki hava kendiliğinden eklenir.</p><button class="dugme genis" data-is="avKaydet">Avı kaydet</button>
  ${ogrenYaz()}<h2>Kayıtlar</h2>${l.length ? `<div class="degerler" style="grid-template-columns:1fr">${[["En çok tür", say("tur")], ["En iyi yem", say("yem")], ["En iyi yer", say("yer")], bs.length >= 3 && ["Ortalama basınç", Math.round(bs.reduce((a, r) => a + r.hava.p, 0) / bs.length) + " hPa"]].filter(k => k && k[1]).map(([a, b]) => `<div><span>${a}</span><b style="white-space:normal;text-align:right">${b}</b></div>`).join("")}</div>${l.map(r => `<div class="kayit"><div><b>${r.adet} ${esc(r.tur)}${r.boy ? ", " + sayi(+r.boy) + " cm" : ""}</b><br>${esc(r.yer)}, ${new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" }).format(r.at)}${r.yem ? "<br>Yem: " + esc(r.yem) : ""}${r.hava ? `<br><span class="soluk">${r.hava.p} hPa, ${r.hava.yon} ${r.hava.w} km/sa${r.hava.su != null ? ", su " + r.hava.su + "°C" : ""}, ${esc(r.hava.ay.toLocaleLowerCase("tr"))}</span>` : ""}${r.not ? "<br>" + esc(r.not) : ""}</div><button data-avsil="${r.at}" aria-label="${esc(r.tur)} kaydını sil">Sil</button></div>`).join("")}` : "<p>Henüz kayıt yok. Birkaç avdan sonra burada hangi yem, yer ve basınçta daha çok tuttuğun görünür.</p>"}
  <h2>Yedek</h2><p class="soluk">Defter, yerler ve çanta tek metin olarak paylaşılır; kendine mesaj atıp saklayabilirsin.</p><div class="ikili"><button class="dugme ikinci" data-is="yedekVer">Yedeği paylaş</button><button class="dugme ikinci" data-is="yedekAc">Yedekten yükle</button></div><div id="yedekAl"></div>`;
}
const boyBak = () => { const t = TURLER.find(k => k.ad === $("#dTur").value), b = parseFloat($("#dBoy").value); $("#dUyari").innerHTML = t && t.boy && b && b < t.boy ? `<div class="tehlike" style="margin:12px 0 0">Yasal boy ${t.boy} cm. Bunu geri bırak.</div>` : t && bugunYasak(t) ? `<div class="tehlike" style="margin:12px 0 0">Şu an av yasağı var: ${yasakYaz(t)}</div>` : ""; };
async function paylas(metin) { if (N) return N.paylas(metin); if (navigator.share) try { await navigator.share({ text: metin }); return; } catch (e) { return; } try { await navigator.clipboard.writeText(metin); bildir("Kopyalandı"); } catch (e) { bildir("Paylaşılamadı"); } }
function havaMetni() { if (!hava) return null; const l = saatler(), i = simdiIdx(l), x = l[i], g = guvenlik(l.slice(i, i + 12)), ol = Math.max(0, ...l.slice(i, i + 6).map(k => k.olas ?? 0)); return `${yer.ad}, ${saatYaz(Date.now())}\nBasınç ${sayi(x.p)} hPa\nRüzgâr ${ruzgarAd(x.yon)} ${sayi(x.w)} km/sa, hamle ${sayi(x.hamle)}\nYağış ihtimali %${ol} (6 saat)${x.dalga != null ? "\nDalga " + sayi(x.dalga, 1) + " m" : ""}${x.su != null ? "\nDeniz suyu " + sayi(x.su) + "°C" : ""}\n${g[1]}\nhttps://maps.google.com/?q=${yer.lat},${yer.lon}`; }
function yedekYukle() {
  try { const v = JSON.parse($("#yedekMetin").value.trim()); if (v.uygulama !== "balik-havasi" || !Array.isArray(v.defter) || !Array.isArray(v.yerler)) throw 0;
    const temizAv = v.defter.filter(r => r && typeof r.tur === "string" && Number.isFinite(r.at)).map(r => ({ at: r.at, tur: r.tur, adet: Math.max(1, parseInt(r.adet) || 1), boy: parseFloat(r.boy) || null, yem: String(r.yem || ""), not: String(r.not || ""), yer: String(r.yer || ""), hava: r.hava && Number.isFinite(r.hava.p) ? { p: r.hava.p, w: +r.hava.w || 0, yon: esc(r.hava.yon || ""), f: Number.isFinite(r.hava.f) ? r.hava.f : null, su: Number.isFinite(r.hava.su) ? r.hava.su : null, ay: String(r.hava.ay || "") } : null }));
    const var1 = new Map([...temizAv, ...defter()].map(r => [r.at, r])); yaz("defter", [...var1.values()].sort((a, b) => b.at - a.at));
    const yl = yerListe(); v.yerler.filter(y => y && typeof y.ad === "string" && Number.isFinite(y.lat) && Number.isFinite(y.lon)).forEach(y => { if (!yl.some(k => k.lat === y.lat && k.lon === y.lon)) yl.push({ ad: y.ad, lat: y.lat, lon: y.lon }); }); yaz("yerler", yl);
    cizDefter(); bildir(temizAv.length + " kayıt yüklendi"); } catch (e) { bildir("Bu metin yedek değil"); }
}

// ---- kuytu kıyı: rüzgâra ve ölü dalgaya göre meranın önündeki dalga (yaklaşık, kıyı çizgisinden hesaplanır)
const acikKm = (no, yon) => { const c = KORUNAK[no * 16 + Math.round(yon / 22.5) % 16]; return c === undefined || c === "-" ? null : (parseInt(c, 36) / 3.5) ** 2; };
function dalgaTahmin(no, x) {
  const f = x.yon == null ? null : acikKm(no, x.yon); if (f == null) return null;
  const u = x.w / 3.6, ruz = Math.min(.0016 * u * Math.sqrt(f * 1000 / 9.81), .24 * u * u / 9.81), fd = x.dyon == null ? null : acikKm(no, x.dyon), olu = x.dalga == null || fd == null ? 0 : x.dalga * Math.sqrt(Math.min(1, fd / 40));
  return Math.max(ruz, olu);
}
const KUYTU = [["Kuytu", "#1F7A4D"], ["Az dalgalı", "#D08A1E"], ["Dalga alır", "#B3261E"]];
const kuytuluk = (no, l) => { const h = l.map(x => dalgaTahmin(no, x)).filter(v => v != null); if (!h.length) return null; const d = Math.max(...h); return { d, s: d < .25 ? 0 : d < .6 ? 1 : 2 }; };
let kZaman = 0;
function kuytuSaat() {   // seçilen zamanın saatleri
  const l = saatler(), G = hava.h.daily, n = Date.now(), b = Math.max(0, G.time.findLastIndex(t => t * 1000 <= n)), ak = G.sunset[b] * 1000 > n ? b : b + 1, sb = G.sunrise[b] * 1000 > n ? b : b + 1;
  const z = [["Şimdi", n, n + 5 * SAAT], [ak === b ? "Bu akşam" : "Yarın akşam", G.sunset[ak] * 1000 - 2 * SAAT, G.sunset[ak] * 1000 + 2 * SAAT], [sb === b ? "Bu sabah" : "Yarın sabah", G.sunrise[sb] * 1000 - SAAT, G.sunrise[sb] * 1000 + 4 * SAAT]];
  return { z, l: l.filter(x => x.t > z[kZaman][1] - SAAT && x.t <= z[kZaman][2]) };
}
function kuytuCiz(E, ust) {
  katRota.clearLayers(); if (!hava) { E.innerHTML = ust + `<p style="margin-top:12px">${hataVar ? "Hava alınamadı. Bağlantını kontrol et." : "Hava yükleniyor"}</p>`; return; }
  const { z, l } = kuytuSaat(); meralar = meraListe().filter(m => m.km < 80 && !["batik", "tas", "ciftlik"].includes(m.tip)).map(m => ({ ...m, k: kuytuluk(m.no, l) })).filter(m => m.k);
  for (let i = meralar.length - 1; i >= 0; i--) { const m = meralar[i]; L.circleMarker([m.lat, m.lon], { radius: 9 - 1.5 * m.k.s, color: "#fff", weight: 2, fillColor: KUYTU[m.k.s][1], fillOpacity: 1 }).addTo(katRota).bindPopup(`<b>${esc(m.ad)}</b><br>${KUYTU[m.k.s][0]}, dalga yaklaşık ${sayi(m.k.d, 1)} m<br>${esc(m.tur.slice(0, 6).join(", "))}${m.not ? "<br>" + esc(m.not) : ""}<br><button data-mera="${i}" style="min-height:44px;color:#B4481C;font-weight:600">Avlanma yerim yap</button>`); }
  const x = l.reduce((a, k) => (k.w > a.w ? k : a), l[0]), iyi = meralar.filter(m => m.k.s === 0).slice(0, 12);
  E.innerHTML = ust + `<div class="cipler">${z.map(([a], i) => `<button class="cip ${i === kZaman ? "acik" : ""}" data-kzaman="${i}">${a}</button>`).join("")}</div><h2 style="margin-top:14px">Rüzgâr ${ruzgarAd(x.yon)}, en çok ${sayi(x.w)} km/sa</h2><div class="renkAcik" style="margin-top:6px">${KUYTU.map(([a, r]) => `<span><i style="background:${r}"></i>${a}</span>`).join("")}</div>`
    + (iyi.length ? `<h2>${turSec ? esc(turSec) + " için kuytu yerler" : "Yakındaki kuytu yerler"}</h2>` + iyi.map(m => `<button class="satir" data-meragit="${meralar.indexOf(m)}"><b>${esc(m.ad)}</b><small>${sayi(m.km, m.km < 10 ? 1 : 0)} km. ${esc(m.tur.slice(0, 4).join(", "))}</small></button>`).join("") : "<p>80 km içinde kuytu yer görünmüyor.</p>")
    + `<div class="tehlike" style="margin-top:14px">Karadan esen rüzgârda kıyı sakin görünür ama kayığı ve şişme botu açığa sürükler.</div><p class="soluk">Kıyı çizgisi, rüzgâr ve dalga tahmininden hesaplanır, yaklaşıktır. Küçük mendirekler hesapta yok. Gidince denize kendin bak.</p>`;
}

// ---- haftanın günleri
function haftaCiz(l, bugun) {
  const G = hava.h.daily, S = { "": ["iyi", "Uygun"], orta: ["orta", "Dikkat"], kotu: ["kotu", "Çıkma"] };
  return `<h2 id="hafta">Hangi gün çıkılır</h2><div class="hafta">${G.time.map((t, n) => { if (n < bugun) return ""; const k = l.filter(x => x.t >= Math.max(Date.now() - SAAT, G.sunrise[n] * 1000 - SAAT) && x.t <= G.sunset[n] * 1000 + SAAT), s = k.length ? S[guvenlik(k)[0]] : ["", "Bitti"]; return `<div class="${s[0]}"><span>${n === bugun ? "Bugün" : bicim({ weekday: "short" }).format(t * 1000)}</span><i></i><b>${s[1]}</b></div>`; }).join("")}</div><p class="soluk" style="margin-top:8px">Gün ışığındaki rüzgâr, dalga, sis ve fırtınaya göre. Uzak günler değişebilir.</p>`;
}

// ---- "Bu balığı alabilir miyim?"
let kTur = "", kBoy = "";
function kararVer(t, boy) {
  if (t.sinir === "yasak") return ["kotu", "Bırak", "Avı tamamen yasak."];
  if (t.sinir === "yeme") return ["kotu", "Sakın yeme", "Zehirlidir. Pişirmek zehri yok etmez."];
  if (bugunYasak(t)) return ["kotu", "Bırak", "Av yasağı: " + yasakYaz(t) + "."];
  if (t.boy && !boy) return ["", "Boyunu yaz", "En az " + t.boy + " cm olmalı."];
  if (t.boy && boy < t.boy) return ["kotu", "Bırak", "En az " + t.boy + " cm olmalı, seninki " + sayi(boy, boy % 1 ? 1 : 0) + " cm."];
  return ["iyi", "Alabilirsin", (t.boy ? "" : "Listede boy sınırı yok. ") + (t.sinir === "kg" ? "Kiloyla sınırlı türlerin toplamı günde en çok 5 kg." : "Günde en çok " + t.sinir + ". Adetle sınırlı türlerin toplamı 3'ü geçemez.") + (t.tehlike ? " Dikenlerine dikkat et." : "")];
}
const kararYaz = () => { const E = $("#kSonuc"), t = TURLER.find(k => k.ad === kTur); if (!E) return; const k = t && kararVer(t, parseFloat(String(kBoy).replace(",", "."))); E.innerHTML = k ? `<div class="uyari ${k[0] === "kotu" ? "kotu" : k[0] ? "" : "orta"}"><i></i><div><b>${k[1]}</b>${esc(k[2])}</div></div>` : ""; };
const kararKutu = () => `<div id="karar"><h2 style="margin-top:16px">Bu balığı alabilir miyim?</h2><div class="ikili" style="grid-template-columns:3fr 2fr"><label style="margin:0">Balık<select id="kTur"><option value="">Seç</option>${[...TURLER].sort((a, b) => a.ad.localeCompare(b.ad, "tr")).map(t => `<option ${t.ad === kTur ? "selected" : ""}>${esc(t.ad)}</option>`).join("")}</select></label><label style="margin:0">Boy, cm<input id="kBoy" type="text" inputmode="decimal" maxlength="5" value="${esc(kBoy)}"></label></div><div id="kSonuc"></div><p class="soluk" style="margin-top:8px">Ağzı kapalı, burun ucundan kuyruk ucuna ölç.</p></div>`;

// ---- defterden öğrenme
const gunDilim = t => { const s = +bicim({ hour: "2-digit", hourCycle: "h23" }).format(t); return s < 5 || s >= 21 ? "Gece" : s < 10 ? "Sabah" : s < 16 ? "Gündüz" : "Akşam"; };
function ogren() {   // en az 5 kayıt varsa, 3 kez ve %40 üstünde tekrarlayanlar
  const l = defter(); if (l.length < 5) return [];
  const enCok = (ad, f) => { const m = {}, k = l.map(f).filter(Boolean); k.forEach(v => { m[v] = (m[v] || 0) + 1; }); const e = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return e && e[1] >= 3 && e[1] / k.length >= .4 ? { ad, v: e[0], n: e[1], t: k.length } : null; };
  return [enCok("Rüzgâr", r => r.hava && r.hava.yon), enCok("Saat", r => gunDilim(r.at)), enCok("Yem", r => r.yem), enCok("Basınç", r => r.hava && r.hava.f != null && (r.hava.f <= -1 ? "Düşerken" : r.hava.f >= 1 ? "Yükselirken" : "Sabitken")), enCok("Ay", r => r.hava && r.hava.ay), enCok("Yer", r => r.yer)].filter(Boolean);
}
const ogrenYaz = () => { const o = ogren(); return o.length ? `<h2>Senin için işe yarayan</h2><div class="degerler" style="grid-template-columns:1fr">${o.map(k => `<div><span>${k.ad}</span><b style="white-space:normal;text-align:right">${esc(k.v)} <small class="soluk">${k.t} kayıttan ${k.n}</small></b></div>`).join("")}</div>` : ""; };

// ---- balığa çıkış takibi
const telTemiz = s => { let n = String(s).replace(/[^\d+]/g, ""); if (n.startsWith("+")) n = n.slice(1); else if (n.startsWith("00")) n = n.slice(2); else if (n.startsWith("0")) n = "90" + n.slice(1); else if (n.length === 10) n = "90" + n; return /^\d{10,15}$/.test(n) ? n : ""; };
const disari = u => { const a = document.createElement("a"); a.href = u; if (!N && u.startsWith("https")) { a.target = "_blank"; a.rel = "noopener"; } document.body.append(a); a.click(); a.remove(); };
const NASIL = ["Kıyıdan", "Kayalıktan", "Tekneyle", "Dalarak"], haritaLink = y => "https://maps.google.com/?q=" + y.lat + "," + y.lon;
function cikisAl() { const c = oku("cikis", null); if (!c) return null; if (N && N.cikisDonus) { const d = N.cikisDonus(); if (!d) { yaz("cikis", null); return null; } if (d !== c.donus) { c.donus = d; yaz("cikis", c); } } return c; }
const tarihSaat = t => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(t), yerelSaat = t => new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(t);
const cikisMetin = c => `Balığa çıkıyorum (${c.nasil.toLocaleLowerCase("tr")}).\nYer: ${c.ad}\n${haritaLink(c)}\nDönüş: ${tarihSaat(c.donus)}\n${yerelSaat(c.donus + SAAT / 2)} olduğunda haber vermediysem beni ara. Ulaşamazsan 112'yi ara, bu yeri söyle.`;
function gonder(metin, yol) { const k = oku("yakin", {}), n = telTemiz(k.tel || ""); if (!n || yol === "paylas") return paylas(metin); disari(yol === "sms" ? "sms:+" + n + (/iPhone|iPad/.test(navigator.userAgent) ? "&" : "?") + "body=" + encodeURIComponent(metin) : "https://wa.me/" + n + "?text=" + encodeURIComponent(metin)); }
const cikisKart = () => { const c = cikisAl(); if (!c) return '<button class="dugme genis" id="cikisAc" style="margin-top:14px" data-s="cikis">Balığa çıkıyorum</button>'; const gec = Date.now() > c.donus; return `<div class="uyari ${gec ? "kotu" : "orta"}" id="cikisAc"><i></i><div style="flex:1"><b>${gec ? "Dönüş saatin geçti" : "Balıktasın"}</b>Dönüş: ${tarihSaat(c.donus)}<div class="ikili" style="margin-top:10px"><button class="dugme" data-is="dondum">Döndüm</button><button class="dugme ikinci" data-s="cikis">Ayrıntı</button></div></div></div>`; };
function cizCikis() {
  const c = cikisAl(), E = $("#s-cikis"), k = oku("yakin", {});
  if (c) { const gec = Date.now() > c.donus;
    E.innerHTML = `<h2>${gec ? "Dönüş saatin geçti" : "Balıktasın"}</h2><div class="degerler" style="grid-template-columns:1fr"><div><span>Yer</span><b style="white-space:normal;text-align:right">${esc(c.ad)}</b></div><div><span>Dönüş</span><b>${tarihSaat(c.donus)}</b></div></div>
    <button class="dugme genis" style="margin-top:16px;min-height:60px;font-size:20px" data-is="dondum">Döndüm</button><div class="ikili" style="margin-top:12px"><button class="dugme ikinci" data-is="cikisUzat">1 saat uzat</button><button class="dugme ikinci" data-is="konumGonder">Konumumu gönder</button></div>
    <h2>Acil durumda</h2><a class="dugme genis acil" href="tel:112">112'yi ara</a><p style="margin-top:10px">Denizdeysen "Sahil Güvenlik" iste. Yerini böyle söyle:</p><div class="tehlike" id="acilYer" style="font-size:20px">${esc(c.ad)}<br>${sayi(c.lat, 4)} kuzey, ${sayi(c.lon, 4)} doğu</div><button class="dugme ikinci genis" data-is="acilKonum">Şu anki yerimi bul</button>
    <p class="soluk" style="margin-top:14px">${N && N.cikisDonus ? "Dönüş saatinde telefon çalar." + (c.sms ? " 30 dakika içinde \"Döndüm\" demezsen yakınına SMS gider. Telefon kapalı ya da çekmiyorsa SMS gitmez." : "") : "Bu sürüm uygulama kapalıyken alarm çalamaz. Telefonuna ayrıca alarm kur."}</p>${N && N.bildirimAcik && !N.bildirimAcik() ? '<div class="tehlike">Bildirimler kapalı, alarmı duymazsın. Telefon ayarlarından Balık Havası bildirimlerini aç.</div>' : ""}`; return; }
  const g = hava ? (l => guvenlik(l.slice(simdiIdx(l), simdiIdx(l) + 12)))(saatler()) : null, d = new Date(Math.ceil((Date.now() + 4 * SAAT) / 18e5) * 18e5);
  E.innerHTML = `<h2>Balığa çıkıyorum</h2><p>Nerede olduğunu ve ne zaman döneceğini bir yakının bilsin.</p>${g && g[0] ? `<div class="uyari ${g[0]}"><i></i><div><b>${g[1]}</b>${g[2]}</div></div>` : ""}
  <div class="degerler" style="grid-template-columns:1fr;margin-top:8px"><div><span>Yer</span><b style="white-space:normal;text-align:right">${esc(yer.ad)}</b></div></div><button class="cip" style="margin-top:10px" data-s="harita">Yeri değiştir</button>
  <div class="ikili"><label>Dönüş saati<input id="cSaat" type="time" value="${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}"></label><label>Nasıl<select id="cNasil">${NASIL.map(a => `<option ${a === k.nasil ? "selected" : ""}>${a}</option>`).join("")}</select></label></div><p class="soluk" id="cGun" style="margin-top:6px"></p>
  <label>Yakınının telefonu<input id="cTel" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="05xx xxx xx xx" value="${esc(k.tel || "")}"></label>
  ${N && N.cikisBasla ? `<label class="isaret" style="margin-top:8px"><input type="checkbox" id="cSms" ${k.sms && N.smsVar() ? "checked" : ""}>Dönmezsem yakınıma SMS at</label><p class="soluk" style="margin-top:6px">Dönüşten 30 dakika sonra hâlâ "Döndüm" demediysen gider. Telefon kapalı ya da çekmiyorsa gitmez, bu yüzden şimdi de haber ver.</p>${N.smsVar() ? '<button class="cip" data-is="smsDene">Deneme SMS\'i gönder</button>' : ""}` : ""}
  <button class="dugme genis" style="margin-top:16px" data-is="cikisBasla">Başlat ve WhatsApp'tan haber ver</button><button class="dugme ikinci genis" style="margin-top:10px" data-is="cikisBaslaSms">Başlat ve SMS yaz</button><p class="soluk" style="margin-top:12px">Numara yalnızca bu telefonda durur. Numara yazmazsan paylaşma listesi açılır.</p>`; cGunYaz();
}
const donusSec = () => { const [s, m] = ($("#cSaat").value || "").split(":").map(Number); if (!Number.isFinite(s)) return null; const d = new Date(); d.setHours(s, m, 0, 0); if (d - Date.now() < 6e4) d.setDate(d.getDate() + 1); return +d; };
const cGunYaz = () => { const t = donusSec(), E = $("#cGun"); if (E) E.textContent = t ? "Dönüş: " + tarihSaat(t) + ", " + (t - Date.now() < SAAT ? Math.round((t - Date.now()) / 6e4) + " dakika" : sayi((t - Date.now()) / SAAT, 0) + " saat") + " sonra" : ""; };
function cikisKur(c) { yaz("cikis", c); if (N && N.cikisBasla) N.cikisBasla(c.donus, "+" + telTemiz(oku("yakin", {}).tel || ""), `Balık Havası otomatik mesajı: Balıktan {saat} gibi dönecektim, uygulamada "Döndüm" demedim. Yerim: ${c.ad} ${haritaLink(c)} Beni ara, ulaşamazsan 112'yi ara.`, !!c.sms); }
function cikisBasla(yol) {
  const t = donusSec(), tel = $("#cTel").value.trim(), sms = !!($("#cSms") && $("#cSms").checked); if (!t) return bildir("Dönüş saatini seç"); if (tel && !telTemiz(tel)) return bildir("Telefon numarası eksik görünüyor"); if (sms && !tel) return bildir("SMS için yakınının numarasını yaz");
  yaz("yakin", { tel, nasil: $("#cNasil").value, sms }); const c = { bas: Date.now(), donus: t, ad: yer.ad, lat: yer.lat, lon: yer.lon, nasil: $("#cNasil").value, sms }; cikisKur(c); cizCikis(); $("main").scrollTop = 0; gonder(cikisMetin(c), yol);
}
const konumAl = f => { if (!navigator.geolocation) return bildir("Konum bu telefonda yok"); bildir("Konum aranıyor"); navigator.geolocation.getCurrentPosition(p => f({ lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5) }, Math.round(p.coords.accuracy)), () => bildir("Konum alınamadı. İzni ve GPS'i kontrol et."), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); };
window.smsSonuc = ok => { const s = $("#cSms"); if (s) { yaz("yakin", { ...oku("yakin", {}), tel: $("#cTel").value.trim(), sms: ok }); const v = $("#cSaat").value; cizCikis(); $("#cSaat").value = v; cGunYaz(); } if (!ok) bildir("SMS izni verilmedi. WhatsApp'la haber vermen yeterli."); };

// ---- başlangıç: konuma en yakın noktalardan seçme
const SEHIR = [["İstanbul", 41.01, 28.97], ["Tekirdağ", 40.97, 27.51], ["Çanakkale", 40.15, 26.4], ["Balıkesir, Ayvalık", 39.31, 26.69], ["Bursa, Mudanya", 40.38, 28.88], ["Kocaeli", 40.76, 29.92], ["İzmir", 38.42, 27.13], ["Aydın, Kuşadası", 37.86, 27.25], ["Muğla, Bodrum", 37.03, 27.43], ["Muğla, Fethiye", 36.62, 29.11], ["Antalya", 36.88, 30.7], ["Mersin", 36.79, 34.63], ["Adana, Karataş", 36.57, 35.38], ["Hatay, İskenderun", 36.59, 36.17], ["Zonguldak", 41.45, 31.79], ["Sinop", 42.02, 35.15], ["Samsun", 41.29, 36.34], ["Ordu", 40.98, 37.88], ["Trabzon", 41.0, 39.73], ["Rize", 41.02, 40.52]];
function yakinNokta(k, kac) {   // adı olan, kıyıdan gidilebilen en yakın noktalar
  const gor = new Set(); return [...MERALAR.map(([ad, lat, lon]) => ({ ad, lat, lon, alt: "Bilinen mera" })), ...KIYILAR.filter(m => ["mendirek", "iskele", "burun", "kumsal"].includes(m.tip) && m.ad !== MERATUR[m.tip][0] && !/^(plaj|halk plajı|iskele|burun|kumsal|.{1,3})$/i.test(m.ad)).map(m => ({ ad: m.ad, lat: m.lat, lon: m.lon, alt: MERATUR[m.tip][0] }))]
    .map(m => ({ ...m, km: uzaklik(k, m) })).sort((a, b) => a.km - b.km).filter(m => !gor.has(m.ad) && gor.add(m.ad)).slice(0, kac);
}
const hizliYer = () => HIZLI.some(([, lat, lon]) => uzaklik(yer, { lat, lon }) < 45) ? HIZLI : yakinNokta(yer, 7).map(m => [m.ad, m.lat, m.lon]);
let basNokta = [];
function basAc() { $("#basla").hidden = false; $("#basKapat").hidden = !secili; $("#basIc").innerHTML = `<h1>Nerede balık tutacaksın?</h1><p>Konumunu bulalım, sana en yakın noktaları gösterelim. Konumun yalnızca hava, harita ve yer adı için kullanılır.</p><button class="dugme genis" data-is="basKonum">Konumumu bul</button><h2>Konum vermeden seç</h2><div class="sehirler">${SEHIR.map(([ad], i) => `<button class="cip" data-sehir="${i}">${ad}</button>`).join("")}</div>`; $("#basla").scrollTop = 0; }
function basListe(k, baslik, tam) {
  $("#bildirim").classList.remove("var");
  basNokta = yakinNokta(k, 8); if (tam && basNokta[0].km < 30) basNokta.push({ ad: "", alt: "Tam bulunduğum yer", lat: k.lat, lon: k.lon, km: 0 });
  $("#basIc").innerHTML = `<h1>${baslik}</h1><p>${basNokta[0].km > 40 ? "Yakınında deniz kıyısı yok. En yakın kıyılar bunlar." : "Birini seç. Sonra istediğin zaman değiştirebilirsin."}</p>${basNokta.map((m, i) => `<button class="oneriSatir" data-basla="${i}"><div><b>${esc(m.ad || m.alt)}</b><small>${m.ad ? esc(m.alt) + ", " + sayi(m.km, m.km < 10 ? 1 : 0) + " km" : "Havayı bulunduğun noktaya göre gösterir"}</small></div></button>`).join("")}<button class="dugme ikinci genis" style="margin-top:16px" data-is="basAc">Geri</button>`; $("#basla").scrollTop = 0;
}

// ---- gezinme ve olaylar
function ac(s) {
  sekme = s; document.querySelectorAll("nav button").forEach(b => { const bu = b.dataset.s === (s === "cikis" ? "hava" : s); b.classList.toggle("acik", bu); b.setAttribute("aria-current", bu ? "page" : "false"); });
  ["hava", "cikis", "harita", "balik", "rehber", "defter"].forEach(k => { $("#s-" + k).hidden = k !== s; }); $("main").scrollTop = 0;
  if (s === "harita") { haritaKur(); cizHaritaCip(); cizHaritaAlt(); } if (s === "balik") cizBalik(); if (s === "cikis") cizCikis(); if (s === "rehber") cizRehber(); if (s === "defter") cizDefter(); if (s === "hava") yukle(false);
}
// ---- öğretici tur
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
window.guncelVar = (ad, not) => { $("#guncelYazi").textContent = "Yeni sürüm " + ad + " hazır." + (not ? " " + not : ""); $("#guncel").hidden = false; };
window.bildir = bildir;
window.geri = () => { if (!$("#basla").hidden) { if (!secili) return false; $("#basla").hidden = true; return true; } if (turNo >= 0) { turGoster(turNo > 0 ? turNo - 1 : TUR.length); return true; } if (sekme !== "hava") { ac("hava"); return true; } return false; };   // Android geri tuşu
const ISLER = {
  basAc, basKapat: () => { $("#basla").hidden = true; }, basKonum: () => konumAl(k => basListe(k, "Sana en yakın noktalar", true)),
  kuytuGit: () => { kip = "kuytu"; ac("harita"); if (harita.getZoom() > 11) harita.setZoom(11); },
  cikisBasla: () => cikisBasla("wa"), cikisBaslaSms: () => cikisBasla("sms"),
  dondum: () => { yaz("cikis", null); if (N && N.cikisBitir) N.cikisBitir(); ac("hava"); bildir("Hoş geldin. Yakınına da haber ver."); gonder("Döndüm, iyiyim."); },
  cikisUzat: () => { const c = cikisAl(); if (!c) return ac("hava"); c.donus = Math.max(c.donus, Date.now()) + SAAT; cikisKur(c); cizCikis(); gonder("Biraz daha kalıyorum. Yeni dönüş: " + tarihSaat(c.donus) + ". " + yerelSaat(c.donus + SAAT / 2) + " olduğunda haber vermediysem beni ara."); },
  konumGonder: () => konumAl((k, m) => gonder("Şu an buradayım (" + m + " m hassasiyet): " + haritaLink(k))),
  acilKonum: () => konumAl((k, m) => { $("#acilYer").innerHTML = `${sayi(k.lat, 4)} kuzey, ${sayi(k.lon, 4)} doğu<br><span style="font-size:15px">${m} m hassasiyet</span>`; }),
  smsDene: () => { const n = telTemiz($("#cTel").value); n ? N.smsDene("+" + n, "Deneme: Balık Havası SMS'i çalışıyor.") : bildir("Yakınının numarasını yaz"); },
  turBasla: () => turGoster(0), turGeri: () => turGoster(turNo - 1), turIleri: () => turGoster(turNo + 1), turKapat: () => turGoster(TUR.length),
  saatGit: () => $("#saatler").scrollIntoView({ block: "start" }), yemGit: () => { ac("rehber"); const y = $("#yemler"); y.open = true; y.scrollIntoView({ block: "start" }); },
  yenile: () => yukle(true), guncelle: () => { N.guncelle(); bildir("Güncelleme kuruluyor"); }, guncelBak: () => { bildir("Denetleniyor"); N.guncelBak(true); }, kayitAra, bolgeTur, cantaSil: () => { yaz("canta", {}); cizRehber(); },
  yerEkle: () => { const ad = $("#yerIsim").value.trim(); if (!ad) return bildir("Bir isim yaz"); const l = yerListe().filter(y => y.lat !== yer.lat || y.lon !== yer.lon); l.unshift({ ad, lat: yer.lat, lon: yer.lon }); yer = { ...yer, ad }; yaz("yer", yer); if (N) N.yerKaydet(yer.lat, yer.lon, yer.ad); $("#yerAd").textContent = ad; bildir(yaz("yerler", l) ? "Kaydedildi" : "Kaydedilemedi"); cizHaritaAlt(); },
  avKaydet: () => { const l = defter(), r = { at: Date.now(), tur: $("#dTur").value, adet: Math.max(1, parseInt($("#dAdet").value) || 1), boy: parseFloat($("#dBoy").value) || null, yem: $("#dYem").value.trim(), not: $("#dNot").value.trim(), yer: yer.ad, hava: anlik() }; l.unshift(r); if (!yaz("defter", l)) return bildir("Kaydedilemedi"); cizDefter(); bildir("Av kaydedildi"); },
  yedekVer: () => paylas(JSON.stringify({ uygulama: "balik-havasi", defter: defter(), yerler: yerListe() })),
  yedekAc: () => { $("#yedekAl").innerHTML = '<label>Yedek metnini yapıştır<textarea id="yedekMetin"></textarea></label><button class="dugme" style="margin-top:12px" data-is="yedekYukle">Yükle</button>'; }, yedekYukle,
};
document.addEventListener("click", e => {
  const b = e.target.closest("button,a"); if (!b) return; const d = b.dataset;
  if (d.s) ac(d.s); else if (d.is) ISLER[d.is](); else if (d.kip) { kip = d.kip; cizHaritaCip(); cizHaritaAlt(); } else if (d.sehir) { const [ad, lat, lon] = SEHIR[+d.sehir]; basListe({ lat, lon }, ad + " kıyıları"); } else if (d.basla) { const m = basNokta[+d.basla]; $("#basla").hidden = true; if (harita) harita.setView([m.lat, m.lon], 12); sec(m.lat, m.lon, m.ad || undefined); ac(oku("turTamam", 0) ? sekme : "hava"); } else if (d.kzaman) { kZaman = +d.kzaman; cizHaritaAlt(); } else if (d.hay) { hAy = +d.hay; cizHaritaAlt(); }
  else if (d.git) { const r = ROTALAR[+d.git]; harita.fitBounds(L.latLngBounds(r.yol ? r.yol.flat() : r.nokta.map(n => [n[1], n[2]])), { padding: [24, 24] }); $("main").scrollTo({ top: 0, behavior: "smooth" }); }
  else if (d.meragit) { const m = meralar[+d.meragit]; harita.setView([m.lat, m.lon], 13); katRota.eachLayer(k => { if (k.getLatLng && k.getPopup() && k.getLatLng().lat === m.lat && k.getLatLng().lng === m.lon) k.openPopup(); }); $("main").scrollTo({ top: 0, behavior: "smooth" }); }
  else if (d.mera) { const m = meralar[+d.mera]; harita.closePopup(); sec(m.lat, m.lon, m.ad); bildir(m.ad + " seçildi"); }
  else if (d.oneriyer) { const [a, o] = d.oneriyer.split(",").map(Number); turSec = ""; kip = "mera"; ac("harita"); const k = meralar.findIndex(m => m.lat === a && m.lon === o); harita.setView([a, o], 14); katRota.eachLayer(x => { if (k >= 0 && x.getLatLng && x.getPopup() && x.getLatLng().lat === a && x.getLatLng().lng === o) x.openPopup(); }); }
  else if (d.hizli) { const [ad, a, o] = cizHaritaCip.h[+d.hizli]; harita.setView([a, o], 13); sec(a, o, ad); bildir(ad + " seçildi"); }
  else if (d.ara) { const k = yerAra.l[+d.ara]; $("#araSonuc").innerHTML = ""; $("#araMetin").value = ""; harita.setView([k.latitude, k.longitude], 11); sec(k.latitude, k.longitude, k.name); }
  else if (d.yer) { const y = yerListe()[+d.yer]; harita.setView([y.lat, y.lon], 11); sec(y.lat, y.lon, y.ad); bildir(y.ad + " seçildi"); }
  else if (d.yersil) { const l = yerListe(), y = l[+d.yersil]; if (b.dataset.emin) { l.splice(+d.yersil, 1); yaz("yerler", l); cizHaritaAlt(); } else { b.dataset.emin = 1; b.textContent = "Emin misin?"; } }
  else if (d.avsil) { if (b.dataset.emin) { yaz("defter", defter().filter(r => r.at !== +d.avsil)); cizDefter(); } else { b.dataset.emin = 1; b.textContent = "Emin misin?"; } }
  else if (d.deniz) { bDeniz = d.deniz; cizBalik(); } else if (d.suz) { bSuz = d.suz; cizBalik(); }
  else if (d.ac) { bAcik = bAcik === d.ac ? "" : d.ac; const y = $("main").scrollTop; cizBalik(); $("main").scrollTop = y; }
  else if (d.kayit) { turSec = d.kayit; kip = "kayit"; ac("harita"); kayitAra(); }
  else if (d.tur) { bAra = d.tur; bAcik = d.tur; ac("balik"); }
});
document.addEventListener("input", e => { if (e.target.id === "balikAra") { bAra = e.target.value; const p = e.target.selectionStart; cizBalik(); const n = $("#balikAra"); n.focus(); n.setSelectionRange(p, p); } if (e.target.id === "dBoy") boyBak(); if (e.target.id === "kBoy") { kBoy = e.target.value; kararYaz(); } if (e.target.id === "cSaat") cGunYaz(); });
document.addEventListener("change", e => { const t = e.target; if (t.dataset.canta) { const c = oku("canta", {}); c[t.dataset.canta] = t.checked; yaz("canta", c); t.closest("details").querySelector("summary").textContent = `Çanta kontrolü (${CANTA.filter(k => c[k]).length} / ${CANTA.length})`; } if (t.id === "dTur") boyBak(); if (t.id === "kTur") { kTur = t.value; kararYaz(); } if (t.id === "cSms" && t.checked && !N.smsVar()) { t.checked = false; N.smsIzin(); } if (t.id === "turSec") { turSec = t.value; cizHaritaAlt(); if (kip === "kayit" && turSec) kayitAra(); } });
$("#yardim").onclick = () => turGoster(Math.max(0, TUR.findIndex(t => t[0] === sekme)));
addEventListener("resize", () => { if (turNo >= 0) turGoster(turNo); });
$("#yer").onclick = () => ac("harita"); $("#yenile").onclick = () => yukle(true); $("#araGit").onclick = yerAra; $("#araMetin").onkeydown = e => { if (e.key === "Enter") yerAra(); };
$("#paylas").onclick = () => { const m = havaMetni(); m ? paylas(m) : bildir("Önce hava yüklensin"); };
$("#derinlik").onclick = () => { derinAcik = !derinAcik; derinlikKat(); };
$("#konumum").onclick = () => { if (!navigator.geolocation) return bildir("Konum bu telefonda yok"); bildir("Konum aranıyor"); navigator.geolocation.getCurrentPosition(p => { harita.setView([p.coords.latitude, p.coords.longitude], 12); sec(p.coords.latitude, p.coords.longitude); }, () => bildir("Konum alınamadı. İzni ve GPS'i kontrol et."), { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 }); };
document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (sekme === "hava") yukle(false); if (sekme === "cikis" && oku("cikis", null)) cizCikis(); });
if (secili) { if (N) N.yerKaydet(yer.lat, yer.lon, yer.ad); } else basAc();
ac("hava");
if (N && N.guncelBak) N.guncelBak(false);
$("#apk").hidden = !!N || !/Android/i.test(navigator.userAgent) || oku("apkKapali", false);
$("#apkKapat").onclick = () => { yaz("apkKapali", true); $("#apk").hidden = true; };
$("#apkIndir").onclick = () => bildir("İnince dosyaya dokun, sorulursa kuruluma izin ver");
if (!oku("turTamam", 0)) { let d = 0; const z = setInterval(() => { if ($("#basla").hidden && ($("#oneri") || ++d > 20)) { clearInterval(z); if (turNo < 0 && sekme === "hava") turGoster(0); } }, 400); }
if (!N && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
