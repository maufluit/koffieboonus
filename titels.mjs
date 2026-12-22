// Titels en omschrijvingen in Google voor winkelpagina's en de Black Friday-pagina (titels.json). Uit = site ongewijzigd.
import fs from "node:fs";
let C = {};
try { C = JSON.parse(fs.readFileSync(new URL("./titels.json", import.meta.url), "utf8")); } catch { C = {}; }
export const TT = { winkels: C.winkels === true, blackfriday: C.blackfriday === true };
// zoekvraag (16 dec 2026, na meting winkelpagina's, akkoord Maurits): per winkel titel/omschrijving dichter bij wat mensen zoeken
// (Lidl: koffiecups/Dolce Gusto; Jumbo, Hoogvliet, Vomar: de actie zoals 1+1 gratis). Leeg of ontbrekend = zoals daarvoor.
const ZV = C.zoekvraag && typeof C.zoekvraag === "object" ? C.zoekvraag : {};

const eur = (n) => "€ " + n.toFixed(2).replace(".", ",");
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Goedkoopste per eenheid: eerst bonen/gemalen per kilo, anders cups, anders pads (alleen als de prijs per eenheid zeker is).
function goedkoopste(list) {
  for (const [types, unit, woord] of [[["Bonen"], "kilo", "koffiebonen"], [["Gemalen koffie"], "kilo", "gemalen koffie"], [["Cups"], "cup", "koffiecups"], [["Pads"], "pad", "koffiepads"]]) {
    const c = list.filter((d) => types.includes(d.type) && d.pp != null && d.pu === unit).sort((a, b) => a.pp - b.pp)[0];
    if (c) return `Goedkoopste ${woord}: ${eur(c.pp)} per ${unit}.`;
  }
  return "";
}

// Alleen pagina's van één supermarkt (geen merk, soort of systeem erbij).
export function winkelTitel(p, list, max) {
  if (!TT.winkels || !p.shop || p.type || p.brand || p.sys || !list.length) return null;
  if (ZV[p.shop]) { const z = zoekvraagTitel(p, list, max, ZV[p.shop]); if (z) return z; }
  const t = `${p.shop} koffie aanbieding`;
  const A = `${t}: tot ${max}% korting | Koffieboonus`;
  const A2 = `${t}: tot ${max}% korting`;
  const B = `${t}: ${plural(list.length, "deal", "deals")} deze week | Koffieboonus`;
  const title = max >= 10 ? (A.length <= 62 ? A : A2.length <= 58 ? A2 : `${t} | Koffieboonus`) : (B.length <= 62 ? B : `${t} | Koffieboonus`);
  const naam = p.shop === "Albert Heijn" ? "Albert Heijn (AH Bonus)" : p.shop;
  const kern = `${naam}: ${plural(list.length, "koffieaanbieding", "koffieaanbiedingen")} deze week${max >= 10 ? `, tot ${max}% korting` : ""}.`;
  const goed = goedkoopste(list);
  const staart = " Met prijs per kilo, cup en pad. Elke nacht bijgewerkt.";
  const desc = [kern + (goed ? " " + goed : "") + staart, kern + (goed ? " " + goed : ""), kern + staart, kern].find((x) => x.length <= 158) || kern;
  return { title, desc };
}

