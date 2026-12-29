// Verbeterpakket (dec 2026). Schakelaars in pakket.json. Alles uit = de site is gelijk aan daarvoor.
// pakketInject: past het sjabloon aan (na alle andere stappen). pakketMap: laatste stap over alle gebouwde pagina's,
// zet filters, tabbladen en telregel kant-en-klaar in de HTML zodat de lijst niet verspringt als deals.json binnenkomt.
import fs from "node:fs";
import path from "node:path";

let C = { aan: false };
try { C = { ...C, ...JSON.parse(fs.readFileSync(process.env.KB_PAKKET || "pakket.json", "utf8")) }; } catch { /* geen bestand = uit */ }
const on = k => C.aan === true && C[k] === true;
export const PK = { merk: on("merk"), begin: on("begin"), gewoon: on("gewoon_eerst"), mk: on("meerkoop_per_winkel"), vraag: on("vraag_paginas"), pads: on("pads"), vanaf1: on("vanaf_1"), raak: on("raakvlak"), links: on("winkellinks") };
// "winkellinks": vanaf deze dag ook op de winkelpagina's (/lidl/ enz.). Eerder niet: meting winkelpagina's 13 jan 2027.
export const WINKELLINKS_VANAF = C.winkellinks_winkels_vanaf || "9999-12-31";
export const PK_PAGINAS = PK.vraag && Array.isArray(C.paginas) ? C.paginas : [];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const bkey = b => String(b).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
// Merk vóór de naam, behalve bij huismerk/onbekend of als de naam er al mee begint.
export const merkVoor = d => PK.merk && d.brand && !/^(Huismerk|Overig)$/.test(d.brand) && !bkey(d.name).startsWith(bkey(d.brand)) ? `<span class="mk1">${esc(d.brand)} </span>` : "";
export const LATER = /adventskalender|cadeau|geschenk/i;
export const later = d => d.type === "IJskoffie & koffiedrank" || LATER.test(d.name || "");
const MEER = /^(1\+1 gratis|2\+1 gratis|2e halve prijs|\d+ voor €)/;
export const MK_ZICHTBAAR = 5;

