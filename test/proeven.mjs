// Vaste proeven voor fouten die ooit live stonden. Draaien: node test/proeven.mjs
import assert from "node:assert";
import {dealOf,typeOf,mapItems,unitPrice,noodrem} from "../sync.mjs";
import {kiesPin} from "../pins.mjs";
const p=o=>({retailer:"jumbo",is_promotional:true,promotion_status:"active",valid_until:"2099-01-01",base_product_id:"x",...o});
const t="2026-12-22";
// 1+1 / 2e halve prijs / 2+1
assert.equal(dealOf({promotion_type:"one_plus_one",multi_buy_quantity:2,savings_percentage:25})[0],"2e halve prijs");
assert.equal(dealOf({promotion_type:"one_plus_one",multi_buy_quantity:2,savings_percentage:50})[0],"1+1 gratis");
// zonder label en zonder percentage beloven we niets (22 dec: one_plus_one is een hele familie acties)
assert.match(dealOf({promotion_type:"one_plus_one",multi_buy_quantity:2,price:4})[0],/check voorwaarden/);
// label van de winkel gaat voor, als het percentage klopt
const L=(txt,q,pct)=>dealOf({promotion_type:"one_plus_one",promotional_text:txt,multi_buy_quantity:q,savings_percentage:pct,price:4})[0];
assert.equal(L("2e halve prijs",2,24.8),"2e halve prijs");
assert.equal(L("2e Halve Prijs",2),"2e halve prijs");
assert.equal(L("2de aan -50%",2,25),"2e halve prijs");
assert.equal(L("1+1 gratis",2,50),"1+1 gratis");
assert.equal(L("1 + 1 GRATIS",2,46),"1+1 gratis");
assert.equal(L("2+1 gratis",3,33),"2+1 gratis");
assert.match(L("1+1 gratis",2,25),/check voorwaarden/);
assert.match(L("2+1 gratis",2,33),/check voorwaarden/);
assert.equal(L("Bonuskaart actie",2,25),"2e halve prijs");
const K=(kw,q,pct)=>dealOf({promotion_type:"one_plus_one",promotional_keywords:kw,multi_buy_quantity:q,savings_percentage:pct,price:4})[0];
assert.equal(K(["2e halve prijs"],2,24.8),"2e halve prijs");
assert.equal(K(["1+1 gratis","bonus"],2,50),"1+1 gratis");
assert.equal(K(["1+1 gratis","2+1 gratis"],2,50),"1+1 gratis"); // twee labels: het percentage beslist
assert.equal(L("11+1 gratis",2,50),"1+1 gratis");
assert.equal(dealOf({promotional_keywords:["halve prijs"],savings_percentage:50,price:3})[0],"Nu voor €3,00");
assert.equal(dealOf({promotional_keywords:["2e halve prijs"],savings_percentage:25,price:3})[0],"2e halve prijs");
assert.equal(dealOf({promotion_type:"one_plus_one",multi_buy_quantity:3,savings_percentage:33})[0],"2+1 gratis");
assert.match(dealOf({promotion_type:"one_plus_one",multi_buy_quantity:2,savings_percentage:12,price:4})[0],/check voorwaarden/);
const aroma=mapItems(p({name:"Aroma Rood Koffiebonen 500 g",brand:"Douwe Egberts",price:9.99,original_price:9.99,savings_percentage:25,promotion_type:"one_plus_one",multi_buy_quantity:2}),t)[0];
assert.equal(aroma.deal,"2e halve prijs");assert.equal(aroma.pp,14.985);
// geen koffie
assert.equal(mapItems(p({retailer:"lidl",name:"Platte oesters met mes 6 stuks",brand:"",price:6.99}),t).length,0);
assert.equal(typeOf({name:"Caffè latte sachets"}),"Oploskoffie");
assert.equal(mapItems(p({retailer:"albert_heijn",name:"Latte di bufala mozzarella",brand:"Galbani",price:3}),t).length,0);
assert.equal(mapItems(p({retailer:"vomar",name:"Koffiesiropen",brand:"Monin",price:3}),t).length,0);
assert.equal(unitPrice({name:"Verwenkoffie 8-10 stuks",type:"Oploskoffie",reg:"€3",deal:"Nu voor €3,00"}),null);
// sterkte is geen aantal
const up=n=>unitPrice({name:n,type:"Cups",reg:"€10,00",deal:"Nu voor €10,00"});
assert.equal(up("Excellent Mocca Lungo 9 Capsules 20 Stuks 104 g").pp,0.5);
assert.equal(up("Lungo 8 Capsules 10 x 20 Stuks 104 g").pp,0.05);
assert.equal(up("Lungo 6 Original - 10 x 20 Capsules").pp,0.05);
assert.equal(up("Espresso 10 cups").pp,1);
assert.equal(up("20 stuks 20 capsules").pp,0.5);
assert.equal(unitPrice({name:"Koffiepads zak 16/36 pads",type:"Pads",reg:"€5",deal:"Nu voor €5,00"}),null);
// één product, niet twee
assert.equal(mapItems(p({name:"Verwenkoffie Lekker warm of koud 8 x 17.8 g",brand:"Douwe Egberts",price:3.49,original_price:3.49,savings_percentage:25,promotion_type:"one_plus_one",multi_buy_quantity:2}),t).length,1);
// noodrem: halve levering houdt de vorige site, een folderwissel niet
const rij=(n,shop,end)=>Array.from({length:n},(_,i)=>({id:shop+i,shop,end}));
const vorig={updated:"x",deals:[...rij(60,"Jumbo","2026-12-29"),...rij(40,"Albert Heijn","2026-12-27")]};
assert.equal(noodrem(vorig,vorig.deals,t,5),null);
assert.match(noodrem(vorig,rij(30,"Jumbo","2026-12-29"),t,5),/ontbreken/);
assert.match(noodrem(vorig,rij(60,"Jumbo","2026-12-29"),t,5),/Albert Heijn/);
assert.equal(noodrem(vorig,rij(60,"Jumbo","2026-12-29"),"2026-12-28",5),null);
assert.equal(noodrem(vorig,[],t,60),null);
assert.equal(noodrem(null,[],t),null);
// reservekleuren
const F=[{id:"1",price:80},{id:"2",price:75},{id:"3",price:70}];
assert.equal(kiesPin({id:"1",reserve:["2","3"]},F).id,"1");
assert.equal(kiesPin({id:"9",reserve:["2","3"]},F).id,"3");
assert.equal(kiesPin({id:"9",reserve:["8"]},F),null);
assert.equal(kiesPin({id:"9"},F),null);
// deals.json is openbaar en mag (PrijsProfeet, 22 dec) zolang er alleen in staat wat we tonen: geen EAN, geen geschiedenis.
const MAG=new Set("id pct qty shop brand type name reg deal until end pp pu nodisc url next from fromTxt online store sys compat gok vertuo noprice".split(" "));
const vol=mapItems(p({name:"Aroma Rood Koffiebonen 500 g",brand:"Douwe Egberts",price:9.99,original_price:12.99,savings_percentage:23,ean:"8711000000000",image_url:"x",loyalty_price:1,score:1,extracted_at:"x"}),t)[0];
assert.deepEqual(Object.keys(vol).filter(k=>!MAG.has(k)),[]);
console.log("sync-proeven: alles goed");
