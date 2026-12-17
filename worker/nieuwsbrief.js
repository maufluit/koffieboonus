// Aanmelden voor de zondagmail van Koffieboonus (besluiten Maurits 2 dec 2026).
// Route 1: POST /aanmelden  (gewoon formulier van koffieboonus.nl) -> zet het adres bij Laposta (lijst zonder dubbele bevestiging: die is bij Laposta alleen betaald; besluit Maurits 8 dec)
//          en toont een pagina "Je bent aangemeld" met daaronder optioneel: jouw supermarkt en soort koffie.
// Soort koffie (wens Maurits 8 dec): de keuzelijst begint bij "Kies, bijvoorbeeld koffiebonen" zodat mensen zien dat ze iets kunnen kiezen,
// maar wie niets kiest krijgt GEEN soort opgeslagen (waarde leeg = algemene mail).
// Route 2: POST /voorkeur    (formulier op die pagina) -> slaat supermarkt en soort op bij Laposta.
// Geheime instellingen bij Cloudflare (nooit in deze openbare code): LAPOSTA_API_KEY, LAPOSTA_LIJST, NB_GEHEIM.
// Ontbreekt er één, dan doet de aanmelding niets en zegt de pagina dat het nu niet lukt.
// Wij bewaren zelf geen e-mailadressen: alleen Laposta. In de eigen database komt alleen "er is iemand aangemeld" + datum + pagina.

export const WINKELS = ["Albert Heijn", "Jumbo", "PLUS", "Dirk", "Lidl", "Aldi", "DekaMarkt", "Hoogvliet", "Poiesz", "Vomar", "Coop", "SPAR", "Ekoplaza", "Nettorama", "Dagwinkel", "Boon's Markt", "MCD"];
export const SOORTEN = ["Koffiebonen", "Gemalen koffie", "Cups", "Pads", "Oploskoffie"];
// Machine (17 dec, wens Maurits): cups passen alleen in hun eigen machine. Vraag verschijnt alleen als iemand "Cups" kiest; niet verplicht.
export const MACHINES = ["Nespresso", "Dolce Gusto"];
const SITE = "https://koffieboonus.nl";
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function geldigAdres(e) {
  e = String(e || "").trim();
  return e.length <= 254 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(e) ? e : "";
}
export function veiligPad(p) {
  return typeof p === "string" && /^\/[\w\-/.%]{0,200}$/.test(p) && !p.startsWith("//") ? p : "/";
}

async function hmac(geheim, tekst) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(geheim), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(tekst)));
  return [...s].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
// Bewijsje voor de voorkeur-stap: member-id van Laposta + handtekening. Zo kan niemand andermans voorkeur aanpassen.
export async function maakBewijs(geheim, id) { return id + "." + await hmac(geheim, "nb:" + id); }
export async function checkBewijs(geheim, b) {
  const [id, h] = String(b || "").split(".");
  if (!id || !h || !/^[\w-]{1,64}$/.test(id)) return "";
  return (await hmac(geheim, "nb:" + id)) === h ? id : "";
}

