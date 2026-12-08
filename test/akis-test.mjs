// Akış testi (başsız Chrome). Oyunu gerçek dokunuşlarla oynar, her adımı ✓/✗ yazar, ekran görüntülerini test/cikti/ klasörüne koyar.
// Kullanım (oyun klasöründen): node test/akis-test.mjs
// Kapsam: açılış, FTUE Seviye 1–2, yeni renk kartı, Seviye 12 kural kartı, kazanma → Sergi, kaybetme (S13 → S14 → S10),
//         Sergi + Defterler, Mağaza satın alma, C paleti + rozet kuralı, JS hatası yok.
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../araclar/sunucu.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
/* Herkese açık depoda müzik dosyaları yok (Pixabay lisansı): o zaman müzik kontrolleri atlanır. */
const MUZIK_YOK = !existsSync(join(ROOT, "www", "ses", "muzik-oyun.aac"));
const OUT = join(ROOT, "test", "cikti"); mkdirSync(OUT, { recursive: true });
const PORT = 5199, DBG = 9343;
const CHROME = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find(p => p && existsSync(p));
if (!CHROME) { console.error("Chrome bulunamadı"); process.exit(2); }

const server = await startServer(PORT);
const chrome = spawn(CHROME, ["--headless=new", ...(process.platform === "linux" ? ["--no-sandbox"] : []), `--remote-debugging-port=${DBG}`, `--user-data-dir=${join(process.env.TEMP || "/tmp", "drip-akistest-profile")}`,
  "--hide-scrollbars", "--force-color-profile=srgb", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsUrl; for (let i = 0; i < 60 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json()).find(x => x.type === "page")?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(200); }
const ws = new WebSocket(wsUrl); await new Promise(r => ws.addEventListener("open", r, { once: true }));
let id = 0; const pend = new Map(), errs = [];
ws.addEventListener("message", e => { const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  else if (m.method === "Runtime.exceptionThrown") errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push(m.params.args.map(a => a.value ?? a.description).join(" "));
  else if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/fonts\.g/.test(m.params.entry.url || "") && !(MUZIK_YOK && /\/ses\/muzik-/.test(m.params.entry.url || ""))) errs.push(m.params.entry.text + " " + (m.params.entry.url || "")); });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async x => { const r = await send("Runtime.evaluate", { expression: `(async()=>{${H}${x}})()`, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };

/* Sayfa içi yardımcılar: L = oyun durumu, C(seçici) = dokun, T(i) = i. tüpe dokun, U(koşul) = koşul gerçekleşene kadar bekle */
const H = `const L=DG.live, W=ms=>new Promise(r=>setTimeout(r,ms));
const U=async(f,ms=6000)=>{const t=Date.now(); while(Date.now()-t<ms){ try{ if(f()) return true; }catch(e){} await W(60);} return false;};
const C=async(sel)=>{ if(!await U(()=>L.el.querySelector(sel),3000)) throw new Error("bulunamadı: "+sel); L.el.querySelector(sel).click(); await W(150); };
const T=async i=>{ await U(()=>!DG.busy,4000); await C('[data-t="'+i+'"]'); };
`;
const results = []; let fails = 0;
const ok = async (name, fn) => { let r, info = ""; try { r = await fn(); } catch (e) { r = false; info = e.message.split("\n")[0]; }
  if (!r) fails++; results.push(`${r ? "✓" : "✗"} ${name}${info ? " · " + info : ""}`); console.log(results.at(-1)); };
const shot = async name => { const p = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(OUT, `${name}.png`), Buffer.from(p.data, "base64")); };

await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 693, deviceScaleFactor: 2, mobile: true });
/* Sahte App Store ve sahte iPhone hafızası (sayfa yenilense de sürer, gerçek uygulamadaki gibi) */
await send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{
  const oku=k=>JSON.parse(sessionStorage.getItem(k)||"{}"), yaz=(k,v)=>sessionStorage.setItem(k,JSON.stringify(v));
  const F={coin400:"₺34,99",coin1000:"₺74,99",coin2400:"₺149,99",starter:"₺39,99"}, on="com.sezaigocmen.dripgallery.";
  window.TITRE=[]; const nt={ yerel:!!sessionStorage.getItem("yerel"),
    Preferences:{ get:async({key})=>({value:oku("hafiza")[key]??null}), set:async({key,value})=>{const h=oku("hafiza"); h[key]=value; yaz("hafiza",h);} },
    Haptics:{ notification:async o=>{TITRE.push(o.type)}, impact:async o=>{TITRE.push(o.style)} } };
  Object.defineProperty(window,"DGNative",{get:()=>nt,set(){}});
  window.SM={mod:"tamam",biten:[],no:Date.now()};
  const acik=()=>oku("acik").l||[];
  window.DG_SAHTE_MAGAZA=nt.NativePurchases={ addListener:async()=>{}, getProducts:async({productIdentifiers})=>({products:productIdentifiers.map(i=>({identifier:i,priceString:F[i.replace(on,"")]}))}),
    getUnfinishedTransactions:async()=>({transactions:acik()}),
    purchaseProduct:async({productIdentifier})=>{ await new Promise(r=>setTimeout(r,200)); if(SM.mod==="vazgec") throw new Error("User cancelled"); if(SM.mod==="hata") throw new Error("Network"); if(SM.mod==="bekle") throw new Error("Transaction pending");
      const tx={transactionId:String(SM.no++),productIdentifier}; yaz("acik",{l:[...acik(),tx]}); return tx; },
    finishTransaction:async({transactionId})=>{ if(SM.mod==="kapanmaz") throw new Error("x"); SM.biten.push(transactionId); yaz("acik",{l:acik().filter(t=>t.transactionId!==transactionId)}); } };
})()` });
await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/` });
for (let i = 0; i < 50; i++) { if (await send("Runtime.evaluate", { expression: "!!window.DG", returnByValue: true }).then(r => r.result.value)) break; await sleep(100); }
/* A10: önceki çalıştırmanın kaydı silinir, oyun sıfırdan açılır */
await send("Runtime.evaluate", { expression: "localStorage.removeItem('dg-kayit')" }); await send("Page.reload"); await sleep(300);
for (let i = 0; i < 50; i++) { if (await send("Runtime.evaluate", { expression: "!!window.DG", returnByValue: true }).then(r => r.result.value)) break; await sleep(100); }
await sleep(400);

