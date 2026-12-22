// Sectie Koffiemachines (preview 16 nov 2026, plan Maurits): /koffiemachines/ met keuzehulp en kostenvergelijking,
// en per soort een pagina met "Onze 3 keuzes" (volautomaat, Nespresso, Senseo, Dolce Gusto, filterkoffie).
// Schakelaar: koffiemachines.json ("aan"). Uit, of geen coolblue.json = de site is letter voor letter gelijk aan daarvoor.
// De machines komen uit de Coolblue-feed (via Awin), die feed-coolblue.mjs elke nacht in coolblue.json zet (niet in git).
// Knoppen naar Coolblue zijn partnerlinks (commissie per verkoop): alleen via /go/ (extra-paginas.mjs), met één melding adNotice() boven elk blok.
// Geen scripts, pixels of banners van Awin of Coolblue; teksten schrijven we zelf (alleen de productfoto komt uit de feed).
// Alleen voor testen en previews: KB_KM=<pad> (ander instellingenbestand) en KB_KM_FEED=<pad> (ander feedbestand).
import fs from "node:fs";
import path from "node:path";
import { GO_ON, goHref, adLink, adNotice, AD_CSS, partsOf, addGoLinks, addPartnerWinkel, writeGoPages, addPrivacyNote } from "./extra-paginas.mjs";
import { nieuwsbriefMachine } from "./nieuwsbrief-blok.mjs";
import { rmSoort } from "./roastmarket.mjs";
import { feedbackClickJs } from "./feedback.mjs"; // klikken op partnerlinks tellen (ontbrak sinds 8 dec)
// 8 dec (plan €1.000, akkoord Maurits): wie een volautomaat of pistonmachine kiest, heeft verse bonen nodig. Het Roastmarket-blok (bonen) staat op die
// soortpagina's en de modelpagina's van die soorten, ná de supermarktlink en de zondagmail (eerst onze eigen koffieaanbiedingen). Geen feed = geen blok.
const RM_SOORTEN = ["volautomaat", "pistonmachine"];
function rmMachine(k) {
  if (!RM_SOORTEN.includes(k)) return "";
  const rm = rmSoort("bonen");
  if (!rm) return "";
  return `<style>${rm.css}.km .rmsec{margin-top:26px}</style>` + rm.block.replace(/<h2>[^<]*<\/h2>/, `<h2>Verse bonen voor je ${esc(SOORT[k].kort)}</h2>`);
}
import { isCombo } from "./nudge.mjs";
import { kiesPin } from "./pins.mjs";

const SITE = "https://koffieboonus.nl";
export const KM_URL = "/koffiemachines/";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const js = v => JSON.stringify(v).replace(/</g, "\\u003c");
const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { if (fs.existsSync(file)) console.warn(`Kan ${file} niet lezen: ${e.message}`); return fallback; } };
const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, "en").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const eur = n => "€" + n.toFixed(2).replace(".", ",");
const eur0 = n => "€" + Math.round(n).toLocaleString("nl-NL");
const eurP = n => (Number.isInteger(n) ? eur0(n) : eur(n)); // machineprijs: €349 of €349,99

const CFG = readJson(process.env.KB_KM || "koffiemachines.json", { aan: false });
const CUPS_DAY = Number(CFG.kopjes_per_dag) > 0 ? Number(CFG.kopjes_per_dag) : 3;
const YEARS = Number(CFG.jaren) > 0 ? Number(CFG.jaren) : 3;
const GRAM = Number(CFG.gram_per_kopje) > 0 ? Number(CFG.gram_per_kopje) : 8;
const WINKEL = CFG.winkel || "Coolblue", NETWERK = CFG.netwerk || "Awin";

// ---------- vaste teksten per soort (eigen woorden) ----------
// f = welke supermarktkoffie in deze machine past (zelfde filters als build.mjs), unit = prijs per kilo/cup/pad.
const SOORT = {
  volautomaat: {
    label: "Volautomaat", kort: "volautomaat", machine: "een volautomaat", chart: "Volautomaat", een: "een volautomaat", term: "Koffiemachine met bonen aanbieding", mv: ["volautomaat", "volautomaten"],
    f: { type: "Bonen" }, unit: "kilo", page: "/koffiebonen/", word: "bonen", fit: ["zwart", "espresso", "melk"],
    uitleg: "Een volautomaat maalt voor elk kopje verse bonen en zet dan espresso, koffie of (met een melksysteem) cappuccino. Duurder om te kopen, maar per kopje het goedkoopst.",
    voorwie: "Voor wie elke dag meerdere kopjes drinkt en van verse koffie houdt.",
    tips: [
      ["Met of zonder melksysteem?", "Drink je vaak cappuccino of latte, kies dan een machine die zelf melk opschuimt. Drink je vooral zwart, dan betaal je voor een melksysteem iets wat je niet gebruikt."],
      ["Kijk hoe je hem schoonmaakt", "Een zetgroep die eruit kan, kun je zelf onder de kraan afspoelen. Een melksysteem met weinig losse delen is sneller schoon."],
      ["Ontkalken hoort erbij", "Elke volautomaat moet je af en toe ontkalken. Een waterfilter maakt dat minder vaak nodig, maar die filters kosten ook geld."],
      ["Reken met de prijs per kopje", "Met bonen in de aanbieding kost een kopje vaak maar een paar cent. Daardoor verdien je een duurdere machine na een paar jaar terug, vergeleken met cups."],
      ["Geluid", "Elke volautomaat maakt geluid bij het malen. Staat hij in een open keuken, let dan op wat andere kopers over het geluid zeggen."],
    ],
  },
  nespresso: {
    label: "Nespresso", kort: "Nespresso", machine: "een Nespresso-machine", chart: "Nespresso", een: "een Nespresso", term: "Nespresso machine aanbieding", mv: ["Nespresso-machine", "Nespresso-machines"],
    f: { sys: "Nespresso", type: "Cups" }, unit: "cup", page: "/nespresso/", word: "cups", fit: ["zwart", "espresso", "melk"],
    uitleg: "Een Nespresso zet espresso en lungo met een cup. Snel, schoon en klein. In deze machines (Original) passen ook de cups van supermarktmerken.",
    voorwie: "Voor wie 1 of 2 kopjes per dag drinkt en het makkelijk wil hebben.",
    tips: [
      ["Original of Vertuo?", "Wij laten alleen Original-machines zien. Daarin passen ook goedkope cups van supermarkten. In een Vertuo passen alleen de dure Vertuo-cups."],
      ["Melk erbij?", "Sommige machines hebben een melkopschuimer erbij. Los kopen kan ook, maar samen is vaak goedkoper."],
      ["Reken met de prijs per cup", "De machine is goedkoop, de cups niet. Met cups in de aanbieding scheelt het per jaar flink."],
      ["Klein waterreservoir", "Kleine machines hebben een klein waterreservoir. Drink je meer dan een paar kopjes per dag, dan vul je vaak bij."],
    ],
  },
  "dolce-gusto": {
    label: "Dolce Gusto", kort: "Dolce Gusto", machine: "een Dolce Gusto-machine", chart: "Dolce Gusto", een: "een Dolce Gusto", term: "Dolce Gusto apparaat aanbieding", mv: ["Dolce Gusto-machine", "Dolce Gusto-machines"],
    f: { sys: "Dolce Gusto", type: "Cups" }, unit: "cup", page: "/dolce-gusto/", word: "cups", fit: ["zwart", "espresso", "melk"], melk2: true,
    uitleg: "Een Dolce Gusto maakt met cups niet alleen koffie, maar ook cappuccino, latte en chocolademelk. De machines zijn goedkoop.",
    voorwie: "Voor wie afwisseling wil, of een huis met ook theedrinkers en kinderen die chocolademelk lusten.",
    tips: [
      ["Melkdranken kosten twee cups", "Voor een cappuccino of latte gebruik je vaak een koffiecup én een melkcup. Per kopje betaal je dan het dubbele."],
      ["Handmatig of automatisch", "Bij een handmatige machine stop je zelf het water. Bij een automatische stel je de hoeveelheid in en loopt hij vanzelf vol."],
      ["Supermarktcups passen ook", "Cups met ‘geschikt voor Dolce Gusto’ op de verpakking passen ook. Die zijn vaak goedkoper."],
      ["Reken met de prijs per cup", "Een Dolce Gusto is per kopje de duurste soort. Drink je veel, dan is een andere machine na een tijdje goedkoper."],
    ],
  },
  senseo: {
    label: "Senseo", kort: "Senseo", machine: "een Senseo", chart: "Padmachine", een: "een padmachine (Senseo)", term: "Senseo apparaat aanbieding", mv: ["padmachine", "padmachines"],
    f: { sys: "Senseo", type: "Pads" }, unit: "pad", page: "/senseo/", word: "pads", fit: ["zwart"],
    uitleg: "Een padmachine zoals de Senseo zet met een koffiepad in een halve minuut een mild kopje koffie. Goedkoop om te kopen en simpel in gebruik.",
    voorwie: "Voor wie gewone zwarte koffie drinkt en geen gedoe wil.",
    tips: [
      ["Eén of twee kopjes tegelijk", "Bijna elke padmachine zet 1 of 2 kopjes tegelijk. Voor een grote mok gebruik je twee pads."],
      ["Pads van elk merk", "Gewone koffiepads van supermarktmerken passen in een Senseo. Die zijn vaak in de aanbieding."],
      ["Ontkalken", "Ook een padmachine moet je af en toe ontkalken. Sommige machines geven een seintje als het tijd is."],
      ["Geen espresso", "Een padmachine zet geen echte espresso. Wil je dat wel, kijk dan naar een volautomaat of Nespresso."],
    ],
  },
  pistonmachine: {
    label: "Pistonmachine", kort: "pistonmachine", machine: "een pistonmachine", chart: "Pistonmachine", een: "een pistonmachine (espresso)", term: "Pistonmachine (espressomachine) aanbieding", mv: ["pistonmachine", "pistonmachines"],
    f: { type: "Bonen" }, unit: "kilo", page: "/koffiebonen/", word: "bonen", fit: ["espresso", "melk"],
    uitleg: "Een pistonmachine is een espressomachine zoals in de koffiebar: je doet gemalen koffie in de zeefhouder, drukt die aan en zet zelf je espresso. Melk schuim je op met het stoompijpje. Meer werk dan een volautomaat, maar je bepaalt alles zelf.",
    voorwie: "Voor wie het zetten zelf leuk vindt en espresso of cappuccino wil zoals in de koffiebar.",
    tips: [
      ["Met of zonder molen?", "Espresso is het lekkerst met vers gemalen bonen. Heeft de machine geen molen, dan koop je gemalen espressokoffie of een losse molen. Reken die molen mee in je budget."],
      ["Het kost oefening", "Maling, hoeveelheid en aandrukken bepalen samen de smaak. De eerste weken ben je aan het proberen. Vind je dat niets, kijk dan naar een volautomaat."],
      ["Melk opschuimen", "Met het stoompijpje maak je zelf melkschuim voor cappuccino of latte. Dat vraagt wat handigheid; sommige machines doen het automatisch."],
      ["Reken met de prijs per kopje", "Met bonen in de aanbieding kost een espresso maar een paar cent. Per kopje is dat veel goedkoper dan cups."],
      ["Schoonmaken", "Na elk kopje spoel je de zeefhouder om en blaas je het stoompijpje door. Ook een pistonmachine moet je af en toe ontkalken."],
    ],
  },
  filterkoffie: {
    label: "Filterkoffie", kort: "filterkoffie", machine: "een filterkoffiezetapparaat", chart: "Filterkoffie", een: "een filterkoffiezetapparaat", term: "Koffiezetapparaat aanbieding", mv: ["filterkoffiezetapparaat", "filterkoffiezetapparaten"],
    f: { type: "Gemalen koffie" }, unit: "kilo", page: "/gemalen-koffie/", word: "gemalen koffie", fit: ["zwart"],
    uitleg: "Een filterkoffiezetapparaat zet in één keer een hele kan koffie met gewone gemalen koffie. Goedkoop in aanschaf en per kopje.",
    voorwie: "Voor wie veel zwarte koffie drinkt, of vaak bezoek heeft.",
    tips: [
      ["Glazen kan of thermoskan", "Op een warmhoudplaat wordt koffie na een half uur bitter. In een thermoskan blijft hij langer lekker."],
      ["Hoeveel kopjes?", "Kijk hoeveel kopjes er in één keer in gaan. Een grote kan is handig als je veel drinkt of bezoek hebt."],
      ["Gaat hij vanzelf uit?", "Een machine die na een tijdje vanzelf uitgaat, is veiliger en zuiniger."],
      ["Goedkoop per kopje", "Met gemalen koffie in de aanbieding kost een kopje maar een paar cent."],
    ],
  },
};
const SOORT_KEYS = Object.keys(CFG.soorten || {}).filter(k => SOORT[k]);
const DRINK = { zwart: "Zwarte koffie", espresso: "Espresso", melk: "Met melk" };

