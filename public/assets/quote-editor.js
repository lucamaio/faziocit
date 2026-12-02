import {changeUrl} from './quote-changes.js';
import {installSpelling} from './spelling.js';
export function createQuoteEditor(){
 const dialog=document.createElement('dialog');dialog.id='quote-editor';dialog.setAttribute('aria-labelledby','quote-editor-title');
 dialog.innerHTML='<div class="dialog-header"><h2 id="quote-editor-title">Gestisci citazione</h2><button class="close-button" type="button" aria-label="Chiudi">×</button></div><p class="dialog-description">Solo il proprietario del repository può rendere effettive queste operazioni. Conferma la richiesta su GitHub.</p><form><div class="quote-edit-fields"><label>Citazione<textarea name="text" rows="4" required minlength="3" maxlength="4000" spellcheck="true" lang="it"></textarea></label><div class="form-row"><label>Data completa<input name="date" type="date" min="1900-01-01" max="9999-12-31"></label><label>Solo mese, se il giorno è ignoto<input name="period" type="month" min="1900-01" max="9999-12"></label></div><label>Autore<input name="credit" maxlength="160"></label><label>Contesto<input name="note" maxlength="500"></label></div><div class="quote-delete-confirm" hidden><p>La citazione verrà rimossa dall’archivio pubblico, dalla ricerca e dal Wrapped.</p><blockquote></blockquote><label class="quote-delete-check"><input name="confirm" type="checkbox"> Confermo l’eliminazione</label></div><p class="form-error" role="alert" hidden></p><button class="button button-dark" type="submit">Continua su GitHub</button></form>';
 document.body.append(dialog);
 const form=dialog.querySelector('form'),fields=dialog.querySelector('.quote-edit-fields'),confirmation=dialog.querySelector('.quote-delete-confirm'),error=dialog.querySelector('.form-error'),submit=form.querySelector('button[type="submit"]');
 const f=form.elements;
 installSpelling(f.text);
 dialog.querySelector('.close-button').addEventListener('click',()=>dialog.close());
 let record,operation,opener;
 dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();});
 f.date.addEventListener('input',()=>{if(f.date.value)f.period.value=f.date.value.slice(0,7);});
 form.addEventListener('submit',e=>{
  e.preventDefault();error.hidden=true;
  try{
   if(operation==='delete'&&!f.confirm.checked)throw Error('Conferma l’eliminazione.');
   const payload={id:record.id,revision:record.revision??0,operation};
   if(operation==='edit')Object.assign(payload,{text:f.text.value,date:f.date.value,period:f.period.value,credit:f.credit.value,note:f.note.value});
   location.assign(changeUrl(payload));
  }catch(problem){error.textContent=problem.message;error.hidden=false;}
 });
 return {open(r,op,trigger){
  record=r;operation=op;opener=trigger;const deleting=op==='delete';
  dialog.querySelector('h2').textContent=deleting?'Elimina citazione':'Modifica citazione';
  fields.hidden=deleting;confirmation.hidden=!deleting;
  for(const control of fields.querySelectorAll('input,textarea'))control.disabled=deleting;
  f.confirm.disabled=!deleting;f.confirm.required=deleting;f.confirm.checked=false;
  f.text.value=r.text;f.date.value=r.date??'';f.period.value=r.period??'';f.credit.value=r.credit??'';f.note.value=r.note??'';
  f.text.dispatchEvent(new Event('input',{bubbles:true}));confirmation.querySelector('blockquote').textContent=r.text;
  error.hidden=true;submit.textContent=deleting?'Elimina tramite GitHub':'Salva tramite GitHub';dialog.showModal();
 }};
}
