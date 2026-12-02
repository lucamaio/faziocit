// Suggerimenti locali mirati; il dizionario completo è quello del browser.
const replacements=new Map(Object.entries({
 'qual’è':"qual è","qual'è":"qual è","qualé":"qual è","qualè":"qual è",
 "un'altro":"un altro","un’altro":"un altro","un'altra":"un'altra",
 "pò":"po'","po’":"po'","perchè":"perché","poichè":"poiché","affinchè":"affinché","benchè":"benché","giacchè":"giacché","finchè":"finché","nè":"né",
 "sopratutto":"soprattutto","soprattuto":"soprattutto","pultroppo":"purtroppo","purtropo":"purtroppo","propio":"proprio","proppio":"proprio","apparte":"a parte","daccordo":"d'accordo","daccordi":"d'accordo","apposto":"a posto","avvolte":"a volte","infondo":"in fondo","accellerare":"accelerare","accellerazione":"accelerazione","caffé":"caffè","peró":"però","cosi":"così","perche":"perché","poiche":"poiché","piu":"più","gia":"già","cioe":"cioè","eppure":"eppure","obbiettivo":"obiettivo","scielta":"scelta","sciegliere":"scegliere","scentifico":"scientifico","conoscienza":"conoscenza","coscenza":"coscienza","sufficente":"sufficiente","efficente":"efficiente","ingeniere":"ingegnere","eccezzione":"eccezione","eccezzionale":"eccezionale","comunicazzione":"comunicazione","grammaticaa":"grammatica"
}));
export function spellingSuggestions(text){
 const results=[];
 for(const m of text.matchAll(/\p{L}+(?:['’]\p{L}+)*/gu)){
  const word=m[0],candidate=replacements.get(word.toLocaleLowerCase('it-IT'));
  if(!candidate)continue;
  const replacement=word===word.toUpperCase()?candidate.toUpperCase():word[0]===word[0].toUpperCase()?candidate[0].toUpperCase()+candidate.slice(1):candidate;
  if(replacement!==word)results.push({word,replacement,start:m.index,end:m.index+word.length});
 }
 return results;
}
export function installSpelling(input){
 if(!input||input.dataset.spellInstalled)return;
 input.dataset.spellInstalled='true';input.spellcheck=true;input.lang='it';
 const panel=document.createElement('div');panel.className='spell-panel';
 const heading=document.createElement('p');heading.textContent='Suggerimenti ortografici';
 const hint=document.createElement('p');hint.className='spell-hint';hint.textContent='Controllo locale delle forme più comuni e dizionario del browser (clic destro sulle parole sottolineate). Il dialetto può essere mantenuto.';
 const list=document.createElement('div');list.className='spell-list';list.setAttribute('aria-live','polite');
 panel.append(heading,hint,list);input.after(panel);
 function render(){
  const suggestions=spellingSuggestions(input.value);
  list.replaceChildren();
  if(!suggestions.length){const p=document.createElement('span');p.textContent='Nessun suggerimento locale.';list.append(p);return;}
  suggestions.slice(0,12).forEach(s=>{
   const btn=document.createElement('button');btn.type='button';btn.className='spell-choice';btn.textContent=s.word+' → '+s.replacement;
   btn.addEventListener('click',()=>{if(input.value.slice(s.start,s.end)!==s.word){render();return;}input.setRangeText(s.replacement,s.start,s.end,'end');input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();});
   list.append(btn);
  });
 }
 input.addEventListener('input',render);render();
}