// ---------- feed: machines per soort ----------
const FEED = CFG.aan === true ? readJson(process.env.KB_KM_FEED || CFG.feed_bestand || "coolblue.json", null) : null;
const BY = {}; // soort -> [product]
if (FEED && Array.isArray(FEED.products)) {
  const rx = s => (s ? new RegExp(s, "i") : null);
  for (const p of FEED.products) {
    if (!p || typeof p.name !== "string" || !(p.price > 0) || !p.id || !/^https:\/\//.test(p.link || "")) continue;
    const t = p.name + " " + (p.cat || "");
    for (const k of SOORT_KEYS) {
      const s = CFG.soorten[k];
      if (!rx(s.herkennen)?.test(t)) continue;
      if (!rx(s.niet)?.test(t)) (BY[k] = BY[k] || []).push(p); // bijv. Vertuo: past niet bij de supermarktcups, dus helemaal niet tonen
      break;
    }
  }
}
const ACTIVE = SOORT_KEYS.filter(k => (BY[k] || []).length);
export const KM_ON = CFG.aan === true && ACTIVE.length > 0;
if (CFG.aan === true) console.log(KM_ON ? `Koffiemachines: aan, ${ACTIVE.map(k => `${k} ${BY[k].length}`).join(", ")}` : "Koffiemachines: staat aan, maar er is geen (bruikbare) coolblue.json. Sectie overgeslagen.");
if (KM_ON && !GO_ON) console.warn("Koffiemachines: partnerlinks (/go/) staan uit, dus de kaartjes krijgen geen knop 'Bekijk bij Coolblue'.");
const urlOf = k => `${KM_URL}${k}/`;
export const KM_SLUG = KM_ON ? "koffiemachines" : null; // vast adres: geen merk mag dit innemen

// ---------- rekenen ----------
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))]; };
const match = (d, f) => (!f.type || d.type === f.type) && (!f.sys || d.sys === f.sys);
// Goedkoopste aanbieding van deze week voor de koffie die in deze machine past -> prijs per kopje.
function cheapest(k, deals) {
  const s = SOORT[k];
  const ok = deals.filter(d => match(d, s.f) && d.pp != null && d.pu === s.unit && !isCombo(d) && !d.vertuo && !d.next);
  if (!ok.length) return null;
  const lo = ok.reduce((m, d) => (d.pp < m.pp ? d : m));
  return { d: lo, cpk: s.unit === "kilo" ? lo.pp * GRAM / 1000 : lo.pp };
}
const isMelk = p => /melk|latte|cappuccino|milk|lattego|opschuim/i.test(p.name + " " + (p.desc || ""));
const isMolen = p => /(?:ingebouwde|geïntegreerde|conische|eigen) (?:bonen)?molen|bonenmolen|maalt (?:de |je )?(?:verse )?bonen|barista (?:express|pro|touch)|la specialista|oracle/i.test(p.name + " " + (p.desc || ""));
const isCompact = p => /compact|mini\b|slim|smal|klein|stil/i.test(p.name + " " + (p.desc || ""));
const num = s => parseFloat(String(s).replace(",", "."));

// Kenmerken in gewone taal, in onze eigen woorden. Alleen getallen en functies uit de feed, nooit de tekst van de winkel.
function kenmerken(p, k) {
  const t = p.name + " " + (p.desc || ""), out = [];
  const add = s => { if (s && !out.includes(s)) out.push(s); };
  let m;
  if (k === "volautomaat" || k === "nespresso") {
    // 22 dec: 'cappuccino met één knop' stond ook bij machines met een stoompijpje (De'Longhi Magnifica S). Nu alleen als de winkeltekst een eigen melksysteem noemt.
    const stoom = /stoompijp|stoomlans/i.test(t), melksysteem = /melkreservoir|melksysteem|melkkan met|lattecrema|lattego|autocappuccino|automatisch(?:e)? melk|(?:1|één|een) druk[^.]*(?:cappuccino|melk|latte)|(?:cappuccino|melk|latte)[^.]*(?:1|één|een) druk/i.test(t);
    if (k === "nespresso") { if (isMelk(p)) add("Met melkopschuimer voor cappuccino"); }
    else if (melksysteem) add("Maakt zelf melkschuim: cappuccino met één knop");
    else if (stoom) add("Stoompijpje om zelf melk op te schuimen");
    if ((m = t.match(/(\d{1,2})\s*(?:verschillende\s+)?(?:dranken|koffiespecialiteiten|recepten|koffievariaties|koffiesoorten)/i)) && +m[1] >= 2 && +m[1] <= 40) add(`${m[1]} soorten koffie met één knop`);
  }
  if (k === "pistonmachine") {
    if (isMolen(p)) add("Ingebouwde molen: maalt verse bonen");
    if (/stoompijp|stoomlans|melkopschuim/i.test(t)) add("Stoompijpje om zelf melk op te schuimen");
    if (/dual boiler|twee boilers|2 boilers/i.test(t)) add("Twee boilers: tegelijk zetten en opschuimen");
    if ((m = t.match(/(?:binnen|in) (\d{1,2}) seconden (?:op temperatuur|opgewarmd|warm|klaar)/i)) && +m[1] <= 60) add(`In ${m[1]} seconden warm`);
  }
  if ((m = t.match(/bonen(?:reservoir|bak|container|houder)[^.\d]{0,30}(\d{2,4})\s*(?:g\b|gram)/i)) && +m[1] >= 100 && +m[1] <= 700) add(`Bonenbak van ${m[1]} gram`);
  if ((m = t.match(/water(?:reservoir|tank|bak)[^.\d]{0,30}(\d(?:[.,]\d{1,2})?)\s*(?:l\b|liter)/i)) && num(m[1]) >= 0.3 && num(m[1]) <= 4) add(`Waterreservoir van ${String(num(m[1])).replace(".", ",")} liter`);
  if (k === "filterkoffie" && (m = t.match(/(\d{1,2})\s*(?:kopjes|koppen)/i)) && +m[1] >= 2 && +m[1] <= 20) add(`Zet tot ${m[1]} kopjes in één keer`);
  if (k === "filterkoffie" && /thermos/i.test(t)) add("Thermoskan: koffie blijft warm zonder bitter te worden");
  if (/2 kopjes tegelijk|twee kopjes tegelijk/i.test(t) && k !== "filterkoffie") add("Zet 2 kopjes tegelijk");
  if (/automatische? uitschakel|schakelt (?:zichzelf |automatisch )?uit|auto[- ]?off/i.test(t)) add("Gaat vanzelf uit");
  if (/\bapp\b|bluetooth|wifi|wi-fi/i.test(t)) add("Ook te bedienen met een app");
  if (p.ship === 0) add("Gratis bezorgd");
  return out;
}