// Actie die mensen letterlijk zoeken ('jumbo koffie 1+1 gratis'): alleen als die er deze week echt is.
// 22 dec: de actie die voor de meeste producten geldt, met minstens 10% van de producten. Eén adventskalender met 1+1 maakte van Jumbo (53x 2e halve prijs) een '1+1 gratis'-titel.
function actieVan(list) {
  const n = (a) => list.filter((d) => (d.deal || "").startsWith(a)).length;
  const [beste, aantal] = ["1+1 gratis", "2+1 gratis", "2e halve prijs"].map((a) => [a, n(a)]).sort((x, y) => y[1] - x[1])[0];
  return aantal && aantal >= list.length * 0.1 ? beste : "";
}
// Melkdranken (2 cups per kopje) en chocolade tellen niet mee voor 'vanaf ... per cup' (zelfde regel als de rekenpagina).
const MELK = /latte|cappuccino|macchiat|caf[eé] au lait|flat white|cortado|melk|mocha|chai|caramel|choco|nesquik|kitkat/i;
const laagste = (list, filt, unit) => list.filter((d) => filt(d) && d.pp != null && d.pu === unit && !d.noprice && !(unit === "cup" && MELK.test(d.name || ""))).sort((a, b) => a.pp - b.pp)[0];
function zoekvraagTitel(p, list, max, cfg) {
  const cups = list.some((d) => d.type === "Cups");
  const woord = cfg.cups && cups ? "koffie en koffiecups" : "koffie";
  const actie = cfg.actie ? actieVan(list) : "";
  const t = `${p.shop} ${woord} aanbieding`;
  const extra = [actie, max >= 10 ? `tot ${max}% korting` : ""].filter(Boolean).join(", ");
  const kandidaten = extra ? [`${t}: ${extra} | Koffieboonus`, `${t}: ${extra}`, `${t}: ${actie || `tot ${max}% korting`}`, `${t} | Koffieboonus`] : [`${t}: ${plural(list.length, "deal", "deals")} deze week | Koffieboonus`, `${t}: ${plural(list.length, "deal", "deals")} deze week`, `${t} | Koffieboonus`];
  const title = kandidaten.find((x) => x.length <= 60) || t;
  // Omschrijving: eerst wat er deze week is, dan de laagste prijs per soort die mensen bij deze winkel zoeken.
  const naam = p.shop === "Albert Heijn" ? "Albert Heijn (AH Bonus)" : p.shop;
  const kern = `${naam}: ${plural(list.length, "koffieaanbieding", "koffieaanbiedingen")} deze week${actie ? `, ${list.length > 1 ? "waaronder" : "met"} ${actie}` : ""}${max >= 10 ? `, tot ${max}% korting` : ""}.`;
  const dg = cfg.cups ? laagste(list, (d) => d.type === "Cups" && d.sys === "Dolce Gusto", "cup") : null;
  const cup = laagste(list, (d) => d.type === "Cups", "cup");
  const kilo = laagste(list, (d) => d.type === "Bonen" || d.type === "Gemalen koffie", "kilo");
  const prijzen = [];
  if (cfg.cups && dg) prijzen.push(`cups voor Dolce Gusto vanaf ${eur(dg.pp)} per cup`);
  else if (cup) prijzen.push(`cups vanaf ${eur(cup.pp)} per cup`);
  if (kilo) prijzen.push(`${kilo.type === "Bonen" ? "bonen" : "gemalen koffie"} vanaf ${eur(kilo.pp)} per kilo`);
  if (!cfg.cups) prijzen.reverse(); // cups eerst bij winkels waar mensen cups zoeken, anders bonen/gemalen eerst
  const pz = prijzen.length ? " " + prijzen.join(", ").replace(/^./, (c) => c.toUpperCase()) + "." : "";
  const staart = " Elke nacht bijgewerkt.";
  const desc = [kern + pz + staart, kern + pz, kern + staart, kern].find((x) => x.length <= 158) || kern;
  return { title, desc };
}

// Black Friday-periode: hoogste korting in de titel, beste deal + eerlijkheid in de omschrijving.
export function bfTitel({ Y, topPct, nameOf, bfDag }) {
  if (!TT.blackfriday || !topPct) return null;
  const A = `Black Friday koffie ${Y}: tot ${topPct.pct}% korting | Koffieboonus`;
  const title = A.length <= 62 ? A : `Black Friday koffie ${Y}: tot ${topPct.pct}% korting`;
  const nm = nameOf(topPct).length > 40 ? nameOf(topPct).slice(0, 40).replace(/\s+\S*$/, "") : nameOf(topPct);
  const kern = `Black Friday ${Y} (${bfDag}): koffie tot ${topPct.pct}% korting bij de supermarkt.`;
  const deal = ` Nu het best: ${nm} bij ${topPct.shop}.`;
  const eerlijk = " Met prijs per kilo, cup en pad, zodat je ziet of het echt goedkoop is.";
  const desc = [kern + deal + eerlijk, kern + eerlijk, kern + deal, kern].find((x) => x.length <= 158) || kern;
  return { title, desc };
}
