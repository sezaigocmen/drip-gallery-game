# Drip Gallery · iOS 1.0

Capacitor 9 projesi. Oyun `www/` içinde, Xcode projesi `ios/` içinde. Bundle ID: `com.sezaigocmen.dripgallery`

## Gerekenler
Mac, Xcode 26 veya üstü (App Store daha eskisini kabul etmiyor), Node.js 24 veya üstü, test için bir iPhone.

## Açma
```
npm install
npm run ios:guncelle
npm run ios:ac
```
Xcode'da App hedefi > Signing & Capabilities > Team: Sezai Göçmen (UKVL4FJ9BZ), "Automatically manage signing" açık.

## İmzalama (önemli)
Apple Developer hesabı **bireysel**. Bu yüzden App Store Connect'e davet edilen kullanıcılar Xcode'da bu takımı göremez ve uygulamayı imzalayamaz. Yol: Sezai, Xcode > Settings > Accounts bölümünde kendi Apple hesabıyla kendisi oturum açar (şifreyi ve doğrulama kodunu kendisi girer). Yükleme bitince oturum kapatılır.

## Yükleme
1. Cihaz olarak "Any iOS Device (arm64)" seç, Product > Archive.
2. Organizer > Distribute App > App Store Connect > Upload.
3. Yeniden yüklerken Build numarasını artır (1, 2, 3...), Version 1.0 kalsın.
4. App Store Connect'te "Add for Review"a basma, başvuruyu Sezai yapacak.

`npm install` atlanırsa Xcode paketleri bulamaz. Xcode projesi bir Mac'te henüz derlenmedi, ilk derlemede kontrol et.

## Satın alma
App Store Connect'te 4 ürün, hepsi **Consumable**. Kodlar `www/js/ayar.js` ile birebir aynı olmalı:

| Ürün | Product ID | Fiyat |
|---|---|---|
| 400 coin | com.sezaigocmen.dripgallery.coin400 | ₺34,99 |
| 1.000 coin | com.sezaigocmen.dripgallery.coin1000 | ₺74,99 |
| 2.400 coin | com.sezaigocmen.dripgallery.coin2400 | ₺149,99 |
| Başlangıç paketi (500 coin + 9 booster) | com.sezaigocmen.dripgallery.starter | ₺39,99 |

- Kod: `www/js/satin-alma.js` (StoreKit 2, @capgo/native-purchases). Fiyat yazısı App Store'dan gelir.
- Coin kayda yazılmadan işlem kapatılmaz (`autoFinishTransactions: false`). Bu ayarı değiştirme.
- Mağaza Seviye 5'te açılır (`MAGAZA_SEVIYE`). Test için geçici olarak 1 yapılabilir.

## Gerçek iPhone'da test
- [ ] Seviye geç, uygulamayı tamamen kapat, aç: kaldığı yerden devam ediyor mu?
- [ ] Uçak modunda açılıyor mu, yazı tipleri ve sesler var mı?
- [ ] (Paid Apps sözleşmesi aktif olduktan sonra) Sandbox hesabıyla 4 ürünü de satın al, coin geliyor mu?
- [ ] Ödemeden hemen sonra uygulamayı kapat, aç: coin geldi mi, bir kez mi geldi?
- [ ] Ödeme ekranında vazgeç: coin eklenmiyor mu?
- [ ] Titreşim, müzik, arka plana geçince sesin durması
- [ ] Ayarlar > Gizlilik > Gizlilik politikası Safari'de açılıyor mu?

## 1.1
Ödüllü reklam: önce `akis.js` içindeki `watchAd` ve `offerAd` fonksiyonlarına reklam SDK'sı bağlanır, sonra `ayar.js` içinde `REKLAM = true`.

Müzikler Pixabay Content License altında, dosyaları herkese açık depoya koyma. Yazı tipleri SIL OFL 1.1, efektler CC0.