// 0) Açılış ekranı (A7.4)
await ok("Açılış ekranı: logo + damlalar görünür, ~2 sn içinde kendiliğinden kalkar", () => ev(`const a=document.querySelector(".acilis"); if(!a) return false;
  const d=await U(()=>a.querySelectorAll(".drip").length===16,3000); return d && await U(()=>!a.isConnected,5000);`));

// 1) Açılış
await ok("Açılış: Seviye 1, 3 tüp, eğitim balonu", () => ev(`return L.s.lv===1 && L.el.querySelectorAll('[data-t]').length===3 && !!L.el.querySelector('.coach');`));
await shot("01-acilis");

// 2) FTUE Seviye 1: elin gösterdiğini yap
await ok("Sv 1: yanlış tüpe dokunmak cezasız (adım ilerlemez)", () => ev(`await T(2); return L.step===0 && L.ui.sel==null;`));
await ok("Sv 1: tüp 1'i seç, tüp 2'ye dök → tablo boyanır", () => ev(`await T(0); await T(1); return await U(()=>L.s.painted.meyve);`));
await ok("Sv 1: kazanma töreni → Devam → Seviye 2", () => ev(`await U(()=>L.win&&L.win.ready,9000); await C('[data-act=wnext]'); return await U(()=>L.s.lv===2&&!L.win);`));
await shot("02-sv2-baslangic");

