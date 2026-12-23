// Collegamenti automatici e conservativi: nessuna associazione se la frase è ambigua.
// Le associazioni "feature.image" provengono direttamente dai dati della home.
const stop = new Set(('il lo la i gli le un una uno e ed di da del della delle degli sul sulla '+
 'a ad al alla alle agli nel nella nelle che chi io tu lui lei noi voi loro sono era ero e\' ho ha '+
 'per con su in ma o come se si mi ti me te mio mia tua suo sua piu molto gia non sto '+
 'potrei potrebbe vorrei quando anche allora solo quel quella questa questo qui '+
 'fossi fosse degli delle').split(/\s+/));
export function normalizeQuoteText(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
}
function tokens(text) {
  return new Set(normalizeQuoteText(text).split(/\s+/).filter(word => word.length > 2 && !stop.has(word)));
}
function similarity(source, target) {
  const a = normalizeQuoteText(source), b = normalizeQuoteText(target);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length >= 16 && b.includes(a)) return .98;
  if (b.length >= 16 && a.includes(b)) return .98;
  const left=tokens(source), right=tokens(target);
  if (!left.size || !right.size) return 0;
  const common=[...left].filter(word=>right.has(word)).length;
  return common / Math.max(left.size, right.size);
}
export function findImageQuote(image, quotes) {
  if (!image || !Array.isArray(quotes)) return null;
  if (image.quoteId) {
    const linked=quotes.find(quote => quote.id === image.quoteId);
    if (linked) return linked;
  }
  const featured=quotes.find(quote => quote.feature?.image === image.id);
  if (featured) return featured;
  const sources=[
    image.transcript, image.title,
    ...String(image.transcript || '').split('\n').map(line=>line.replace(/^[^:]{1,14}:\s*/, ''))
  ].filter(Boolean);
  if (!sources.length) return null;
  const ranking=quotes.map(quote=>({
    quote, score:Math.max(...sources.map(source=>similarity(source,quote.text)))
  })).sort((a,b)=>b.score-a.score || String(a.quote.id).localeCompare(String(b.quote.id)));
  const top=ranking[0];
  const next=ranking[1]?.score ?? 0;
  // Una somiglianza marginale non basta per attribuire una vignetta a una citazione.
  return top && top.score >= .67 && top.score-next >= .12 ? top.quote : null;
}