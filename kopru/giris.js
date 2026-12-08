// Yerel iPhone özelliklerini oyuna açar (window.DGNative). Derleme: npm run kopru → www/js/kopru.js
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { Haptics } from "@capacitor/haptics";
import { NativePurchases } from "@capgo/native-purchases";
window.DGNative = { yerel: Capacitor.isNativePlatform(), Preferences, Haptics, NativePurchases };
