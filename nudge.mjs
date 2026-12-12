// Nudging-verbeteringen (Fable-weekend blok 1, 14 nov 2026). Schakelaars in nudge.json.
// Alles uit = de site is letter voor letter gelijk aan daarvoor.
import fs from "node:fs";

let C = { aan: false };
try { C = { ...C, ...JSON.parse(fs.readFileSync(process.env.KB_NUDGE || "nudge.json", "utf8")) }; } catch { /* geen bestand = uit */ }
const on = k => C.aan === true && C[k] === true;
export const NU = { label: on("label"), eerstescherm: on("eerstescherm"), sprong: on("sprong"), nubij: on("nubij"), goedkoopste: on("goedkoopste"), laatstedag: on("laatstedag"), rustig: on("rustig"), kieslijst: on("kieslijst"), kiloprijs: on("kiloprijs"), uitgelicht: on("uitgelicht"), eenstreep: on("eenstreep") };

// Combinatieactie: één prijs voor verschillende soorten verpakkingen ("pak 500 gram of zak 54 stuks").
// De prijs per kilo of per stuk is dan niet zeker, dus zo'n actie hoort niet bovenaan een goedkoopste-lijst.
export const isCombo = d => NU.goedkoopste && /\bof\b/i.test(d.name || "") && /\d\s*(g|gram|kg|kilo)\b/i.test(d.name) && /\d\s*(stuks|pads|cups)\b/i.test(d.name);