// 3) FTUE Seviye 2: ilk karışım → Yeni renk kartı → serbest bölüm
await ok("Sv 2: kırmızıyı sarıya dök → turuncu, Yeni renk kartı", () => ev(`await T(1); await T(0); return await U(()=>L.newc&&L.newc.k==="color"&&L.newc.c==="O");`));
await shot("03-yeni-renk-karti");
await ok("Sv 2: Harika! → kart kapanır, 'Şimdi sen dene'", () => ev(`await U(()=>L.newc&&L.newc.ready,3000); await C('[data-act=newok]'); return await U(()=>!L.newc&&L.mode!=="popup");`));
await ok("Sv 2: kendin çöz (2 hamle) → kazan → Seviye 3 (hamle sayacı gizli)", () => ev(`await U(()=>!DG.busy,4000); await W(300);
  await T(1); await T(2); await U(()=>!DG.busy,4000); await T(2); await T(0);
  await U(()=>L.win&&L.win.ready,9000); await C('[data-act=wnext]'); return await U(()=>L.s.lv===3&&!L.win) && !L.el.querySelector('.movebox');`));
await shot("04-sv3");
await ok("Sv 3: ilk yeşil ya da mor karışım → Yeni renk kartı", () => ev(`for(const [a,b] of DG.LEVELS[3].solPath){ await T(a); await T(b); await U(()=>!DG.busy,4000); if(L.newc) break; }
  return await U(()=>L.newc&&L.newc.k==="color"&&["G","P"].includes(L.newc.c));`));
await shot("04b-sv3-yeni-renk");
await ok("Sv 11: Bant kuralı kartı → Anladım → tahta, 10 hamle", () => ev(`L.newc=null; DG.startLevel(11); if(!await U(()=>L.newc&&L.newc.k==="rule")) throw new Error("kart yok");
  await U(()=>L.newc&&L.newc.ready,3000); await C('[data-act=newok]'); return await U(()=>!L.newc&&L.s.moves===10);`));
await shot("05-sv11-tahta");

// 4) Kazanma → Sergi
await ok("Kazanma: son kırmızıyı dök → Sv 11 töreni → Devam → Sergi", () => ev(`
  DG.load({...DG.clone(DG.makeState(11)),tubes:[["R","R","R"],["R"],[],[],[],[]],painted:{gok:true,gol:true,gunes:true},moves:4,seenOrange:true}); await W(200);
  await T(1); await T(0); if(!await U(()=>L.win&&L.win.ready,9000)) throw new Error("tören bitmedi");
  const coin=!!L.el.querySelector('[data-act=wnext]'); await C('[data-act=wnext]'); return coin && await U(()=>!!L.gal&&!!L.el.querySelector('.gal'),5000);`));
await shot("06-sergi");

// 5) Kaybetme: S13 teklif → Vazgeç → S14 → Tekrar dene (Sv 11: Hazır Kutu henüz yok → doğrudan tahta) · Zor seviye 20: S10 → Oyna
await ok("Kaybetme: son hamle → S13 devam teklifi", () => ev(`
  DG.load({...DG.clone(DG.makeState(11)),tubes:[["R","R"],["B","R"],["R"],[],[],[]],painted:{gok:true,gol:true,gunes:true},moves:1,coins:360,stars:11,seenOrange:true}); await W(200);
  await T(1); await T(3); return await U(()=>L.offer&&L.offer.ready,6000) && !!L.el.querySelector('[data-act=ogive]');`));