// Keuze-regel (zonder vastgezette machine in koffiemachines.json "keuzes"):
//  Onze keuze  = in de middelste prijsband (tussen 25% en 75% van de prijzen) de machine met de meeste herkende kenmerken,
//                +1 punt als hij nu in de aanbieding is; bij gelijkspel de goedkoopste. Geen enkele rol voor vergoeding.
//  Goedkoopst  = laagste prijs (niet getoond als Onze keuze zelf al de goedkoopste is).
//  Derde       = 'melk': naam/omschrijving noemt melk, latte of cappuccino; 'compact': noemt compact, mini, slim of stil. Anders geen derde.
function choose(k) {
  const list = BY[k] || [], pins = (CFG.keuzes || {})[k] || {}, s = CFG.soorten[k] || {};
  const used = new Set(), out = [];
  const pinOf = slot => { const pn = pins[slot]; if (!pn || !pn.id) return null; const p = kiesPin(pn, list); if (!p) console.warn(`koffiemachines.json: vastgezette ${slot} (${k}) id ${pn.id} niet in de feed, ook geen reservekleur; de regel kiest.`); else if (String(p.id) !== String(pn.id)) console.log(`koffiemachines: ${slot} (${k}) uitverkocht, reservekleur ${p.id} (${p.name}).`); return p ? { p, pin: pn } : null; };
  const score = p => kenmerken(p, k).length + (p.rrp ? 1 : 0);
  const prices = list.map(p => p.price), lo = pct(prices, 0.25), hi = pct(prices, 0.75);
  const free = l => l.filter(p => !used.has(p.id));
  const best = l => [...l].sort((a, b) => score(b) - score(a) || a.price - b.price)[0];
  // 1. Onze keuze
  let top = pinOf("onze_keuze");
  if (!top) { const band = free(list.filter(p => p.price >= lo && p.price <= hi)); const p = best(band.length ? band : free(list)); top = p ? { p } : null; }
  if (top) { used.add(top.p.id); out.push({ slot: "onze_keuze", badge: "Onze keuze", ...top }); }
  // 2. Goedkoopst
  let cheap = pinOf("goedkoopst");
  const minP = Math.min(...prices);
  if (!cheap) { const p = free(list).sort((a, b) => a.price - b.price)[0]; cheap = p && !(top && top.p.price <= p.price) ? { p } : null; }
  // 10 dec: een vastgezette 'goedkoopste' heet alleen 'Goedkoopst' als hij dat vandaag echt is (op €1 na); anders 'Voordelige keuze'. Prijzen schuiven elke dag.
  if (cheap && !used.has(cheap.p.id)) { used.add(cheap.p.id); const echt = cheap.p.price <= minP + 1; if (!echt) console.warn(`koffiemachines: vastgezette goedkoopste (${k}) kost ${cheap.p.price}, goedkoopste in de feed ${minP}: label 'Voordelige keuze'.`); out.push({ slot: "goedkoopst", badge: echt ? "Goedkoopst" : "Voordelige keuze", ...cheap }); }
  // 3. Voor melkdrinkers / Stil en compact
  const kind = ["melk", "compact", "molen"].includes(s.derde) ? s.derde : "";
  let third = kind ? pinOf("derde") : null;
  if (kind && !third) { const p = best(free(list.filter(kind === "melk" ? isMelk : kind === "molen" ? isMolen : isCompact))); third = p ? { p } : null; }
  if (third && !used.has(third.p.id)) { used.add(third.p.id); out.push({ slot: "derde", badge: kind === "melk" ? "Voor melkdrinkers" : kind === "molen" ? "Met ingebouwde molen" : "Stil en compact", ...third }); }
  return { picks: out, topIsCheapest: !!top && top.p.price <= minP };
}

// ---------- opmaak ----------
const KM_CSS = [
  ":root{--kmm:#4E341B;--kmk:#C9A77F;--kmt:#EFE5D0;--kmsoft:#F4EEDF}",
  '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--kmm:#E9D3B0;--kmk:#8C6A47;--kmt:#2E241B;--kmsoft:#261D15}}',
  ':root[data-theme="dark"]{--kmm:#E9D3B0;--kmk:#8C6A47;--kmt:#2E241B;--kmsoft:#261D15}',
  // Menu in de kop, onder de naam: twee tekstlinks, de actieve donker met een oranje streep die op de lijn onder de kop staat.
  ".kmnav{display:flex;gap:22px;margin:6px 0 -20px;font-size:15px;font-weight:600;line-height:1.3}",
  ".kmnav a{display:block;padding:2px 0 9px;border-bottom:3px solid transparent;color:var(--mute);text-decoration:none}.kmnav a.on{color:var(--title);border-bottom-color:var(--orange)}.kmnav a:not(.on):hover{color:var(--ink)}.kmnav a:focus-visible{outline:3px solid var(--orange);outline-offset:2px}",
  "@media (max-width:860px){.kmnav{gap:18px;margin:2px 0 -10px;font-size:14.5px}.kmnav a{padding:1px 0 5px}}",
  ".kmbf{list-style:none;margin:0;padding:0;display:grid;gap:10px}.kmbf li{display:grid;grid-template-columns:64px minmax(0,1fr);gap:4px 12px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.kmbf img{width:64px;height:72px;object-fit:contain;background:#fff;border-radius:6px}.kmbf strong{display:block;color:var(--ink)}.kmbf .kmbtn{grid-column:1/-1;justify-self:start;margin-top:4px}.kmbf s{color:var(--mute);margin-right:4px}.nw{white-space:nowrap}",
  ".kmbtn{display:inline-block;background:var(--brown);color:var(--brownink);font-weight:700;border-radius:10px;padding:10px 16px;text-decoration:none}.kmbtn:hover,.kmbtn:focus-visible{text-decoration:underline}",
  ".kmsale{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:5px;background:var(--deal);color:var(--dealink);font-size:12px;font-weight:700;vertical-align:2px;white-space:nowrap}",
  ".kmback{background:var(--kmsoft);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:24px 0 0;max-width:720px}.kmback p{margin:0}.kmback strong{color:var(--title)}.kmback a{display:inline-block;margin-top:6px;color:var(--ink);font-weight:700}",
].join("");
// koffiemachines.json "compacte_tabbalk": de tabbalk 'Nu in de aanbieding / Volgende week' op de telefoon op één regel,
// zodat het menu in de kop (Koffie | Koffiemachines) het eerste aanbod niet verder omlaag duwt. Gekozen tabblad blijft oranje.
const TAB_CSS = "@media (max-width:860px){.tabs{gap:6px;margin:0 0 14px;flex-wrap:nowrap}.tabs button{flex:1 1 auto;padding:7px 8px;font-size:14.5px;border-radius:10px;white-space:nowrap;line-height:1.3}.tabs small{margin-left:3px;font-size:13px}}@media (max-width:374px){.tabs button{font-size:13.5px;padding:7px 5px}.tabs small{font-size:12px}}@media (max-width:339px){.tabs button{white-space:normal}}";
const PAGE_CSS = [
  ".kmlead{margin:0;max-width:70ch}.nw{white-space:nowrap}.km h2{font-size:20px;color:var(--title);margin:30px 0 10px}.km h3{margin:0}.km p{max-width:70ch}",
  ".kmq{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:0 0 10px}.kmq legend{float:left;width:100%;font-weight:700;font-size:17px;margin:0 0 8px;padding:0}.kmq legend+*{clear:both}.kmq legend small{display:block;font-weight:400;font-size:13px;color:var(--mute)}.kmq fieldset{margin:0}.kmq .chips{position:relative;flex-wrap:wrap;overflow:visible;margin:0;padding:0}",
  "@media (min-width:860px){.kmqs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 10px}.kmqs .kmq{margin:0}}.kmres{background:var(--kmsoft);border-left:4px solid var(--orange);border-radius:8px;padding:12px 14px;margin:0 0 10px;max-width:none}.kmres[hidden]{display:none}.kmres strong{color:var(--title)}.kmres a{color:var(--ink);font-weight:700}",
  ".kmcost{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:0}.kmcost>p{margin:0 0 8px;font-size:14px;color:var(--mute)}",
  ".kmbars{list-style:none;margin:0;padding:0}.kmbars li{display:grid;grid-template-columns:7.2em minmax(0,1fr) 4.2em;align-items:center;gap:8px;margin:7px 0;font-size:15px}.kmbars li.on span:first-child{font-weight:700}",
  ".kmbar{position:relative;height:16px;border-radius:4px;background:var(--kmt);overflow:hidden}.kmbar i{position:absolute;top:0;bottom:0;left:0;background:var(--kmm)}.kmbar b{position:absolute;top:0;bottom:0;background:var(--kmk)}.kmbars .v{text-align:right;font-weight:700}",
  ".kmkey{display:flex;flex-wrap:wrap;gap:4px 14px;margin:8px 0 0;font-size:13px;color:var(--mute)}.kmkey i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}",
  ".kmsoort{display:grid;gap:10px;margin:0;padding:0;list-style:none}@media (min-width:700px){.kmsoort{grid-template-columns:1fr 1fr}}",
  ".kmsoort a{display:block;height:100%;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;color:var(--ink);text-decoration:none}.kmsoort a:hover,.kmsoort a:focus-visible{border-color:var(--ink)}.kmsoort strong{font-size:17px;color:var(--title)}.kmsoort a>span{display:block;font-size:14px;color:var(--mute)}.kmsoort em{font-style:normal;font-weight:600;color:var(--ink)}",
  ".kmcards{display:grid;gap:12px}@media (min-width:860px){.kmcards{grid-template-columns:repeat(3,minmax(0,1fr));align-items:start}}",
  ".kmc{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;display:grid;grid-template-columns:84px minmax(0,1fr);gap:4px 12px;scroll-margin-top:12px}.kmc.top{border:2px solid var(--orange);padding:11px 13px}",
  ".kmb{grid-column:1/-1;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--mute)}.kmc.top .kmb{color:var(--orange)}",
  ".kmimg{width:84px;height:96px;border-radius:8px;background:#fff;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;overflow:hidden}.kmimg img{max-width:100%;max-height:100%;object-fit:contain}",
  ".kmc h3{font-size:17px;line-height:1.3;color:var(--ink);overflow-wrap:anywhere}.kmp{margin:4px 0;font-size:19px;font-weight:700}.kmp s{font-size:14px;font-weight:400;color:var(--mute);margin-right:4px}",
  ".kmc ul{margin:4px 0;padding-left:18px;font-size:15px}.kmc li{margin:0 0 2px}.kmcpk{margin:4px 0 0;font-size:14px;font-weight:600;color:color-mix(in srgb,var(--ok) 60%,var(--ink))}",
  ".kmcon{grid-column:1/-1;margin:6px 0 0;font-size:14px;color:var(--mute)}.kmgo{grid-column:1/-1;margin-top:8px}",
  ".kmnote{font-size:13px;color:var(--mute);margin:8px 0 0}.kmcoffee{display:block;margin:16px 0 0;background:var(--kmsoft);border:1px solid var(--line);border-radius:12px;padding:12px 14px;color:var(--ink);font-weight:700;text-decoration:none;max-width:720px}.kmcoffee:hover{border-color:var(--ink)}",
  ".kmtips h3{font-size:16px;color:var(--title);margin:14px 0 2px}.kmtips p{margin:0}",
  ".kmt3{color:var(--ink);font-weight:400}.kmrate,.kmkl{margin:2px 0 0;font-size:14px;color:var(--mute)}.kmster{color:var(--ink);font-weight:600;white-space:nowrap}.kmster span{color:var(--mute);font-weight:400}",
  // Merk- en modelpagina's: de hele lijst, inklapbaar, één regel per machine.
  ".kmall{margin:18px 0 0;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:0 14px}.kmall>summary{cursor:pointer;padding:12px 0;font-weight:700;color:var(--title);list-style-position:inside}.kmall>summary:focus-visible{outline:3px solid var(--orange);outline-offset:2px;border-radius:6px}.kmall[open]>summary{border-bottom:1px solid var(--line)}",
  ".kmrows{list-style:none;margin:0;padding:0}.kmrows li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:start;padding:10px 0;border-top:1px solid var(--line)}.kmrows li:first-child{border-top:0}.kmrows .kmn{color:var(--ink);font-weight:600}.kmrows small{display:block;font-weight:400;color:var(--mute);font-size:14px}.kmrows .kmpr{text-align:right;white-space:nowrap}.kmrows .kmpr s{color:var(--mute);margin-right:4px;font-size:14px}.kmrows .kmpr b{color:var(--title)}.kmrows .kmbtn{grid-column:1/-1;justify-self:start;padding:6px 12px;font-size:14px}@media (min-width:860px){.kmrows li{grid-template-columns:minmax(0,1fr) auto auto;align-items:center}.kmrows .kmbtn{grid-column:auto}}",
  "@media (max-width:480px){.kmc{grid-template-columns:72px minmax(0,1fr)}.kmimg{width:72px;height:84px}.kmbars li{grid-template-columns:6.4em minmax(0,1fr) 3.9em;font-size:14px}}",
].join("");
const ICON = `<svg width="40" height="54" viewBox="0 0 44 58" aria-hidden="true"><rect x="5" y="3" width="34" height="52" rx="6" fill="#6E5F53"/><rect x="11" y="10" width="22" height="8" rx="2" fill="#E8DCC2"/><rect x="16" y="30" width="12" height="7" rx="1" fill="#2B1B0E"/><rect x="12" y="44" width="20" height="5" rx="2" fill="#E8DCC2"/></svg>`;