async function laposta(env, pad, velden) {
  const body = new URLSearchParams(velden);
  const r = await fetch("https://api.laposta.nl/v2/" + pad, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(env.LAPOSTA_API_KEY + ":"), "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  let j = {}; try { j = await r.json(); } catch { /* leeg */ }
  return { ok: r.ok, status: r.status, j };
}

// ---------- pagina's (huisstijl, licht en donker, telefoon en computer) ----------
// Licht/donker volgt de keuze die de bezoeker op de site maakte (melding Maurits 13 dec). Deze pagina staat op workers.dev en kan de
// site-instelling niet zelf lezen; het formulier stuurt hem mee als veld t (light/dark). Zonder t: instelling van het apparaat.
const thema = v => (v === "light" || v === "dark") ? v : "";
function pagina(titel, inhoud, terug, th = "") {
  return `<!DOCTYPE html><html lang="nl"${th ? ` data-theme="${th}"` : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titel)} | Koffieboonus</title>
<style>:root{--bg:#FFF9E9;--card:#FFFFFF;--ink:#2B1B0E;--title:#4E341B;--mute:#6E5F53;--line:#E8DCC2;--orange:#EA7116;--orangeink:#241408;--ok:#1E7B4F}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#16110C;--card:#201812;--ink:#F5ECDD;--title:#F5ECDD;--mute:#B3A395;--line:#3A2D22;--orange:#F07F25;--ok:#5BC08B}}
:root[data-theme="dark"]{--bg:#16110C;--card:#201812;--ink:#F5ECDD;--title:#F5ECDD;--mute:#B3A395;--line:#3A2D22;--orange:#F07F25;--ok:#5BC08B}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
.w{max-width:560px;margin:0 auto;padding:24px 16px 48px}.logo{font-weight:800;font-size:22px;color:var(--title);text-decoration:none}
h1{font-size:24px;line-height:1.25;color:var(--title);margin:22px 0 8px}p{margin:0 0 12px}.mute{color:var(--mute);font-size:14px}
.kaart{background:var(--card);border:2px solid var(--line);border-radius:14px;padding:16px 18px;margin:18px 0}
.kaart h2{font-size:18px;color:var(--title);margin:0 0 4px}label{display:block;font-weight:600;margin:12px 0 4px}
select{width:100%;font:inherit;font-size:16px;padding:11px 12px;border:2px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}
button,.knop{display:inline-block;font:inherit;font-weight:800;font-size:16px;padding:12px 18px;border:0;border-radius:10px;background:var(--orange);color:var(--orangeink);cursor:pointer;text-decoration:none;margin-top:14px}
a{color:var(--ink)}.ok{color:var(--ok);font-weight:700}</style></head>
<body><div class="w"><a class="logo" href="${SITE}/">Koffieboonus</a>${inhoud}<p class="mute" style="margin-top:28px"><a href="${esc(SITE + terug)}">Terug naar Koffieboonus</a> · <a href="${SITE}/privacy/">Privacy</a></p></div></body></html>`;
}
const html = (s, status = 200) => new Response(s, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const opties = (lijst, gekozen) => `<option value="">Maakt niet uit</option>` + lijst.map(x => `<option${x === gekozen ? " selected" : ""}>${esc(x)}</option>`).join("");

function voorkeurForm(bewijs, winkel, terug, th = "") {
  return `<form class="kaart" method="post" action="/voorkeur"><h2>Wil je de mail nog beter laten passen?</h2>
<p class="mute">Niet verplicht. Dan zetten we jouw supermarkt bovenaan in de mail.</p>
<input type="hidden" name="b" value="${esc(bewijs)}"><input type="hidden" name="p" value="${esc(terug)}"><input type="hidden" name="t" value="${th}">
<label for="w">Waar doe je meestal boodschappen?</label><select id="w" name="w">${opties(WINKELS, winkel)}</select>
<label for="s">Welke koffie drink je meestal?</label><select id="s" name="s"><option value="" selected>Kies, bijvoorbeeld koffiebonen</option>${SOORTEN.map(x => `<option>${esc(x)}</option>`).join("")}<option value="">Maakt niet uit</option></select>
<div id="mw"><label for="m">Welke machine heb je?</label><select id="m" name="m"><option value="" selected>Weet ik niet of een andere</option>${MACHINES.map(x => `<option>${esc(x)}</option>`).join("")}</select>
<p class="mute" style="margin-top:6px">Cups passen alleen in hun eigen machine. Dan krijg je alleen cups die bij de jouwe passen.</p></div>
<button type="submit">Opslaan</button></form>
<script>(function(){var s=document.getElementById("s"),m=document.getElementById("mw");function z(){m.hidden=s.value!=="Cups"}s.addEventListener("change",z);z()})()</script>`;
}

export async function aanmelden(req, env, thuis) {
  const terug0 = "/";
  const actief = env.LAPOSTA_API_KEY && env.LAPOSTA_LIJST && env.NB_GEHEIM;
  if (!actief) return html(pagina("Aanmelden lukt nu niet", `<h1>Aanmelden lukt nu even niet</h1><p>Probeer het later nog eens. Sorry!</p>`, terug0), 503);
  let f; try { f = await req.formData(); } catch { return html(pagina("Er ging iets mis", `<h1>Er ging iets mis</h1>`, terug0), 400); }
  const terug = veiligPad(f.get("p")), th = thema(f.get("t"));
  if (f.get("website")) return html(pagina("Je bent aangemeld", `<h1>Je bent aangemeld!</h1>`, terug)); // honingpot: robot, doe niets
  const email = geldigAdres(f.get("email"));
  if (!email) return html(pagina("Controleer je e-mailadres", `<h1>Dat e-mailadres klopt niet helemaal</h1><p>Ga terug en probeer het nog eens.</p>`, terug), 400);
  const winkel = WINKELS.includes(f.get("w")) ? f.get("w") : "";
  const r = await laposta(env, "member", {
    list_id: env.LAPOSTA_LIJST,
    ip: req.headers.get("CF-Connecting-IP") || "0.0.0.0",
    email,
    source_url: SITE + terug,
    "options[upsert]": "true",
  });
  const id = r.j?.member?.member_id;
  if (!r.ok || !id) {
    console.log("laposta aanmelden mislukt", r.status, JSON.stringify(r.j?.error || {}));
    return html(pagina("Aanmelden lukt nu niet", `<h1>Aanmelden lukt nu even niet</h1><p>Probeer het later nog eens, of mail ons via <a href="mailto:info@koffieboonus.nl">info@koffieboonus.nl</a>.</p>`, terug), 502);
  }
  if (!thuis && env.DB) await env.DB.prepare("INSERT INTO events (dag, t, p, v) VALUES (?1, ?2, ?3, ?4)").bind(new Date().toISOString().slice(0, 10), "nb", terug, "aanmelding").run();
  const bewijs = await maakBewijs(env.NB_GEHEIM, id);
  return html(pagina("Je bent aangemeld", `<h1>Je bent aangemeld!</h1>
<p>Vanaf zondag krijg je elke week de beste koffieaanbiedingen in je mail.</p>
<p class="mute">Afmelden kan altijd met één klik, onderaan elke mail. Niets gekregen op zondag? Kijk even in je spam of reclamemap.</p>${voorkeurForm(bewijs, winkel, terug, th)}`, terug, th));
}

export async function voorkeur(req, env) {
  if (!(env.LAPOSTA_API_KEY && env.LAPOSTA_LIJST && env.NB_GEHEIM)) return html(pagina("Lukt nu niet", `<h1>Opslaan lukt nu even niet</h1>`, "/"), 503);
  let f; try { f = await req.formData(); } catch { return html(pagina("Er ging iets mis", `<h1>Er ging iets mis</h1>`, "/"), 400); }
  const terug = veiligPad(f.get("p")), th = thema(f.get("t"));
  const id = await checkBewijs(env.NB_GEHEIM, f.get("b"));
  if (!id) return html(pagina("Er ging iets mis", `<h1>Er ging iets mis</h1><p>Je aanmelding staat wel. Je voorkeur kun je later altijd nog doorgeven.</p>`, terug), 400);
  const w = WINKELS.includes(f.get("w")) ? f.get("w") : "", s = SOORTEN.includes(f.get("s")) ? f.get("s") : "";
  const m = s === "Cups" && MACHINES.includes(f.get("m")) ? f.get("m") : ""; // machine alleen bij cups; anders leeg (ook bij later wijzigen)
  const r = await laposta(env, "member/" + encodeURIComponent(id), { list_id: env.LAPOSTA_LIJST, "custom_fields[supermarkt]": w, "custom_fields[soort]": s, "custom_fields[machine]": m });
  if (!r.ok) { console.log("laposta voorkeur mislukt", r.status, JSON.stringify(r.j?.error || {})); return html(pagina("Lukt nu niet", `<h1>Opslaan lukt nu even niet</h1><p>Je aanmelding staat wel.</p>`, terug), 502); }
  return html(pagina("Opgeslagen", `<h1>Opgeslagen</h1><p class="ok">${w || s ? `Je kiest: ${esc([w, m ? `${s} voor ${m}` : s].filter(Boolean).join(" · "))}.` : "Prima, je krijgt de algemene mail."}</p><a class="knop" href="${esc(SITE + terug)}">Terug naar de aanbiedingen</a>`, terug, th));
}
