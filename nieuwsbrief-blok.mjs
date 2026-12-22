// Aanmeldblok voor de zondagmail (besluiten Maurits 2 dec 2026). Schakelaar en adres in nieuwsbrief.json.
// Uit (of zonder geldig adres) = de pagina's blijven letter voor letter gelijk.
// Drie varianten, gekozen in de browser (zonder JavaScript staat de korte variant onder de lijst):
//   startpagina: onder de eerste rij aanbiedingen, met een voorbeeld van deze week;
//   pagina zonder aanbiedingen (bijv. een merk): "Wacht je op een aanbieding voor …?";
//   alle andere pagina's: kort blok onder de aanbiedingen.
// Het formulier is een gewoon formulier naar het eigen Cloudflare-tellertje (geen scripts van anderen, geen cookies).
import fs from "node:fs";
let N = { aan: false, url: "" };
try { N = { ...N, ...JSON.parse(fs.readFileSync("nieuwsbrief.json", "utf8")) }; } catch { /* geen bestand = uit */ }
export const NB_ON = !!(N.aan && /^https:\/\/[^"'<>\s]+\/aanmelden$/.test(N.url || ""));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const CSS = `<style>
.nb{margin:22px 0 0;background:var(--card);border:2px solid var(--line);border-radius:14px;padding:16px 18px}
.nb h2{margin:0 0 4px;font-size:19px;color:var(--title);line-height:1.25}
.nb p{margin:0 0 10px;line-height:1.45}
.nb .nb-vb{font-size:14px;color:var(--mute)}.nb .nb-vb b{color:var(--deal)}
.nb form{display:flex;gap:8px;flex-wrap:wrap}
.nb input[type=email]{flex:1 1 200px;min-width:0;font:inherit;font-size:16px;padding:12px 14px;border:2px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}
.nb button{flex:0 0 auto;font:inherit;font-weight:800;font-size:16px;padding:12px 18px;border:0;border-radius:10px;background:var(--orange);color:var(--orangeink,#241408);cursor:pointer}
.nb input:focus-visible,.nb button:focus-visible{outline:3px solid var(--orange);outline-offset:2px}
.nb small{display:block;margin-top:8px;font-size:12.5px;color:var(--mute);line-height:1.4}
.nb-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.list>.nb{margin:12px 0}
.nb [hidden]{display:none}
</style>`;

// Voorbeeld voor de startpagina: de grootste korting van nu (bekend merk, geen ijskoffie), als concreet bewijs van nut.
function voorbeeld(deals) {
  const vandaag = new Date().toISOString().slice(0, 10);
  const d = deals.filter(x => (!x.end || x.end >= vandaag) && !(x.next && x.from > vandaag) && x.pct && !x.nodisc && x.brand && x.brand !== "Overig" && x.type !== "IJskoffie & koffiedrank").sort((a, b) => b.pct - a.pct)[0];
  return d ? `Deze week bijvoorbeeld: ${esc(d.brand)} ${esc(d.type === "Cups" && d.sys ? d.sys : "")}`.trim() + ` <b>-${d.pct}%</b> bij ${esc(d.shop)}` : "";
}

const HTML = (url, vb) => `<section class="nb" id="nb" aria-labelledby="nb-h">
<h2 id="nb-h" data-start="Elke zondag de beste koffieaanbiedingen in je mail" data-leeg="Wacht je op een aanbieding voor {L}?">Deze aanbiedingen elke zondag in je mail?</h2>
<p id="nb-t" data-start="8 aanbiedingen van alle supermarkten, in één mail per week. Zo weet je vóór het boodschappen doen waar je koffie het goedkoopst is." data-leeg="Elke zondag zetten we de beste nieuwe koffieaanbiedingen in je mail. Zo zie je meteen wanneer het weer zover is.">Eén mail per week met de 8 beste koffieaanbiedingen. Gratis.</p>
${vb ? `<p class="nb-vb" id="nb-vb" hidden>${vb}</p>` : ""}
<form method="post" action="${esc(url)}">
<label class="nb-hp" aria-hidden="true">Laat dit leeg <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
<input type="hidden" name="p" id="nb-p" value="/"><input type="hidden" name="w" id="nb-w" value=""><input type="hidden" name="t" value="">
<input type="email" name="email" required autocomplete="email" placeholder="jouw@e-mailadres.nl" aria-label="Je e-mailadres">
<button type="submit" id="nb-b" data-start="Stuur me de zondagmail" data-leeg="Hou me op de hoogte">Aanmelden</button>
</form>
<small>Gratis. Afmelden met één klik, onderaan elke mail. We gebruiken je adres alleen hiervoor. <a href="/privacy/">Privacy</a></small>
</section>`;

const JS = `<script>function nbThema(f){f.addEventListener("submit",function(){var d=document.documentElement.getAttribute("data-theme");f.elements.t.value=d||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")})}document.addEventListener("DOMContentLoaded",function(){var nb=document.getElementById("nb");if(!nb)return;nbThema(nb.querySelector("form"));
document.getElementById("nb-p").value=location.pathname;try{document.getElementById("nb-w").value=localStorage.getItem("kb-winkel")||""}catch(e){}
function zet(v,L){["nb-h","nb-t","nb-b"].forEach(function(id){var e=document.getElementById(id),t=e.getAttribute("data-"+v);if(t)e.textContent=t.replace("{L}",L||"")})}
var list=document.getElementById("list");
if(location.pathname==="/"){zet("start");var vb=document.getElementById("nb-vb");if(vb)vb.hidden=false;
 var plaats=function(){var r=list.querySelectorAll(":scope>.row");if(r.length>=6){if(r[5].nextSibling!==nb)r[5].after(nb)}else if(nb.parentNode===list)list.after(nb)};
 // na elke nieuwe weergave van de lijst (filters) opnieuw onder de eerste rij zetten
 new MutationObserver(function(){if(!list.contains(nb))plaats()}).observe(list,{childList:true});plaats();}
else if(!window.HUB&&window.PLABEL&&!window.STATIC){zet("leeg",window.PLABEL)}
});</script>`;

export function nieuwsbriefInject(tpl, deals) {
  if (!NB_ON) return tpl;
  return tpl.replace("</style>", () => "</style>" + CSS)
    .replace("{{FEEDBACK}}", () => HTML(N.url, voorbeeld(deals)) + JS + "{{FEEDBACK}}");
}

// Alinea voor de privacyverklaring (alleen als het blok aan staat).
export function nieuwsbriefPrivacy() {
  return NB_ON ? `<h2>Als je je aanmeldt voor de zondagmail</h2><p>Meld je je aan, dan bewaren we je e-mailadres om je elke zondag de koffieaanbiedingen te sturen (grondslag: toestemming). Kies je ook een supermarkt, soort koffie of machine, dan bewaren we die erbij om de mail beter te laten passen. Dat alles staat bij onze nieuwsbriefdienst Laposta in Nederland; ons eigen tellertje bij Cloudflare geeft je aanmelding alleen door en bewaart je e-mailadres niet. Laposta krijgt ook het IP-adres van het moment van aanmelden, als bewijs dat jij je hebt aangemeld. Afmelden kan altijd met één klik onderaan elke mail; dan halen we je gegevens weg. We tellen of je de mail opent en op een link klikt, alleen om de mail beter te maken.</p>` : "";
}

// 8 dec (plan koffiemachines, akkoord Maurits): blok op de machinepagina's. Wie een machine kiest, koopt daarna elke week koffie:
// zo wordt een eenmalige koper een vaste lezer. word = "cups", "pads", "bonen" of "gemalen koffie" (van de soort machine).
export function nieuwsbriefMachine(word) {
  if (!NB_ON) return "";
  const w = esc(word || "koffie");
  return CSS + `<section class="nb" id="nb" aria-labelledby="nb-h">
<h2 id="nb-h">Machine gekozen? Elke zondag de aanbiedingen voor je ${w}</h2>
<p>Eén mail per week met de beste koffieaanbiedingen van alle supermarkten. Zo houd je elk kopje goedkoop. Gratis.</p>
<form method="post" action="${esc(N.url)}">
<label class="nb-hp" aria-hidden="true">Laat dit leeg <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
<input type="hidden" name="p" value=""><input type="hidden" name="w" value=""><input type="hidden" name="t" value="">
<input type="email" name="email" required autocomplete="email" placeholder="jouw@e-mailadres.nl" aria-label="Je e-mailadres">
<button type="submit">Stuur me de zondagmail</button>
</form>
<small>Afmelden met één klik, onderaan elke mail. We gebruiken je adres alleen hiervoor. <a href="/privacy/">Privacy</a></small>
</section><script>function nbThema(f){f.addEventListener("submit",function(){var d=document.documentElement.getAttribute("data-theme");f.elements.t.value=d||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")})}document.addEventListener("DOMContentLoaded",function(){var f=document.querySelector("#nb form");if(f){f.elements.p.value=location.pathname;nbThema(f)}})</script>`;
}
