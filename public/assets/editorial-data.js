export function wordAtlas(records,limit=10){
 const stop=new Set('anche allora ancora avere abbiamo avete aveva avere cose cosa come con così cosi delle della dello degli dentro dopo dove essere fatto fare fosse fuori gli hanno loro molto nella nello nelle negli niente noi non nostro nostro oggi ogni oppure perché perche però pero prima proprio quando quanto questa queste questo questi quella quelle quello quelli senza siamo siete sono stata state stato stati stesso stessa sulla sulle sullo tanto tutti tutto tutta tutte una uno vuoi vuole vostro degli dalle dalla dalla dell nell all dall che chi più piu mai qui qua tra fra dal del dei dai due tre sei voi mio mia miei tue tua tuo suo sua suoi può puo deve devo devi degli anche altro altra altri altre essere stata quello qualcosa qualcuno sempre solo dire detto dice dici dico fatto faccio facciamo faccia fanno fanno volta volte ogni giorno giorni bene male grande piccoli piccolo persone uomo uomini donna donne essere erano era ero anni anno mese mesi'.split(' '));
 const counts=new Map();
 for(const r of records){
  const words=new Set((r.text??'').toLocaleLowerCase('it-IT').normalize('NFC').match(/\p{L}{4,}/gu)??[]);
  for(const w of words)if(!stop.has(w))counts.set(w,(counts.get(w)??0)+1);
 }
 return [...counts].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'it')).slice(0,limit).map(([word,count])=>({word,count}));
}

export function yearMetrics(records,year){
 const rows=records.filter(r=>r.period?.slice(0,4)===String(year));
 const monthly=Array(12).fill(0);
 for(const r of rows){const i=Number(r.period.slice(5))-1;if(i>=0&&i<12)monthly[i]++;}
 const authors=new Set(rows.map(r=>(r.credit??'').trim().toLowerCase().replace(/^f\.\s*f\.?$/,'ff')).filter(Boolean));
 return {total:rows.length,monthly,active:monthly.filter(Boolean).length,authors:authors.size};
}
