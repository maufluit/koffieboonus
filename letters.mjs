// Letterschaal (unslop-audit 12 dec 2026, akkoord Maurits): minder verschillende lettergroottes en -diktes op de hele site.
// Werkt als laatste stap van build.mjs op alle gebouwde pagina's, alleen binnen <style>. Teksten, titels en links blijven gelijk.
// Schakelaar: ontwerp.json "letterschaal". Uit = site letter voor letter gelijk aan daarvoor.
import fs from "node:fs";
import path from "node:path";

const OW = JSON.parse(fs.readFileSync(new URL("./ontwerp.json", import.meta.url), "utf8"));
export const LETTERS_AAN = OW.aan !== false && OW.letterschaal === true;

// Schaal: 12 · 13 · 14 · 16 · 18 · 20 · 22 · 26 (plus de vloeiende koppen met clamp, die blijven).
const GROOTTE = { "12.5": 13, "13.5": 14, "14.5": 14, "15": 14, "17": 18, "19": 20, "24": 26 };
const DIKTE = { "500": 600, "800": 700 }; // overal 400, 600 of 700

export function normaliseerCss(css) {
  return css
    .replace(/font-size:\s*(\d+(?:\.\d+)?)px/g, (m, v) => (v in GROOTTE ? `font-size:${GROOTTE[v]}px` : m))
    .replace(/font-weight:\s*(\d{3})/g, (m, v) => (v in DIKTE ? `font-weight:${DIKTE[v]}` : m))
    .replace(/font:\s*(\d{3})\s/g, (m, v) => (v in DIKTE ? `font:${DIKTE[v]} ` : m))
    + "html{font-variant-numeric:tabular-nums}"; // cijfers even breed: prijzen staan recht onder elkaar
}

export function letterschaal(html) {
  return html.replace(/<style>([\s\S]*?)<\/style>/g, (m, css) => `<style>${normaliseerCss(css)}</style>`);
}

export function letterschaalMap(dir) {
  if (!LETTERS_AAN) return 0;
  let n = 0;
  const loop = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) loop(p);
      else if (e.name.endsWith(".html")) {
        const oud = fs.readFileSync(p, "utf8"), nieuw = letterschaal(oud);
        if (nieuw !== oud) { fs.writeFileSync(p, nieuw); n++; }
      }
    }
  };
  loop(dir);
  return n;
}
