/* ==============================================================
   CRONOS RACING V35 — CÓDIGO COMPLETO DE ACTUALIZACIÓN INTEGRADA
   PARA COPIAR UNA VEZ AL FINAL DE sitio/assets/js/campeonatos.js

   Incluye: guardado independiente de válidas, de 0 a 4 categorías,
   calendario por año/campeonato/válida, rankings, números de piloto
   CR-000 y selección automática/manual. Compatible con V25–V32.

   NO elimines el código de los campeonatos anterior.
   NO instales a la vez cronos-campeonatos-unificado-v35.js:
   utiliza este bloque integrado O el módulo separado, nunca ambos.
   ============================================================== */
import {
  getDocFromServer, getDocsFromServer, updateDoc, arrayUnion
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

if(!document.getElementById('cr35IntegratedInstalled')) {
  const marker=document.createElement('meta');
  marker.id='cr35IntegratedInstalled';document.head.append(marker);
const $=id=>document.getElementById(id);
const escapeHTML=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','"':'&quot;',"'":'&#39;'}[ch]));
const clean=x=>String(x??'').trim();
const distinct=a=>[...new Set(a)];
const rounds=c=>Array.isArray(c?.validas)?c.validas:[];
const catList=r=>Array.isArray(r?.categories)?r.categories.filter(x=>typeof x==='string').map(clean).filter(Boolean).slice(0,4):null;
const championshipCategories=c=>catList(c)??(
  rounds(c).some(v=>(v.laps||[]).some(l=>['PRO','ROOKIE'].includes(l.category))) ||
  (c.officialResults||[]).some(r=>['PRO','ROOKIE'].includes(r.category))?['PRO','ROOKIE']:[]
);
const categoryList=(c,v)=>catList(v)??championshipCategories(c);
const displayCats=(c,v)=>categoryList(c,v).length?categoryList(c,v):['GENERAL'];
const validISO=s=>{
  s=clean(s);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
  const d=new Date(s+'T12:00:00Z');return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s;
};
const statuses={proximo:'Próximo',en_curso:'En curso',finalizado:'Finalizado'};
const timeToMs=t=>{const m=/^(\d{1,3}):([0-5]\d)\.(\d{3})$/.exec(clean(t));return m?Number(m[1])*60000+Number(m[2])*1000+Number(m[3]):NaN};
const msToTime=n=>Number.isFinite(n)?`${String(Math.floor(n/60000)).padStart(2,'0')}:${String(Math.floor(n%60000/1000)).padStart(2,'0')}.${String(n%1000).padStart(3,'0')}`:'—';
const POINTS=[25,18,15,12,10,8,6,4,2,1];
const prettyDate=x=>{if(!validISO(x))return clean(x)||'Sin fecha';const [y,m,d]=x.split('-');return `${d}/${m}/${y}`;};
let champs=[],adminOK=false,authUser=null,selectedChamp='',selectedRound='__new__',editingYear='',busy=false;
let cr35Registry={},cr35IdentityCount=0,cr35Working=false,cr35Registered=false;
const sorted=()=>[...champs].sort((a,b)=>clean(a.date).localeCompare(clean(b.date))||clean(a.name).localeCompare(clean(b.name),'es'));
const current=()=>champs.find(c=>c.id===selectedChamp);
const currentRound=()=>rounds(current()).find(v=>v.id===selectedRound);
const hasCategory=(c,v,p)=>{const list=displayCats(c,v);return list.includes(p.category)||list.length===1&&list[0]==='GENERAL';};
function calculatedScores(c,v){
  const penalty=v.penalty||{},mode=penalty.mode==='position'?'position':'seconds';
  const byPilot=new Map(),groups=displayCats(c,v);
  for(const l of v.laps||[]){
    const raw=timeToMs(l.time);
    if(l.valid===false||!Number.isFinite(raw)||!l.licenseId)continue;
    if(!hasCategory(c,v,l))continue;
    const days=Math.max(0,Math.floor(Number(l.daysLate)||0));
    const cat=groups.length===1&&groups[0]==='GENERAL'?'GENERAL':clean(l.category);
    const adjusted=raw+(mode==='seconds'?Math.round(days*Math.max(0,Number(penalty.secondsPerDay)||0)*1000):0);
    const candidate={key:clean(l.licenseId),name:clean(l.name)||clean(l.licenseId),category:cat,raw,adjusted,
      places:mode==='position'?days*Math.max(0,Number(penalty.positionsPerDay)||0):0};
    const key=cat+':'+candidate.key,prev=byPilot.get(key);
    if(!prev||candidate.adjusted<prev.adjusted)byPilot.set(key,candidate);
  }
  const result=[];
  for(const cat of groups){
    const list=[...byPilot.values()].filter(p=>p.category===cat)
      .sort((a,b)=>a.adjusted-b.adjusted||a.name.localeCompare(b.name,'es'));
    if(mode==='position')for(const p of [...list].filter(p=>p.places>0)){
      const at=list.indexOf(p);if(at<0)continue;list.splice(at,1);
      list.splice(Math.min(list.length,at+p.places),0,p);
    }
    list.forEach((p,i)=>result.push({...p,position:i+1,points:POINTS[i]||0}));
  }
  return result;
}
function groupRankings(rows,categories,showTime){
  return categories.map(cat=>{
    const data=rows.filter(p=>clean(p.category||'GENERAL')===cat).slice().sort((a,b)=>
      Number(a.position??999)-Number(b.position??999)||Number(b.points||0)-Number(a.points||0));
    return `<div class="cr33-category"><h5>${escapeHTML(cat)}</h5>
      ${data.length?`<div class="cr33-tablewrap"><table><thead><tr><th>Pos.</th><th>Piloto</th>${showTime?'<th>Mejor vuelta</th>':''}<th>Puntos</th></tr></thead>
      <tbody>${data.map((r,i)=>`<tr><td>${Number(r.position)||i+1}</td><td>${escapeHTML(r.name)}${renderPilotNumber(r)}</td>${showTime?`<td>${escapeHTML(msToTime(r.adjusted??r.raw))}</td>`:''}<td>${Number(r.points)||0}</td></tr>`).join('')}</tbody></table></div>`:
      '<p class="cr33-muted">Aún no hay resultados registrados.</p>'}</div>`;
  }).join('');
}
function officialRanking(c){
  const official=Array.isArray(c.officialResults)?c.officialResults:[];
  const groups=displayCats(c,null);
  if(c.grandFinal && Array.isArray(c.finalResults) && c.finalResults.length){
    const stages={f1:'Fórmula 1',acc:'GT3',rally:'Rally'};
    return Object.entries(stages).map(([id,title])=>{
      const rows=c.finalResults.filter(r=>r.stage===id);
      if(!rows.length)return '';
      const cats=distinct(rows.map(r=>r.category||'GENERAL'));
      return `<h4>${escapeHTML(title)}</h4>${groupRankings(rows,cats,false)}`;
    }).join('');
  }
  if(official.length)return groupRankings(official,distinct([...groups,...official.map(r=>r.category||'GENERAL')]),false);
  // Clasificación acumulada del campeonato cuando las válidas internas ya
  // tienen resultados, aunque el padre todavía no tenga planilla oficial.
  const accumulated=new Map();
  for(const v of rounds(c)){
    if(v.status!=='finalizado'||!clean(v.date).startsWith(editingYear))continue;
    for(const r of calculatedScores(c,v)){
      const key=r.category+':'+r.key;
      const old=accumulated.get(key)||{key:r.key,name:r.name,category:r.category,points:0};
      old.points+=r.points;accumulated.set(key,old);
    }
  }
  if(accumulated.size){
    const tally=[...accumulated.values()];
    const categories=distinct(tally.map(r=>r.category));
    const ranked=categories.flatMap(cat=>tally.filter(r=>r.category===cat)
      .sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name,'es'))
      .map((r,i)=>({...r,position:i+1})));
    return groupRankings(ranked,categories,false);
  }
  const tracks=Array.isArray(c.tracks)?c.tracks:[];
  if(!tracks.length)return '<p class="cr33-muted">Todavía no hay resultados oficiales.</p>';
  return tracks.map(t=>{
    const pilots=Array.isArray(t.pilots)?t.pilots:[],ranked=pilots.map(p=>({
      name:p.name,time:Math.min(Infinity,...(p.laps||[]).map(timeToMs).filter(Number.isFinite))
    })).filter(p=>Number.isFinite(p.time)).sort((a,b)=>a.time-b.time).slice(0,10);
    return `<div class="cr33-category"><h5>${escapeHTML(t.name||'Pista')}</h5>${
      ranked.length?ranked.map((p,i)=>`<p>${i+1}º ${escapeHTML(p.name)}${renderPilotNumber(p)} — ${msToTime(p.time)}</p>`).join(''):
      '<p class="cr33-muted">Sin vueltas registradas.</p>'}</div>`;
  }).join('');
}
const style=document.createElement('style');
style.textContent=`
  #cr33Manager,#cr33Calendar{color:#f4f8ff;font-family:Arial,sans-serif}
  #cr33Manager{margin:18px 0;border:1px solid #43668a;border-radius:15px;background:#0b1726;padding:15px}
  #cr33Manager summary{cursor:pointer;font-weight:900;font-size:17px;padding:8px}
  #cr33Manager .cr33-panel{padding:10px 4px 16px}
  #cr33Manager h3,#cr33Calendar h3{font-size:21px;margin:12px 0}
  .cr33-tip,.cr33-muted{color:#aebfd7;font-size:13px}
  .cr33-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0}
  .cr33-fields label{display:grid;gap:6px;font-size:12px;color:#bdcde2;font-weight:bold}
  .cr33-fields input,.cr33-fields select,#cr33Manager select{
    width:100%;min-width:0;padding:11px;border:1px solid #4a5e78;border-radius:9px;background:#111f30;color:white}
  .cr33-actions{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}
  .cr33-button{border:0;border-radius:9px;background:#df1938;color:#fff;cursor:pointer;padding:11px 16px;font-weight:900}
  .cr33-button.secondary{background:#253c5b}
  .cr33-button:disabled{opacity:.5;cursor:wait}
  .cr33-message{padding:12px;margin:10px 0;border:1px solid #3b7898;border-radius:10px;background:#132538;
    white-space:pre-wrap;font-size:13px;overflow-wrap:anywhere}
  .cr33-message[data-error=true]{border-color:#eb4b62;background:#37151f;color:#ffe6ea}
  #cr33Calendar{max-width:1100px;margin:auto}
  .cr33-year{display:flex;gap:15px;align-items:center;flex-wrap:wrap;margin-bottom:18px}
  .cr33-year label{color:#cbd9ec;font-weight:bold}
  .cr33-year select{padding:10px 14px;border-radius:9px;background:#111e30;color:white;border:1px solid #3b516d}
  .cr33-champ{background:linear-gradient(145deg,#11213a,#091120);border:1px solid #36506f;border-radius:13px;
    margin-bottom:14px;overflow:hidden}
  .cr33-champ>summary{cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:15px;
    padding:17px;font-weight:900;list-style:none}
  .cr33-champ>summary::-webkit-details-marker{display:none}
  .cr33-champ>summary::after{content:"⌄";color:#fb3455;font-size:24px}
  .cr33-champ[open]>summary::after{content:"⌃"}
  .cr33-champ-body{padding:0 17px 18px}
  .cr33-headtitle{font-size:17px;overflow-wrap:anywhere}
  .cr33-chip{font-size:11px;border:1px solid #486583;padding:4px 8px;border-radius:100px;color:#c8dbef;white-space:nowrap}
  .cr33-round{border:1px solid #284766;border-radius:11px;margin:10px 0;background:#0c1b30}
  .cr33-round>summary{padding:14px;font-size:14px;cursor:pointer;font-weight:900}
  .cr33-round>div{padding:0 14px 14px}
  .cr33-category{background:#071528;padding:10px 12px;border:1px solid #2a455f;border-radius:9px;margin:8px 0}
  .cr33-category h5{margin:2px 0 9px;font-size:14px;color:#cce5ff}
  .cr33-category p{margin:6px 0}
  .cr33-tablewrap{overflow-x:auto}
  .cr33-category table{min-width:0;width:100%;border-collapse:collapse;font-size:12px}
  .cr33-category td,.cr33-category th{padding:8px;border-bottom:1px solid #29415b;text-align:left}
  .cr33-category th{background:#132640}
  .cr33-empty{padding:24px;border:1px dashed #52657a;border-radius:12px;color:#cbd9ea}
  #cr35Numbers{border-top:1px solid #355778;margin-top:22px;padding-top:12px}
  #cr35Numbers button{margin-top:9px}
  .cr35-number{color:#76ccfb;font-size:12px;margin-left:6px;font-weight:900;white-space:nowrap}
  #cr35SyncStatus{white-space:pre-wrap;color:#d0ebfa;font-size:12px;margin:10px 0}
  #cr35SyncStatus[data-error="true"]{color:#ffbcc5}
  #pilotRegister .cr35-field{display:grid;gap:7px;margin:9px 0;color:#d9e7f6}
  #pilotRegister .cr35-field input,#pilotRegister .cr35-field select{width:100%;min-width:0;padding:9px;border:1px solid #526783;border-radius:8px;background:#111e30;color:#fff}
  @media(max-width:640px){.cr33-fields{grid-template-columns:1fr}.cr33-champ>summary{align-items:flex-start}
    .cr33-chip{white-space:normal}}
`;
document.head.append(style);

