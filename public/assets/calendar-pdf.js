// PDF vettoriale autonomo, fogli A5, senza librerie esterne.
const month=new Intl.DateTimeFormat('it-IT',{month:'long',timeZone:'UTC'});
const weekday=new Intl.DateTimeFormat('it-IT',{weekday:'long',timeZone:'UTC'});
const special=new Map([[8364,128],[8218,130],[8222,132],[8230,133],[8224,134],[8225,135],[8216,145],[8217,146],[8220,147],[8221,148],[8226,149],[8211,150],[8212,151],[8482,153]]);
function hex(s){let out='';for(const ch of String(s||'').normalize('NFC')){const n=ch.codePointAt(0),b=(n<128||n>=160&&n<=255)?n:(special.get(n)??63);out+=b.toString(16).padStart(2,'0');}return out.toUpperCase();}
function wrap(text,limit){
 const lines=[];for(const paragraph of String(text||'').replace(/\r/g,'').split('\n')){
  let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){
   if(line&&line.length+word.length+1>limit){lines.push(line);line='';}
   line+=(line?' ':'')+word;
   while(line.length>limit){lines.push(line.slice(0,limit));line=line.slice(limit);}
  }if(line)lines.push(line);else if(!paragraph.trim())lines.push('');
 }return lines;
}
function num(n){return Number(n.toFixed(2));}
function txt(text,x,y,size,font,color,center=false){
 const coefficient=font==='F3'?.6:font==='F2'?.57:.52;
 const pos=center?x-Array.from(String(text||'')).length*size*coefficient/2:x;
 return color+' rg\nBT /'+font+' '+num(size)+' Tf '+num(pos)+' '+num(y)+' Td <'+hex(text)+'> Tj ET\n';
}
function stream(entry){
 const d=entry.date,day=d.getUTCDate(),year=d.getUTCFullYear(),m=month.format(d),w=weekday.format(d),ink='0.18 0.14 0.19',plum='0.37 0.26 0.36';
 let s='0.995 0.99 0.985 rg\n0 0 420 595 re f\n';
 s+='0.85 0.84 0.86 rg\n202 558 16 16 re f\n';
 s+=txt(w[0].toUpperCase()+w.slice(1),42,532,17,'F2',ink);
 s+=txt(m[0].toUpperCase()+m.slice(1),365,532,17,'F2',ink,true);
 s+=txt(String(year),365,512,11,'F1',plum,true);
 s+=txt(String(day),148,385,110,'F2',ink,true);
 s+='0.91 0.78 0.61 rg\n195 414 155 43 re f\n';
 s+=txt(String(year),272,422,30,'F2',ink,true);
 s+='0.81 0.72 0.79 RG\n0.7 w\n170 363 m 250 363 l S\n';
 s+=txt('“',210,329,46,'F2','0.59 0.44 0.53',true);
 const message=String(entry.quote?.text||'Una nuova citazione arriverà presto.').trim();
 let size=17,lines=[];
 while(size>=9){lines=wrap(message,Math.floor(310/(size*.6)));if(lines.length*size*1.35<=235)break;size-=.75;}
 size=Math.max(9,size);const step=size*1.35;let y=291-(lines.length-1)*step/2;
 for(const line of lines){s+=txt(line,210,y,size,'F3',ink,true);y-=step;}
 if(entry.quote?.credit)s+=txt('— '+entry.quote.credit,210,76,10,'F1',plum,true);
 s+='0.85 0.79 0.82 RG\n0.6 w\n40 51 m 380 51 l S\n';
 s+=txt('FAZIOCIT',40,33,12,'F2',plum);
 s+=txt('CALENDARIO DELLE CITAZIONI',375,34,8,'F1',plum,true);
 return s;
}
export function buildCalendarPdf(entries){
 if(!Array.isArray(entries)||!entries.length)throw Error('Nessuna data selezionata.');
 const objects=[null,'<< /Type /Catalog /Pages 2 0 R >>','',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'];
 const kids=[];
 for(const entry of entries){
  const p=objects.length,c=p+1;kids.push(p+' 0 R');
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 595] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents '+c+' 0 R >>');
  const body=stream(entry);objects.push('<< /Length '+body.length+' >>\nstream\n'+body+'endstream');
 }
 objects[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+entries.length+' >>';
 const chunks=['%PDF-1.4\n%FAZIOCIT\n'],offsets=[0];let cursor=chunks[0].length;
 for(let i=1;i<objects.length;i++){offsets.push(cursor);const part=i+' 0 obj\n'+objects[i]+'\nendobj\n';chunks.push(part);cursor+=part.length;}
 let tail='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
 for(let i=1;i<objects.length;i++)tail+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
 tail+='trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+cursor+'\n%%EOF\n';
 const all=chunks.join('')+tail,result=new Uint8Array(all.length);
 for(let i=0;i<all.length;i++)result[i]=all.charCodeAt(i);
 return result;
}
export async function downloadCalendarPdf(entries,filename){
 const blob=new Blob([buildCalendarPdf(entries)],{type:'application/pdf'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}