// ekranlar/ayarlar.js · Drip Gallery (ilk hâli A4'te wireframe prototipinden ayrıldı, 26.11.2026)
import { live, rmUygula, toast } from "../akis.js";
import { QS, XICON } from "../cizim/ikonlar.js";
import { VENUES } from "../cizim/mekanlar.js";
import { lookIdx, lookOf, ressamSVG } from "../cizim/ressam.js";
import { GIZLILIK_URL, SURUM_YAZI } from "../ayar.js";
import { ayarDegisti, MUZIK_VARSAYILAN } from "../ses.js";
/* Sürgü tıklama akışına girmez (data-act yok); değeri burada okunur, ekran yeniden çizilmez */
document.addEventListener("input",e=>{ const r=e.target.closest&&e.target.closest(".s50vol input"); if(!r) return;
  live.set.mv=+r.value; r.style.setProperty("--v",r.value+"%"); r.parentElement.querySelector("b").textContent=r.value; ayarDegisti(); });

/* S50 Ayarlar: hızlı ayarlar, müzik sesi, Hareketleri azalt, Görünüm, Yardım, Gizlilik. Anında kaydolur. */
const INFO={
  help:["Nasıl oynanır",`<p>Bir tüpe dokun, sonra dökeceğin tüpe dokun.</p><p class="sm">Boya aynı rengin üstüne ya da boş tüpe dökülür; iki ana renk üst üste gelince karışır.</p><p class="sm">Tüp tek renkle dolunca boya kutusu tabloya uçar ve bölgeyi boyar. Tabloyu bitir, Sergi'ye as.</p>`],
  privacy:["Gizlilik",`<p>Oyun kişisel veri toplamaz.</p><p class="sm">İlerlemen ve ayarların bu telefonda saklanır. Oyunu silersen ilerlemen ve coinlerin de silinir.</p><p class="sm">Ödemeleri Apple alır, kart bilgilerin bize gelmez.</p><a class="btn-text s50link" href="${GIZLILIK_URL}" target="_blank" rel="noopener">Gizlilik politikası</a>`]};
export function settingsHTML(G,set,info){
  const sign=t=>`<div class="sign size-l stroke"><span class="nail"></span>${t}<span class="nail"></span></div>`;
  if(info&&INFO[info]) return `<div class="galsub"><div class="scrim" data-act="sback"></div><div class="popup panel s50 s50c">${sign(INFO[info][0])}
    <div class="body s50i">${INFO[info][1]}</div>
    <button class="btn primary size-l" type="button" data-act="sback">Tamam</button></div></div>`;
  const toggles=`<div class="qset">${QS.map(([k,t,ic])=>`<div class="q"><button class="btn secondary icon${set[k]?"":" off"}" type="button" data-act="sqs" data-k="${k}" aria-pressed="${set[k]}" aria-label="${t}">${ic}</button><span>${t}</span></div>`).join("")}</div>`;
  /* Müzik sesi sürgüsü (27.11.2026, karar B): sürüklerken müzik anında değişir ve kaydolur; Müzik kapalıyken soluk ama ayarlanabilir */
  const mv=set.mv??MUZIK_VARSAYILAN;
  const vol=`<label class="s50vol${set.mus?"":" off"}"><span>Müzik sesi</span><input type="range" min="0" max="100" step="5" value="${mv}" style="--v:${mv}%" aria-label="Müzik sesi"><b>${mv}</b></label>`;
  return `<div class="galsub"><div class="scrim" data-act="setclose"></div><div class="popup panel s50">${sign("Ayarlar")}
    <button class="btn danger icon close" type="button" data-act="setclose" aria-label="Kapat">${XICON}</button>
    <div class="body">${toggles}${vol}<div class="pz-hr"></div>
      <div class="s50r"><span>Hareketleri azalt<small>Uçuşlar ve parlamalar sadeleşir</small></span><button class="sw${set.rm?" on":""}" type="button" role="switch" aria-checked="${!!set.rm}" aria-label="Hareketleri azalt" data-act="srm"></button></div>
      <div class="s50r"><span>Görünüm<small>Ressam · bedava</small></span><button class="s50lang s06set" type="button" data-act="slook" aria-label="Görünümü değiştir"><i class="mini">${ressamSVG(lookOf(G).k,(VENUES[G.v||0]||VENUES[0]).ch||0,lookOf(G).vi,"face")}</i>Değiştir</button></div></div>
    <div class="pz-row"><button class="btn secondary size-s" type="button" data-act="shelp">Yardım</button><button class="btn secondary size-s" type="button" data-act="sprivacy">Gizlilik</button></div>
    <p class="s50v">${SURUM_YAZI}</p></div></div>`;}
export function s50Click(pa,act,g){
  switch(pa){
    case "sqs": {const k=act.dataset.k; live.set[k]=!live.set[k]; ayarDegisti(); break;}
    case "srm": live.set.rm=!live.set.rm; ayarDegisti(); rmUygula(); toast(live.set.rm?"Hareketler sadeleşti":"Hareketler normal"); break;
    case "shelp": g.sub={k:"s50",info:"help"}; break;
    case "sprivacy": g.sub={k:"s50",info:"privacy"}; break;
    case "slook": {const i=lookIdx(lookOf(live.G)); g.sub={k:"s06",set:1,sel:i,used:i}; break;}
    case "sback": g.sub={k:"s50"}; break;
    case "setclose": g.sub=null; break;
    default: return false; }
  return true;}
export const G_LAST=()=>live.G.v>=VENUES.length-1;