function categoryInputs(prefix,values){
  return [0,1,2,3].map((_,i)=>`<label>Categoría ${i+1} (opcional)
    <input name="${prefix}${i}" maxlength="35" value="${escapeHTML(values[i]||'')}"
    placeholder="${i===0?'PRO, ROOKIE, JUNIOR…':''}"></label>`).join('');
}
function readCategories(form,prefix){
  const values=[0,1,2,3].map(i=>clean(form.elements.namedItem(prefix+i)?.value)).filter(Boolean);
  if(values.length>4||distinct(values.map(x=>x.toLocaleLowerCase('es'))).length!==values.length)
    throw Error('Se permiten hasta 4 categorías distintas, sin duplicados.');
  return values;
}
function renderManager(){
  const logged=$('adminLogged');
  if(!logged)return;
  let host=$('cr33Manager');
  if(!host){
    host=document.createElement('details');host.id='cr33Manager';
    host.innerHTML=`<summary>🏁 Gestión de válidas y categorías — Nueva administración</summary><div class="cr33-panel"></div>`;
    const session=logged.querySelector('.admin-session');
    if(session)session.after(host);else logged.prepend(host);
  }
  const root=host.querySelector('.cr33-panel');
  if(!selectedChamp||!champs.some(c=>c.id===selectedChamp))selectedChamp=sorted()[0]?.id||'';
  const c=current(),v=currentRound();
  const stateOpen=host.open;
  root.innerHTML=`<p class="cr33-tip">Este módulo guarda directamente en Firebase y verifica la lectura en el servidor.
    No depende de los antiguos formularios V26–V32.</p>
    <div class="cr33-fields"><label>Campeonato
      <select id="cr33ChampSelect">${sorted().map(x=>`<option value="${escapeHTML(x.id)}" ${x.id===selectedChamp?'selected':''}>${escapeHTML(x.name)} · ${escapeHTML(x.date||'Sin fecha')}</option>`).join('')}</select>
    </label></div>
    ${!c?'<p class="cr33-empty">Primero debes crear un campeonato.</p>':`
    <form id="cr33CategoryForm">
      <h3>Categorías del campeonato</h3><p class="cr33-tip">Opcionales: 0 a 4. Sin categorías = GENERAL.</p>
      <div class="cr33-fields">${categoryInputs('champCat',championshipCategories(c))}</div>
      <button class="cr33-button secondary" type="submit">Guardar categorías del campeonato</button>
    </form>
    <form id="cr33RoundForm">
      <h3>Crear o modificar válidas</h3>
      <div class="cr33-fields">
        <label>Válida
          <select id="cr33RoundSelect" name="roundId">
            <option value="__new__" ${!v?'selected':''}>+ Crear nueva válida</option>
            ${rounds(c).map(x=>`<option value="${escapeHTML(x.id)}" ${x.id===v?.id?'selected':''}>${escapeHTML(x.name)} · ${escapeHTML(x.date)}</option>`).join('')}
          </select>
        </label>
        <label>Nombre<input name="name" required maxlength="100" value="${escapeHTML(v?.name||'')}"></label>
        <label>Fecha de la válida<input type="date" name="date" required value="${escapeHTML(v?.date||'')}"></label>
        <label>Juego<input name="game" required maxlength="80" value="${escapeHTML(v?.game||c.game||'')}"></label>
        <label>Pista<input name="track" maxlength="100" value="${escapeHTML(v?.track||'')}"></label>
        <label>Estado<select name="status">${Object.entries(statuses).map(([k,n])=>`<option value="${k}" ${v?.status===k||!v&&k==='proximo'?'selected':''}>${n}</option>`).join('')}</select></label>
        <label>Configuración de categorías<select name="categoryMode" id="cr33CategoryMode">
          <option value="inherit" ${catList(v)===null?'selected':''}>Heredar del campeonato</option>
          <option value="custom" ${catList(v)!==null?'selected':''}>Categorías propias de esta válida</option>
        </select></label>
      </div>
      <div id="cr33OwnCategories" ${catList(v)===null?'hidden':''}>
        <div class="cr33-fields">${categoryInputs('roundCat',catList(v)||[])}</div>
      </div>
      <div class="cr33-fields">
        <label>Máximo de días de recuperación<input name="maxDays" type="number" min="0" max="60" value="${escapeHTML(v?.penalty?.maxDays??7)}"></label>
        <label>Penalizar por<select name="mode">
          <option value="seconds" ${v?.penalty?.mode!=='position'?'selected':''}>Segundos por día</option>
          <option value="position" ${v?.penalty?.mode==='position'?'selected':''}>Posiciones por día</option>
        </select></label>
        <label>Segundos por día<input name="secondsPerDay" type="number" step="0.001" min="0" max="10" value="${escapeHTML(v?.penalty?.secondsPerDay??0.25)}"></label>
        <label>Posiciones por día<input name="positionsPerDay" type="number" step="1" min="0" max="10" value="${escapeHTML(v?.penalty?.positionsPerDay??1)}"></label>
      </div>
      <button class="cr33-button" type="submit">Guardar válida en Firebase</button>
    </form>`}
    <div id="cr33Feedback" class="cr33-message" role="status" aria-live="polite" hidden></div>
    <section id="cr35Numbers"><h3>🔢 Número oficial de piloto</h3>
      <p class="cr33-tip">Secuencia CR-000, CR-001… independiente de las licencias. Los números ocupados nunca se ofrecen de nuevo.</p>
      <p class="cr33-tip">Registrados en el maestro: <b id="cr35Total">${cr35IdentityCount}</b> pilotos.</p>
      <button type="button" class="cr33-button secondary" id="cr35Sync">Asignar o completar números de pilotos existentes</button>
      <p id="cr35SyncStatus" role="status"></p>
    </section>`;
  host.open=stateOpen;
  // Oculta el panel heredado de válidas para que no haya dos formularios de guardado.
  const legacy=$('crAdminOption');
  if(legacy){
    const old=legacy.querySelector('option[value="validas"]');
    if(old)old.textContent='Válidas — abrir nueva administración';
  }
}
function feedback(message,error=false){
  const el=$('cr33Feedback')||$('adminMsg');
  if(!el)return;el.hidden=false;el.textContent=message;
  el.dataset.error=String(error);
}
async function authorized(){
  if(!auth.currentUser)throw Error('Inicia sesión como administrador.');
  const a=await getDocFromServer(doc(db,'admins',auth.currentUser.uid));
  if(!a.exists()||a.data().enabled!==true)
    throw Error('El administrador no figura como habilitado en admins/{UID}.');
}
async function serverRead(id){return getDocFromServer(doc(db,'campeonatos',id));}
async function saveCategories(form){
  if(busy)return;busy=true;
  const button=form.querySelector('[type="submit"]');if(button)button.disabled=true;
  try{
    const c=current();if(!c)throw Error('Selecciona un campeonato.');
    const names=readCategories(form,'champCat');
    feedback('Guardando categorías…');await authorized();
    const ref=doc(db,'campeonatos',c.id);
    await runTransaction(db,async tx=>{
      const snap=await tx.get(ref);
      if(!snap.exists())throw Error('El campeonato no existe.');
      const used=distinct([
        ...(snap.data().officialResults||[]).map(r=>r.category).filter(Boolean),
        ...rounds(snap.data()).filter(v=>catList(v)===null)
          .flatMap(v=>(v.laps||[]).map(l=>l.category).filter(Boolean))
      ]);
      const allowed=names.length?names:['GENERAL'];
      if(used.some(x=>!allowed.includes(x)))
        throw Error('Hay resultados en categorías que deseas quitar. Conserva sus categorías hasta corregirlos.');
      tx.update(ref,{categories:names,updatedAt:serverTimestamp()});
    });
    const verified=await serverRead(c.id);
    if(!verified.exists()||JSON.stringify(catList(verified.data()))!==JSON.stringify(names))
      throw Error('Firebase no confirmó las categorías.');
    selectedChamp=c.id;
    feedback('✓ Categorías guardadas en Firebase.');
  }catch(err){
    console.error('CRONOS V33 categorías',err);
    feedback(`No se pudo guardar · ${err.code||'error'}\n${err.message}`,true);
  }finally{busy=false;if(button?.isConnected)button.disabled=false;}
}
async function saveRound(form){
  if(busy)return;
  const c=current();if(!c)return feedback('Selecciona un campeonato.',true);
  const d=new FormData(form);
  const id=clean(d.get('roundId')),newRound=id==='__new__';
  const key=newRound?crypto.randomUUID():id;
  const info={
    name:clean(d.get('name')),date:clean(d.get('date')),
    game:clean(d.get('game')),track:clean(d.get('track')),status:clean(d.get('status'))
  };
  const penalty={
    maxDays:Number(d.get('maxDays')),mode:d.get('mode')==='position'?'position':'seconds',
    secondsPerDay:Number(d.get('secondsPerDay')),positionsPerDay:Number(d.get('positionsPerDay'))
  };
  let ownCategories=null;
  try{
    if(!info.name||!info.game||!validISO(info.date)||!Object.hasOwn(statuses,info.status))
      throw Error('Completa nombre, juego, fecha válida y estado.');
    if(!Number.isInteger(penalty.maxDays)||penalty.maxDays<0||penalty.maxDays>60||
       !Number.isFinite(penalty.secondsPerDay)||penalty.secondsPerDay<0||penalty.secondsPerDay>10||
       !Number.isInteger(penalty.positionsPerDay)||penalty.positionsPerDay<0||penalty.positionsPerDay>10)
      throw Error('Penalizaciones fuera de rango.');
    if(d.get('categoryMode')==='custom')ownCategories=readCategories(form,'roundCat');
  }catch(err){return feedback(err.message,true);}
  busy=true;const button=form.querySelector('[type="submit"]');if(button)button.disabled=true;
  try{
    await authorized();
    const ref=doc(db,'campeonatos',c.id);
    const patch={...info,penalty};
    if(ownCategories!==null)patch.categories=ownCategories;
    feedback('Enviando la válida a Firebase…');
    if(newRound){
      // arrayUnion evita sobrescribir el arreglo existente al crear una nueva válida.
      await updateDoc(ref,{validas:arrayUnion({id:key,...patch,laps:[]}),updatedAt:serverTimestamp()});
    }else{
      await runTransaction(db,async tx=>{
        const snap=await tx.get(ref);
        if(!snap.exists())throw Error('Campeonato inexistente.');
        const vals=rounds(snap.data()).map(v=>({...v}));
        const i=vals.findIndex(v=>v.id===key);
        if(i<0)throw Error('La válida no existe en este campeonato. Selecciona Crear nueva.');
        const previous=vals[i],group=ownCategories??championshipCategories(snap.data());
        const allowed=group.length?group:['GENERAL'];
        if((previous.laps||[]).some(l=>l.category&&!allowed.includes(l.category)))
          throw Error('Conserva las categorías de las vueltas registradas.');
        vals[i]={...previous,...patch};
        if(ownCategories===null)delete vals[i].categories;
        tx.update(ref,{validas:vals,updatedAt:serverTimestamp()});
      });
    }
    const snap=await serverRead(c.id);
    const saved=snap.exists()?rounds(snap.data()).find(v=>v.id===key):null;
    if(!saved||saved.name!==info.name||saved.date!==info.date)
      throw Error('La lectura del servidor no pudo confirmar el registro.');
    selectedRound=key;selectedChamp=c.id;editingYear=info.date.slice(0,4);
    feedback(`✓ Guardado verificado en Firebase: ${info.name} (${prettyDate(info.date)}).`);
    renderCalendar();
  }catch(err){
    console.error('CRONOS V33: error guardando válida',err);
    const hint=String(err.code||'').includes('permission-denied')?
      '\nLa cuenta no tiene autorización para actualizar este documento. Revisa las reglas Firestore para campeonatos/{id}.' : '';
    feedback(`NO SE GUARDÓ · ${err.code||'error'}\n${err.message}${hint}`,true);
  }finally{busy=false;if(button?.isConnected)button.disabled=false;}
}
function chooseYears(){
  const years=distinct(['2026','2027',...champs.flatMap(c=>[
    validISO(c.date)?c.date.slice(0,4):null,
    ...rounds(c).filter(v=>validISO(v.date)).map(v=>v.date.slice(0,4))
  ])].filter(Boolean)).sort((a,b)=>b.localeCompare(a));
  if(!years.includes(editingYear))editingYear=years.includes('2027')?'2027':years[0];
  return years;
}
function renderCalendar(){
  const box=$('cr33Calendar');if(!box)return;
  const oldExpanded=new Set([...box.querySelectorAll('details[open]')].map(x=>x.dataset.key));
  const years=chooseYears();
  const selection=`<div class="cr33-year"><label for="cr33Year">Seleccionar año</label>
    <select id="cr33Year">${years.map(y=>`<option value="${y}" ${editingYear===y?'selected':''}>${y}</option>`).join('')}</select>
    <span class="cr33-muted">Elige un campeonato para consultar sus válidas y clasificaciones.</span></div>`;
  const matching=sorted().filter(c=>clean(c.date).startsWith(editingYear)||
    rounds(c).some(v=>clean(v.date).startsWith(editingYear)));
  const cards=matching.map(c=>{
    const child=rounds(c).filter(v=>clean(v.date).startsWith(editingYear))
      .sort((a,b)=>clean(a.date).localeCompare(clean(b.date)));
    const date=validISO(c.date)?prettyDate(c.date):'Fecha pendiente';
    const entries=child.map(v=>{
      const data=Array.isArray(v.officialResults)&&v.officialResults.length?v.officialResults:calculatedScores(c,v);
      const cats=distinct([...displayCats(c,v),...data.map(x=>x.category||'GENERAL')]);
      const key='v:'+c.id+':'+v.id;
      return `<details class="cr33-round" data-key="${escapeHTML(key)}" ${oldExpanded.has(key)?'open':''}>
        <summary>🏁 ${escapeHTML(v.name)} · ${escapeHTML(prettyDate(v.date))} · ${escapeHTML(statuses[v.status]||v.status||'Próximo')}</summary>
        <div><p class="cr33-muted">Juego: ${escapeHTML(v.game||c.game||'—')} · Pista: ${escapeHTML(v.track||'Por definir')}</p>
          <p class="cr33-muted">Estado: ${escapeHTML(statuses[v.status]||v.status||'—')} · Categorías: ${escapeHTML(cats.join(', '))}</p>
          <h4>Clasificación de la válida</h4>
          ${groupRankings(data,cats,!Array.isArray(v.officialResults)||!v.officialResults.length)}
        </div></details>`;
    }).join('');
    const key='c:'+c.id;
    return `<details class="cr33-champ" data-key="${escapeHTML(key)}" ${oldExpanded.has(key)?'open':''}>
      <summary><span class="cr33-headtitle">🏆 ${escapeHTML(c.name||'Campeonato')}</span>
        <span class="cr33-chip">${c.grandFinal?'GRAN FINAL · ':''}${escapeHTML(statuses[c.status]||'Por definir')}</span></summary>
      <div class="cr33-champ-body">
        <p class="cr33-muted">Fecha de referencia: ${escapeHTML(date)} · Juego: ${escapeHTML(c.game||'Por definir')}</p>
        ${c.description?`<p>${escapeHTML(c.description)}</p>`:''}
        <h4>Clasificación del campeonato</h4>
        ${officialRanking(c)}
        <h4>Válidas del campeonato (${child.length})</h4>
        ${entries||'<p class="cr33-muted">No hay válidas registradas para el año seleccionado.</p>'}
        <a class="cr33-button secondary" style="display:inline-block;text-decoration:none;margin-top:12px"
          href="${escapeHTML('campeonatos.html?live=1&champ='+encodeURIComponent(c.id))}" target="_blank" rel="noopener">
          Ver campeonato en vivo</a>
      </div></details>`;
  }).join('');
  box.innerHTML=`<h3>Calendario y clasificaciones ${escapeHTML(editingYear)}</h3>${selection}
    ${cards||'<p class="cr33-empty">No hay campeonatos ni válidas registradas en este año.</p>'}`;
}
function ensureCalendar(){
  let section=$('cr33Calendar');
  if(!section){section=document.createElement('section');section.id='cr33Calendar';section.hidden=true;
    section.setAttribute('aria-label','Calendario jerárquico de campeonatos y válidas');
    document.body.append(section);
  }
  return section;
}
function openCalendar(){
  const section=ensureCalendar();
  section.hidden=false;
  renderCalendar();
  const modal=$('crModalV27'),content=$('crModalContentV27'),title=$('crModalTitleV27');
  if(modal&&content){
    title.textContent='Calendario de campeonatos';
    content.replaceChildren(section);
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;content.scrollTop=0;
  }else{
    section.scrollIntoView({behavior:'smooth',block:'start'});
  }
}

