// Uzun iPhone ekranlarında oyunun üstünde ve altında kalan şeritler, o an görünen ekranın kenar rengini alır.
const SALON = { "Atölyem": "#E2ECD0", "Kafe Duvarı": "#CFEBE3", "İlk Sergim": "#2F5D4E", "Meydan Sergisi": "#FF906B", "Müze": "#7A1E2C" }, NAV = "#7C4622";
function renkler(el) {
  const g = el.querySelector(".gal"), var_ = s => !!el.querySelector(s);
  if (!g) return ["#F6E2BE", "#A86B39"];
  if (var_(".s05cur")) return ["#8E1626", "#201207"];
  if (var_(".s04card:not(.s22rw)")) return ["#201308", "#1F1208"];
  if (var_(".s06go")) return ["#5B3C32", "#2A1A0C"];
  if (g.matches(".pick")) { const ad = Object.keys(SALON).find(a => (g.getAttribute("aria-label") || "").includes(a)); if (ad) return [soluk(SALON[ad]), "#2A1A0C"]; }
  if (g.matches(".pick,.zoom") || var_(".s04conf,.s04skip")) return ["#2F1D0E", "#2A1A0C"];
  if (var_(".gal.book")) return ["#FBEFD8", NAV];
  const ad = Object.keys(SALON).find(a => (g.getAttribute("aria-label") || "").includes(a));
  return [SALON[ad] || "#F6E2BE", NAV];
}
/* .gal.pick duvarının filtresi: brightness(.5) saturate(.75) */
const soluk = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) * .5), l = .213 * c[0] + .715 * c[1] + .072 * c[2];
  return "#" + c.map(x => Math.round(l + (x - l) * .75).toString(16).padStart(2, "0")).join(""); };
const karart = (h, a) => "#" + [25, 14, 6].map((k, i) => Math.round(parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) * (1 - a) + k * a).toString(16).padStart(2, "0")).join("");
export function bantBaslat(el, sahne) {
  let bekliyor = false;
  const uygula = () => { bekliyor = false; let [u, a] = renkler(el);
    if (!el.querySelector(".s04card:not(.s22rw)")) for (const s of el.querySelectorAll(".scrim")) { const k = s.classList.contains("soft") ? .38 : .62; u = karart(u, k); a = karart(a, k); }
    sahne.style.background = `linear-gradient(${u} 0 50%,${a} 50%)`; };
  new MutationObserver(() => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(uygula); } }).observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  uygula();
}
