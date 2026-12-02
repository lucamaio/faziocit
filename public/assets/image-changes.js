import {repository} from './proposal.js';
export const imageChangeTitle='Gestione immagine FazioCit';
export function photoKey(r){return 'foto:'+(r.id??'file:'+r.file.split('/').at(-1));}

export function applyImageChanges(records,changes){
 const map=new Map(records.map(r=>[photoKey(r),{...r}]));
 for(const c of changes){
  const record=map.get(c.target);if(!record)continue;
  if(c.operation==='delete')map.delete(c.target);
  else if(c.operation==='rename')map.set(c.target,{...record,title:c.title,revision:c.issue});
 }
 return [...map.values()];
}

export function cleanImageChange(input){
 if(!input||typeof input.target!=='string'||!/^foto:[^\r\n\u0000-\u001f]{1,800}$/.test(input.target)||!Number.isSafeInteger(input.revision)||input.revision<0||!['rename','delete'].includes(input.operation))throw Error('Richiesta non valida.');
 const result={target:input.target,revision:input.revision,operation:input.operation};
 if(input.operation==='rename'){
  if(typeof input.title!=='string')throw Error('Titolo non valido.');
  const title=input.title.trim();
  if(!title||title.length>160||/[\u0000-\u001f\u007f]/.test(title))throw Error('Inserisci un titolo da 1 a 160 caratteri.');
  result.title=title;
 }
 return result;
}
export function imageChangeUrl(input){
 const url=new URL('https://github.com/'+repository+'/issues/new');
 url.searchParams.set('title',imageChangeTitle);
 url.searchParams.set('body','<!-- faziocit-image-change-v1 -->\n\n\x60\x60\x60json\n'+JSON.stringify(cleanImageChange(input),null,2)+'\n\x60\x60\x60');
 return url;
}
export function readImageChange(body){
 const match=typeof body==='string'&&/^<!-- faziocit-image-change-v1 -->\n+\x60\x60\x60json\n([\s\S]+?)\n\x60\x60\x60$/.exec(body.replace(/\r\n/g,'\n').trim());
 if(!match)throw Error('Richiesta immagine non valida.');
 return cleanImageChange(JSON.parse(match[1]));
}