/* ===============================================================
   V35: REGISTRO DE NÚMEROS DE PILOTOS
   - Claves de identidad: licencia (si existe) + nombre normalizado.
   - Se conserva pilotNumber en inscripciones, vueltas y resultados.
   - El registro maestro vive en el campo crPilotNumberRegistry de un
     campeonato existente, evitando nuevas colecciones/permisos.
   =============================================================== */
const cr35Number=n=>'CR-'+String(n).padStart(3,'0');
const cr35ValidNumber=x=>/^CR-\d{3,6}$/.test(clean(x)) && Number(clean(x).slice(3))<=999999;
const cr35Norm=x=>clean(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLocaleLowerCase('es').replace(/\s+/g,' ');
// La licencia es la identidad principal. Dos pilotos con el mismo nombre
// pero licencias distintas NO deben compartir el mismo número.
const cr35Aliases=p=>{
  const license=clean(p.licenseId||p.license);
  if(license)return ['lic:'+cr35Norm(license)];
  return clean(p.name)?['name:'+cr35Norm(p.name)]:[];
};
const cr35Lookup=(p,reg=cr35Registry)=>cr35Aliases(p).map(k=>reg[k]).find(cr35ValidNumber)
  ||(cr35ValidNumber(p.pilotNumber)?p.pilotNumber:null);
function cr35ForEachPilot(c,fn){
  for(const t of c.tracks||[]){
    for(const p of t.pilots||[])fn(p);
    for(const g of t.groups||[])for(const p of g.pilots||[])fn(p);
  }
  for(const v of rounds(c)){
    for(const p of v.laps||[])fn(p);
    for(const p of v.officialResults||[])fn(p);
  }
  for(const p of c.officialResults||[])fn(p);
  for(const p of c.finalResults||[])fn(p);
}
function cr35Master(data){
  const choices=[...data].filter(x=>x.crPilotNumberRegistry&&typeof x.crPilotNumberRegistry==='object');
  const group=choices.length?choices:data;
  const item=group.slice().sort((a,b)=>a.id.localeCompare(b.id))[0];
  if(!item)throw Error('Debes crear primero un campeonato.');
  return item;
}
const cr35NumbersInUse=(data,reg)=>{
  const nums=new Set(Object.values(reg||{}).filter(cr35ValidNumber));
  for(const c of data)cr35ForEachPilot(c,p=>{
    if(cr35ValidNumber(p.pilotNumber))nums.add(p.pilotNumber);
  });
  return nums;
};
function cr35NextFree(used){
  for(let n=0;n<=999999;n++){
    const value=cr35Number(n);
    if(!used.has(value))return value;
  }
  throw Error('No hay números libres en el rango 000–999999.');
}
function cr35RegistryFromChamps(){
  const master=champs.find(c=>c.crPilotNumberRegistry&&typeof c.crPilotNumberRegistry==='object');
  cr35Registry=master?{...master.crPilotNumberRegistry}:{};
  cr35IdentityCount=new Set(Object.values(cr35Registry).filter(cr35ValidNumber)).size;
}
function renderPilotNumber(p){
  const number=cr35Lookup(p);
  return number?` <span class="cr35-number">${escapeHTML(number)}</span>`:'';
}
function cr35Status(message,error=false){
  const manager=$('cr33Manager');if(manager)manager.open=true;
  if($('adminMsg'))$('adminMsg').textContent=message;
  const el=$('cr35SyncStatus')||$('cr33Feedback')||$('adminMsg');
  if(el){el.textContent=message;el.dataset.error=String(error);el.hidden=false;}
  if(error)console.error('CRONOS V35 pilotos:',message);
}
function cr35EnhancePilotRegistration(){
  const f=$('pilotRegister');
  if(!f)return;
  let holder=$('cr35PilotNumberChoice');
  if(!holder){
    holder=document.createElement('label');holder.id='cr35PilotNumberChoice';
    holder.className='cr35-field';
    holder.innerHTML=`Número de piloto (opcional)
      <select name="cr35Number"></select>
      <input type="number" name="cr35ManualNumber" step="1" min="0" max="999999"
       placeholder="O escribe uno: 0, 25, 150… (opcional)">`;
    const button=f.querySelector('button[type="submit"],button:not([type])');
    if(button)button.before(holder);else f.append(holder);
  }
  const select=holder.querySelector('select'),prev=select.value;
  const occupied=cr35NumbersInUse(champs,cr35Registry);
  const options=[new Option(`Automático — ${cr35NextFree(occupied)}`,'')];
  for(let n=0,i=0;n<=999999&&i<100;n++){
    const value=cr35Number(n);
    if(!occupied.has(value)){options.push(new Option(value,value));i++;}
  }
  select.replaceChildren(...options);
  if(options.some(x=>x.value===prev))select.value=prev;
}
function cr35DecoratePilots(){
  for(const el of document.querySelectorAll('[data-profile]')){
    const key=el.getAttribute('data-profile');if(!key)continue;
    let p=null;
    for(const c of champs){
      cr35ForEachPilot(c,item=>{
        if(p)return;
        if(item.licenseId===key||item.license===key||item.name===key)p=item;
      });
      if(p)break;
    }
    if(!p){
      const normalized=cr35Norm(key);
      for(const c of champs){
        cr35ForEachPilot(c,item=>{
          if(!p&&(cr35Norm(item.name)===normalized||cr35Norm(item.licenseId)===normalized))p=item;
        });
        if(p)break;
      }
    }
    if(!p)continue;
    const num=cr35Lookup(p);
    if(!num)continue;
    let badge=el.querySelector('.cr35-number');
    if(!badge){badge=document.createElement('span');badge.className='cr35-number';el.append(badge);}
    if(badge.textContent!==num)badge.textContent=num;
  }
}
function refreshPilotNumbers(){
  cr35RegistryFromChamps();
  if($('cr35Total'))$('cr35Total').textContent=String(cr35IdentityCount);
  cr35EnhancePilotRegistration();
  cr35DecoratePilots();
}
function cr35Clone(c){
  return {
    tracks:(c.tracks||[]).map(t=>({
      ...t,
      ...(Array.isArray(t.pilots)?{pilots:t.pilots.map(p=>({...p}))}:{}),
      ...(Array.isArray(t.groups)?{groups:t.groups.map(g=>({...g,
        ...(Array.isArray(g.pilots)?{pilots:g.pilots.map(p=>({...p}))}:{})
      }))}:{})
    })),
    validas:rounds(c).map(v=>({...v,
      ...(Array.isArray(v.laps)?{laps:v.laps.map(p=>({...p}))}:{}),
      ...(Array.isArray(v.officialResults)?{officialResults:v.officialResults.map(p=>({...p}))}:{})
    })),
    officialResults:(c.officialResults||[]).map(p=>({...p})),
    finalResults:(c.finalResults||[]).map(p=>({...p}))
  };
}
function cr35AssignExistingNames(data,map){
  const used=cr35NumbersInUse(data,map);
  const refs=[];
  for(const c of data)cr35ForEachPilot(c,p=>{
    if(clean(p.name))refs.push(p);
  });
  refs.sort((a,b)=>cr35Norm(a.name).localeCompare(cr35Norm(b.name),'es')||
    cr35Norm(a.licenseId).localeCompare(cr35Norm(b.licenseId),'es'));
  for(const p of refs){
    const aliases=cr35Aliases(p);
    if(!aliases.length)continue;
    let num=aliases.map(k=>map[k]).find(cr35ValidNumber);
    if(!num&&cr35ValidNumber(p.pilotNumber)){
      const foreignLicense=Object.entries(map).some(([k,v])=>
        v===p.pilotNumber && k.startsWith('lic:') && !aliases.includes(k));
      if(!foreignLicense)num=p.pilotNumber;
    }
    if(!num){num=cr35NextFree(used);used.add(num);}
    // Hay alias por nombre para conservar el número si más adelante vinculan licencia.
    for(const alias of aliases){
      if(map[alias]&&!cr35ValidNumber(map[alias]))continue;
      map[alias]=num;
    }
  }
  return map;
}
async function cr35Synchronize(){
  if(cr35Working)return;
  cr35Working=true;const button=$('cr35Sync');if(button)button.disabled=true;
  try{
    await authorized();
    cr35Status('Leyendo registros existentes…');
    const snap=await getDocsFromServer(collection(db,'campeonatos'));
    const docs=snap.docs.map(d=>({id:d.id,...d.data()}));
    const master=cr35Master(docs),masterRef=doc(db,'campeonatos',master.id);
    const assigned=cr35AssignExistingNames(docs,{...(master.crPilotNumberRegistry||{})});
    // El registro se escribe en una transacción, para evitar sobrescribir
    // asignaciones que otro administrador haya realizado simultáneamente.
    await runTransaction(db,async tx=>{
      const current=await tx.get(masterRef);
      if(!current.exists())throw Error('El campeonato de referencia fue eliminado.');
      const liveMaster={id:master.id,...current.data()};
      const latest=cr35AssignExistingNames(
        docs.map(c=>c.id===master.id?liveMaster:c),
        {...(current.data().crPilotNumberRegistry||{})}
      );
      tx.update(masterRef,{crPilotNumberRegistry:latest,updatedAt:serverTimestamp()});
    });
    const fresh=await getDocFromServer(masterRef);
    if(!fresh.exists()||!fresh.data().crPilotNumberRegistry)
      throw Error('No se verificó el registro maestro.');
    const map=fresh.data().crPilotNumberRegistry;
    let updated=0;
    // Escribe pilotNumber en los registros históricos sin cambiar resultados.
    // Cada campeonato se procesa aparte para evitar transacciones enormes.
    for(const c of docs){
      const ref=doc(db,'campeonatos',c.id);
      await runTransaction(db,async tx=>{
        const snapshot=await tx.get(ref);
        if(!snapshot.exists())return;
        const live={id:c.id,...snapshot.data()},copy=cr35Clone(live);
        let changes=0;
        const update=p=>{
          const num=cr35Lookup(p,map);
          if(num&&p.pilotNumber!==num){p.pilotNumber=num;changes++;}
        };
        cr35ForEachPilot(copy,update);
        if(changes){
          const patch={tracks:copy.tracks,updatedAt:serverTimestamp()};
          if(Array.isArray(live.validas))patch.validas=copy.validas;
          if(Array.isArray(live.officialResults))patch.officialResults=copy.officialResults;
          if(Array.isArray(live.finalResults))patch.finalResults=copy.finalResults;
          tx.update(ref,patch);updated+=changes;
        }
      });
    }
    cr35Registry=map;
    cr35IdentityCount=new Set(Object.values(map).filter(cr35ValidNumber)).size;
    cr35Status(`✓ Números guardados: ${cr35IdentityCount} pilotos; ${updated} registros históricos actualizados.\nLas licencias, categorías y vueltas se conservaron.`);
    refreshPilotNumbers();
    renderCalendar();
  }catch(error){
    cr35Status(`Error al numerar: ${error.code||'error'}\n${error.message}`,true);
  }finally{cr35Working=false;if(button?.isConnected)button.disabled=false;}
}
async function cr35RegisterPilot(f){
  if(cr35Working)return;
  cr35Working=true;
  try{
    await authorized();
    const d=new FormData(f),cId=$('editChamp')?.value||selectedChamp;
    const name=clean(d.get('name')),lic=clean(d.get('license')).toUpperCase(),trackId=clean(d.get('track'));
    const manual=clean(d.get('cr35ManualNumber'));
    let requested=clean(d.get('cr35Number'));
    if(manual){
      if(!/^\d+$/.test(manual)||Number(manual)>999999)throw Error('Número manual inválido (0–999999).');
      requested=cr35Number(Number(manual));
    }
    if(!name||!trackId)throw Error('Ingresa nombre y pista.');
    if(lic&&!/^CR-[A-Z0-9-]{3,37}$/.test(lic))throw Error('Formato de licencia inválido.');
    const snap=await getDocsFromServer(collection(db,'campeonatos'));
    const docs=snap.docs.map(d=>({id:d.id,...d.data()}));
    const master=cr35Master(docs),mref=doc(db,'campeonatos',master.id);
    const unnumbered=[];
    for(const record of docs)cr35ForEachPilot(record,p=>{
      if(clean(p.name)&&!cr35Lookup(p,master.crPilotNumberRegistry||{}))unnumbered.push(p.name);
    });
    if(unnumbered.length)throw Error('Primero ejecuta «Asignar o completar números de pilotos existentes». Hay '+unnumbered.length+' registros antiguos sin número.');
    const ref=doc(db,'campeonatos',cId);
    let assigned='';
    await runTransaction(db,async tx=>{
      const mast=await tx.get(mref);
      const target=master.id===cId?mast:await tx.get(ref);
      if(!mast.exists()||!target.exists())throw Error('Campeonato no encontrado.');
      const data={id:cId,...target.data()};
      const map={...(mast.data().crPilotNumberRegistry||{})};
      const identity={name,licenseId:lic},aliases=cr35Aliases(identity);
      const taken=cr35NumbersInUse(docs,map);
      let existing=aliases.map(k=>map[k]).find(cr35ValidNumber);
      // Reutilizar el número de un antiguo registro sin licencia SOLO si no
      // existe otro piloto con el mismo nombre y una licencia diferente.
      if(!existing&&lic){
        const nameKey='name:'+cr35Norm(name);
        const nameNumber=map[nameKey];
        const differentLicensedPilot=docs.some(record=>{
          let conflict=false;
          cr35ForEachPilot(record,p=>{
            if(cr35Norm(p.name)===cr35Norm(name)&&
              clean(p.licenseId||p.license)&&
              cr35Norm(p.licenseId||p.license)!==cr35Norm(lic))conflict=true;
          });
          return conflict;
        });
        if(!differentLicensedPilot&&cr35ValidNumber(nameNumber))existing=nameNumber;
      }
      if(existing&&requested&&requested!==existing)
        throw Error(`El piloto ya tiene asignado ${existing}; no puede escoger otro.`);
      if(!existing){
        if(requested){
          if(!cr35ValidNumber(requested)||taken.has(requested))
            throw Error(`${requested} está ocupado o no es válido.`);
          existing=requested;
        }else existing=cr35NextFree(taken);
      }
      assigned=existing;
      for(const alias of aliases)map[alias]=assigned;
      if(data.status==='finalizado')throw Error('Reabre el campeonato antes de registrar pilotos.');
      const copy=cr35Clone(data),track=copy.tracks.find(t=>t.id===trackId);
      if(!track)throw Error('La pista ya no existe.');
      const existingPilot=[...(track.pilots||[]),...(track.groups||[]).flatMap(g=>g.pilots||[])]
        .some(p=>cr35Aliases(p).some(a=>aliases.includes(a)));
      if(existingPilot)throw Error('El piloto ya consta en esta pista.');
      if(!Array.isArray(track.pilots))track.pilots=[];
      track.pilots.push({id:crypto.randomUUID(),name,pilotNumber:assigned,
        ...(lic?{licenseId:lic}:{}),laps:[]});
      if(master.id===cId){
        tx.update(ref,{tracks:copy.tracks,crPilotNumberRegistry:map,updatedAt:serverTimestamp()});
      }else{
        tx.update(mref,{crPilotNumberRegistry:map,updatedAt:serverTimestamp()});
        tx.update(ref,{tracks:copy.tracks,updatedAt:serverTimestamp()});
      }
    });
    const check=await getDocFromServer(ref);
    if(!check.exists()||!(check.data().tracks||[]).some(t=>(t.pilots||[]).some(p=>
      p.name===name&&p.pilotNumber===assigned)))throw Error('No se verificó el piloto guardado.');
    cr35Status(`✓ Piloto registrado: ${name} · ${assigned}.`);
    f.reset();
  }catch(error){cr35Status(`NO SE GUARDÓ el piloto: ${error.code||'error'}\n${error.message}`,true);}
  finally{cr35Working=false;}
}
// Capturamos el formulario de pilotos antes de que el código antiguo lo procese.
window.addEventListener('submit',event=>{
  if(event.target?.id!=='pilotRegister')return;
  event.preventDefault();event.stopImmediatePropagation();
  void cr35RegisterPilot(event.target);
},true);
document.addEventListener('click',event=>{
  if(event.target?.closest('#cr35Sync')){
    event.preventDefault();void cr35Synchronize();
  }
},true);
// El módulo antiguo regenera sus formularios: reinsertar el campo opcional
// solo si desapareció, sin modificar otros formularios.
let cr35Scheduled=false;
function cr35ScheduleEnhance(){
  if(cr35Scheduled)return;cr35Scheduled=true;
  queueMicrotask(()=>{cr35Scheduled=false;cr35EnhancePilotRegistration();cr35DecoratePilots();});
}
const adminContainer=$('adminLogged');
if(adminContainer){
  new MutationObserver(mutations=>{
    if(mutations.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&(
      n.id==='pilotRegister'||n.querySelector?.('#pilotRegister')||
      n.id==='cr33Manager'))))cr35ScheduleEnhance();
  }).observe(adminContainer,{childList:true,subtree:true});
}
const directory=$('pilotDirectory');
if(directory){
  new MutationObserver(()=>cr35DecoratePilots()).observe(directory,{childList:true});
}