export function nudgeInject(tpl) {
  const rep = (a, b) => { if (!tpl.includes(a)) { console.warn("nudge.mjs: ankerpunt niet gevonden: " + a.slice(0, 50)); return; } tpl = tpl.replace(a, () => b); };
  let css = "";
  if (NU.label) {
    // Labels onder de productnaam (in de lijst die de browser opbouwt; build.mjs doet hetzelfde voor de vaste lijst)
    rep('${esc(d.until)}</span>${tag}</div></div><div class="act">', '${esc(d.until)}</span></div></div><div class="act">');
    rep('<div class="name">${title}${sub}</div>', '<div class="name">${title}${sub}${tag?`<div class="tags">${tag}</div>`:""}</div>');
    css += ".name .tags{margin-top:4px;font-weight:400}.name .tags .tag{margin:0 6px 0 0}";
  }
  if (NU.eerstescherm) {
    // Volgorde van de filters: eerst de soort koffie (dat weet iedereen meteen), dan de supermarkt
    const t = '<fieldset><legend>Type koffie</legend><div class="chips" id="f-type"></div></fieldset>';
    const s = '<fieldset><legend>Supermarkt</legend><div class="chips" id="f-shop"></div></fieldset>';
    if (tpl.includes(t) && tpl.includes(s)) { tpl = tpl.replace(t, () => ""); tpl = tpl.replace(s, () => t + "\n" + s); }
    // Uitleg over de sortering onder de lijst (boven de lijst staat al 'Sorteer op')
    const h = '<p class="meta hint" id="hint">Gesorteerd op hoogste korting. We tonen alleen aanbiedingen vanaf 10% korting.</p>';
    if (tpl.includes(h)) { tpl = tpl.replace(h, () => ""); rep('<p class="meta" id="ppnote" hidden>', h + '\n<p class="meta" id="ppnote" hidden>'); }
    css += "@media (max-width:860px){header{padding-top:10px;padding-bottom:10px}header p{display:none}.logo{height:40px}.site{font-size:22px}"
      + ".pagehead{margin-bottom:12px}.intro{font-size:15px}.intro:not(.open){display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;cursor:pointer}"
      + ".tabs{flex-wrap:nowrap;margin-bottom:12px}.tabs button{flex:1 1 0;padding:8px 6px;font-size:15px}"
      + "fieldset{margin-bottom:10px}.chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px 2px}.chips::-webkit-scrollbar{display:none}.chips label{flex:0 0 auto}.chips span{white-space:nowrap}"
      + ".bar{margin:10px 0 6px}}#hint{margin:14px 0 0}";
    rep("</body>", '<script>document.addEventListener("click",function(e){var i=e.target.closest&&e.target.closest(".intro");if(i&&!e.target.closest("a"))i.classList.add("open")});</script></body>');
  }
  if (NU.sprong || NU.nubij) css += ".jump{margin:8px 0 0}.jump a{color:var(--ink);font-weight:600}.zt{scroll-margin-top:12px}";
  if (NU.laatstedag) {
    // Eerlijk: alleen als de aanbieding echt vandaag of morgen afloopt (datum uit de bron)
    rep('const tagH=t=>', 'const lastTxt=d=>{if(!d.end||d.next)return "";if(d.end===today)return "laatste dag";const m=new Date(today+"T12:00:00");m.setDate(m.getDate()+1);return d.end===m.toLocaleDateString("sv-SE")?"nog 2 dagen":""};\nconst tagH=t=>');
    rep(' · ${esc(d.until)}</span>', ' · ${esc(d.until)}${lastTxt(d)?` <b class="last">${lastTxt(d)}</b>`:""}</span>');
    rep('${esc(d.until)}</div></div><div class="pr">', '${esc(d.until)}${lastTxt(d)?` <b class="last">${lastTxt(d)}</b>`:""}</div></div><div class="pr">');
    css += ".last{color:var(--deal);font-weight:700;white-space:nowrap}";
  }
  if (NU.kiloprijs) {
    // Onderzoek 29 nov (Yao & Oppewal 2016; dubbel eenheidslabel): de prijs per kilo/cup/pad is het grootste getal,
    // met de normale prijs per eenheid doorgestreept ernaast. Alleen bij één product met bekende normale prijs.
    rep('const ppLine=allPP?`<div class="meta ppu">${n>1?"vanaf ":""}${fmtPP(lowest)} per ${pu}</div>`:"";',
      'const regPP=(n===1&&allPP&&!d.nodisc&&!d.noprice&&num(d.reg)>effP(d)+0.005)?d.pp*num(d.reg)/effP(d):null;\n'
      + '  const ppLine=allPP?`<div class="meta ppu">${n>1?"vanaf ":""}${fmtPP(lowest)} per ${pu}${regPP?` <s class="regpp">${fmtPP(regPP)}</s>`:""}</div>`:"";');
    css += ".pr .ppu{font-size:20px;font-weight:700;line-height:1.2}.pr:has(.ppu) .pnow{font-size:15px;font-weight:600}.ppu .regpp{white-space:nowrap;font-size:14px;font-weight:400;color:var(--mute);margin-left:4px}"
      // Telefoon (wens Maurits 29 nov: rustiger): één groot getal (prijs per eenheid), daaronder de pakprijs klein en grijs,
      // geen doorgestreepte prijzen (de korting staat al in het rode vak), minder ruimte tussen de regels.
      + "@media (max-width:860px){.pr:has(.ppu){flex-direction:column;align-items:flex-start;row-gap:1px}.pr .ppu{order:-1;font-size:18px}"
      + ".pr:has(.ppu) .pnow{font-size:13px;font-weight:400;color:var(--mute)}.ppu .regpp,.pr:has(.ppu) .pnow s{display:none}.pr .best{margin-top:2px;font-size:12px}"
      + ".row{grid-template-areas:\"name act\" \"who who\" \"pr go\"}.who .wd{margin-left:2px}}";
    // eenstreep (12 dec, opmerking Maurits: meerdere doorgestreepte prijzen is verwarrend): ook op de computer één groot getal (prijs per eenheid)
    // met hooguit één doorgestreept bedrag (de normale prijs per eenheid); de pakprijs klein en grijs eronder, zonder streep.
    if (NU.eenstreep) css += ".pr:has(.ppu){display:flex;flex-direction:column;align-items:flex-start;row-gap:2px}.pr .ppu{order:-1}.pr:has(.ppu) .pnow{order:2;font-size:14px;font-weight:400;color:var(--mute)}.pr:has(.ppu) .pnow s{display:none}.pr .best{order:3}";
  }
  if (NU.kiloprijs) {
    // Niet dubbel (wens Maurits 29 nov): is de pakprijs hetzelfde bedrag als de prijs per eenheid ("vanaf 2 voor €7,99" en
    // "vanaf €7,99 per kilo"), dan laten we de pakprijs weg. Het rode vak ("1+1 gratis") zegt al hoe je aan die prijs komt.
    rep('<div class="pr">${price}${ppLine}', '<div class="pr">${allPP&&(price.match(/€[\\d,]+/)||[""])[0]===fmtPP(lowest)?"":price}${ppLine}');
  }
  if (NU.rustig) {
    // Telefoon rustiger (akkoord Maurits 29 nov): "13 producten" in plaats van "13 producten in deze actie",
    // en "laatste dag" donker in plaats van rood (het rode vak met de korting valt dan meer op).
    rep('data-n="${n}">${n} producten in deze actie</button>', 'data-n="${n}">${n} producten<span class="ida"> in deze actie</span></button>');
    rep('b.textContent=b.dataset.n+" producten in deze actie"', 'b.innerHTML=b.dataset.n+\' producten<span class="ida"> in deze actie</span>\'');
    css += "@media (max-width:860px){.tog .ida{display:none}.last{color:var(--ink)}}";
  }
  if (NU.kieslijst) {
    // 'Bekijk'-knop bij een kaart met meerdere producten (akkoord Maurits 30 nov): ging naar de voorpagina van de supermarkt
    // (bezoeker moest daar opnieuw zoeken). Nu klapt de knop de lijst met producten open; elk product linkt naar zijn eigen pagina.
    // Een kaart met één link (één product, of de folder) blijft gewoon doorlinken.
    rep('  if(!goUrl&&urls.length){try{goUrl=new URL(urls[0]).origin+"/"}catch(e){}}\n', '');
    rep('const go=goUrl?`<div class="gocell">', 'const go=(!goUrl&&urls.length>1)?`<div class="gocell"><button class="go gox" type="button" aria-expanded="false" aria-label="Kies een product bij ${esc(d.shop)}">Bekijk<span class="gs"> bij ${esc(d.shop)}</span> <span class="gar">▾</span></button></div>`:goUrl?`<div class="gocell">');
    rep('const b=e.target.closest(".tog");if(!b)return;', 'const gx=e.target.closest(".gox");if(gx){const t=gx.closest(".row").querySelector(".tog");if(t){t.click();gx.setAttribute("aria-expanded",t.getAttribute("aria-expanded"))}return}\n  const b=e.target.closest(".tog");if(!b)return;');
    // Na openklappen is elke productnaam duidelijk een link naar de winkel
    css += "button.go{font-family:inherit;line-height:inherit;cursor:pointer}.gox[aria-expanded=true] .gar{display:inline-block;transform:rotate(180deg)}"
      + ".it a{text-decoration:underline;text-underline-offset:2px}.it a::after{content:\" ›\"}";
  }
  if (NU.uitgelicht) {
    // Onderzoek 29 nov (defaults, positie-bias): op een pagina met één soort eenheid staat de laagste prijs per kilo/cup/pad
    // bovenaan, mits er minstens 3 aanbiedingen met die eenheid zijn. Daaronder blijft de gekozen sortering. Gemengde pagina's: niets.
    rep('  if(sortBy==="pp")document.getElementById("hint")',
      '  let pinned=false;\n'
      + '  if(sortBy!=="pp"&&canPP&&best[us[0]].n>=3){const u=us[0],i=gs.findIndex(g=>g.every(x=>x.pp!=null&&x.pu===u)&&Math.min(...g.map(x=>x.pp))===best[u].v);'
      + 'if(i>=0){if(i>0)gs.unshift(gs.splice(i,1)[0]);pinned=true;const hn=document.getElementById("hint");hn.textContent=hn.textContent.replace("Gesorteerd op hoogste korting.","Bovenaan de laagste prijs per "+u+", daarna gesorteerd op hoogste korting.")}}\n'
      + '  if(sortBy==="pp")document.getElementById("hint")');
    rep('if(gs.length)html=gs.map(g=>card(g,best)).join("");',
      'if(gs.length){html=gs.map(g=>card(g,best)).join("");if(pinned)html=html.replace(\'<div class="row" \',\'<div class="row pin" \')}');
    css += ".row.pin{border:2px solid color-mix(in srgb,var(--ok) 60%,var(--line))}.row.pin .best{font-size:14px}";
  }
  if (css) rep("</style>", css + "</style>");
  return tpl;
}
