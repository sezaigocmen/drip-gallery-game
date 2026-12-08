// App Store satın alma (StoreKit 2, @capgo/native-purchases).
// Sıra önemli: ödeme → coin oyuncuya yazılır → kayıt diske iner → işlem Apple'da kapatılır.
// Arada uygulama kapanırsa işlem açık kalır ve sonraki açılışta tamamlanır. İşlem numarası kayıtta tutulur, aynı ödeme iki kez verilmez.
import { URUN } from "./ayar.js";
const P = () => window.DG_SAHTE_MAGAZA || (window.DGNative?.yerel ? window.DGNative.NativePurchases : null); /* sahte mağaza yalnızca test/akis-test.mjs içindir */
const KOD = Object.fromEntries(Object.entries(URUN).map(([k, id]) => [id, k]));
const fiyatlar = {};
let ver = null, yukleniyor = null;

export const fiyat = k => fiyatlar[k] || null;
export function fiyatlariYukle() {
  if (!P() || Object.keys(fiyatlar).length === Object.keys(URUN).length) return Promise.resolve(false);
  return yukleniyor || (yukleniyor = P().getProducts({ productIdentifiers: Object.values(URUN), productType: "inapp" })
    .then(r => { const once = Object.keys(fiyatlar).length; for (const u of r.products) if (KOD[u.identifier]) fiyatlar[KOD[u.identifier]] = u.priceString; return Object.keys(fiyatlar).length > once; })
    .catch(() => false).finally(() => { yukleniyor = null; }));
}
/* teslim(k, islemNo): coin'i yazar ve kaydeder. Yeni teslimse true, daha önce verilmişse false döner. */
const islenen = new Map();
function tamamla(tx) {
  const no = String(tx.transactionId);
  if (!islenen.has(no)) islenen.set(no, (async () => {
    const k = KOD[tx.productIdentifier]; if (!k) return null;
    const yeni = tx.revocationDate || tx.verificationError ? false : await ver(k, no);
    await P().finishTransaction({ transactionId: no });
    return yeni ? k : null;
  })().catch(e => { islenen.delete(no); throw e; }));
  return islenen.get(no);
}
/* Açılışta bir kez: fiyatlar, yarım kalan işlemler ve sonradan onaylananlar (Satın Almayı Sor) */
export async function magazaBaslat(teslim, sonradan) {
  ver = teslim; if (!P()) return;
  const gec = tx => tamamla(tx).then(k => { if (k && !suren) sonradan(k); }).catch(() => {});
  try { await P().addListener("transactionUpdated", gec); } catch (e) {}
  fiyatlariYukle();
  try { const r = await P().getUnfinishedTransactions(); for (const tx of r.transactions) await gec(tx); } catch (e) {}
}
let suren = false;
/* Sonuç: "tamam" | "vazgecti" | "bekliyor" | "hata" */
export async function satinAl(k) {
  if (!P()) return "hata";
  suren = true;
  try {
    const tx = await P().purchaseProduct({ productIdentifier: URUN[k], productType: "inapp", quantity: 1, autoAcknowledgePurchases: false });
    try { await tamamla(tx); } catch (e) { /* ödeme alındı, coin yazıldı; Apple'daki kapanış sonraki açılışta tekrar denenir */ }
    return "tamam";
  } catch (e) {
    const m = String(e?.message || e);
    return /cancel/i.test(m) ? "vazgecti" : /pending/i.test(m) ? "bekliyor" : "hata";
  } finally { suren = false; }
}