const NAV_ANCHOR = '</p></div><button class="theme"';
const nav = on => `<nav class="kmnav" aria-label="Onderdelen van Koffieboonus"><a href="/"${on === "koffie" ? ' class="on" aria-current="true"' : ""}>Koffie</a><a href="${KM_URL}"${on === "machines" ? ' class="on" aria-current="true"' : ""}>Koffiemachines</a></nav>`;
// Menu in de kop van elke pagina + opmaak (alleen als de sectie aan staat en er machines zijn).
export function kmInject(tpl) {
  if (!KM_ON) return tpl;
  if (!tpl.includes(NAV_ANCHOR)) { console.warn("koffiemachines.mjs: plek voor het menu in de kop niet gevonden, geen menu."); return tpl; }
  return tpl.replace(NAV_ANCHOR, () => "</p>" + nav("koffie") + "</div><button class=\"theme\"").replace("</style>", () => KM_CSS + (CFG.compacte_tabbalk === true ? TAB_CSS : "") + (GO_ON ? AD_CSS : "") + "</style>");
}

// Rustig blok onderaan /nespresso/, /dolce-gusto/, /senseo/ en /koffiebonen/: naar onze eigen soortpagina (GEEN partnerlink).
export function kmBack(url, deals) {
  if (!KM_ON) return "";
  const k = (CFG.koppeling || {})[url];
  if (!k || !ACTIVE.includes(k)) return "";
  const s = SOORT[k], c = cheapest(k, deals);
  const kop = k === "volautomaat" ? "Koffiebonen, maar nog geen volautomaat?" : `Nog geen ${s.label}, of toe aan een nieuwe?`;
  const prijs = c ? ` Met de ${s.word} van deze week kost een kopje vanaf ${eur(c.cpk)}.` : "";
  const verg = k === "volautomaat" ? "Vergelijk een volautomaat met cups of pads." : k === "senseo" ? "Vergelijk hem met een volautomaat of filterkoffie." : "Vergelijk hem met een volautomaat of padmachine.";
  return `<aside class="kmback"><p>☕ <strong>${esc(kop)}</strong>${esc(prijs)} ${esc(verg)}</p><a href="${urlOf(k)}">Zo kies je een machine ›</a></aside>`;
}

