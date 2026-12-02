import {repository,validDate} from './proposal.js';
export const changeTitle='Gestione citazione FazioCit';
export function cleanChange(input){
 if(!input||!/^cit-[\w-]{1,100}$/.test(input.id)||!Number.isSafeInteger(input.revision)||input.revision<0||!['edit','delete'].includes(input.operation))throw Error('Richiesta non valida.');
 const result={id:input.id,revision:input.revision,operation:input.operation};
 if(input.operation==='delete')return result;
 function field(key,max,min=0){
  if(typeof input[key]!=='string')throw Error('Campo non valido: '+key);
  const v=input[key].replace(/\r\n?/g,'\n').trim();
  if(v.length<min||v.length>max||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v))throw Error('Controlla il campo '+key+'.');
  return v;
 }
 const date=field('date',10),period=field('period',7);
 if(date&&!validDate(date))throw Error('Data non valida.');
 if(period&&!/^(19\d{2}|[2-9]\d{3})-(0[1-9]|1[0-2])$/.test(period))throw Error('Mese non valido.');
 return {...result,text:field('text',4000,3),date:date||null,period:date?date.slice(0,7):period||null,credit:field('credit',160),note:field('note',500)};
}
export function changeUrl(input){
 const clean=cleanChange(input),url=new URL('https://github.com/'+repository+'/issues/new');
 url.searchParams.set('title',changeTitle);
 url.searchParams.set('body','<!-- faziocit-change-v1 -->\n\n\`\`\`json\n'+JSON.stringify(clean,null,2)+'\n\`\`\`');
 if(url.href.length>7600)throw Error('Testo troppo lungo per il modulo GitHub.');
 return url;
}
export function readChange(body){
 const match=typeof body==='string'&&/^<!-- faziocit-change-v1 -->\n+\x60\x60\x60json\n([\s\S]+?)\n\x60\x60\x60$/.exec(body.replace(/\r\n/g,'\n').trim());
 if(!match)throw Error('Richiesta non generata dal modulo.');
 const payload=JSON.parse(match[1]);
 if(payload.operation==='edit'){payload.date??='';payload.period??='';}
 return cleanChange(payload);
}
export function applyChanges(records,changes){
 const map=new Map(records.map(r=>[r.id,{...r}]));
 for(const change of changes){
  const current=map.get(change.id);
  if(!current)continue;
  if(change.operation==='delete'){map.delete(change.id);continue;}
  const {text,date,period,credit,note}=change;
  const edited={...current,text,date,period,credit,note,revision:change.issue};
  if(current.feature)edited.feature={...current.feature,text};
  map.set(change.id,edited);
 }
 return [...map.values()];
}
