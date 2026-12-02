export function authorKey(record){
 const label=(record.credit??'').trim();
 if(!label)return 'missing';
 const normalized=label.normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('it-IT');
 return 'author:'+ (/^f\.?\s*f\.?$/.test(normalized)?'ff':normalized);
}

export function authorOptions(records){
 const groups=new Map();
 for(const r of records){
   const key=authorKey(r);
   if(!groups.has(key))groups.set(key,{value:key,label:key==='missing'?'Autore non indicato':key==='author:ff'?'FF':r.credit.trim().replace(/\s+/g,' '),count:0});
   groups.get(key).count++;
 }
 return [...groups.values()].sort((a,b)=>a.value==='missing'?1:b.value==='missing'?-1:a.label.localeCompare(b.label,'it'));
}