// ---------- keuzes en partnerlinks (bij het laden, zodat ook de Black Friday-pagina ze kan gebruiken) ----------
// Elke getoonde machine krijgt een eigen /go/coolblue-<naam>/ (alleen als de partnerlinks aan staan, anders geen knop).
const GO_IDS = new Map(), GO_TAKEN = new Set();
// Knoppen gaan rechtstreeks naar de Awin-link van de machine (besluit 19 nov: geen tussenscherm). De eigen anonieme teller telt de klik
// via data-w ("Coolblue: <machine>"), net als bij Roastmarket; die klikken tellen apart op het dashboard, niet bij de supermarktklikken.
function goOf(p) { return GO_ON && /^https:\/\//.test(p.link || "") ? "m-" + slug(p.name) : null; }
const kmLink = p => goOf(p) ? `<a class="kmbtn" href="${esc(p.link)}" target="_blank" rel="sponsored nofollow noopener" data-w="${esc(`${WINKEL}: ${p.name}`)}">${esc(`Bekijk bij ${WINKEL}`)}</a>` : "";
const PICKS = new Map();
if (KM_ON) for (const k of ACTIVE) { const ch = choose(k); ch.picks.forEach(pk => { pk.go = goOf(pk.p); }); PICKS.set(k, ch); }

// ---------- merk- en modelpagina's (besluit 8 dec, zoekwoordonderzoek: 'delonghi koffiemachine aanbieding', 'nespresso citiz aanbieding' enz.) ----------
// koffiemachines.json "merken" / "modellen": per pagina een naam en 'herkennen' (woorden in de productnaam); bij een model ook de soort.
// Alleen machines die al bij een soort horen tellen mee (dus geen molens of losse onderdelen). Minder dan min_machines_pagina (3)? Dan geen pagina.
const SOORT_OF = new Map();
if (KM_ON) for (const k of ACTIVE) for (const p of BY[k]) SOORT_OF.set(p.id, k);
const MIN_N = Number(CFG.min_machines_pagina) > 0 ? Number(CFG.min_machines_pagina) : 3;
const korting = p => (p.rrp && p.rrp > p.price ? Math.round((1 - p.price / p.rrp) * 100) : 0);
function groups(obj, kind) {
  return Object.entries(obj || {}).flatMap(([sl, g]) => {
    if (!g || !g.naam || !g.herkennen || SOORT[sl] || sl === "go") return [];
    let rx; try { rx = new RegExp(g.herkennen, "i"); } catch { console.warn(`koffiemachines.json: ${kind} ${sl}: 'herkennen' is geen geldige zoekregel`); return []; }
    const seen = new Set();
    const list = ACTIVE.flatMap(k => BY[k]).filter(p => rx.test(p.name) && (!g.soort || SOORT_OF.get(p.id) === g.soort) && !seen.has(p.id) && seen.add(p.id));
    const leeg = list.length < (Number(g.min) > 0 ? Number(g.min) : MIN_N);
    if (leeg) console.log(`Koffiemachines: ${kind} ${g.naam}: ${list.length} machine(s), te weinig: pagina blijft bestaan, maar uit Google (noindex) en niet in de sitemap`);
    return [{ sl, kind, g, leeg, list: list.sort((a, b) => a.price - b.price), url: `${KM_URL}${sl}/` }];
  });
}
const ALL_GROUPS = KM_ON ? [...groups(CFG.merken, "merk"), ...groups(CFG.modellen, "model")] : [];
const GROUPS = ALL_GROUPS.filter(G => !G.leeg); // in Google, in de sitemap en in de links
const LEGE_GROEPEN = ALL_GROUPS.filter(G => G.leeg); // vaste adressen zonder genoeg machines: melding + alternatieven, noindex
if (KM_ON && GROUPS.length) console.log(`Koffiemachines: merk/modelpagina's: ${GROUPS.map(G => `${G.sl} ${G.list.length}`).join(", ")}`);
export const KM_URLS = KM_ON ? [KM_URL, ...ACTIVE.map(urlOf), ...ALL_GROUPS.map(G => G.url)] : [];

// ---------- fase 2 (8 dec): kleuren samenvoegen, kosten over 3 jaar, beoordeling ----------
// Dezelfde machine in een andere kleur = één regel. Sleutel: naam zonder kleurwoorden en zonder kleurcode achter de laatste punt van het typenummer (EC685.BK -> EC685).
const KLEUR = /\b(?:zwart|wit|zilver|zilvergrijs|rood|blauw|grijs|groen|geel|roze|beige|cr[eè]me|creme|titanium|rvs|goud|brons|koper|antraciet|kersenrood|mat|matzwart|black truffle|black truffel|black stainless(?: steel)?|brushed stainless steel|stainless steel|almond nougat|sea salt|oyster shell|damson blue|olive|cream|white|black|silver|red|blue|grey|gray|pink)\b/gi;
const modelKey = p => (p.colour ? p.name.split(new RegExp(`\\s*\\b${p.colour.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i")).join(" ") : p.name).replace(/\b([A-Z]{1,5}\d{2,5}(?:\.\d{1,3})?)\.[A-Z]{1,4}\b/g, "$1").replace(KLEUR, "").replace(/[\s,/-]+$/, "").replace(/\s{2,}/g, " ").trim().toLowerCase();
// Per groep: de 'beste' uitvoering (grootste korting, anders goedkoopste) en hoeveel kleuren er zijn.
function perModel(list) {
  const m = new Map();
  for (const p of list) { const k = modelKey(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); }
  return [...m.values()].map(v => { const best = [...v].sort((a, b) => korting(b) - korting(a) || a.price - b.price)[0]; return { p: best, n: v.length, lo: Math.min(...v.map(x => x.price)), hi: Math.max(...v.map(x => x.price)), ids: new Set(v.map(x => x.id)) }; });
}
const kost3 = (p, x) => x && x.c ? p.price + CUPS_DAY * 365 * YEARS * x.c.cpk : null;
const ster = p => p.rating ? `<span class="kmster" title="Gemiddelde beoordeling van klanten van ${esc(WINKEL)}">★ ${String(p.rating).replace(".", ",")}${p.reviews ? ` <span>(${p.reviews})</span>` : ""}</span>` : "";
// Black Friday: de machines met de grootste prijsverlaging (volgens de normale prijs in de feed), hoogstens 3, uit verschillende soorten.
const BF_PICKS = [];
if (KM_ON) {
  const sale = ACTIVE.flatMap(k => BY[k].filter(p => p.rrp).map(p => ({ k, p, pct: 1 - p.price / p.rrp }))).sort((a, b) => b.pct - a.pct);
  const seenK = new Set();
  for (const x of sale) { if (BF_PICKS.length >= 3) break; if (seenK.has(x.k)) continue; seenK.add(x.k); x.go = goOf(x.p); BF_PICKS.push(x); }
}
// Privacyverklaring: de productfoto's laden rechtstreeks van Coolblue.
if (KM_ON && FEED.products.some(p => p.img)) addPrivacyNote(`<h2>Foto's van koffiemachines</h2><p>Op de pagina's over koffiemachines laden de productfoto's rechtstreeks van de servers van ${esc(WINKEL)}. Je browser maakt dan contact met ${esc(WINKEL)}, die daardoor je IP-adres ziet. We sturen daarbij niet mee van welke pagina je komt. Koffieboonus plaatst zelf geen cookies.</p>`);

// Stuk voor de Black Friday-pagina (black-friday.mjs). null als de sectie uit staat: dan blijft die pagina gelijk.
export function kmBlackFriday() {
  if (!KM_ON) return null;
  const intro = `<p>Welke machine past bij jou, en wat kost een kopje met de koffie van deze week? Dat zie je bij <a href="${KM_URL}">Koffiemachines kiezen en vergelijken</a>. En deze tips:</p>`;
  if (CFG.black_friday_blok !== true || !BF_PICKS.length) return { intro, block: "" }; // besluit 16 nov (optie A): standaard geen Coolblue-blok op de Black Friday-pagina
  const nBtn = BF_PICKS.filter(x => x.go).length;
  const li = BF_PICKS.map(x => `<li>${x.p.img ? `<img src="${esc(x.p.img)}" alt="" width="64" height="72" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : ICON}<div><strong>${esc(x.p.name)}</strong><span class="nw"><s>${eurP(x.p.rrp)}</s><b>${eurP(x.p.price)}</b></span><span class="kmsale">In de aanbieding</span><br><a href="${urlOf(x.k)}" style="color:var(--ink);font-size:14px">${esc(SOORT[x.k].label)}: ${(PICKS.get(x.k)?.picks.length || 0) > 1 ? `onze ${PICKS.get(x.k).picks.length} keuzes` : "onze keuze"} ›</a></div>${kmLink(x.p)}</li>`).join("");
  const block = `<section class="bfsec"><h2>Koffiemachines in de aanbieding bij ${esc(WINKEL)}</h2>${nBtn ? adNotice({ knop: nBtn === 1 ? "de knop" : "een knop", keuze: "welke machines we hier laten zien, bepalen wij zelf: per soort de grootste prijsverlaging" }) : ""}<ul class="kmbf">${li}</ul><p class="meta">${esc(WINKEL)} noemt de doorgestreepte prijs de normale prijs. Of dat ook de laagste prijs van de afgelopen 30 dagen is, weten we niet. Vergelijk daarom altijd even.</p></section>`;
  return { intro, block };
}

// ---------- pagina's ----------
// 10 dec (akkoord Maurits): titels en omschrijvingen met vaste maximale lengte, zodat Google ze niet afkapt of zelf herschrijft.
// Titel: de eerste kandidaat van maximaal 60 tekens (onderzoek Zyppy: titels van 51–60 tekens worden het minst herschreven).
// Titels bevatten bewust geen aantallen of prijzen: machineprijzen veranderen elke dag (±6% per dag), een titel moet weken kloppen.
const fitTitle = (...c) => c.find(t => t.length <= 60) || c.at(-1);
// Omschrijving: maximaal 155 tekens; te lang = laatste zin(nen) eraf, het belangrijkste staat vooraan.
function fitDesc(d, max = 155) {
  // Alleen splitsen op een punt mét spatie erna: '€1.119' is geen einde van een zin.
  let z = d.trim().split(/(?<=[.!?])\s+/);
  while (z.join(" ").length > max && z.length > 1) z = z.slice(0, -1);
  const t = z.join(" ");
  return t.length <= max ? t : t.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}
function page(tpl, { url, title, desc, trail, body, ld, script = "", noindex = false }) {
  const { start, footer, theme } = partsOf(tpl);
  const canon = SITE + url;
  const crumbLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: SITE + t.url })) };
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="robots" content="${noindex ? "noindex,follow" : "index,follow,max-image-preview:large"}">`,
    `<link rel="canonical" href="${canon}">`,
    `<meta property="og:type" content="website"><meta property="og:locale" content="nl_NL"><meta property="og:site_name" content="Koffieboonus">`,
    `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canon}">`,
    `<meta property="og:image" content="${SITE}/logo-volledig.png"><meta name="twitter:card" content="summary">`,
    ...[crumbLd, ...ld].map(o => `<script type="application/ld+json">${js(o)}</script>`),
  ].join("\n");
  const top = start.replace("{{HEAD}}", () => head).replace(nav("koffie"), () => nav("machines")).replace("</style>", () => PAGE_CSS + "</style>");
  const crumbs = `<nav class="crumbs" aria-label="Kruimelpad">${trail.map((t, i) => i < trail.length - 1 ? `<a href="${t.url}">${esc(t.name)}</a>` : `<span aria-current="page">${esc(t.name)}</span>`).join(" › ")}</nav>`;
  // 8 dec (vraag Maurits): op machinepagina's komen de machineprijzen van de winkel, niet van PrijsProfeet. PrijsProfeet levert alleen de koffieaanbiedingen
  // waarmee we de prijs per kopje rekenen. De bronregel onderaan zegt dat nu precies, zonder extra uitleg.
  const voet = footer.replace(/<span id="attr"[^>]*>[^<]*<a [^>]*>PrijsProfeet<\/a><\/span>/, `<span id="attr"> · Machineprijzen: ${esc(WINKEL)} · prijs per kopje met koffieaanbiedingen via <a href="https://www.prijsprofeet.nl">PrijsProfeet</a></span>`);
  return `${top}<main><div class="wrap km">\n${crumbs}${body}\n</div></main>\n${voet}\n<script>\n${theme}\n${script}</script>\n${feedbackClickJs()}</body>\n</html>\n`;
}

function stats(deals) {
  const cups = CUPS_DAY * 365 * YEARS;
  return ACTIVE.map(k => {
    const list = BY[k], c = cheapest(k, deals), med = Math.round(median(list.map(p => p.price)));
    // Machineprijs in de rekensom = de prijs van onze keuze (wat we aanraden), niet de mediaan van alle machines (16 nov, Maurits: 'doe wat het meest eerlijk is').
    const top = PICKS.get(k)?.picks.find(x => x.slot === "onze_keuze")?.p;
    const mach = top ? Math.round(top.price) : med;
    return { k, s: SOORT[k], list, c, med, mach, top, min: Math.min(...list.map(p => p.price)), total: c ? mach + cups * c.cpk : null, koffie: c ? cups * c.cpk : null };
  });
}

function costChart(st) {
  const rows = st.filter(x => x.total != null).sort((a, b) => a.total - b.total);
  if (!rows.length) return "";
  const max = Math.max(...rows.map(x => x.total));
  const w = v => (v / max * 100).toFixed(1);
  const cpks = rows.map(x => x.c.cpk), lo = Math.min(...cpks), hi = Math.max(...cpks);
  const li = rows.map(x => `<li data-k="${x.k}"><span>${esc(x.s.chart)}</span><span class="kmbar" role="img" aria-label="${esc(`${x.s.chart}: machine ${eur0(x.mach)} plus koffie ${eur0(x.koffie)}, samen ${eur0(x.total)}`)}"><i style="width:${w(x.mach)}%"></i><b style="left:${w(x.mach)}%;width:${w(x.koffie)}%"></b></span><span class="v">${eur0(x.total)}</span></li>`).join("");
  return `<section aria-labelledby="km-kost"><h2 id="km-kost">Wat kost een kopje? ${YEARS} jaar, ${CUPS_DAY} kopjes per dag</h2><div class="kmcost"><p>Machine + koffie met de goedkoopste aanbieding van deze week</p><ul class="kmbars">${li}</ul><div class="kmkey"><span><i style="background:var(--kmm)"></i>machine</span><span><i style="background:var(--kmk)"></i>koffie (${lo === hi ? eur(lo) : `${eur(lo)}–${eur(hi).slice(1)}`} per kopje)</span></div></div><p class="kmnote">Machine: de prijs van onze keuze voor die soort bij ${esc(WINKEL)} (zie de pagina per soort). Koffie: de goedkoopste aanbieding van deze week die in de machine past (bij bonen en gemalen koffie rekenen we ${GRAM} gram per kopje). Losse kosten zoals ontkalker en melk tellen we niet mee.</p></section>`;
}

function keuzehulp(st) {
  const data = st.filter(x => x.c).map(x => ({ k: x.k, n: x.s.een, u: urlOf(x.k), f: x.s.fit, c: +x.c.cpk.toFixed(4), m2: !!x.s.melk2, p: x.list.map(p => p.price).sort((a, b) => a - b), pm: x.list.filter(isMelk).map(p => p.price).sort((a, b) => a - b), kp: (PICKS.get(x.k)?.picks || []).map(pk => ({ p: pk.p.price, m: isMelk(pk.p) ? 1 : 0, n: pk.p.name, top: pk.slot === "onze_keuze" ? 1 : 0 })) }));
  if (data.length < 2) return { html: "", script: "" };
  const q = (n, name, legend, opts) => `<fieldset class="kmq"><legend><small>Vraag ${n} van 3</small>${legend}</legend><div class="chips">${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"><span>${t}</span></label>`).join("")}</div></fieldset>`;
  const html = `<section id="kmhulp" hidden aria-label="Keuzehulp"><div class="kmqs">${q(1, "drink", "Wat drink je meestal?", Object.entries(DRINK))}${q(2, "cups", "Hoeveel kopjes per dag, thuis?", [["1.5", "1–2"], ["3.5", "3–4"], ["6", "5 of meer"]])}${q(3, "budget", "Hoeveel wil je uitgeven aan de machine?", [["100", "Tot €100"], ["300", "Tot €300"], ["0", "Maakt niet uit"]])}</div><p class="kmres" id="kmres" aria-live="polite" hidden></p></section>`;
  // Klein eigen script, zonder opslag en zonder cookies. Zonder JavaScript blijft de keuzehulp verborgen en staan de soorten hieronder als links.
  const script = `(function(){var S=${js(data)},Y=${YEARS},h=document.getElementById("kmhulp"),r=document.getElementById("kmres");if(!h)return;h.hidden=false;
var e=function(n){return"€"+Math.round(n).toLocaleString("nl-NL")},md=function(a){var m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
function go(){var g=function(n){var i=h.querySelector('input[name="'+n+'"]:checked');return i?i.value:null},d=g("drink"),c=g("cups"),b=g("budget");if(!d||!c||!b)return;c=+c;b=+b||1e9;
var cups=c*365*Y,o=[];S.forEach(function(s){if(s.f.indexOf(d)<0)return;var melk=d==="melk"&&s.pm.length&&s.k!=="dolce-gusto",pr=(melk?s.pm:s.p).filter(function(p){return p<=b});if(!pr.length)return;var kp=s.kp.filter(function(q){return q.p<=b&&(!melk||q.m)}),pk=kp.filter(function(q){return q.top})[0]||kp.sort(function(a,b){return a.p-b.p})[0],m=pk?pk.p:md(pr),k=cups*s.c*(d==="melk"&&s.m2?2:1);o.push({s:s,m:m,k:k,t:m+k,melk:melk,pk:pk})});
o.sort(function(a,b){return a.t-b.t});document.querySelectorAll(".kmbars li").forEach(function(li){li.classList.toggle("on",!!o[0]&&li.getAttribute("data-k")===o[0].s.k)});r.hidden=false;
if(!o.length){r.innerHTML="<strong>Binnen dit budget hebben we nu geen machine die past.</strong> Kies een hoger budget, of bekijk hieronder alle soorten.";return}
var a=o[0],x=a.s.k==="volautomaat"&&a.melk?" met melksysteem":a.s.k==="nespresso"&&a.melk?" met melkopschuimer":"";
r.innerHTML="<strong>Past bij jou: "+a.s.n+x+".</strong> Over "+Y+" jaar kost dat ongeveer "+e(a.t)+": "+e(a.m)+(a.pk?" voor de machine ("+(a.pk.top?"onze keuze":"een van onze keuzes")+": "+a.pk.n+")":" voor een machine binnen je budget")+" en "+e(a.k)+" voor de koffie, met de aanbiedingen van deze week."+(d==="melk"&&a.s.m2?" (Melkdranken kosten twee cups.)":"")+(o[1]?" Op twee: "+o[1].s.n+" (ongeveer "+e(o[1].t)+").":"")+' <a href="'+a.s.u+'">Bekijk onze '+(a.s.kp.length>1?a.s.kp.length+" keuzes":"keuze")+' ›</a>'}
h.addEventListener("change",go)})();\n`;
  return { html, script };
}

const soortCard = (x) => `<li><a href="${urlOf(x.k)}"><strong>${esc(x.s.label)}</strong><span>${esc(x.s.voorwie)}</span><span><em>vanaf ${eurP(x.min)}</em>${x.c ? ` · <span class="nw">±${eur(x.c.cpk)}</span> per kopje` : ""} · ${x.list.length} ${x.list.length === 1 ? "machine" : "machines"}</span></a></li>`;
const howWe = () => `<section aria-labelledby="km-hoe"><h2 id="km-hoe">Hoe kiezen wij?</h2><p>We kiezen per soort zelf twee of drie machines uit het aanbod van ${esc(WINKEL)}: <strong>onze keuze</strong> (een machine die voor de meeste mensen goed past, zonder onnodig duur te zijn), de <strong>goedkoopste</strong> (of een voordelige machine als de allergoedkoopste ons niet goed genoeg lijkt), en soms een machine voor een speciale wens, zoals melk. We kiezen op wat de machine kan, volgens de productinformatie van ${esc(WINKEL)}. De kenmerken en nadelen schrijven we zelf.${GO_ON ? ` Koop je via onze knop, dan krijgen wij een kleine commissie van de winkel. Dat bepaalt nooit welke machines we kiezen of in welke volgorde, en de winkel betaalt ons niet om hier te staan.` : ""} Prijzen kunnen veranderen: controleer de prijs altijd bij de winkel.</p></section>`;

function startPage(tpl, st, upd, deals) {
  const kh = keuzehulp(st);
  const body = [
    `<section class="pagehead"><h1>Welke koffiemachine past bij jou?</h1><p class="kmlead">${kh.html ? "Drie vragen, en je ziet wat een machine je écht kost: de aankoop plus je koffie, met de aanbiedingen van deze week." : "Zie wat een machine je écht kost: de aankoop plus je koffie, met de aanbiedingen van deze week."}</p></section>`,
    kh.html, costChart(st),
    `<section aria-labelledby="km-soort"><h2 id="km-soort">Kies een soort machine</h2><ul class="kmsoort">${st.map(soortCard).join("")}</ul></section>`,
    GROUPS.length ? `<section class="more" aria-labelledby="km-merk"><h2 id="km-merk">Per merk of model</h2>${groupLinks(null)}</section>` : "",
    howWe(),
  ].join("\n");
  const ld = [{ "@context": "https://schema.org", "@type": "ItemList", name: "Soorten koffiemachines", itemListElement: st.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.s.label, url: SITE + urlOf(x.k) })) }];
  const lo = Math.min(...st.map(x => x.min));
  return page(tpl, {
    url: KM_URL, title: "Koffiemachine aanbieding: welke past bij jou? | Koffieboonus",
    desc: fitDesc(`Welke koffiemachine past bij jou? Machines vanaf ${eurP(lo)}, met wat een kopje kost met de koffieaanbiedingen van deze week. Volautomaat, Nespresso, Senseo en meer.`),
    trail: [{ name: "Koffieboonus", url: "/" }, { name: "Koffiemachines", url: KM_URL }], body, ld, script: kh.script,
  });
}

function card(x, st, pick, i) {
  const { p, pin = {}, badge, slot } = pick;
  const s = CFG.soorten[x.k] || {};
  const feats = (Array.isArray(pin.kenmerken) && pin.kenmerken.length ? pin.kenmerken : [...kenmerken(p, x.k), ...(s.algemeen || [])]).filter((v, j, a) => a.indexOf(v) === j).slice(0, 3);
  let nadeel = pin.nadeel || (s.nadeel || {})[slot] || "";
  // 22 dec (fout): een vanzelf gekozen vervanger met ingebouwde molen kreeg het standaardnadeel 'Geen molen'.
  if (!pin.nadeel && /^geen molen/i.test(nadeel) && isMolen(p)) nadeel = (s.nadeel || {}).onze_keuze || "";
  const goId = pick.go;
  const img = p.img ? `<img src="${esc(p.img)}" alt="" width="84" height="96" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : ICON;
  const price = p.rrp ? `<s>${eurP(p.rrp)}</s>${eurP(p.price)}<span class="kmsale">In de aanbieding</span>` : eurP(p.price);
  const t3 = kost3(p, x);
  const cpk = x.c ? `<p class="kmcpk"><span class="nw">±${eur(x.c.cpk)}</span> per kopje met ${esc(x.s.word)} in de aanbieding${t3 ? `<br><span class="kmt3">Machine + koffie over ${YEARS} jaar: <b class="nw">±${eur0(t3)}</b></span>` : ""}</p>` : "";
  const btn = kmLink(p);
  return `<article class="kmc${i === 0 && slot === "onze_keuze" ? " top" : ""}" id="${esc("m-" + slug(p.name))}"><div class="kmb">${slot === "onze_keuze" ? "★ " : ""}${esc(badge)}</div><div class="kmimg">${img}</div><div><h3>${esc(p.name)}</h3><p class="kmp">${price}</p>${ster(p) ? `<p class="kmrate">${ster(p)} bij ${esc(WINKEL)}</p>` : ""}${pick.kleuren > 1 ? `<p class="kmkl">Ook in ${pick.kleuren - 1} andere ${pick.kleuren - 1 === 1 ? "kleur" : "kleuren"}</p>` : ""}${feats.length ? `<ul>${feats.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}${cpk}</div>${nadeel ? `<p class="kmcon">Nadeel: ${esc(nadeel.replace(/^nadeel:\s*/i, "").replace(/^./, c => c.toLowerCase()))}</p>` : ""}${btn ? `<div class="kmgo">${btn}</div>` : ""}</article>`;
}

function soortPage(tpl, x, st, picks, h) {
  const { pages, dateNL, upd } = h;
  const s = x.s, k = x.k, url = urlOf(k);
  const cups = CUPS_DAY * 365 * YEARS;
  const kost = x.c ? `<p>Met de ${esc(s.word)} van deze week kost een kopje <span class="nw">±${eur(x.c.cpk)}</span>. Over ${YEARS} jaar met ${CUPS_DAY} kopjes per dag is dat samen ongeveer <strong>${eur0(x.total)}</strong>: ${eur0(x.mach)} voor ${x.top ? `onze keuze, de ${esc(x.top.name)},` : "een machine van de middelste prijs"} en ${eur0(x.koffie)} voor de koffie. <a href="${KM_URL}">Vergelijk met andere soorten ›</a></p>` : "";
  const cards = picks.picks.map((pk, i) => card(x, st, pk, i)).join("");
  const pg = pages.get(s.page), n = pg && pg.indexable ? pg.list.length : 0;
  const coffee = n ? `<a class="kmcoffee" href="${s.page}">${esc(s.word.charAt(0).toUpperCase() + s.word.slice(1))} voor deze machine in de aanbieding: ${n} deze week →</a>` : "";
  const others = st.filter(y => y.k !== k).map(y => `<li><a href="${urlOf(y.k)}">${esc(y.s.label)}</a></li>`).join("");
  const body = [
    `<section class="pagehead"><h1>${esc(s.term)}: onze ${picks.picks.length === 1 ? "keuze" : `${picks.picks.length} keuzes`}</h1><p class="kmlead">${esc(s.uitleg)} ${esc(s.voorwie)}</p></section>`,
    kost,
    `<section aria-labelledby="km-keus"><h2 id="km-keus">Onze ${picks.picks.length === 1 ? "keuze" : `${picks.picks.length} keuzes`}: ${esc(s.kort)}</h2>${picks.picks.some(pk => pk.go) ? adNotice({ knop: picks.picks.filter(pk => pk.go).length === 1 ? "de knop" : "een knop", keuze: "welke machines we kiezen en in welke volgorde, bepalen wij zelf" }) : ""}<div class="kmcards">${cards}</div><p class="kmnote">${picks.topIsCheapest && picks.picks[0]?.slot === "onze_keuze" ? "Onze keuze is nu ook de goedkoopste. " : ""}Prijzen bij ${esc(WINKEL)} op ${esc(dateNL(upd))}. Ze kunnen veranderen: controleer de prijs altijd bij de winkel.</p>${coffee}</section>`,
    nieuwsbriefMachine(s.word),
    rmMachine(x.k),
    `<section class="kmtips" aria-labelledby="km-tips"><h2 id="km-tips">Waar let je op bij ${esc(s.machine)}?</h2>${s.tips.map(([t, p]) => `<h3>${esc(t)}</h3><p>${esc(p)}</p>`).join("")}</section>`,
    howWe(),
    `<section class="more"><h2>Andere soorten machines</h2>${GROUPS.length ? `<div class="grp"><h3>Per soort</h3><ul class="links">${others}<li><a href="${KM_URL}">Welke machine past bij jou?</a></li></ul></div>${groupLinks(k)}` : `<ul class="links">${others}<li><a href="${KM_URL}">Welke machine past bij jou?</a></li></ul>`}</section>`,
  ].join("\n");
  const ld = [{ "@context": "https://schema.org", "@type": "ItemList", name: `${s.term}: onze keuzes`, itemListElement: picks.picks.map((pk, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Product", name: pk.p.name, ...(pk.p.img && /^https:/.test(pk.p.img) ? { image: pk.p.img } : {}), ...(pk.p.brand ? { brand: { "@type": "Brand", name: pk.p.brand } } : {}), offers: { "@type": "Offer", price: pk.p.price.toFixed(2), priceCurrency: "EUR", availability: "https://schema.org/InStock", url: SITE + url + "#m-" + slug(pk.p.name), seller: { "@type": "Organization", name: WINKEL } } } })) }];
  const lo = Math.min(...x.list.map(p => p.price));
  return page(tpl, {
    url, title: (t => fitTitle(`${t} | Koffieboonus`, t))(`${s.term}: onze ${picks.picks.length > 1 ? `${picks.picks.length} keuzes` : "keuze"}`),
    desc: fitDesc(`${picks.picks.length > 1 ? `Onze ${picks.picks.length} keuzes` : "Onze keuze"}, vanaf ${eurP(lo)}, eerlijk vergeleken met voor- en nadelen.${x.c ? ` Een kopje kost nu ±${eur(x.c.cpk)} met ${s.word} in de aanbieding.` : ""} Plus wat het je over ${YEARS} jaar kost.`),
    trail: [{ name: "Koffieboonus", url: "/" }, { name: "Koffiemachines", url: KM_URL }, { name: s.label, url }], body, ld,
  });
}

// Links naar merk- en modelpagina's (voor de startpagina en de soortpagina's). soort = alleen modellen van die soort.
function groupLinks(soort, skip) {
  const merk = GROUPS.filter(G => G.kind === "merk" && G.url !== skip), mod = GROUPS.filter(G => G.kind === "model" && G.url !== skip && (!soort || G.g.soort === soort));
  const ul = (t, xs, f) => xs.length ? `<div class="grp"><h3>${esc(t)}</h3><ul class="links">${xs.map(G => `<li><a href="${G.url}">${esc(f(G))}</a></li>`).join("")}</ul></div>` : "";
  return ul("Per merk", merk, G => G.g.naam) + ul("Per model", mod, G => G.g.naam);
}
const telSoort = list => {
  const n = {}; list.forEach(p => { const k = SOORT_OF.get(p.id); n[k] = (n[k] || 0) + 1; });
  const parts = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${c} ${SOORT[k].mv[c === 1 ? 0 : 1]}`);
  return parts.length > 1 ? parts.slice(0, -1).join(", ") + " en " + parts.at(-1) : parts[0];
};

// Merkpagina (/koffiemachines/delonghi/) of modelpagina (/koffiemachines/nespresso-citiz/): eerst de beste kansen als kaartjes, dan de hele lijst op prijs (inklapbaar).
function groupPage(tpl, G, st, h) {
  const { dateNL, upd, pages } = h;
  const stOf = k => st.find(x => x.k === k);
  const list = G.list, naam = G.g.naam, merk = G.kind === "merk";
  const sale = list.filter(korting).sort((a, b) => korting(b) - korting(a) || a.price - b.price);
  const min = list.length ? list[0].price : 0, max = list.length ? list.at(-1).price : 0;
  // Kaartjes (max 3): merk = grootste korting, aangevuld met de goedkoopste van een andere soort; model = goedkoopste uitvoering, grootste korting, dan de volgende.
  const top = [], used = new Set();
  const models = perModel(list), mOf = new Map(); models.forEach(m => m.ids.forEach(id => mOf.set(id, m)));
  const put = (p, badge) => { const m = p && mOf.get(p.id); if (m && !used.has(m) && top.length < 3) { used.add(m); top.push({ p, badge, slot: "extra", kleuren: m.n }); } };
  if (merk) {
    sale.slice(0, 3).forEach(p => put(p, SOORT[SOORT_OF.get(p.id)].label));
    const ks = new Set(top.map(t => SOORT_OF.get(t.p.id)));
    for (const p of list) { const k = SOORT_OF.get(p.id); if (!ks.has(k)) { ks.add(k); put(p, `Goedkoopste ${SOORT[k].mv[0]}`); } }
    for (const p of list) put(p, SOORT[SOORT_OF.get(p.id)].label);
  } else {
    put(list[0], "Goedkoopste uitvoering");
    if (sale[0]) put(sale[0], "Grootste korting");
    const melk = list.find(p => isMelk(p) && !used.has(p.id));
    if (melk && G.g.soort === "nespresso" && list.some(p => !isMelk(p))) put(melk, "Met melkopschuimer");
    for (const p of list) put(p, "Ook te koop");
  }
  top.forEach(t => { t.go = goOf(t.p); });
  const cards = top.map((t, i) => card(stOf(SOORT_OF.get(t.p.id)), st, t, i)).join("");
  const row = m => { const p = m.p, k = SOORT_OF.get(p.id), kp = korting(p), t3 = kost3(p, stOf(k)); return `<li><span class="kmn">${esc(p.name)}<small>${esc(SOORT[k].label)}${kp ? ` · <span class="kmsale" style="margin-left:0">${kp}% korting</span>` : ""}${m.n > 1 ? ` · in ${m.n} kleuren${m.lo < m.hi ? ` (${eurP(m.lo)}–${eurP(m.hi)})` : ""}` : ""}${t3 ? ` · ±${eur0(t3)} over ${YEARS} jaar met koffie` : ""}${p.rating ? ` · ${ster(p)}` : ""}</small></span><span class="kmpr">${kp ? `<s>${eurP(p.rrp)}</s>` : ""}<b>${eurP(p.price)}</b></span>${kmLink(p)}</li>`; };
  const nSale = models.filter(m => korting(m.p)).length;
  const rows = [...models.filter(m => korting(m.p)).sort((a, b) => korting(b.p) - korting(a.p) || a.p.price - b.p.price), ...models.filter(m => !korting(m.p)).sort((a, b) => a.p.price - b.p.price)];
  const all = `<details class="kmall"${rows.length <= 6 ? " open" : ""}><summary>${merk ? `Alle ${rows.length} ${esc(naam)}-koffiemachines` : (rows.length === 1 ? `De ${esc(naam)}` : `Alle ${rows.length} versies van de ${esc(naam)}`)}${rows.length < list.length ? ` (${list.length} met kleuren)` : ""}${sale.length ? ": eerst met korting" : ", op prijs"}</summary><ul class="kmrows">${rows.map(row).join("")}</ul></details>`;
  const nGo = top.filter(t => t.go).length + list.filter(p => goOf(p)).length;
  const k0 = merk ? null : G.g.soort, x0 = k0 ? stOf(k0) : null;
  const term = merk ? `${naam} koffiemachine aanbieding` : `${naam} aanbieding`;
  const leegTxt = G.leeg ? `<p class="kmres"><strong>${esc(WINKEL)} heeft nu ${list.length ? `maar ${list.length} ${list.length === 1 ? "uitvoering" : "uitvoeringen"}` : "geen"} van de ${esc(naam)}.</strong> ${k0 ? `Bekijk <a href="${urlOf(k0)}">onze keuzes voor ${esc(SOORT[k0].mv[1])}</a>, of kijk later nog eens.` : `Bekijk <a href="${KM_URL}">alle soorten machines</a>, of kijk later nog eens.`}</p>` : "";
  const saleTxt = sale.length ? `Nu ${nSale === models.length ? "allemaal" : nSale} in de aanbieding, tot ${korting(sale[0])}% korting.` : `Nu is er geen in de aanbieding; we laten ze wel allemaal zien, op prijs.`;
  const lead = merk
    ? `${esc(naam)} heeft bij ${esc(WINKEL)} nu ${models.length} koffiemachines${models.length < list.length ? ` (${list.length} met alle kleuren)` : ""}: ${esc(telSoort(models.map(m => m.p)))}. ${min === max ? `Voor ${eurP(min)}.` : `Van ${eurP(min)} tot ${eurP(max)}.`} ${esc(saleTxt)}`
    : `De ${esc(naam)} is er bij ${esc(WINKEL)} in ${models.length} ${models.length === 1 ? "versie" : "versies"}${models.length < list.length ? ` en ${list.length} uitvoeringen met kleuren` : ""}, ${min === max ? `voor ${eurP(min)}` : `van ${eurP(min)} tot ${eurP(max)}`}. ${esc(saleTxt)}${G.g.soort === "nespresso" && list.some(isMelk) && list.some(p => !isMelk(p)) ? ` ${list.filter(isMelk).length} ${list.filter(isMelk).length === 1 ? "uitvoering heeft" : "uitvoeringen hebben"} een melkopschuimer erbij.` : ""}`;
  const pg = x0 ? pages.get(x0.s.page) : null, nC = pg && pg.indexable ? pg.list.length : 0;
  const kost = x0 && x0.c ? `<p>${esc(x0.s.uitleg)} Met de ${esc(x0.s.word)} van deze week kost een kopje <span class="nw">±${eur(x0.c.cpk)}</span>. <a href="${urlOf(k0)}">Vergelijk met andere ${esc(x0.s.mv[1])} ›</a></p>` : "";
  const coffee = nC ? `<a class="kmcoffee" href="${x0.s.page}">${esc(x0.s.word.charAt(0).toUpperCase() + x0.s.word.slice(1))} voor deze machine in de aanbieding: ${nC} deze week →</a>` : "";
  const soortLinks = [...new Set(list.map(p => SOORT_OF.get(p.id)))].map(k => `<li><a href="${urlOf(k)}">${esc(SOORT[k].term)}</a></li>`).join("");
  const body = [
    `<section class="pagehead"><h1>${esc(term)} en ${merk ? "prijzen" : "prijs"}</h1>${list.length && !G.leeg ? `<p class="kmlead">${lead}</p>` : ""}</section>`,
    leegTxt, kost,
    `<section aria-labelledby="km-nu"><h2 id="km-nu">${sale.length ? "Beste kansen nu" : merk ? "Goedkoopste per soort" : "Goedkoopste uitvoeringen"}</h2>${nGo ? adNotice({ knop: "een knop", keuze: "welke machines bovenaan staan, bepalen wij zelf: de grootste korting en de laagste prijs" }) : ""}<div class="kmcards">${cards}</div>${all}<p class="kmnote">Prijzen bij ${esc(WINKEL)} op ${esc(dateNL(upd))}. Ze kunnen veranderen: controleer de prijs altijd bij de winkel. ${esc(WINKEL)} noemt de doorgestreepte prijs de normale prijs; of dat de laagste prijs van de afgelopen 30 dagen is, weten we niet.</p>${coffee}</section>`,
    list.length && !G.leeg ? nieuwsbriefMachine(x0 ? x0.s.word : "koffie") : "",
    list.length && !G.leeg && k0 ? rmMachine(k0) : "",
    x0 ? `<section class="kmtips" aria-labelledby="km-tips"><h2 id="km-tips">Waar let je op bij ${esc(x0.s.machine)}?</h2>${x0.s.tips.map(([t, p]) => `<h3>${esc(t)}</h3><p>${esc(p)}</p>`).join("")}</section>` : "",
    `<section aria-labelledby="km-hoe"><h2 id="km-hoe">Welke machines staan hier?</h2><p>Alle ${merk ? `koffiemachines van ${esc(naam)}` : `uitvoeringen van de ${esc(naam)}`} die nu bij ${esc(WINKEL)} te koop zijn: eerst die met korting (grootste korting bovenaan), daarna de rest op prijs. Dezelfde machine in een andere kleur staat op één regel. Bij de kaartjes bovenaan staan ${sale.length ? "de grootste kortingen en " : ""}de laagste prijzen.${GO_ON ? " Koop je via onze knop, dan krijgen wij een kleine commissie van de winkel. Dat bepaalt nooit welke machines we laten zien of in welke volgorde." : ""} Twijfel je welke soort machine bij je past? <a href="${KM_URL}">Doe de keuzehulp ›</a></p></section>`,
    `<section class="more"><h2>Meer koffiemachines</h2><div class="grp"><h3>Per soort</h3><ul class="links">${soortLinks}<li><a href="${KM_URL}">Welke machine past bij jou?</a></li></ul></div>${groupLinks(k0, G.url)}</section>`,
  ].join("\n");
  const ld = [{ "@context": "https://schema.org", "@type": "ItemList", name: term, itemListElement: list.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Product", name: p.name, ...(p.img && /^https:/.test(p.img) ? { image: p.img } : {}), ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}), offers: { "@type": "Offer", price: p.price.toFixed(2), priceCurrency: "EUR", availability: "https://schema.org/InStock", seller: { "@type": "Organization", name: WINKEL } } } })) }];
  const trail = [{ name: "Koffieboonus", url: "/" }, { name: "Koffiemachines", url: KM_URL }, ...(k0 ? [{ name: SOORT[k0].label, url: urlOf(k0) }] : []), { name: naam, url: G.url }];
  return page(tpl, {
    url: G.url,
    title: merk ? fitTitle(`${term} en prijzen | Koffieboonus`, `${term} en prijzen`) : fitTitle(`${term} en prijs | Koffieboonus`, `${term} en prijs`),
    desc: fitDesc(`${merk ? `Alle ${models.length} ${naam}-koffiemachines` : `Alle versies van de ${naam}`} op prijs, vanaf ${eurP(min)}.${sale.length ? ` Nu ${nSale} in de aanbieding, tot ${korting(sale[0])}% korting.` : ""} Met wat een kopje kost met de koffie van deze week.`),
    trail, body, ld, noindex: !!G.leeg,
  });
}

// Schrijft /koffiemachines/ en de soortpagina's (+ de /go/-pagina's van de gekozen machines). Geeft de sitemapregels terug.
// h = hulpmiddelen uit build.mjs: deals (van nu), pages (koffiepagina's), updated, dateNL.
export function writeKoffiemachines(out, tpl, h) {
  if (!KM_ON) return [];
  addPartnerWinkel(WINKEL, NETWERK); // rechtstreekse links: noem de winkel wel op 'Hoe verdienen we geld?'
  const { deals } = h;
  const upd = (FEED.updated || h.updated || "").slice(0, 10) || h.updated;
  const st = stats(deals);
  const lines = [];
  // Geheugen (koffiemachines.json uitleg "geheugen"): met h.track komt elke pagina in /paginas.json. De sitemapdatum verandert dan
  // alleen als de gekozen machines, hun prijzen of de goedkoopste prijs per kopje veranderen; build.mjs meldt die pagina's dan aan IndexNow.
  // Zonder h.track (oude build.mjs): datum van de feed, zoals eerst.
  const asList = xs => xs.filter(Boolean).map(x => ({ id: x.p.id, deal: x.p.price, pct: x.p.rrp || 0, end: x.slot || "", pp: x.c ? +x.c.cpk.toFixed(4) : null, shop: x.k || "", type: "Koffiemachine" }));
  const listOf = x => asList([...(PICKS.get(x.k)?.picks || []).map(pk => ({ ...pk, k: x.k, c: x.c })), { p: { id: "soort", price: x.min }, k: x.k, c: x.c }]);
  const write = (url, html, list) => { const dir = path.join(out, url); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "index.html"), html); const mod = h.track ? h.track(url, list, null, true) : upd; lines.push(`  <url><loc>${SITE}${url}</loc><lastmod>${mod}</lastmod></url>`); };
  write(KM_URL, startPage(tpl, st, upd, deals), st.flatMap(listOf));
  for (const x of st) write(urlOf(x.k), soortPage(tpl, x, st, PICKS.get(x.k), { ...h, upd }), listOf(x));
  for (const G of GROUPS) write(G.url, groupPage(tpl, G, st, { ...h, upd }), G.list.map(p => ({ id: p.id, deal: p.price, pct: p.rrp || 0, end: "", pp: null, shop: SOORT_OF.get(p.id), type: "Koffiemachine" })));
  for (const G of LEGE_GROEPEN) { const dir = path.join(out, G.url); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "index.html"), groupPage(tpl, G, st, { ...h, upd })); }
  const nGo = writeGoPages(out, tpl);
  console.log(`Koffiemachines: ${lines.length} pagina's (waarvan ${GROUPS.length} merk/model), ${[...PICKS.values()].reduce((a, c) => a + c.picks.length, 0)} gekozen machines, /go/-pagina's: ${nGo}`);
  return lines;
}
