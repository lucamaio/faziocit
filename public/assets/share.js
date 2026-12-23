// Condivisione nativa su smartphone, fallback alla copia del link.
export async function shareContent({title='FazioCit',text='',url},trigger){
 const absolute=new URL(url,location.href).href;
 if(typeof navigator.share==='function'){
  try{await navigator.share({title,text,url:absolute});return;}
  catch(e){if(e?.name==='AbortError')return;}
 }
 let copied=false;
 try{await navigator.clipboard.writeText(absolute);copied=true;}
 catch{
  const area=document.createElement('textarea');area.value=absolute;area.readOnly=true;
  area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();
  try{copied=document.execCommand('copy');}finally{area.remove();}
 }
 if(trigger){
  const label=trigger.dataset.shareLabel||trigger.textContent;
  trigger.dataset.shareLabel=label;trigger.textContent=copied?'✓ Link copiato':'Copia il link';
  clearTimeout(trigger._shareTimer);
  trigger._shareTimer=setTimeout(()=>{if(trigger.isConnected)trigger.textContent=label;},2500);
 }
 if(!copied)window.prompt('Copia il link:',absolute);
}
export function shareButton({title,text='',url,className='quote-manage share-button'}){
 const b=document.createElement('button');b.type='button';b.className=className;b.textContent='↗ Condividi';
 b.setAttribute('aria-label','Condividi: '+title);
 b.addEventListener('click',()=>shareContent({title,text,url},b));
 return b;
}