export function pakketInject(tpl) {
  if (!Object.values(PK).some(Boolean)) return tpl;
  const rep = (a, b) => { if (!tpl.includes(a)) { console.warn("pakket.mjs: ankerpunt niet gevonden: " + a.slice(0, 60)); return; } tpl = tpl.replace(a, () => b); };
  let css = "";
  if (PK.merk) {
    rep('function card(g,best){', 'const merkV=d=>d.brand&&!/^(Huismerk|Overig)$/.test(d.brand)&&!bkey(d.name).startsWith(bkey(d.brand))?`<span class="mk1">${esc(d.brand)} </span>`:"";\nfunction card(g,best){');
    rep('(TL[d.type]||d.type.toLowerCase()):esc(d.name);', '(TL[d.type]||d.type.toLowerCase()):merkV(d)+esc(d.name);');
    css += ".mk1{display:none}@media (max-width:860px){.mk1{display:inline}}";
  }
  if (PK.begin) {
    // Eén regel: aantal, sorteren, wissen. Het sorteervak verhuist naar de telregel.
    const sr = '<div class="sortrow" id="sortrow" hidden><label class="meta" for="sort">Sorteer op</label><select id="sort"></select></div>';
    rep(sr, "");
    rep('<button class="link" id="reset" type="button">Wis filters</button></div>', sr + '<button class="link" id="reset" type="button">Wis<span class="cp"> filters</span></button></div>');
    // Merk en systeem ook op de computer achter 'Meer filters' (was alleen op de telefoon). Staat het al in de pagina, dan niets meer verplaatsen.
    rep('if(!P||!window.PLABEL||window.HUB)return;', 'if(!P||!window.PLABEL||window.HUB||document.querySelector(".morefilters"))return;');
    rep('if(window.PLABEL||window.HUB||!window.matchMedia||!matchMedia("(max-width:860px)").matches)return;', 'if(window.PLABEL||window.HUB||document.querySelector(".morefilters"))return;');
    // Tabbladen tellen wat er op deze pagina staat, niet de hele site.
    rep('document.getElementById("n-nu").textContent="("+nu+")";\n  document.getElementById("n-next").textContent="("+nx+")";', 'const hier=pick(alive()),hx=hier.filter(isNext).length;\n  document.getElementById("n-nu").textContent="("+(hier.length-hx)+")";\n  document.getElementById("n-next").textContent="("+hx+")";');
    rep('document.getElementById("count").textContent=gs.length+(gs.length===1?" aanbieding":" aanbiedingen")+(out.length!==gs.length?" · "+out.length+" producten":"");',
      'document.getElementById("count").innerHTML=gs.length+(gs.length===1?" aanbieding":" aanbiedingen")+(out.length!==gs.length?\'<span class="cp"> · \'+out.length+" producten</span>":"");\n  document.getElementById("reset").hidden=!Object.values(sel).some(s=>s.size);');
    // Gekozen filter in beeld schuiven (op de telefoon stond 'Lidl' buiten beeld).
    rep('  markEmpty();\n}\nfunction markEmpty(){', '  markEmpty();\n  for(const k in groups){const r=document.getElementById(groups[k]),i=r.querySelector("input:checked");if(i&&r.scrollWidth>r.clientWidth+4)r.scrollLeft=Math.max(0,i.parentElement.offsetLeft-r.offsetLeft-24)}\n}\nfunction markEmpty(){');
    // 'Onthoud als mijn supermarkt' onder de lijst; 'Jouw supermarkt' blijft erboven.
    rep('box.innerHTML=x;box.hidden=!x};', 'box.innerHTML=x;box.hidden=!x;var ls=document.getElementById("list");if(bar&&ls){if(/data-fav="zet"/.test(x))ls.after(box);else bar.before(box)}};');
    css += ".kb-share{display:none}.bar{flex-wrap:wrap}.bar #count{flex:0 1 auto}.bar .sortrow{margin:0 0 0 auto}.bar .sortrow select{flex:0 1 auto;max-width:230px}.bar #reset[hidden]{display:none}.chips{position:relative}"
      + "@media (max-width:860px){.bar{margin:8px 0 8px;gap:6px 10px;flex-wrap:nowrap}.tabs button:first-child{flex-grow:1.35}.tabs button{white-space:nowrap;font-size:14px;padding:10px 4px}.tabs small{margin-left:2px}.bar #count{flex:0 1 auto;font-size:16px}.bar .cp,.bar .sortrow label{display:none}.bar .sortrow select{max-width:184px;padding:6px 4px 6px 6px;font-size:14px}.bar #reset{margin-left:0;padding:4px 0}.intro:not(.open){-webkit-line-clamp:2;line-clamp:2}.pagehead h1{margin-bottom:4px}.pagehead{margin-bottom:10px}.crumbs{margin-bottom:4px}legend{font-size:14px;margin-bottom:4px}main{padding-top:14px}.tabs{margin-bottom:10px}.morefilters{margin:0 0 4px}}";
  }
  if (PK.gewoon) {
    // Alleen de startpagina, en alleen zolang er geen soort gekozen is.
    rep('  const gs=[...map.values()].sort((a,b)=>{const byPct=', '  const START=!window.PLABEL&&!window.HUB&&!window.SCOPE&&!window.MULTI&&!sel.type.size&&sortBy!=="pp";\n  const na=g=>START&&g.every(x=>x.type===TYPES[5]||/adventskalender|cadeau|geschenk/i.test(x.name))?1:0;\n  const gs=[...map.values()].sort((a,b)=>{const nx=na(a)-na(b);if(nx)return nx;const byPct=(START&&Math.max(...b.map(x=>x.pct))===Math.max(...a.map(x=>x.pct))?b.length-a.length:0)||');
    rep('  if(sortBy==="pp")document.getElementById("hint").textContent=', '  if(START&&gs.some(na)&&!gs.every(na)){const hs=document.getElementById("hint");hs.textContent=hs.textContent.replace("Gesorteerd op hoogste korting.","Gewone koffie eerst, daarna ijskoffie. Binnen elke groep staat de hoogste korting bovenaan.")}\n  if(sortBy==="pp")document.getElementById("hint").textContent=');
  }
  if (PK.mk) {
    // Pagina 1+1 gratis: zelfde lijst en filters als de rest van de site, maar alleen acties met meer pakken, per supermarkt gegroepeerd.
    rep('const alive=()=>DEALS.filter(d=>!d.end||d.end>=today);', 'const alive=()=>DEALS.filter(d=>(!d.end||d.end>=today)&&(!window.MULTI||/^(1\\+1 gratis|2\\+1 gratis|2e halve prijs|\\d+ voor €)/.test(d.deal)));');
    rep('  document.getElementById("list").innerHTML=html;\n  presetNote();', '  if(window.MULTI&&gs.length&&sortBy!=="pp")html=perWinkel(gs,best);\n  document.getElementById("list").innerHTML=html;\n  presetNote();');
    rep('function presetNote(){', `function perWinkel(gs,best){
  const w=new Map();gs.forEach(g=>{const s=g[0].shop;if(!w.has(s))w.set(s,[]);w.get(s).push(g)});
  const top=g=>Math.max(...g.map(x=>x.pct)),n=v=>v.reduce((t,g)=>t+g.length,0);
  return [...w].sort((a,b)=>n(b[1])-n(a[1])).map(([s,v])=>{
    v.sort((a,b)=>top(b)-top(a)||b.length-a.length);
    const k=v.map(g=>card(g,best)),r=k.slice(${MK_ZICHTBAAR});
    return \`<h2 class="wkh">\${esc(s)} <span>\${v.length} \${v.length===1?"actie":"acties"}</span></h2>\`+k.slice(0,r.length>1?${MK_ZICHTBAAR}:k.length).join("")+(r.length>1?\`<details class="wkm"><summary>Nog \${r.length} acties bij \${esc(s)}</summary><div class="list">\${r.join("")}</div></details>\`:"")}).join("");
}
function presetNote(){`);
    css += ".wkh{margin:14px 0 0;font-size:20px;color:var(--title)}.wkh:first-child{margin-top:0}.wkh span{font-size:14px;font-weight:400;color:var(--mute);margin-left:4px}.wkm summary{cursor:pointer;font-weight:600;padding:10px 0}.wkm summary:focus-visible{outline:3px solid var(--orange);outline-offset:2px}.wkm .list{margin-top:4px}";
  }
  if (PK.raak) css += "@media (max-width:860px){.go,.tog,.bar #reset,.morefilters summary{position:relative}.go::after,.tog::after,.bar #reset::after,.morefilters summary::after{content:\"\";position:absolute;inset:-7px -6px}.it{flex-direction:column;gap:2px;padding:6px 0;min-height:44px}.it+.it{border-top:1px solid var(--line)}.items{gap:0}}"
    + ":root[data-theme=\"dark\"] .nb .nb-vb b{color:#FF8A8D}@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) .nb .nb-vb b{color:#FF8A8D}}";
  if (css) rep("</style>", css + "</style>");
  return tpl;
}