await shot("07-s13-teklif");
await ok("S13 Vazgeç → S14 Kaybedildi", () => ev(`await C('[data-act=ogive]'); return await U(()=>L.lose&&L.lose.ready,6000) && !!L.el.querySelector('[data-act=lretry]');`));
await shot("08-s14-kaybedildi");
await ok("S14 Tekrar dene → Sv 11 tahtası baştan, 10 hamle", () => ev(`await C('[data-act=lretry]'); return await U(()=>!L.pre&&!L.lose&&L.mode==="idle"&&L.s.lv===11&&L.s.moves===10);`));
await ok("Zor seviye 20 → S10 seviye öncesi → Oyna → tahta", () => ev(`DG.startLevel(20,{keep:1}); if(!await U(()=>L.pre&&L.el.querySelector('[data-act=preplay]'))) throw new Error("S10 yok");
  await C('[data-act=preplay]'); return await U(()=>!L.pre&&L.mode==="idle"&&L.s.lv===20&&L.s.moves===DG.LEVELS[20].start.moves);`));

// 6) Sergi + Defterler
await ok("Sergi → Defterler → Renk defteri (palet + şerit)", () => ev(`L.st=null; L.shop=null; L.G=null; DG.ensureLevel(18); DG.load(DG.carry(18)); DG.goGallery(); await U(()=>L.el.querySelector('.gal'));
  L.bkLast=null; await C('.nav [data-act=gbook]'); /* defter son sekmede ya da yenilik varsa Renk'te açılır; ikisi de doğru */
  const eskiz=await U(()=>L.el.querySelector('[data-act=bkrenk], [data-act=bkeskiz]'));
  if(L.el.querySelector('[data-act=bkrenk]')) await C('[data-act=bkrenk]'); await W(300);
  const r={eskiz, tonlar:/Tonlar/.test(L.el.textContent), palet:!!L.el.querySelector('.rkpal, .rkstrip')};
  if(!(r.eskiz&&r.tonlar&&r.palet)) throw new Error(JSON.stringify(r)); return true;`));
await shot("09-renk-defteri");

// 7) Mağaza
const MGZ = `L.st=null; L.shop=null; L.G=null; DG.ensureLevel(13); DG.load({...DG.carry(13),coins:310}); DG.goGallery(); await U(()=>L.el.querySelector('.gal'));
  await C('.nav [data-act=gshop]'); if(!await U(()=>L.shop&&L.shop.v==="full")) throw new Error("mağaza açılmadı");`;
await ok("Mağaza: fiyatlar App Store'dan, DEMO ve Reklamsız yok", () => ev(`${MGZ} const t=L.el.textContent; return await U(()=>/₺74,99/.test(L.el.textContent)) && !/DEMO|Reklam|Fuar/i.test(t);`));
await shot("10-magaza");
await ok("Mağaza: 1.000 coin al → kayıt diske iner, Apple işlemi kapanır, Topla → 1.310", () => ev(`SM.mod="tamam"; await C('.mglayer .sp-card [data-k=m]'); await U(()=>L.el.querySelector('.s22rw [data-act=mgtopla]'),3000);
  const k=JSON.parse(localStorage.getItem("dg-kayit")); if(k.coins!==1310||SM.biten.length!==1) throw new Error(k.coins+" / "+SM.biten.length);
  await C('.s22rw [data-act=mgtopla]'); return L.s.coins===1310;`));
await ok("Mağaza: vazgeçince ve onay beklerken coin eklenmez", () => ev(`for(const m of ["vazgec","bekle"]){ SM.mod=m; await C('.mglayer .sp-card [data-k=s]'); if(!await U(()=>!L.shop.pay,3000)) throw new Error(m);} return L.s.coins===1310&&!L.shop.rw;`));
await ok("Mağaza: hata kartı → Tekrar dene → satın alınır", () => ev(`SM.mod="hata"; await C('.mglayer .sp-card [data-k=s]'); if(!await U(()=>L.el.querySelector('.s22err'),3000)) throw new Error("kart yok"); SM.mod="tamam"; await C('.s22err [data-act=mgok]');
  await C('.s22rw [data-act=mgtopla]'); return L.s.coins===1710;`));
