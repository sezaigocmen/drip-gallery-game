// Kalıcı kayıt. iPhone'da uygulama hafızasına (Preferences / UserDefaults) yazar; tarayıcıda localStorage kullanır.
// iPhone yer açmak için localStorage'ı silebildiğinden asıl kayıt orada tutulmaz.
const ANAHTARLAR = ["dg-kayit", "dg-ayar"], bellek = {};
const yerel = () => window.DGNative?.yerel ? window.DGNative.Preferences : null;
let sira = Promise.resolve();

export async function depoHazirla() {
  const P = yerel();
  for (const k of ANAHTARLAR) bellek[k] = P ? (await P.get({ key: k })).value ?? null : yedekOku(k);
}
function yedekOku(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
export const depoOku = k => bellek[k] ?? null;
export function depoYaz(k, v) {
  bellek[k] = v; const P = yerel();
  if (!P) { try { localStorage.setItem(k, v); } catch (e) {} return; }
  sira = sira.catch(() => {}).then(() => P.set({ key: k, value: v })); sira.catch(() => {});
}
/* Bekleyen yazmalar bitene kadar bekler; son yazma başarısızsa hata verir (satın alma o zaman tamamlanmış sayılmaz) */
export const depoBekle = () => sira;
