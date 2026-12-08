// App Store sürümünün ayarları. Değişecek her şey burada.
export const SURUM_YAZI = "Sürüm 1.0";
/* Ödüllü reklam butonları (×2 coin, +5 hamle). 1.1'de gerçek reklam SDK'sı bağlandıktan sonra true yapılacak:
   akis.js içindeki watchAd ve offerAd şu an reklam göstermez, önce oraya SDK çağrısı eklenmeli. */
export const REKLAM = false;
/* Mağazanın açıldığı seviye */
export const MAGAZA_SEVIYE = 5, MAGAZA_ACILIS = "Mağaza Seviye 5’te açılır";
export const GIZLILIK_URL = "https://www.sezaigocmen.com/drip-gallery-privacy";
/* App Store Connect'teki ürün kodları (hepsi Consumable). Birebir aynı olmalı. */
export const URUN = {
  s: "com.sezaigocmen.dripgallery.coin400",
  m: "com.sezaigocmen.dripgallery.coin1000",
  l: "com.sezaigocmen.dripgallery.coin2400",
  st: "com.sezaigocmen.dripgallery.starter",
};