// ---------- laatste stap: filters, tabbladen en telregel in de HTML ----------
export function pakketMap(dir, raw, today) {
  if (!PK.begin) return 0;
  const geldig = raw.filter(d => d && typeof d.shop === "string" && typeof d.name === "string" && typeof d.type === "string" && typeof d.deal === "string" && (!d.end || d.end >= today));
  let n = 0;
  const loop = m => { for (const e of fs.readdirSync(m, { withFileTypes: true })) { const p = path.join(m, e.name);
    if (e.isDirectory()) loop(p);
    else if (e.name === "index.html") { const oud = fs.readFileSync(p, "utf8"), nieuw = vast(oud, geldig, today); if (nieuw !== oud) { fs.writeFileSync(p, nieuw); n++; } } } };
  loop(dir);
  return n;
}
const NAMEN = { shop: "Supermarkt", brand: "Merk", sys: "Systeem", type: "Type koffie" };
function vast(html, geldig, today) {
  if (!html.includes('id="f-shop"') || /window\.HUB=true/.test(html)) return html;
  const lijst = n => JSON.parse((html.match(new RegExp(`const ${n}=(\\[[^\\]]*\\]);`)) || [])[1] || "[]");
  const F = { shop: lijst("SHOPS"), brand: lijst("BRANDS"), sys: lijst("SYSTEMS"), type: lijst("TYPES") };
  const canon = new Map(F.brand.map(b => [bkey(b), b]));
  let P = null; try { P = JSON.parse((html.match(/window\.PRESET=(\{.*?\}|null);window\.PLABEL/) || [])[1] || "null"); } catch { return html; }
  const label = !/window\.PLABEL=null/.test(html), scope = /window\.SCOPE="decaf"/.test(html), multi = /window\.MULTI=true/.test(html);
  let ds = geldig.map(d => ({ ...d, brand: d.brand && canon.get(bkey(d.brand)) || d.brand }));
  if (scope) ds = ds.filter(d => d.decaf); if (multi) ds = ds.filter(d => MEER.test(d.deal));
  const isNext = d => d.next && d.from > today;
  const kies = l => l.filter(d => ["shop", "brand", "sys", "type"].every(k => !P?.[k]?.length || P[k].includes(d[k])));
  const nu = ds.filter(d => !isNext(d)), hier = kies(nu), straks = kies(ds.filter(isNext)), erIsVolgende = ds.some(isNext);
  const chips = k => {
    const extra = [...new Set(ds.map(d => d[k]).filter(Boolean))].filter(v => !F[k].some(f => bkey(f) === bkey(v))).sort((a, b) => a.localeCompare(b, "nl"));
    return [...F[k], ...extra].map(v => `<label${nu.some(d => d[k] === v) ? "" : ' class="none"'}><input type="checkbox" data-k="${k}" value="${esc(v)}"${P?.[k]?.includes(v) ? " checked" : ""}><span>${esc(v)}</span></label>`).join("");
  };
  for (const k of Object.keys(F)) html = html.replace(`<div class="chips" id="f-${k}"></div>`, () => `<div class="chips" id="f-${k}">${chips(k)}</div>`);
  // Niet-gebruikte filters achter 'Meer filters', al in de HTML
  const veld = k => (html.match(new RegExp(`<fieldset><legend>[^<]*</legend><div class="chips" id="f-${k}">[\\s\\S]*?</div></fieldset>`)) || [])[0];
  const vol = ["shop", "brand", "sys", "type"], gebruikt = vol.filter(k => P?.[k]?.length);
  const weg = label ? (gebruikt.length && gebruikt.length < 4 ? vol.filter(k => !gebruikt.includes(k)) : []) : ["brand", "sys"];
  const stukken = weg.map(veld).filter(Boolean);
  if (stukken.length === weg.length && weg.length) {
    stukken.forEach(s => { html = html.replace(s, () => ""); });
    const d = `<details class="morefilters"><summary>Meer filters: ${weg.map(k => NAMEN[k]).join(", ")}</summary>${stukken.join("")}</details>`;
    html = html.replace('<div class="bar">', () => d + '<div class="bar">');
  }
  if (erIsVolgende) html = html.replace('aria-label="Periode" hidden>', 'aria-label="Periode">');
  html = html.replace('<small id="n-nu"></small>', `<small id="n-nu">(${hier.length})</small>`).replace('<small id="n-next"></small>', `<small id="n-next">(${straks.length})</small>`);
  // Telregel en sorteervak
  const mech = d => d.deal.startsWith("Volume") ? "Volume voordeel" : /^Nu voor/.test(d.deal) ? "Actieprijs" : d.deal;
  const g = new Set(hier.map(d => [d.shop, d.brand, d.type, mech(d), d.until, d.nodisc ? "n" : "", d.noprice ? "p" : "", d.compat ? "c" : "", d.vertuo ? "v" : "", d.decaf ? "d" : ""].join("|"))).size;
  const eenheden = [...new Set(hier.filter(d => d.pp != null).map(d => d.pu))], pp = /window\.SORT="pp"/.test(html);
  html = html.replace('<strong id="count" aria-live="polite"></strong>', () => `<strong id="count" aria-live="polite">${g} ${g === 1 ? "aanbieding" : "aanbiedingen"}${hier.length !== g ? `<span class="cp"> · ${hier.length} producten</span>` : ""}</strong>`);
  if (hier.length >= 2 && eenheden.length) html = html.replace('<div class="sortrow" id="sortrow" hidden>', '<div class="sortrow" id="sortrow">').replace('<select id="sort"></select>', () => `<select id="sort"><option value="korting">Hoogste korting</option><option value="pp"${eenheden.length === 1 ? "" : " disabled"}${pp ? " selected" : ""}>${eenheden.length === 1 ? "Laagste prijs per " + eenheden[0] : "Laagste prijs (kies eerst één soort koffie)"}</option></select>`);
  if (!gebruikt.length) html = html.replace('<button class="link" id="reset" type="button">', '<button class="link" id="reset" type="button" hidden>');
  return html;
}