await ok("Başlangıç paketi: 500 coin, booster'lar seviye değişse de kullanılana kadar durur", () => ev(`await C('.sp-start [data-k=st]'); await C('.s22rw [data-act=mgtopla]'); if(L.s.coins!==2210) throw new Error("coin "+L.s.coins);
  if(L.el.querySelector('.sp-start')) throw new Error("paket hâlâ satışta"); L.shop=null; DG.startLevel(13,{keep:1}); const v=L.s.extra; if(DG.boosterAdet(L.s,"extra")!==v+3) throw new Error("stok yok");
  DG.startLevel(14,{keep:1}); DG.startLevel(11,{keep:1}); await W(700); L.s.extra=0; L.newc=null; L.mode="idle"; L.ui.overlay=null; DG.draw(); await C('[data-act=tube]');
  const r=[DG.boosterAdet(L.s,"extra"),L.s.coins,L.s.tubes.length,L.mode]; if(r[0]!==2||r[1]!==2210) throw new Error(r.join(" ")); return true;`));
await ok("Hamle yapmadan 'Baştan başla' coinleri silmez", () => ev(`DG.startLevel(13,{keep:1}); L.newc=null; L.mode="idle"; L.ui.overlay=null; DG.openPause(); DG.draw(); await C('[data-act=askrestart]'); if(L.s.coins!==2210) throw new Error("coin "+L.s.coins); return true;`));
await ok("Reklam butonları gizli (kazanma ve devam teklifi)", () => ev(`return !DG.winHTML(L.s,{...DG.winData(L.s,1)}).includes("Reklam") && !DG.offerHTML(L.s,{n:1}).includes("Reklam");`));
await ok("Ayarlar: DEMO, fuar, sıfırlama yok; gizlilik bağlantısı var", () => ev(`L.shop=null; DG.goGallery(); L.gal.sub={k:"s50"}; DG.galDraw(); await W(200); const t=L.el.querySelector('.s50').textContent; if(/DEMO|Fuar|sıfırla|ileri sar|Portfolyo/i.test(t)) throw new Error(t); return true;`));
await shot("12-ayarlar");
await ok("Gizlilik kartı", () => ev(`await C('[data-act=sprivacy]'); return !!L.el.querySelector('.s50link[href^="https://"]');`));
await shot("13-gizlilik");
await ev(`await C('[data-act=sback]'); await C('[data-act=setclose]');`);

// 8) C paleti ve rozet kuralı
await ok("C paleti: 10 renk A2 kararıyla aynı", () => ev(`const want={R:"#D9472F",Y:"#EDB83A",B:"#2E64B0",O:"#E77B2E",G:"#4E9A4A",P:"#7D4FA6",W:"#F6F1E6",PK:"#E99AAE",CR:"#F1D98E",LB:"#93B9DE"};
  return Object.keys(want).every(k=>DG.COL[k]===want[k]) && Object.keys(DG.COL).length===10;`));
await ok("Rozet kuralı: sembol ve çizgi bölge renginde, açık renklerde koyu ton", () => ev(`
  return ["R","Y","B","O","G","P","W","PK","CR","LB"].every(c=>{const b=DG.badge(0,0,c), col=DG.ROZET[c];
    return b.split(col).length>=3 && (["Y","CR","W","LB","PK"].includes(c) ? col!==DG.COL[c] : col===DG.COL[c]);});`));

// 9) A8 sesler
await ok("A8 sesler oyun anlarına bağlı (seç, dök, tüp tamam, boya, kazan, kaybet, pop-up, düğme, coin)", () => ev(`const want=["tup-sec","dokme","tup-tamam","boyama","kazanma","kaybetme","popup-ac","popup-kapa","dugme","coin-ucus","~kazanma"];
  const miss=want.filter(k=>!DG.sesGoruldu.has(k)); if(miss.length) throw new Error("eksik: "+miss.join(", ")+" · görülen: "+[...DG.sesGoruldu].join(" ")); return true;`));