// Escuchamos calendario ANTES de los antiguos controladores V27 y V30.
document.addEventListener('click',e=>{
  const target=e.target.closest('#crMenuV27 [data-cr-open="calendario"],a[href="#calendario"]');
  if(!target)return;
  e.preventDefault();e.stopImmediatePropagation();
  openCalendar();
},true);

document.addEventListener('change',e=>{
  if(e.target.id==='cr33Year'){editingYear=e.target.value;renderCalendar();}
  if(e.target.id==='cr33ChampSelect'){
    selectedChamp=e.target.value;selectedRound='__new__';renderManager();
  }
  if(e.target.id==='cr33RoundSelect'){
    selectedRound=e.target.value;renderManager();
  }
  if(e.target.id==='cr33CategoryMode'){
    const section=$('cr33OwnCategories');if(section)section.hidden=e.target.value!=='custom';
  }
  if(e.target.id==='crAdminOption'&&e.target.value==='validas'){
    const m=$('cr33Manager');if(m){m.open=true;m.scrollIntoView({behavior:'smooth',block:'start'});}
  }
});
document.addEventListener('submit',e=>{
  const form=e.target;
  if(form?.id!=='cr33RoundForm'&&form?.id!=='cr33CategoryForm')return;
  e.preventDefault();e.stopImmediatePropagation();
  if(form.id==='cr33RoundForm')void saveRound(form);
  else void saveCategories(form);
},true);

onAuthStateChanged(auth,user=>{
  authUser=user;adminOK=false;
  if(!user)return;
  getDoc(doc(db,'admins',user.uid)).then(s=>{
    adminOK=s.exists()&&s.data().enabled===true;renderManager();
  }).catch(e=>console.warn('V35: administrador no validado',e));
});
onSnapshot(collection(db,'campeonatos'),snap=>{
  const preserved=selectedChamp;
  champs=snap.docs.map(d=>({id:d.id,...d.data()}));
  if(preserved&&champs.some(c=>c.id===preserved))selectedChamp=preserved;
  cr35RegistryFromChamps();
  renderManager();
  renderCalendar();
  refreshPilotNumbers();
},error=>{
  console.error('V35: lectura de campeonatos',error);
  feedback(`No se pudieron leer los campeonatos: ${error.code||''} ${error.message}`,true);
});
ensureCalendar();
renderManager();
renderCalendar();
refreshPilotNumbers();

}
