// 22 dec (akkoord Maurits): een vaste machinekeuze heeft reservekleuren ("reserve": andere product-id's van precies hetzelfde model).
// De eigen keuze gaat voor; is die uitverkocht, dan de goedkoopste reservekleur die wel te koop is. Zo blijft onze eigen uitleg staan.
export function kiesPin(pin, producten) {
  if (!pin || !pin.id) return null;
  const vast = producten.find(p => String(p.id) === String(pin.id));
  if (vast) return vast;
  const reserve = new Set((pin.reserve || []).map(String));
  return producten.filter(p => reserve.has(String(p.id))).sort((a, b) => a.price - b.price)[0] || null;
}