await ok("A8 ses dosyaları: hepsi yükleniyor ve çözülüyor", () => ev(`const SL=(await import("./js/veri/ses-listesi.js")).SESLER, ks=Object.keys(SL); if(ks.length<20) throw new Error("liste kısa: "+ks.length);
  for(const k of ks){ if(${MUZIK_YOK} && k.startsWith("muzik-")) continue; const b=await (await fetch("ses/"+k+".aac")).arrayBuffer(); const d=await new OfflineAudioContext(1,44100,44100).decodeAudioData(b); if(Math.abs(d.duration-SL[k].d)>.15) throw new Error(k+" süre "+d.duration); } return true;`));
await ok("A8 Ayarlar: Müzik/Ses/Titreşim kaydedilir", () => ev(`const S=L.set; S.mus=false; S.vib=false; DG.ayarDegisti(); const v=JSON.parse(localStorage.getItem("dg-ayar"));
  const ok1=v.mus===false&&v.vib===false&&v.snd===true; const o={}; DG.ayarYukle(o); S.mus=true; S.vib=true; DG.ayarDegisti(); DG.ayarYukle(S); return ok1&&o.mus===false&&o.vib===false;`));
await ok("Müzik sesi sürgüsü: kaydedilir, müzik kazancı ölçeklenir (100 = eski düzey .3)", () => ev(`const S=L.set; S.mus=true; S.mv=40; DG.ayarDegisti();
  const v=JSON.parse(localStorage.getItem("dg-ayar")); const o={}; DG.ayarYukle(o); const k=DG.sesDurum().muzikKazanc;
  S.mv=60; DG.ayarDegisti(); DG.ayarYukle(S); if(v.mv!==40||o.mv!==40||Math.abs(k-.12)>.001) throw new Error(JSON.stringify({v:v.mv,o:o.mv,k})); return true;`));
/* A9: efektler oyun anlarına bağlı; oyundaki "Hareketleri azalt" anahtarı hepsini kapatır */
const A9 = `const n=()=>document.querySelectorAll(".fxkat .pfx i").length, tepe=async ms=>{let m=0; const t=Date.now(); while(Date.now()-t<ms){ m=Math.max(m,n()); await W(25);} return m;};
  L.shop=null; DG.load(DG.makeState(11)); await W(300); if(L.newc){ /* önceki testten Mağaza katmanı açık kalmış olabilir */ await U(()=>L.newc&&L.newc.ready,3000); await C('[data-act="newok"]'); }
  await T(3); await T(4); const dok=await tepe(900);
  DG.openWin(); const kaz=await tepe(1800); DG.finishWin();`;
await ok("A9 efektler: dökme damlası, kazanma konfetisi, kıvılcım, yaylı pop-up", () => ev(`${A9}
  L.win=null; DG.load(DG.makeState(11)); await W(300); if(L.newc){ await U(()=>L.newc.ready,3000); await C('[data-act="newok"]'); } DG.openPause(); DG.draw(); const pa=[...L.el.querySelectorAll(".popup")].some(p=>p.getAnimations().length);
  if(!(dok>=8&&kaz>=36&&pa)) throw new Error("dök "+dok+" · kazanma "+kaz+" · pop-up "+pa); DG.resume(); return true;`));
await ok("A9 Hareketleri azalt (oyun ayarı): kökte .rm, parçacık ve pop-up animasyonu yok", () => ev(`L.set.rm=true; DG.rmUygula(); try{ ${A9}
  DG.openPause(); DG.draw(); const pa=[...L.el.querySelectorAll(".popup")].some(p=>p.getAnimations().length); DG.resume(); L.win=null;
  const kok=document.documentElement.classList.contains("rm"); if(!(kok&&dok===0&&kaz===0&&!pa)) throw new Error("kök "+kok+" · dök "+dok+" · kazanma "+kaz+" · pop-up "+pa); return true;
  } finally { L.set.rm=false; DG.rmUygula(); }`));

