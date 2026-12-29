// Haalt elke nacht de koffie-aanbiedingen op bij PrijsProfeet en schrijft deals.json
import fs from "node:fs";
const BASE="https://www.prijsprofeet.nl/api/v1/search";
const KEY=process.env.PRIJSPROFEET_API_KEY||"";
const SHOPS={albert_heijn:"Albert Heijn",jumbo:"Jumbo",plus:"PLUS",dirk:"Dirk",dekamarkt:"DekaMarkt",hoogvliet:"Hoogvliet",poiesz:"Poiesz",vomar:"Vomar",aldi:"Aldi",lidl:"Lidl",ekoplaza:"Ekoplaza",coop:"Coop",gewoon_coop:"Coop",dagwinkel:"Dagwinkel",spar:"SPAR",boons_markt:"Boon's Markt",mcd:"MCD",nettorama:"Nettorama",boni:"Boni"};
const COFFEE=/koffie|coffee|espresso|cappuccino|(?<!p)latte|macchiato|lungo|ristretto|nespresso|dolce gusto|senseo|mocca|mokka|decaf|café|cafe\b|starbucks|lavazza|illy|segafredo|l'or\b|nescafé?|douwe egberts|bialetti|melitta|kanis|perla|snelfilter|filtermaling/i;
const BLOCK=/^(absolut|smirnoff|bacardi|baileys|pickwick|pukka|lipton|twinings|teekanne|ariel|dreft|glade|lenor|sun|lucovitaal|persil|robijn|ajax|finish|calgon|vanish|febreze|ambi pur|bref|domestos|andrelon|andrélon|nivea|nivea for men|nivea men|dove|axe|rexona|sanex|becel|hg|rio mare|hertog|ola|de kuyper|chikko not coffee|chikko|streeckgenoten)$/i;
const SKIP=/\b(earl grey|thee|tea|rooibos|koffiemelk|koffiecreamer|creamer|voor in de koffie|matcha|chai|deodorant|deo|anti-?transpirant|douche\w*|shampoo|bodylotion|bodywash|parfum|eau de \w+|geurkaars\w*|kaars(en)?|reinig\w*|koffiefilters?|filterzakjes|koek(je|jes)?|broodje|wasmiddel|wasverzachter|vaatwas\w*|afwas\w*|allesreiniger|luchtverfrisser|toiletreiniger|tabletten|vitamine\w*|supplement\w*|ontkalk\w*|oesters?|galbani|bufala|mozzarella|burrata|siroop|siropen|koffiesiro\w*|reiniger|mokken?|glas|glazen?|servies|apparaat|machine|bonbons?|snoep|chocolade|repen|reep|kaas|yoghurt|kwark|vla|pudding|cake|taart|likeur|bier|wijn|roomijs|ijsjes?|ijssalon|ice ?bars?|stroopwafels?|speculaaslatte|sukerlatte|brownies?|espresso martini|cocktail|golden milk|curcuma|kurkuma|koffievervanger|koffiealternatief|yannoh|cichorei|graankoffie|espressokopjes|koffiekopjes|passata|tomaten|chocoladeletters?|viennois|geurstokjes)\b/i;
const DAYS=["zo","ma","di","wo","do","vr","za"],MON=["jan","feb","mrt","apr","mei","jun","jul","aug","sep","okt","nov","dec"];
const E=n=>"€"+Number(n).toFixed(2).replace(".",",");
const safeUrl=u=>{try{const x=new URL(u);return x.protocol==="https:"?x.href:""}catch{return ""}};
const until=iso=>{const d=new Date(iso+"T12:00:00Z");return `t/m ${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`};
const fromT=iso=>{const d=new Date(iso+"T12:00:00Z");return `vanaf ${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`};
export function typeOf(p){
  const s=(p.name||"").toLowerCase(),b=(p.brand||"").toLowerCase(),q=(p.quantity||"").toLowerCase().replace(/\s+/g," ");
  if(/oploskoffie|oposkoffie|verwenkoffie|instant|koppen|sticks|zakjes/.test(s))return "Oploskoffie";
  if(/capsule|koffiecups?|\bcups?\b|nespresso|dolce gusto/.test(s))return "Cups";
  if(/pads?\b|senseo/.test(s))return "Pads";
  if(/concentrate|ijskoffie|\bice\b|iced|chilled|frappuccino|frappe|doubleshot|warm of koud/.test(s))return "IJskoffie & koffiedrank";
  if(/bonen|beans|boontjes|grani\b/.test(s))return "Bonen";
  if(/maling|gemalen|filterkoffie|snelfilter|\bfilter\b/.test(s))return "Gemalen koffie";
  if(/l['’]?or\b.*destination/.test(b+" "+s))return /\b([3-9]\d\d|1000)\s?g\b|\bkg\b/.test(s+" "+q)?"Bonen":"Cups"; // 450 g zijn geen cups (22 dec)
  if(p.unit==="L"||/\bml\b/.test(q))return "IJskoffie & koffiedrank";
  if(/starbucks/.test(b+" "+s)&&/latte|macchiato|cappuccino/.test(s))return /\d\s?g\b/.test(q)?"Cups":"IJskoffie & koffiedrank";
  if(/espresso|lungo|ristretto|decaf/.test(s)&&/stuks?/.test(s+" "+q))return "Cups";
  if(/cappuccino|(?<!p)latte|macchiato|cafe au|café au/.test(s))return "Oploskoffie";
  return null;
}
// Als de productnaam zelf geen soort verraadt, kijken we ook naar de productlink (daar staat vaak "koffiebonen" of "oploskoffie" in),
// en Nescafé zonder verdere aanduiding is vrijwel altijd oploskoffie. Alles wat dan nog niet herkend is, komt in het logboek.
export const untyped=[];
function typeFallback(p){
  let slug="";
  try{slug=decodeURIComponent((p.product_url||"").replace(/^https?:\/\/[^/]+/i,"")).toLowerCase().replace(/[^a-zà-ÿ0-9']+/g," ")}catch{}
  // Ook de verpakkingsomschrijving meenemen (folderketens zetten daar vaak het echte product in, bijv. "Lavazza qualità Oro espressobonen, pak 500 gram").
  const t=typeOf({...p,name:`${p.name||""} ${p.quantity||""} ${slug}`});
  if(t)return t;
  // Capsulemerken met een aantal stuks (bijv. "Lavazza Tales of Roma, 30 stuks", "Starbucks Pumpkin spice, 10 stuks") zijn cups.
  if(/starbucks|lavazza|illy|l['’]?or\b/i.test(`${p.name||""} ${p.brand||""}`)&&/^\s*\d+\s*(stuks|st\.?|capsules)\s*$/i.test(p.quantity||""))return "Cups";
  if(/dubai style/i.test(p.name||""))return "Oploskoffie"; // Douwe Egberts Dubai style warm/koud = sticks oploskoffie, net als Dubai chocolate
  if(/bellarom koffie rood/i.test(p.name||""))return "Gemalen koffie"; // Lidl Bellarom Koffie rood (500 g) = gemalen filterkoffie
  if(/nescaf[eé]/i.test(`${p.name||""} ${p.brand||""}`))return "Oploskoffie";
  if(/rood ?merk/i.test(p.name||""))return "Gemalen koffie"; // Douwe Egberts Roodmerk (kilozak) = gemalen filterkoffie
  if(/dubai chocolate/i.test(p.name||""))return "Oploskoffie"; // Douwe Egberts Dubai chocolate = oploskoffie (bevestigd via de.nl)
  if(/aroma rood.*espresso/i.test(p.name||""))return "Bonen"; // Douwe Egberts Aroma Rood Espresso = koffiebonen (bevestigd)
  const k=`${p.retailer}|${p.name}`;
  if(!untyped.some(u=>u.k===k))untyped.push({k,retailer:p.retailer,name:p.name,brand:p.brand,quantity:p.quantity,unit:p.unit,url:p.product_url,savings:p.savings_percentage});
  return null;
}
// De bron noemt elke 'koop 2'-actie soms one_plus_one, ook een 2e halve prijs (fout gevonden 22 dec: 54 Douwe Egberts-producten bij Jumbo
// stonden als 1+1 gratis, op jumbo.com was het 2e halve prijs). Het kortingspercentage verraadt het verschil: 1+1 = 50%, 2e halve prijs = 25%, 2+1 = 33%.
// Past het percentage nergens bij, dan beloven we geen actie maar sturen we de bezoeker naar de voorwaarden.
// 22 dec, uitleg van PrijsProfeet: one_plus_one is de hele familie 'koop er meer, krijg er een deel gratis of goedkoper', bij elke winkel.
// In onze lijst (/search) staat het label van de winkel in promotional_keywords; promotional_text (tip van Martin) zit daar op 22 dec niet in. Dat label gaat voor; het percentage moet het bevestigen. Zonder label beslist het percentage.
export const mismatch=[];
export const labels={};
export function winkelLabel(txt){
  const t=String(txt||"").toLowerCase(),uit=[];
  if(/(^|\D)1\s*\+\s*1(\D|$)/.test(t))uit.push(["1+1 gratis",2,50]);
  if(/(^|\D)2\s*\+\s*1(\D|$)/.test(t))uit.push(["2+1 gratis",3,33.3]);
  if(/(\b2(e|de)|\btweede)\s+(product\s+|artikel\s+)?(voor\s+de\s+)?halve\s+prijs|(\b2(e|de)|\btweede)\s+(product\s+|artikel\s+)?(aan\s+)?-?\s*50\s?%/.test(t))uit.push(["2e halve prijs",2,25]);
  return uit.length===1?uit[0]:null; // geen of meer dan één label: niet zeker
}
export function dealOf(p){
  const q=p.multi_buy_quantity,t=p.promotion_type,kw=(p.promotional_keywords||[]).join(" ");
  const pct=p.savings_percentage>0?p.savings_percentage:(p.original_price>p.price?(1-p.price/p.original_price)*100:null);
  const near=(v,m)=>pct==null||Math.abs(v-pct)<=m;
  if(t==="one_plus_one"&&(q===2||q===3)){
    const lab=winkelLabel([p.promotional_text,...(p.promotional_keywords||[])].filter(Boolean).join(" | "));
    if(lab&&lab[1]===q&&near(lab[2],5)){labels[lab[0]]=(labels[lab[0]]||0)+1;return [lab[0],q]}
    if(lab){mismatch.push(`${p.retailer}: ${p.brand||""} ${p.name} (label "${lab[0]}", ${q} stuks, ${pct==null?"?":Math.round(pct)}%) -> check voorwaarden`);return [`Nu voor ${E(p.price)} (check voorwaarden)`,1]}
    const goed=pct!=null&&(q===3?near(33.3,4):near(50,5));
    if(pct==null)mismatch.push(`${p.retailer}: ${p.brand||""} ${p.name} (${q} stuks, percentage onbekend, actie niet te controleren)`);
    if(goed)return q===3?["2+1 gratis",3]:["1+1 gratis",2];
    const w=`${p.retailer}: ${p.brand||""} ${p.name} (${q} stuks, ${pct==null?"?":Math.round(pct)}%)`;
    if(q===2&&pct!=null&&near(25,3)){mismatch.push(w+" -> 2e halve prijs");return ["2e halve prijs",2]}
    mismatch.push(w+" -> check voorwaarden");return [`Nu voor ${E(p.price)} (check voorwaarden)`,1];
  }
  if(/volume/i.test(kw))return ["Volume voordeel: "+E(p.price),1];
  if(/halve prijs/i.test(kw)&&near(25,5))return ["2e halve prijs",2]; // 'halve prijs' met 50% is geen 2e halve prijs
  if(q>1&&p.multi_buy_price>0)return [`${q} voor ${E(p.multi_buy_price)}`,q];
  if(t==="multi_buy")return [`Nu voor ${E(p.price)} (check voorwaarden)`,1];
  return [`Nu voor ${E(p.price)}`,1];
}
// Huismerk is alleen voor producten zonder eigen merknaam (bijv. "AH koffiebonen", "Dirk koffiebonen").
// Heeft een huismerk-product een eigen naam (Perla, Bellarom...), dan staat het onder die naam.
const STORE_BRAND=/^(ah|albert heijn|jumbo|plus|dirk|dekamarkt|deka|hoogvliet|poiesz|vomar|aldi|lidl|coop|ekoplaza|spar|dagwinkel|nettorama|boni|boon'?s markt|huismerk|eigen merk|private label)$/i;
// Eigen merknamen van supermarkten die niet in het merkveld staan maar wel in de productnaam. Uitbreiden kan hier.
const SUBBRANDS=[[/^perla\b/i,"Perla"],[/^(ah )?excellent\b/i,"AH Excellent"],[/^bellarom\b/i,"Bellarom"],[/^expressi\b/i,"Expressi"]];
export function brandOf(p){
  const b=(p.brand||"").trim();
  const n=(p.name||"").trim();
  // Zonder merkveld (bijv. Lidl BELLAROM, waar private_label leeg is): herken de eigen merknaam in de productnaam.
  if(!p.private_label){
    if(b)return b;
    for(const [re,label] of SUBBRANDS)if(re.test(n))return label;
    return b;
  }
  if(b&&!STORE_BRAND.test(b))return b;
  for(const [re,label] of SUBBRANDS)if(re.test(n))return label;
  return "Huismerk";
}
export const guessed=[],noBrand=[];
const KNOWN=[[/douwe\s*egberts/i,"Douwe Egberts"],[/nescaf[eé]/i,"Nescafé"],[/\bl['’]or\b/i,"L'OR"],[/lavazza/i,"Lavazza"],[/senseo/i,"Senseo"],[/starbucks/i,"Starbucks"],[/segafredo/i,"Segafredo"],[/\billy\b/i,"illy"],[/jacobs/i,"Jacobs"],[/\bperla\b/i,"Perla"],[/buisman/i,"Buisman"],[/kanis/i,"Kanis & Gunnink"],[/smit\s*(&|en)\s*dorlas/i,"Smit & Dorlas"]];
function guessBrand(p){
  const txt=JSON.stringify(p);
  const hits=[...new Set(KNOWN.filter(([re])=>re.test(txt)).map(([,l])=>l))];
  return hits.length===1?hits[0]:"";
}
// Prijs per kilo / cup / pad / liter, berekend uit de verpakkingsgrootte in de productnaam.
// We rekenen alleen als alles zeker is; bij twijfel (geen gewicht of aantal, voorwaardelijke actie) laten we het weg.
const numS=v=>parseFloat(String(v).replace(",","."));
const UNIT_RE="kg|gr|gram|g|ml|cl|l|liter|stuks?|st|capsules?|cups?|pads?|zakjes|sticks?|koffiecups?|koffiecapsules?|koffiepads?";
function parseSize(text){
  let t=" "+text.toLowerCase().replace(/(\d),(\d)/g,"$1.$2")+" ",grams=0,ml=0,count=0;
  // "Lungo 9 Capsules 20 Stuks": de 9 is de sterkte, niet het aantal (fout gevonden 22 dec: telde als 29 cups). Staat er een los aantal 'stuks' bij, dan geldt dat.
  t=t.replace(/(\s)(\d{1,2})(\s?(?:koffie)?(?:capsules?|cups?)(?![a-z]).*?(\d+)\s?(?:stuks?|st)(?![a-z]))/g,(m,a,n,rest,st)=>+n<=13&&+st>=10&&+n!==+st?a+rest:m);
  const add=(v,u)=>{
    if(u==="kg")grams+=v*1000;else if(/^(g|gr|gram)$/.test(u))grams+=v;
    else if(u==="l"||u==="liter")ml+=v*1000;else if(u==="cl")ml+=v*10;else if(u==="ml")ml+=v;
    else count+=v;
  };
  t=t.replace(/\bkilo ?zak\b/g," 1 kg ");
  // Webwinkels zetten de maat soms twee keer in de naam ("3 x 16 Koffiecapsules 3 x 16 Capsules"): dan telt hij één keer (fout gevonden 25 nov: Jumbo Dolce Gusto € 0,146 i.p.v. € 0,292 per cup).
  {const seen=new Set();t=t.replace(new RegExp("(\\d+)\\s?[x×]\\s?(\\d+(?:\\.\\d+)?)\\s?("+UNIT_RE+")(?![a-z])","g"),(m,a,b)=>{const k=a+"x"+b;if(seen.has(k))return " ";seen.add(k);return m});}
  t=t.replace(new RegExp("(\\d+)\\s?[x×]\\s?(\\d+(?:\\.\\d+)?)\\s?("+UNIT_RE+")(?![a-z])","g"),(m,a,b,u)=>{add(+a*+b,u);return " "});
  // Dezelfde maat twee keer in andere woorden ("1 KG 1000 g", "20 stuks 20 capsules") telt één keer (fout gevonden 25 nov: Melitta-bonen Jumbo € 6,66 i.p.v. € 13,33 per kilo).
  const seenV={g:new Set(),m:new Set(),c:new Set()};
  for(const m of t.matchAll(new RegExp("(\\d+(?:\\.\\d+)?)\\s?("+UNIT_RE+")(?![a-z])","g"))){
    const b={grams,ml,count};add(+m[1],m[2]);
    const dg=grams-b.grams,dm=ml-b.ml,dc=count-b.count;
    if(dg&&seenV.g.has(dg))grams-=dg;else if(dg)seenV.g.add(dg);
    if(dm&&seenV.m.has(dm))ml-=dm;else if(dm)seenV.m.add(dm);
    if(dc&&seenV.c.has(dc))count-=dc;else if(dc)seenV.c.add(dc);
  }
  return {grams,ml,count};
}
export function unitPrice(o){
  const raw=o.deal||"",reg=numS(String(o.reg).replace("€",""));
  let price=null,m;
  if(/check voorwaarden|^Volume/i.test(raw))return null;
  if((m=raw.match(/^Nu voor €([\d,]+)/)))price=numS(m[1]);
  else if(/^1\+1 gratis/.test(raw))price=reg/2;
  else if(/^2\+1 gratis/.test(raw))price=reg*2/3;
  else if(/^2e halve prijs/.test(raw))price=reg*0.75;
  else if((m=raw.match(/^(\d+) voor €([\d,]+)/)))price=numS(m[2])/+m[1];
  if(!(price>0))return null;
  // "zak 450/500 gram": twee verpakkingen in één regel, dus de maat is niet zeker en we rekenen niets uit.
  if(/\d-\d+\s?(pads?|cups?|capsules?|stuks?|st|ml|cl|gr|gram|g)(?![a-z])/i.test(o.name||""))return null; // "8-10 stuks", "220-250 ml": maat niet zeker
  // Ook "zak 16/36 pads" (22 dec).
  if(/\d\s?\/\s?\d+(?:[.,]\d+)?\s?(kg|gr|gram|g|ml|cl|l|liter|stuks?|pads?|cups?|capsules?|koffiepads?|koffiecups?)(?![a-z])/i.test(o.name||""))return null;
  // "pak 16 of 36 stuks", "220 ml of 250 ml": je mag kiezen, dus de maat is niet zeker (fout gevonden 25 nov: SPAR-pads € 0,139 per pad door 16+36).
  if(/\d+(?:[.,]\d+)?\s?[a-z]*\s+of\s+\d/i.test(o.name||""))return null;
  const sz=parseSize(o.name||"");
  let v=null,pu=null,lo,hi;
  if(["Bonen","Gemalen koffie","Oploskoffie"].includes(o.type)&&sz.grams>=50){v=price/(sz.grams/1000);pu="kilo";lo=3;hi=150}
  else if(o.type==="Oploskoffie"&&sz.count>=4){v=price/sz.count;pu="portie";lo=0.03;hi=3}
  else if((o.type==="Cups"||o.type==="Pads")&&sz.count>=4){v=price/sz.count;pu=o.type==="Cups"?"cup":"pad";lo=0.05;hi=3}
  else if(o.type==="IJskoffie & koffiedrank"&&sz.ml>=100){v=price/(sz.ml/1000);pu="liter";lo=1;hi=40}
  if(v==null||!(v>=lo&&v<=hi))return null;
  return {pp:Math.round(v*1000)/1000,pu};
}
// Alleen supermarkten uit de lijst SHOPS. Een nieuwe winkel bij PrijsProfeet (bijv. "amazing_oriental") komt niet vanzelf op de site,
// maar wel in een waarschuwing, zodat Maurits kan kiezen of hij erbij moet (dan hier aan SHOPS toevoegen, met een nette naam).
export const unknownShops=new Map();
export const wild=[];
// Prijs per stuk of per kilo die niet kan kloppen: cups/pads boven €2,50 per stuk, bonen/gemalen boven €150 per kilo.
export function wildPrice(o){
  const m=(o.deal||"").match(/^Nu voor €([\d,]+)/)||(o.deal||"").match(/^(\d+) voor €([\d,]+)/);if(!m)return false;
  const price=m.length===3?numS(m[2])/+m[1]:numS(m[1]);if(!(price>0))return false;
  const sz=parseSize(o.name||"");
  if((o.type==="Cups"||o.type==="Pads")&&sz.count>=4)return price/sz.count>2.5;
  if((o.type==="Bonen"||o.type==="Gemalen koffie")&&sz.grams>=50)return price/(sz.grams/1000)>150;
  return false;
}
function mapOne(p,today){
  const up=p.promotion_status==="upcoming";
  if(!p.is_promotional||!(p.promotion_status==="active"||up)||!p.valid_until||p.valid_until<today)return null;
  if(up){const lim=new Date(today+"T12:00:00Z");lim.setUTCDate(lim.getUTCDate()+9);if(!p.valid_from||p.valid_from>lim.toISOString().slice(0,10))return null}
  const raw=p.name||"";
  if(!SHOPS[p.retailer]){if(p.is_promotional&&COFFEE.test(raw+" "+(p.brand||""))&&!SKIP.test(raw))unknownShops.set(p.retailer,(unknownShops.get(p.retailer)||0)+1);return null}
  if(BLOCK.test((p.brand||"").trim())||!COFFEE.test(raw+" "+(p.brand||""))||SKIP.test(raw))return null;
  const orig=p.original_price,price=p.price;
  // Geen normale prijs bekend (bijv. Lidl-eigenmerk, sommige folderketens): we tonen de actieprijs zonder percentage.
  const nodisc=!(orig>0)&&price>0;
  const pct=nodisc?0:Math.round(p.savings_percentage??(orig>price?(1-price/orig)*100:0));
  if(!nodisc&&!(pct>=10))return null;
  let type=typeOf(p);
  if(!type&&p.retailer==="jumbo"&&p.promotion_type==="one_plus_one"&&/\b(450|500|1000) ?g\b|\b1 ?kg\b/i.test(raw+" "+(p.quantity||"")))type="Bonen";
  if(!type)type=typeFallback(p);
  if(!type)return null;
  let brand=brandOf(p),name=raw.replace(/^alle\s+/i,"");
  const alle=/^alle\s+/i.test(raw);
  if(!brand){ // sommige winkels (bijv. Vomar) leveren geen merk mee: zoek een bekend merk in de rest van de productgegevens
    const g=guessBrand(p);
    if(g){brand=g;guessed.push(`${p.retailer}: ${raw} -> ${g}`)}
    else noBrand.push(JSON.stringify(p).slice(0,700));
  }
  if(brand&&brand!=="Huismerk"&&name.toLowerCase().startsWith(brand.toLowerCase()))name=name.slice(brand.length).trim();
  name=name.charAt(0).toUpperCase()+name.slice(1);
  name=name.replace(/\bIjs/g,"IJs"); // Nederlandse spelling: IJskoffie, niet Ijskoffie
  const qt=(p.quantity||"").trim();
  // Folderactie "Alle Lavazza koffie" met een voorbeeldproduct in de verpakkingsregel: "Alle koffie, bijv. qualità Oro espressobonen, pak 500 gram".
  if(alle&&/^koffie$/i.test(name)&&/[a-z]{4,}/i.test(qt.replace(/\b(pak|zak|gram|stuks)\b/gi,""))){const ex=brand?qt.replace(new RegExp("^"+brand.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\s+","i"),""):qt;name=`Alle koffie, bijv. ${ex}`}
  else if(qt&&!name.toLowerCase().replace(/\s/g,"").includes(qt.toLowerCase().replace(/\s/g,"")))name+=" "+qt;
  const [deal,qty]=dealOf(p);
  const o={id:p.base_product_id||p.product_id,pct,qty,shop:SHOPS[p.retailer]||p.retailer,brand,type,name,reg:E(orig||price),deal,until:until(p.valid_until),end:p.valid_until};
  const unit=unitPrice(o);if(unit){o.pp=unit.pp;o.pu=unit.pu}
  // Duidelijk foute prijs in de bron (bijv. 20 capsules voor €70,11): niet tonen, wel in het logboek.
  if(!unit&&wildPrice(o)){{const w=`${o.shop}: ${o.name} [${o.type}, ${o.deal}]`;if(!wild.includes(w))wild.push(w)};return null}
  if(nodisc)o.nodisc=true;
  const link=safeUrl(p.product_url);if(link)o.url=link; // voor de knop "Bekijk bij ..."
  if(up){o.next=true;o.from=p.valid_from;o.fromTxt=fromT(p.valid_from)}
  if(p.online_only===true)o.online=true;
  if(p.in_store_only===true)o.store=true;
  return o;
}
export const mapItem=mapOne;
// "X of Y" in de naam betekent in de praktijk: allebei zijn in de aanbieding. We maken er twee aanbiedingen van.
export const combined=[];
export function mapItems(p,today){
  // Gecombineerde aanbieding van twee merken ("Douwe Egberts / L'Or"): een aanbieding per merk.
  const bs=(p.brand||"").split(/\s+\/\s+/).map(x=>x.trim()).filter(Boolean);
  if(bs.length>1){
    const out=[];
    bs.forEach((b,i)=>{const m=mapOne({...p,brand:b},today);if(m){m.id=`${m.id}-b${i}`;out.push(m)}});
    if(out.length)combined.push(`${p.retailer}: ${p.name} (${p.brand})`);
    return out;
  }
  // "Lekker warm of koud" is één product, geen keuze uit twee (22 dec).
  const parts=/\bwarm of koud\b/i.test(p.name||"")?[p.name]:(p.name||"").split(/\s+of\s+/i);
  // Engels "of" in een productnaam (Lavazza "Tales of Roma") is geen keuze tussen twee producten.
  if(parts.length!==2||/\btales$/i.test(parts[0].trim())){const m=mapOne(p,today);return m?[m]:[]}
  const [l,r]=parts.map(x=>x.trim()),rw=r.split(/\s+/);
  let names,brandCase=false;
  // "koffiebonen of -capsules": het prijsvoorbeeld in de folder hoort bij het eerste product (bijv. Masterblend zak 500 gram).
  // Het tweede product krijgt wel de korting, maar geen prijs (noprice): we verzinnen geen prijs.
  let dash=false;
  if(r.startsWith("-")){dash=true;const w=l.split(/\s+/);const last=w[w.length-1],rest=r.slice(1);names=[l,[...w.slice(0,-1),/^koffie/i.test(last)?"koffie"+rest:rest].join(" ")]}
  else if(!/\s/.test(l)&&rw.length>=2&&/^[A-Z]/.test(r)){names=[l+" "+rw.slice(1).join(" "),r];brandCase=true}
  else names=[l,r];
  const out=[];
  names.forEach((n,i)=>{
    const q={...p,name:n};
    if(dash&&i>0)q.quantity="";
    if(brandCase&&!p.brand&&!p.private_label)q.brand=n.split(/\s+/)[0];
    const m=mapOne(q,today);
    if(m&&dash&&i>0){
      if(m.nodisc)return; // zonder percentage en zonder prijs valt er niets te tonen
      m.noprice=true;m.deal=`${m.pct}% korting`;m.reg="";m.qty=1;delete m.pp;delete m.pu;
    }
    if(m){m.id=`${m.id}-${i}`;out.push(m)}
  });
  return out;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function fetchAll(params){
  const out=[];
  for(let n=1;n<=40;n++){
    const u=BASE+"?"+new URLSearchParams({q:"*",page:n,page_size:100,...params});
    const r=await fetch(u,{headers:{"X-API-Key":KEY,"User-Agent":"koffieboonus-sync/1.0 (+https://koffieboonus.nl)"}});
    if(!r.ok)throw new Error(`API ${r.status} bij ${u}`);
    const j=await r.json(),res=j.results||[];
    out.push(...res);
    if(res.length<(j.page_size||100)||out.length>=(j.total||1e9))break;
    await sleep(600);
  }
  return out;
}
// Noodrem: levert de bron ineens maar een deel, dan blijft de vorige versie van de site staan.
// We vergelijken alleen aanbiedingen die vandaag nog zouden moeten gelden, dus een gewone folderwissel telt niet mee.
// Geeft een reden terug, of null als alles in orde is. Na 2 dagen oude cijfers gaat de nieuwe levering toch door (met waarschuwing).
export function noodrem(vorig,nieuw,today,uur=null){
  if(!vorig||!Array.isArray(vorig.deals))return null;
  const geldig=vorig.deals.filter(d=>d.end&&d.end>=today&&!(d.next&&d.from>today));
  if(geldig.length<40)return null;
  const oud=uur??(Date.now()-Date.parse(vorig.updated||0))/36e5;
  if(oud>48)return null;
  const nu=new Set(nieuw.map(d=>d.id)),weg=geldig.filter(d=>!nu.has(d.id));
  if(weg.length>geldig.length/2)return `${weg.length} van de ${geldig.length} aanbiedingen die nog gelden, ontbreken ineens`;
  for(const w of ["Albert Heijn","Jumbo"]){const v=geldig.filter(d=>d.shop===w).length;if(v>=10&&!nieuw.some(d=>d.shop===w))return `${w} had ${v} geldige aanbiedingen en nu geen enkele`}
  return null;
}
async function main(){
  if(!KEY)throw new Error("PRIJSPROFEET_API_KEY ontbreekt");
  const today=new Date().toISOString().slice(0,10);
  const searches=[{category:"koffie-thee"},...["koffie","espresso","capsules","koffiecups","koffiepads","nespresso","dolce gusto","senseo","ijskoffie","starbucks","oploskoffie","cappuccino","latte"].map(q=>({q}))];
  const seen=new Map(),skipped=new Set();let raw=0;
  const opp={n:0,tekst:0,vb:new Set()}; // komt het winkellabel (promotional_text) echt mee? Een stille 0 valt anders niet op.
  for(const s of searches){
    const items=await fetchAll(s);raw+=items.length;
    for(const p of items)if(p.promotion_type==="one_plus_one"){opp.n++;const t=[p.promotional_text,...(p.promotional_keywords||[])].filter(Boolean).join(" | ");if(t){opp.tekst++;opp.vb.add(`${p.retailer}: ${t.slice(0,60)} (${p.multi_buy_quantity}×, ${Math.round(p.savings_percentage||0)}%)`)}}
    for(const p of items){const ms=mapItems(p,today);if(ms.length){for(const m of ms){const k=m.id+(m.next?"n":"");if(!seen.has(k))seen.set(k,m)}}else if(p.is_promotional&&COFFEE.test(p.name||"")&&!SKIP.test(p.name||""))skipped.add(`${p.retailer}: ${p.name} (${p.savings_percentage}%, ${p.promotion_status}, vanaf ${p.valid_from})`)}
    await sleep(600);
  }
  // Geen koffie, wel in de koffiecategorie van de bron (gevonden 26 nov: Zanetti burrata als "oploskoffie", SILVERCREST-koffiemolen, Krups-cupmachine).
  // Apparaten en zuivel komen niet op de site; ze staan wel in het logboek van de run.
  const GEEN_KOFFIE=/koffiecupmachine|koffiemachine|koffiezetapparaat|espressomachine|cupmachine|koffiemolen|melkopschuimer|waterkoker|\b\d{2,4}\s?W\b|burrata|mozzarella|\bkaas\b/i;
  const geenKoffie=[];for(const [k,d] of seen)if(GEEN_KOFFIE.test(d.name||"")){geenKoffie.push(`${d.shop}: ${d.brand} ${d.name}`);seen.delete(k)}
  if(geenKoffie.length)console.log("Geen koffie, overgeslagen:\n"+geenKoffie.join("\n"));
  const deals=[...seen.values()];
  // Submerken horen onder het hoofdmerk (één filter per merk), per geval bekeken:
  // Perla Biologisch/Huisblends/Superiore -> Perla; Nescafé Dolce Gusto -> Nescafé (het systeem blijft in de productnaam);
  // Douwe Egberts Senseo -> Senseo (apart gezocht); Jumbo's -> Huismerk; Excellent -> AH Excellent.
  // Bij Perla blijft het submerk zichtbaar in de productnaam ("Perla" + "Biologisch Koffiebonen"), zodat de varianten aparte aanbiedingen blijven (wens Maurits).
  const FAMILIES=[[/^douwe egberts senseo(?!\p{L})/iu,"Senseo"],[/^jumbo['’]?s?$/iu,"Huismerk"],[/^excellent$/iu,"AH Excellent"],[/^perla(?!\p{L})/iu,"Perla"],[/^douwe egberts(?!\p{L})/iu,"Douwe Egberts"],[/^nescaf[eé](?!\p{L})/iu,"Nescafé"],[/^l['’]?or(?!\p{L})/iu,"L'OR"],[/^lavazza(?!\p{L})/iu,"Lavazza"],[/^senseo(?!\p{L})/iu,"Senseo"],[/^starbucks(?!\p{L})/iu,"Starbucks"],[/^segafredo(?!\p{L})/iu,"Segafredo"],[/^illy(?!\p{L})/iu,"illy"],[/^jacobs(?!\p{L})/iu,"Jacobs"],[/^buisman(?!\p{L})/iu,"Buisman"],[/^kanis(?!\p{L})/iu,"Kanis & Gunnink"],[/^smit(?!\p{L})/iu,"Smit & Dorlas"]];
  deals.forEach(d=>{const b=(d.brand||"").trim();const hay=b+" "+(d.name||"");const sys=/dolce gusto/i.test(hay)?"Dolce Gusto":/nespresso/i.test(hay)?"Nespresso":/senseo/i.test(hay)?"Senseo":/tassimo/i.test(hay)?"Tassimo":null;if(sys)d.sys=sys;for(const [re,l] of FAMILIES)if(re.test(b)){d.brand=l;const sub=b.slice(l.length).trim();if(l==="Perla"&&b.toLowerCase().startsWith("perla")&&sub&&!(d.name||"").toLowerCase().includes(sub.toLowerCase()))d.name=sub+" "+d.name;break}});
  const key=b=>b.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const CANON={lor:"L'OR",simonlevelt:"Simon Lévelt",caferoyal:"Café Royal",nescafe:"Nescafé",cafeintencion:"Café Intención",illy:"illy",kanisgunnink:"Kanis & Gunnink",smitdorlas:"Smit & Dorlas",smitendorlas:"Smit & Dorlas",douweegberts:"Douwe Egberts",cafenova:"Café Nova",laplace:"La Place",fairtrade:"Fairtrade",fairtradeoriginal:"Fairtrade Original",bijzonderlekker:"Bijzonder Lekker",byzonderlekker:"Bijzonder Lekker",barissimo:"Barissimo",barrisimo:"Barissimo"}; // barrisimo: spelfout van de bron (Aldi, 28 dec)
  const cnt={};deals.forEach(d=>{const k=key(d.brand);(cnt[k]=cnt[k]||{})[d.brand]=(cnt[k][d.brand]||0)+1});
  deals.forEach(d=>{const k=key(d.brand);if(!k){d.brand="Overig";return}const v=Object.entries(cnt[k]).sort((a,b)=>b[1]-a[1]);d.brand=CANON[k]||(v.find(([n])=>n!==n.toLowerCase())||v[0])[0]});
  // Cups die in een Nespresso (Original) passen, ook als "Nespresso" niet op de verpakking staat (wens Maurits, 13 nov).
  // Alleen als het zeker is: bekende merken met Original-capsules, geen andere systemen, en geen doosjes van 16 of 30 (typisch Dolce Gusto).
  // Wat twijfelachtig is (bijv. Lavazza: ook A Modo Mio; illy: ook iperEspresso; Starbucks zonder systeem) blijft gewoon onder "Cups".
  const N_EX=/dolce gusto|tassimo|t-?discs?|vertuo|barista|\bxx?l\b|a modo mio|modo mio|lavazza blue|\bblue\b|k-?fee|qbo|cafissimo|combi|senseo|\bpads?\b|iper|espresso point|\bpoint\b/i;
  const N_BRANDS=new Set(["L'OR","Douwe Egberts","Segafredo","Nescafé","Café Royal","Perla","Bellarom","Huismerk","AH Excellent","Australian","Vascobelo","Caffè Gondoliere","De Koffiejongens","Fairtrade Original","Biocafe","Kanis & Gunnink","Moyee","Jacobs","illy","Lavazza"]);
  const N_NO_DG=new Set(["illy","Lavazza"]); // maken geen Dolce Gusto: doosjes van 30 zijn hier gewoon Nespresso-capsules
  const nCompat=[];
  deals.forEach(d=>{
    const n=d.name||"";
    if(d.sys==="Nespresso"){if(!/^starbucks$|^nespresso$/i.test(d.brand)&&!/by nespresso/i.test(n)&&/compatib|geschikt/i.test(n))d.compat=1;return}
    if(d.sys||d.type!=="Cups"||N_EX.test(n)||!N_BRANDS.has(d.brand))return;
    const st=n.match(/(\d+)\s*(stuks|st\b|capsules)/i);if(st&&(+st[1]===16||+st[1]===30)&&!N_NO_DG.has(d.brand))return;
    if(!/capsule|cups|\b(espresso|lungo|ristretto|roastery)\b/i.test(n))return;
    d.sys="Nespresso";d.compat=1;d.gok=1;nCompat.push(`${d.shop}: ${d.brand} ${n}`);
  });
  // Zelfde idee voor de andere systemen (13 nov):
  // Dolce Gusto: "Combi"-cups (een melk- en een koffiecapsule per kopje) zijn het Dolce Gusto-formaat; Nespresso heeft geen melkcapsules.
  // Senseo: gewone koffiepads uit de supermarkt passen in een Senseo; ESE-/espressopads (44 mm, papier) niet.
  const oCompat=[];
  deals.forEach(d=>{
    const n=d.name||"";if(d.sys)return;
    if(d.type==="Cups"&&/combi/i.test(n)&&/latte|cappuccino|macchiato|caf[eé] au lait/i.test(n)&&!/tassimo|t-?disc|nespresso/i.test(n)){d.sys="Dolce Gusto";d.compat=1;oCompat.push(`DG ${d.shop}: ${d.brand} ${n}`)}
    else if(d.type==="Pads"&&!/\bese\b|espresso ?pads|44 ?mm|tassimo|dolce gusto|nespresso/i.test(n)){d.sys="Senseo";d.compat=1;oCompat.push(`Senseo ${d.shop}: ${d.brand} ${n}`)}
  });
  // Nespresso heeft twee systemen: Original en Vertuo (bolle cups). Die passen niet in elkaars machine (ook Starbucks maakt beide). Vertuo krijgt een eigen label.
  deals.forEach(d=>{if(d.sys==="Nespresso"&&/vertuo/i.test((d.brand||"")+" "+(d.name||""))){d.vertuo=1;delete d.compat}});
  console.log(`Past in Dolce Gusto/Senseo (afgeleid): ${oCompat.length}\n`+oCompat.slice(0,30).join("\n"));
  console.log(`Past in Nespresso (zonder 'Nespresso' op de verpakking): ${nCompat.length}\n`+nCompat.slice(0,40).join("\n"));
  console.log("Cups zonder systeem (twijfel, blijven onder Cups):\n"+deals.filter(d=>d.type==="Cups"&&!d.sys).map(d=>`${d.shop}: ${d.brand} ${d.name}`).slice(0,40).join("\n"));
  console.log("Controle twijfelmerken:\n"+deals.filter(d=>/^(Oatly|Pickwick|Roots|Illimani|Overig|The Cup factory|Lazarro)$/.test(d.brand)).map(d=>`${d.brand}: ${d.name} (${d.shop})`).join("\n"));
  console.log("Soort niet herkend (met gegevens, eerste 15):\n"+untyped.slice(0,15).map(u=>JSON.stringify({w:u.retailer,n:u.name,m:u.brand,q:u.quantity,u:u.unit,url:u.url,k:u.savings})).join("\n"));
  console.log("Gecombineerde merken (gesplitst):\n"+combined.slice(0,20).join("\n"));
  console.log("Merk afgeleid uit overige productgegevens:\n"+guessed.slice(0,30).join("\n"));
  console.log("Zonder merk (ruwe gegevens, eerste 5):\n"+noBrand.slice(0,5).join("\n"));
  console.log(`Prijs per eenheid berekend voor ${deals.filter(d=>d.pp!=null).length} van ${deals.length} aanbiedingen. Zonder (eerste 25):\n`+deals.filter(d=>d.pp==null&&!d.next).slice(0,25).map(d=>`${d.shop}: ${d.name} [${d.type}, ${d.deal}]`).join("\n"));
  console.log("Controle huismerk (zonder eigen merknaam):\n"+deals.filter(d=>d.brand==="Huismerk").slice(0,40).map(d=>`${d.shop}: ${d.name}`).join("\n"));
  console.log("Alle merken:",[...new Set(deals.map(d=>d.brand))].sort().join(" | "));
  console.log(`Opgehaald: ${raw} rijen, bruikbaar: ${deals.length} (waarvan volgende week: ${deals.filter(d=>d.next).length})`);
  const by={};deals.forEach(d=>{by[d.shop]=(by[d.shop]||0)+1});console.log("Per winkel:",JSON.stringify(by));
  // Waarschuwing als een supermarkt helemaal geen aanbiedingen heeft (zichtbaar bovenaan de run in GitHub).
  const skippedBy={};for(const x of skipped){const i=x.indexOf(": ");const r=x.slice(0,i);const n=SHOPS[r]||r;(skippedBy[n]=skippedBy[n]||[]).push(x.slice(i+2))}
  const missing=[...new Set(Object.values(SHOPS))].filter(n=>!by[n]);
  // Met de namen van de overgeslagen producten (max 5 per winkel), zodat te zien is of het filter te streng is of de korting te klein.
  if(missing.length){const msg="Geen aanbiedingen van: "+missing.map(n=>{const l=skippedBy[n]||[];return `${n} (overgeslagen koffieproducten: ${l.length}${l.length?": "+l.slice(0,5).join("; "):""})`}).join(" | ");console.log(msg);if(process.env.GITHUB_ACTIONS)console.log("::warning title=Supermarkt ontbreekt::"+msg)}
  if(unknownShops.size){const msg="Onbekende winkel overgeslagen (niet op de site): "+[...unknownShops].map(([r,n])=>`${r} (${n} koffieproduct${n===1?"":"en"})`).join(", ");console.log(msg);if(process.env.GITHUB_ACTIONS)console.log("::warning title=Onbekende winkel::"+msg)}
  console.log(`Label van de winkel gebruikt: ${JSON.stringify(labels)}; ${opp.tekst} van ${opp.n} koop-meer-acties hebben een label. Voorbeelden: ${[...opp.vb].slice(0,30).join(" | ")||"geen"}`);
  if(opp.n>=20&&!opp.tekst&&process.env.GITHUB_ACTIONS)console.log("::warning title=Winkellabel ontbreekt::Geen enkele koop-meer-actie heeft een label; alleen het percentage beslist nu.");
  if(mismatch.length)console.log(`Actie in de bron past niet bij het percentage (${new Set(mismatch).size}):\n`+[...new Set(mismatch)].slice(0,40).join("\n"));
  if(wild.length){console.log("Onwaarschijnlijke prijs, niet getoond:\n"+wild.join("\n"));if(process.env.GITHUB_ACTIONS)console.log("::warning title=Onwaarschijnlijke prijs::"+wild.join(" | "))}
  console.log("Overgeslagen (eerste 30):\n"+[...skipped].slice(0,30).join("\n"));
  if(deals.filter(d=>!d.next).length<30)throw new Error("Te weinig aanbiedingen; deals.json blijft ongewijzigd.");
  if(process.env.KB_NOODREM!=="uit"){
    let live=null;try{const x=await fetch("https://koffieboonus.nl/deals.json",{signal:AbortSignal.timeout(15000)});if(x.ok)live=await x.json()}catch(e){console.warn("Noodrem: vorige versie niet op te halen ("+e.message+"), controle overgeslagen.")}
    const reden=noodrem(live,deals,today);
    if(reden){if(process.env.GITHUB_ACTIONS)console.log("::error title=Noodrem::"+reden+". De vorige versie van de site blijft staan.");throw new Error("Noodrem: "+reden+".")}
  }
  let prev=null;try{prev=JSON.parse(fs.readFileSync("deals.json","utf8"))}catch{}
  if(prev&&JSON.stringify(prev.deals)===JSON.stringify(deals)){console.log("Geen wijzigingen: deals.json blijft zoals het was.");return}
  fs.writeFileSync("deals.json",JSON.stringify({updated:new Date().toISOString(),source:"PrijsProfeet",deals}));
  console.log("deals.json bijgewerkt.");
}
if(process.argv[1]&&process.argv[1].endsWith("sync.mjs"))main().catch(e=>{console.error(e.message);process.exit(1)});
