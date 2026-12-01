// Kansenlijst kleine zoektermen (ICE #1, besluit Maurits 1 dec 2026). Schakelaars in kansen.json. Alles uit = site letter voor letter gelijk.
// Bron: Search Console 1–29 nov (zoektermen per pagina). Geen claims die we niet kunnen bewijzen; aantallen en kortingen komen uit de aanbiedingen van die dag.
import fs from "node:fs";
let C = { aan: false };
try { C = { ...C, ...JSON.parse(fs.readFileSync(process.env.KB_KANSEN || "kansen.json", "utf8")) }; } catch { /* geen bestand = uit */ }
const on = k => C.aan === true && C[k] === true;
export const KS = { titels: on("titels"), vraagvorm: on("vraagvorm"), kruislinks: on("kruislinks"), leeg: on("leeg_vindbaar") };
export const KANS_LEEG = new Set(KS.leeg && Array.isArray(C.leeg_paginas) ? C.leeg_paginas : []);

const fit = (...opts) => opts.find(t => t && t.length <= 62) || opts.at(-1);
const SUF = " | Koffieboonus";
const tot = max => max >= 10 ? `: tot ${max}% korting` : "";

// Titel en kop per pagina. ctx = { url, p, n, max, title, h1 }. Geeft { title?, h1?, introExtra? } of null.
export function kansTitel({ url, p, n, max, title, h1 }) {
  if (!KS.titels) return null;
  const keys = Object.keys(p).sort().join(",");
  // 'ah koffiebonen aanbieding' (plek 12,5), /koffiebonen/albert-heijn/ plek 42: AH vooraan, zoals mensen zoeken.
  if (url === "/koffiebonen/albert-heijn/" && n) {
    const t = "AH koffiebonen aanbieding";
    return { title: fit(t + tot(max) + SUF, t + tot(max), t + SUF), h1: "AH koffiebonen in de aanbieding (Albert Heijn)" };
  }
  // Douwe Egberts heet vaak D.E. ('aanbieding de koffie', 'd e koffiebonen aanbieding'): merkpagina en merk + soort, niet de supermarktcombinaties (staan al op plek 7–12).
  if (p.brand === "Douwe Egberts" && (keys === "brand" || keys === "brand,type")) {
    const nt = title.replace(/^Douwe Egberts /, "Douwe Egberts (D.E.) ");
    const kort = nt.replace(SUF, "");
    return { title: fit(nt, kort, title), h1: h1.replace(/^Douwe Egberts /, "Douwe Egberts (D.E.) "), introExtra: "Douwe Egberts wordt vaak afgekort tot D.E." };
  }
  // 'actie senseo' (plek 54), 'aanbieding senseo' (44): het woord 'actie' in titel en kop.
  if (url === "/senseo/" && n) {
    const t = "Senseo pads aanbieding en actie";
    return { title: fit(t + tot(max) + SUF, t + tot(max), t + SUF), h1: "Senseo pads: aanbieding en actie deze week" };
  }
  // /perla/cups/ staat op plek 9 met 478 vertoningen maar 0,4% klikken: in de titel laten zien dat Perla van AH is.
  if (url === "/perla/cups/" && n) {
    const t = "Perla koffiecups aanbieding (AH)";
    return { title: fit(t + tot(max) + SUF, t + tot(max), t + SUF) };
  }
  return null;
}

// Omschrijving in Google voor een lege pagina uit leeg_paginas (eerlijk, maar met een reden om te klikken).
export function kansLeegDesc({ url, sl }) {
  if (!KANS_LEEG.has(url)) return null;
  return `${sl.charAt(0).toUpperCase() + sl.slice(1)}: nu geen aanbieding. Zie direct wat er deze week wél in de aanbieding is, met prijs per kilo, cup of pad. Elke nacht bijgewerkt.`;
}

// Eerste vraag op pagina's zonder supermarkt: 'Waar zijn … deze week in de aanbieding?' (zo zoeken mensen).
export function kansVraag(p, sl) {
  if (!KS.vraagvorm || p.shop) return null;
  const enkel = /koffie$/.test(sl) && !/(bonen|cups|pads)$/.test(sl);
  return `Waar ${enkel ? "is" : "zijn"} ${sl} deze week in de aanbieding?`;
}

// Kruislinks Dolce Gusto: elke pagina een eigen zoekterm.
export function kansLinkAanbieding(url, cheapIndexable) {
  if (!KS.kruislinks || url !== "/dolce-gusto/" || !cheapIndexable) return "";
  return `<p class="jump"><a href="/goedkoopste-dolce-gusto-cups/">Goedkoopste Dolce Gusto cups per cup</a> ›</p>`;
}
export function kansCheap(slug) {
  if (!KS.kruislinks || slug !== "goedkoopste-dolce-gusto-cups") return null;
  return { h1: "Goedkoopste Dolce Gusto cups per cup", link: `<p class="jump">Alle Dolce Gusto cups in de aanbieding, per supermarkt: <a href="/dolce-gusto/">Dolce Gusto cups aanbieding</a> ›</p>` };
}