// A10 · kayıt: sayfa yenilenince (oyunu kapatıp açmak gibi) Sergi'den açılır, ilerleme korunur
await ok("A10 Kayıt: yeniden açılınca Sergi'den; coin, yıldız, sıradaki seviye, asılı tablolar korunur", async () => {
  const once = await ev(`DG.kaydet(); return JSON.stringify({c:L.s.coins, s:L.s.stars, n:L.G&&L.G.next, a:L.G&&L.G.slots});`);
  await send("Page.reload"); await sleep(300);
  for (let i = 0; i < 50; i++) { if (await send("Runtime.evaluate", { expression: "!!window.DG", returnByValue: true }).then(r => r.result.value)) break; await sleep(100); }
  const sonra = await ev(`await U(()=>L.gal,3000); return JSON.stringify({c:L.s.coins, s:L.s.stars, n:L.G&&L.G.next, a:L.G&&L.G.slots});`);
  if (once !== sonra) throw new Error(once + " ≠ " + sonra); return JSON.parse(once).n > 1; });
await shot("11-kayit-sergi");

await ok("JS hatası yok", async () => { if (errs.length) throw new Error(errs.slice(0, 3).join(" | ")); return true; });
// iPhone hafızası: localStorage tamamen silinse de ilerleme durur; yarım kalan ödeme açılışta tamamlanır, iki kez verilmez
const yenile = async () => { await send("Page.reload"); await sleep(400); for (let i = 0; i < 50; i++) { if (await send("Runtime.evaluate", { expression: "!!window.MG && !!document.querySelector('.gal,[data-t]')", returnByValue: true }).then(r => r.result.value)) break; await sleep(100); } await sleep(500); };
const hafiza = async () => JSON.parse((await send("Runtime.evaluate", { expression: "JSON.parse(sessionStorage.getItem('hafiza')||'{}')['dg-kayit']||'null'", returnByValue: true })).result.value);
await ok("iPhone: kayıt uygulama hafızasında, localStorage silinse de kaybolmaz", async () => {
  await send("Runtime.evaluate", { expression: `sessionStorage.setItem("hafiza",JSON.stringify({"dg-kayit":localStorage.getItem("dg-kayit")})); sessionStorage.setItem("yerel","1")` });
  const once = await hafiza(); await yenile(); await send("Runtime.evaluate", { expression: "localStorage.clear()" }); await yenile(); const s = await hafiza();
  const gal = (await send("Runtime.evaluate", { expression: "!!document.querySelector('.gal') && !localStorage.length && !window.DG", returnByValue: true })).result.value;
  if (!gal || s.coins !== once.coins || s.G.next !== once.G.next) throw new Error(JSON.stringify([gal, once.coins, s.coins])); return true; });
await ok("iPhone: ödeme sonrası uygulama kapanırsa coin sonraki açılışta gelir, ikinci açılışta tekrar verilmez", async () => {
  const once = (await hafiza()).coins; await send("Runtime.evaluate", { expression: `sessionStorage.setItem("acik",JSON.stringify({l:[{transactionId:"777",productIdentifier:"com.sezaigocmen.dripgallery.coin400"}]}))` });
  await yenile(); const a = (await hafiza()).coins; await send("Runtime.evaluate", { expression: `sessionStorage.setItem("acik",JSON.stringify({l:[{transactionId:"777",productIdentifier:"com.sezaigocmen.dripgallery.coin400"}]}))` });
  await yenile(); const b = (await hafiza()).coins; if (a !== once + 400 || b !== a) throw new Error([once, a, b].join(" ")); return true; });
await ok("Sonda da JS hatası yok", async () => { if (errs.length) throw new Error(errs.slice(0, 3).join(" | ")); return true; });
console.log(`\n${results.length - fails} / ${results.length} geçti · ekran görüntüleri: test/cikti/`);
ws.close(); chrome.kill(); server.close();
process.exit(fails ? 1 : 0);
