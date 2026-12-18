// Cronos Racing — Temporada 2027. Reemplazo completo del módulo.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,getDoc,collection,addDoc,deleteDoc,onSnapshot,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const app=initializeApp({apiKey:'AIzaSyCoKEKqgzYSiCGd-FoFdH6p_5PbDWil8zo',authDomain:'cronos-racing.firebaseapp.com',projectId:'cronos-racing',storageBucket:'cronos-racing.firebasestorage.app',messagingSenderId:'282283581966',appId:'1:282283581966:web:e70b06ab7e7a0a8686925f',measurementId:'G-TFBDNZZ0C3'});
const auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID(), points=[25,18,15,12,10,8,6,4,2,1], cats=['PRO','ROOKIE'];
const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const agenda=['I Válida – Grand Prix de Apertura','Cronos Kids Cup','II Válida – Copa GT3','Cronos Rookie Challenge','III Válida – Desafío de Montaña',"Women's Cup Cronos",'IV Válida – Grand Prix de Velocidad','Cronos Intercolegial Cup','V Válida – Nürburgring (30 min)','Cronos Night Racing','VI Válida – Rally de Campeones','Gran Final Cronos'];
const games=['F1 25','F1 25','Assetto Corsa Competizione','Rally / ACC','DiRT Rally 2.0','F1 25','F1 25','Por definir','Assetto Corsa Competizione','DiRT Rally 2.0','DiRT Rally 2.0','Tres disciplinas'];
const statusLabel={proximo:'Próximo',en_curso:'En curso',finalizado:'Finalizado'};
let champs=[],admin=false,activeProfile='',pages=new Map(),busy=false;
const msg=(s,id='adminMsg')=>{if($(id))$(id).textContent=s;if(id==='adminMsg'&&$('adminFeedback')){$('adminFeedback').textContent=s;$('adminFeedback').className=String(s).startsWith('No se guardó')?'status-error':'hint'}};
const put=(id,html)=>{if($(id))$(id).innerHTML=html};
const val=(id)=>$(id)?.value||'';
const year=c=>String(c.date||'').slice(0,4), month=c=>Number(String(c.date||'').slice(5,7));
const season=()=>val('seasonSelect')||'2027';
const ms=s=>{const m=/^(\d{1,3}):([0-5]\d)\.(\d{3})$/.exec(String(s||''));return m?+m[1]*60000 + +m[2]*1000 + +m[3]:NaN};
const fmt=n=>Number.isFinite(n)?`${String(Math.floor(n/60000)).padStart(2,'0')}:${String(Math.floor(n%60000/1000)).padStart(2,'0')}.${String(n%1000).padStart(3,'0')}`:'—';
const valid=n=>Number.isFinite(n)&&n>0;
function pilots(t){const map=new Map();for(const p of [...(t.pilots||[]),...(t.groups||[]).flatMap(g=>g.pilots||[])]){const id=p.id||`legacy:${p.name}`;if(!map.has(id))map.set(id,{...p,id,laps:Array.isArray(p.laps)?p.laps:[]})}return [...map.values()]}
function best(p){return Math.min(Infinity,...(p.laps||[]).map(ms).filter(valid))}
function ranked(t){return pilots(t).filter(p=>valid(best(p))).sort((a,b)=>best(a)-best(b)||a.name.localeCompare(b.name,'es'))}
function entries(c){return (c.tracks||[]).flatMap(t=>pilots(t).map(p=>({c,t,p,key:p.licenseId||`${c.id}:${t.id}:${p.id}`})))}
const official=c=>Array.isArray(c.officialResults)?c.officialResults:[];
const finalResults=c=>Array.isArray(c.finalResults)?c.finalResults:[];
const sorted=()=>[...champs].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
const rounds=()=>sorted().filter(c=>year(c)===season()&&c.seasonRound===true);
const closed=c=>c.status==='finalizado';
function profiles(){const map=new Map();function ensure(key,name,license){if(!map.has(key))map.set(key,{key,name,license:license||'',entries:[],results:[]});return map.get(key)}for(const c of sorted()){for(const e of entries(c))ensure(e.key,e.p.name,e.p.licenseId).entries.push(e);for(const r of official(c))ensure(r.key,r.name,r.licenseId).results.push({...r,c});}return [...map.values()]}
function annual(){const rr=rounds(),ids=new Set(rr.map(c=>c.id));const data=profiles().map(p=>{const es=p.entries.filter(e=>ids.has(e.c.id));const rs=p.results.filter(r=>ids.has(r.c.id)&&closed(r.c));const gaps=[];for(const c of rr){const g=es.filter(e=>e.c.id===c.id&&valid(best(e.p))).map(e=>{const leader=ranked(e.t)[0];return leader?(best(e.p)/best(leader)-1)*100:NaN}).filter(Number.isFinite);if(g.length)gaps.push(Math.min(...g))}return {...p,rs,es,avg:gaps.length?gaps.reduce((a,b)=>a+b,0)/gaps.length:Infinity,total:rs.reduce((a,r)=>a+Number(r.points||0),0),wins:rs.filter(r=>r.position===1).length,podiums:rs.filter(r=>r.position<=3).length,participations:new Set([...es.map(e=>e.c.id),...rs.map(r=>r.c.id)]).size}}).filter(p=>p.participations);
 const pace=data.filter(p=>Number.isFinite(p.avg)).sort((a,b)=>a.avg-b.avg||a.name.localeCompare(b.name,'es'));const top=new Set(pace.slice(0,10).map(p=>p.key));const threshold=pace.length?(pace[0].avg+pace.at(-1).avg)/2:Infinity;
 for(const p of data)p.category=top.has(p.key)?'PRO':Number.isFinite(p.avg)&&p.avg>=threshold?'ROOKIE':'Pendiente';
 return data.sort((a,b)=>b.total-a.total||a.avg-b.avg||a.name.localeCompare(b.name,'es'))}
const link=p=>`<button type="button" class="pilot-link" data-profile="${esc(p.key)}">${esc(p.name)}</button>`;
const row=a=>`<tr>${a.map(x=>`<td>${x}</td>`).join('')}</tr>`;
const empty=n=>`<tr><td colspan="${n}">Sin registros.</td></tr>`;
const table=(headers,rows)=>`<div class="champ-scroll"><table class="champ-table"><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')||empty(headers.length)}</tbody></table></div>`;
const avg=p=>Number.isFinite(p.avg)?p.avg.toFixed(3)+'%':'—';
function renderAnnual(){const data=annual(),q=val('rankingSearch').toLowerCase(),filter=val('rankingCategory')||'all',match=p=>`${p.name} ${p.license}`.toLowerCase().includes(q);const filtered=data.filter(p=>match(p)&&(filter==='all'||p.category===filter));put('annualRankingBody',filtered.map(p=>row([data.indexOf(p)+1,link(p),esc(p.category),p.participations,p.wins,p.podiums,avg(p),`<strong>${p.total}</strong>`])).join('')||empty(8));for(const cat of cats){const all=data.filter(p=>p.category===cat);put(cat==='PRO'?'proRankingBody':'rookieRankingBody',all.filter(match).map(p=>row([all.indexOf(p)+1,link(p),avg(p),p.total])).join('')||empty(4))}put('pointsByRoundBody',filtered.map(p=>row([data.indexOf(p)+1,link(p),...[1,3,5,7,9,11].map(m=>{const rs=p.rs.filter(r=>month(r.c)===m);return rs.length?rs.reduce((s,r)=>s+r.points,0):'—'}),p.total])).join('')||empty(9));}
function renderCalendar(){const cs=sorted().filter(c=>year(c)===season());put('annualCalendar',months.map((m,i)=>{const events=cs.filter(c=>month(c)===i+1);return `<article class="calendar-month ${i===11?'grand-final':i%2===0?'official':'special'}"><span class="month-name">${m}</span>${events.length?events.map(c=>`<h3>${esc(c.name)}</h3><p>${esc(c.game)} · ${esc(statusLabel[c.status]||'')}</p>`).join(''):season()==='2027'?`<h3>${esc(agenda[i])}</h3><p>${esc(games[i])}</p><p>Planificado · fecha pendiente</p>`:'<p>Sin eventos</p>'}</article>`}).join(''));msg(rounds().length|| (season()==='2027'?6:0),'statRounds');msg(rounds().filter(closed).length,'statCompleted');const es=cs.flatMap(entries);msg(new Set(es.map(e=>e.key)).size,'statPilots');msg(es.reduce((a,e)=>a+e.p.laps.length,0),'statLaps')}
function trackHtml(c,t){const ps=ranked(t),leader=ps[0],key=`${c.id}:${t.id}`,page=Math.min(pages.get(key)||0,Math.max(0,Math.ceil(ps.length/20)-1)),visible=ps.slice(page*20,page*20+20);const pro=ps.slice(0,10),threshold=ps.length?(best(ps[0])+best(ps.at(-1)))/2:Infinity,rookie=ps.slice(10).filter(p=>best(p)>=threshold).slice(0,10);let html='';for(let i=0;i<visible.length;i+=5){const group=visible.slice(i,i+5),n=Math.max(4,...group.map(p=>p.laps.length));html+=`<section class="cr-tanda"><h4>Grupo ${page*4+i/5+1}</h4>${table(['Pos.','Piloto',...Array.from({length:n},(_,j)=>`Vuelta ${j+1}`),'Mejor tiempo','Dif. líder'],group.map((p,j)=>row([page*20+i+j+1,link({name:p.name,key:p.licenseId||`${c.id}:${t.id}:${p.id}`}),...Array.from({length:n},(_,k)=>{const v=p.laps[k];return v?`<span class="${ms(v)===best(p)?'champ-best':''}">${esc(v)}</span>`:'—'}),fmt(best(p)),leader===p?'LÍDER':`+${((best(p)-best(leader))/1000).toFixed(3)}`])))}</section>`}const catTable=arr=>table(['Pos.','Piloto','Mejor tiempo'],arr.map((p,i)=>row([i+1,esc(p.name),fmt(best(p))])));return `<details class="champ-track" open><summary>${esc(t.name)} · ${ps.length} pilotos con tiempo</summary>${html||'<p>Sin tiempos registrados.</p>'}${ps.length>20?`<nav class="cr-pages"><button data-page="-1" data-key="${esc(key)}" ${page===0?'disabled':''}>❮</button><span>Página ${page+1} / ${Math.ceil(ps.length/20)}</span><button data-page="1" data-key="${esc(key)}" ${(page+1)*20>=ps.length?'disabled':''}>❯</button></nav>`:''}<p class="hint">Umbral ROOKIE provisional: ${fmt(Math.round(threshold))}. Los pilotos fuera de ambos rangos siguen clasificando.</p><div class="category-grid"><div><h4>PRO · clasificatoria</h4>${catTable(pro)}</div><div><h4>ROOKIE · clasificatoria</h4>${catTable(rookie)}</div></div></details>`}
function card(c,detail){return `<article class="champ-card"><span class="champ-pill ${closed(c)?'red':'green'}">${esc(statusLabel[c.status]||'')}</span><span class="champ-pill">${esc(c.game)}</span><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><p>${esc(c.date)} ${c.seasonRound?'· Válida puntuable':''}</p>${detail?(c.tracks||[]).map(t=>trackHtml(c,t)).join('')+ (official(c).length?`<h3>Resultados ${closed(c)?'oficiales':'provisionales'}</h3>${cats.map(cat=>`<h4>${cat}</h4>${table(['Pos.','Piloto','Puntos'],official(c).filter(r=>r.category===cat).sort((a,b)=>a.position-b.position).map(r=>row([r.position,link(r),r.points])))}`).join('')}`:''):''}</article>`}
function gameKey(s){s=String(s||'').toLowerCase();return s.includes('f1')?'f1':s.includes('assetto')?'acc':s.includes('rally')?'rally':''}
// V22: tarjetas resumidas y detalle en ventana modal.
let openChampId='';
const champDialog=document.createElement('dialog');
champDialog.id='champDetailDialog';
champDialog.setAttribute('aria-labelledby','champDialogTitle');
champDialog.innerHTML='<div class="cr-dialog-head"><h2 id="champDialogTitle">Detalle del campeonato</h2><button type="button" class="champ-btn muted" id="closeChampDialog" aria-label="Cerrar ventana">Cerrar ✕</button></div><div id="champDialogContent"></div>';
document.body.append(champDialog);
const modalStyle=document.createElement('style');
modalStyle.textContent=`#champDetailDialog{width:min(1100px,94vw);max-width:94vw;max-height:88vh;overflow:auto;background:#111923;color:#f7f8fb;border:1px solid #405068;border-radius:14px;padding:18px;color-scheme:dark}#champDetailDialog::backdrop{background:rgba(0,0,0,.78)}.cr-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;position:sticky;top:-18px;background:#111923;padding:12px 0;z-index:2}.cr-dialog-head h2{font-size:20px;margin:0}.cr-summary-card{cursor:pointer;transition:border-color .15s}.cr-summary-card:hover,.cr-summary-card:focus-within{border-color:#72afff}.cr-summary-card .champ-btn{margin-top:8px}#upcoming,#results{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}#champDetailDialog .champ-card{padding:12px}#champDetailDialog .champ-scroll{overflow-x:auto}#champDetailDialog .category-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}@media(max-width:600px){#champDetailDialog{padding:10px;max-height:92vh}.cr-dialog-head{top:-10px}.cr-dialog-head h2{font-size:16px}}`;
document.head.append(modalStyle);
function summaryCard(c){return card(c,false).replace('<article class="champ-card">',`<article class="champ-card cr-summary-card" data-champ-open="${esc(c.id)}">`).replace(/<\/article>$/,`<button type="button" class="champ-btn muted" data-champ-open="${esc(c.id)}">Ver tiempos y resultados</button></article>`)}
function refreshChampDialog(){if(!openChampId)return;const c=champs.find(x=>x.id===openChampId);if(!c){if(champDialog.open)champDialog.close();return}msg(c.name,'champDialogTitle');put('champDialogContent',card(c,true));}
$('closeChampDialog').onclick=()=>champDialog.close();
champDialog.addEventListener('close',()=>{openChampId=''});
champDialog.addEventListener('click',e=>{if(e.target===champDialog){const r=champDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)champDialog.close()}});
function renderResults(){
 const cs=sorted().filter(c=>year(c)===season()),old=val('championshipFilter');
 put('championshipFilter','<option value="all">Todos los campeonatos</option>'+cs.filter(closed).map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(''));
 if(cs.some(c=>closed(c)&&c.id===old))$('championshipFilter').value=old;
 const f=val('championshipFilter'),g=val('gameFilter');
 const active=cs.filter(c=>!closed(c)).sort((a,b)=>Number(b.status==='en_curso')-Number(a.status==='en_curso')||String(a.date||'').localeCompare(String(b.date||'')));
 put('upcoming',active.map(summaryCard).join('')||'<p>Sin campeonatos activos o próximos.</p>');
 put('results',cs.filter(c=>closed(c)&&(!f||f==='all'||f===c.id)&&(!g||g==='all'||gameKey(c.game)===g)).reverse().map(summaryCard).join('')||'<p>Sin campeonatos finalizados para esta selección.</p>');
 refreshChampDialog();
}
// Mantener los campeonatos activos antes de estadísticas y calendario.
const upcomingSection=$('proximos'), upcomingHeading=upcomingSection.querySelector('.champ-heading');
const upcomingTitle=upcomingSection.querySelector('h3');
if(upcomingTitle)upcomingTitle.remove();
const calendar=$('annualCalendar');
const calendarSection=document.createElement('section');calendarSection.id='calendario';calendarSection.className='champ-section';
calendarSection.innerHTML='<div class="champ-heading"><span class="champ-kicker">PLANIFICACIÓN DEPORTIVA</span><h2>Calendario anual</h2></div>';
calendarSection.append(calendar);$('resumen-temporada').after(calendarSection);
$('resumen-temporada').before(upcomingSection);const selector=document.querySelector('.season-selector');if(selector)upcomingHeading.after(selector);
if(upcomingHeading){upcomingHeading.querySelector('h2').textContent='Campeonatos actuales y próximos';const p=upcomingHeading.querySelector('p');if(p)p.textContent='Selecciona un campeonato para consultar los tiempos y resultados.';}
const resultHeading=$('resultados').querySelector('.champ-heading h2');if(resultHeading)resultHeading.textContent='Campeonatos finalizados';
$('gran-final').after($('resultados'));
const topLink=document.querySelector('.champ-topnav a[href="#proximos"]');if(topLink)topLink.textContent='Campeonatos activos';
const historyLink=document.querySelector('.champ-topnav a[href="#resultados"]');if(historyLink)historyLink.textContent='Finalizados';
const liveStyle=document.createElement('style');liveStyle.textContent='.cr-campeonatos.live-mode #calendario{display:none!important}';document.head.append(liveStyle);

function renderProfiles(){const ps=profiles().sort((a,b)=>a.name.localeCompare(b.name,'es')),q=val('pilotSearch').toLowerCase();put('pilotDirectory',ps.filter(p=>`${p.name} ${p.license}`.toLowerCase().includes(q)).map(p=>`<button class="pilot-card" data-profile="${esc(p.key)}"><span class="pilot-avatar">${esc(p.name.slice(0,2).toUpperCase())}</span><span class="pilot-card-info"><strong>${esc(p.name)}</strong><br>${esc(p.license||'Sin licencia vinculada')}</span></button>`).join('')||'<p>Sin pilotos.</p>');const p=ps.find(p=>p.key===activeProfile);if(!p){$('pilotProfile').hidden=true;return}const ar=annual(),a=ar.find(x=>x.key===p.key),rs=p.results.filter(r=>closed(r.c)),es=p.entries;$('pilotProfile').hidden=false;msg(p.name,'profileName');msg(p.license||'Sin licencia vinculada','profileLicense');msg(p.name.slice(0,2).toUpperCase(),'profileInitials');msg('','profileNickname');msg(a?.category||'Sin categoría anual','profileCategory');msg(new Set([...es.map(e=>e.c.id),...rs.map(r=>r.c.id)]).size,'profileParticipations');msg(a?.total||0,'profilePoints');msg(rs.filter(r=>r.position<=3).length,'profilePodiums');msg(rs.filter(r=>r.position===1).length,'profileWins');msg(es.reduce((n,e)=>n+e.p.laps.length,0),'profileAttempts');msg(a?ar.indexOf(a)+1:'—','profilePosition');put('profileHistoryBody',rs.map(r=>row([esc(r.c.date),esc(r.c.name),esc(r.category),r.position,r.points])).join('')||empty(5));put('profileTimesBody',es.map(e=>row([esc(e.c.name),esc(e.c.game),esc(e.t.name),fmt(best(e.p)),esc(e.p.laps.join(' · '))])).join('')||empty(5));put('profileCategoryHistory',rs.map(r=>`<div class="category-history-item"><strong>${esc(r.category)}</strong><small>${esc(r.c.date)}</small></div>`).join('')||'Sin historial oficial.');put('profileAchievements',rs.filter(r=>r.position<=3).map(r=>`<div class="achievement-card"><strong>${r.position}.º lugar</strong><small>${esc(r.c.name)} · ${esc(r.category)}</small></div>`).join('')||'Sin podios registrados.');let total=0;put('profileProgress',(a?.rs||[]).sort((x,y)=>x.c.date.localeCompare(y.c.date)).map(r=>{total+=r.points;return `<div class="progress-row"><span>${esc(months[month(r.c)-1])}</span><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100,total/150*100)}%"></div></div><strong>${total}</strong></div>`}).join('')||'Sin puntos de temporada.')}
function renderFinal(){
 const cs=sorted().filter(c=>year(c)===season()&&c.grandFinal===true),map=new Map(),annualPoints=new Map(annual().map(p=>[p.key,p.total]));
 for(const c of cs)for(const r of finalResults(c)){const k=r.key;if(!map.has(k))map.set(k,{...r,stages:{}});map.get(k).stages[r.stage]=r.points}
 const list=[...map.values()].map(p=>{const base=annualPoints.get(p.key)||0,stageTotal=Object.values(p.stages).reduce((s,v)=>s+v,0);return {...p,base,stageTotal,total:base+stageTotal,complete:['f1','acc','rally'].every(k=>Object.hasOwn(p.stages,k))}});
 const head=$('grandFinalBody')?.closest('table')?.querySelector('thead tr');if(head)head.innerHTML=['Pos.','Piloto','Categoría','Temporada','F1 25','GT3','Rally','Total'].map(h=>`<th>${esc(h)}</th>`).join('');
 put('grandFinalBody',cats.flatMap(cat=>list.filter(p=>p.category===cat).sort((a,b)=>Number(b.complete)-Number(a.complete)||b.total-a.total).map((p,i)=>row([p.complete?i+1:'Pend.',link(p),cat,p.base,p.stages.f1??'—',p.stages.acc??'—',p.stages.rally??'—',p.total]))).join('')||empty(8));
 const hint=document.querySelector('#gran-final > .champ-card .hint');if(hint)hint.textContent='Temporada: hasta 150 puntos. Gran Final: hasta 75 puntos. Total combinado: hasta 225 puntos. Los resultados de diciembre son provisionales hasta cerrar la Gran Final. Los empates requieren resolución oficial.';
}

const chosen=()=>champs.find(c=>c.id===val('editChamp'));
function renderAdmin(){if(!admin)return;const old=val('editChamp');put('editChamp',sorted().map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(''));if(champs.some(c=>c.id===old))$('editChamp').value=old;const c=chosen();if(!c){put('editDetails','Crea un campeonato primero.');for(const id of ['seasonAdmin','officialResultsAdmin','grandFinalAdmin'])if($(id))$(id).hidden=true;return}const tracks=c.tracks||[],es=entries(c),opts=es.map((e,i)=>`<option value="${i}">${esc(e.p.name)} · ${esc(e.t.name)} · ${esc(e.p.licenseId||'sin licencia')}</option>`).join('');const ts=tracks.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');const oldTrack=$('pilotRegister')?.elements.namedItem('track')?.value,oldEntry=$('lapRegister')?.elements.namedItem('entry')?.value;
put('editDetails',`<div id="adminFeedback" role="status" aria-live="polite" class="hint"></div><form id="champEditForm" class="admin-form champ-entry-form" data-champ="${esc(c.id)}"><h3>Editar campeonato</h3><label>Nombre<input name="champName" required maxlength="100" value="${esc(c.name)}"></label><label>Juego<input name="champGame" required maxlength="100" value="${esc(c.game)}"></label><label>Fecha<input name="champDate" type="date" required value="${esc(c.date)}"></label><label>Descripción<textarea name="champDescription" rows="3" maxlength="500">${esc(c.description)}</textarea></label><label>Estado<select name="champStatus">${Object.entries(statusLabel).map(([key,label])=>`<option value="${key}" ${c.status===key?'selected':''}>${label}</option>`).join('')}</select></label><p class="hint">Para cerrar una válida oficial, completa primero los resultados. Para corregir tiempos o puntos de un evento finalizado, selecciona En curso y guarda.</p><button type="submit" class="champ-btn">Guardar cambios</button></form><div class="champ-action-row"><button type="button" class="champ-btn muted" data-action="track">+ Pista</button><button type="button" class="champ-btn muted" data-action="delete">Eliminar campeonato</button></div><form id="pilotRegister" class="admin-form champ-entry-form"><h3>Registrar piloto</h3><label>Pista<select name="track" required>${ts}</select></label><label>Nombre<input name="name" required maxlength="80"></label><label>Licencia deportiva (opcional)<input name="license" placeholder="CR-2027-0001"></label><button class="champ-btn">Agregar piloto</button></form><form id="lapRegister" class="admin-form champ-entry-form"><h3>Registrar vuelta</h3><label>Piloto y pista<select name="entry" required>${opts}</select></label><label>Tiempo<input name="lap" required placeholder="01:42.350"></label><button class="champ-btn">Guardar vuelta</button></form><form id="manage" class="admin-form champ-entry-form"><h3>Gestionar piloto y vueltas</h3><label>Registro<select name="entry" required>${opts}</select></label><label>Vuelta<select name="index"></select></label><label>Nuevo valor (tiempo, nombre o licencia)<input name="value"></label><div class="champ-action-row">${[['correct','Corregir vuelta'],['removeLap','Eliminar vuelta'],['rename','Renombrar piloto'],['link','Vincular licencia'],['removePilot','Eliminar registro']].map(([v,n])=>`<button class="champ-btn muted" name="op" value="${v}">${n}</button>`).join('')}</div></form><form id="trackManage" class="admin-form"><label>Pista<select name="track">${ts}</select></label><label>Nombre nuevo<input name="name"></label><div class="champ-action-row"><button class="champ-btn muted" name="op" value="rename">Renombrar pista</button><button class="champ-btn muted" name="op" value="delete">Eliminar pista</button></div></form>`);
if(tracks.some(t=>t.id===oldTrack))$('pilotRegister').elements.track.value=oldTrack;if(oldEntry!==undefined&&es[Number(oldEntry)])$('lapRegister').elements.entry.value=oldEntry;updateLapOptions();
for(const id of ['seasonAdmin','officialResultsAdmin','grandFinalAdmin']){if($(id))$(id).hidden=false;}if($('adminFeedback'))$('adminFeedback').textContent=$('adminMsg')?.textContent||'';
put('seasonAdminContent',`<form id="roundForm" class="admin-form"><label>Tipo de campeonato<select name="type"><option value="special" ${!c.seasonRound&&!c.grandFinal?'selected':''}>Especial / no puntuable</option><option value="round" ${c.seasonRound?'selected':''}>Válida oficial</option><option value="final" ${c.grandFinal?'selected':''}>Gran Final Cronos</option></select></label><button class="champ-btn">Guardar tipo</button></form><p class="hint">Selecciona una sola válida oficial por mes impar. Los puntos cuentan al finalizar el campeonato.</p>`);
renderFinishSheet(c);
put('grandFinalAdminContent',c.grandFinal?`<form id="finalForm" class="admin-form"><label>Piloto<select name="entry" required>${opts}</select></label><label>Categoría<select name="category"><option>PRO</option><option>ROOKIE</option></select></label><label>Disciplina<select name="stage"><option value="f1">F1 25</option><option value="acc">GT3</option><option value="rally">Rally</option></select></label><label>Posición<input type="number" name="position" min="1" max="999" required></label><button class="champ-btn">Guardar etapa</button></form>${finalResults(c).map(r=>`<p>${esc(r.name)} · ${esc(r.stage)} · ${r.position}º · ${r.points} pts. <button class="champ-btn muted" data-final-remove="${esc(r.key)}" data-stage="${esc(r.stage)}">Quitar</button></p>`).join('')}`:'<p>Marca este campeonato como Gran Final para registrar sus etapas.</p>');
}
// Planilla oficial: guarda todas las posiciones y cierra el evento en una transacción.
function finishCandidates(c){const m=new Map();for(const e of entries(c))if(e.p.licenseId&&!m.has(e.p.licenseId))m.set(e.p.licenseId,e.p);return m}
function renderFinishSheet(c){
 if(c.grandFinal){put('officialResultsContent','<p>Registra las posiciones de las tres disciplinas en Administrar Gran Final.</p>');return}
 const candidates=finishCandidates(c),saved=official(c),locked=closed(c);
 const groups=cats.map(cat=>`<article class="champ-card"><h3>${cat}</h3>${table(['Posición','Piloto','Puntos'],points.map((pts,i)=>{const old=saved.find(r=>r.category===cat&&r.position===i+1);return row([i+1,`<select name="${cat}-${i+1}" aria-label="${cat} posición ${i+1}" ${locked?'disabled':''}><option value="">Sin piloto</option>${[...candidates].sort((a,b)=>a[1].name.localeCompare(b[1].name,'es')).map(([k,p])=>`<option value="${esc(k)}" ${old?.key===k?'selected':''}>${esc(p.name)} · ${esc(k)}</option>`).join('')}${old&&!candidates.has(old.key)?`<option value="${esc(old.key)}" selected>${esc(old.name)} (vinculación pendiente)</option>`:''}</select>`,pts])}))}</article>`).join('');
 put('officialResultsContent',`<p class="hint">${locked?'Campeonato cerrado. Para corregir, cambia su estado a En curso y vuelve a guardar la planilla.':'Selecciona manualmente los resultados reales de la final. Hasta 10 pilotos por categoría; deja vacíos los puestos no ocupados. Vincula primero la licencia de cada piloto.'}</p><form id="finishSheet" class="admin-form" data-champ="${esc(c.id)}"><div class="category-grid">${groups}</div>${locked?'':'<div class="champ-action-row"><button class="champ-btn muted" type="submit" value="draft">Guardar borrador</button><button class="champ-btn" type="submit" value="close">Guardar puntos y finalizar campeonato</button></div>'}</form>${saved.some(r=>r.position>10)?'<p class="hint">Los resultados anteriores fuera del top 10 se conservan con cero puntos.</p>':''}`);
}
function finishRows(c, selections){
 const candidates=finishCandidates(c), used=new Set(),rows=[];
 for(const cat of cats)for(let i=0;i<points.length;i++){
  const key=selections[`${cat}-${i+1}`];if(!key)continue;
  if(used.has(key))throw Error('Un piloto no puede ocupar dos posiciones ni dos categorías.');
  const p=candidates.get(key);if(!p)throw Error('Vincula la licencia del piloto antes de finalizar.');
  used.add(key);rows.push({key,licenseId:key,name:p.name,category:cat,position:i+1,points:points[i]});
 }
 return [...rows,...official(c).filter(r=>r.position>10&&!used.has(r.key)).map(r=>({...r,points:0}))];
}
$('adminLogged').addEventListener('submit',e=>{
 const f=e.target;if(f.id!=='finishSheet')return;e.preventDefault();
 const selections=Object.fromEntries(new FormData(f)),close=e.submitter?.value==='close',id=f.dataset.champ;
 act(async()=>{if(chosen()?.id!==id)throw Error('El campeonato seleccionado cambió.');
 const preview=finishRows(chosen(),selections);if(close&&!preview.some(r=>r.position<=10))throw Error('Registra al menos un resultado antes de finalizar.');
 if(close&&!confirm('¿Guardar las posiciones y finalizar? Los puntos de la válida se incorporarán al ranking anual y al total de diciembre.'))return;
 await write(c=>{guardClosed(c);if(c.grandFinal)throw Error('Usa el registro por disciplinas.');return {officialResults:finishRows(c,selections),...(close?{status:'finalizado'}:{})}});
 });
});
function updateLapOptions(){const f=$('manage');if(!f)return;const e=entries(chosen()||{})[Number(f.elements.entry.value)];f.elements.index.innerHTML=(e?.p.laps||[]).map((v,i)=>`<option value="${i}">${i+1}: ${esc(v)}</option>`).join('')}
async function write(fn){if(!admin||!auth.currentUser)throw Error('Acceso no autorizado');const c=chosen();if(!c)throw Error('Selecciona campeonato');const ref=doc(db,'campeonatos',c.id);await runTransaction(db,async tx=>{const s=await tx.get(ref);if(!s.exists())throw Error('Campeonato inexistente');const fresh={id:c.id,...s.data()};const patch=fn(fresh);tx.update(ref,{...patch,updatedAt:serverTimestamp()})});msg('Datos guardados. Ranking actualizado.')}
function mutable(c,id){const t=(c.tracks||[]).find(t=>t.id===id);if(!t)throw Error('Pista no encontrada');t.pilots=pilots(t);delete t.groups;return t}
function license(v){const l=String(v||'').trim().toUpperCase();if(l&&!/^CR-[A-Z0-9-]{3,37}$/.test(l))throw Error('Usa una licencia CR-… sin cédula ni datos privados.');return l}
function locate(c,e){const t=mutable(c,e.t.id),p=t.pilots.find(p=>p.id===e.p.id);if(!p)throw Error('Piloto no encontrado');return {t,p}}
function guardClosed(c){if(closed(c))throw Error('Reabre el campeonato antes de modificar datos oficiales.')}
async function act(fn){if(busy){msg('Hay una operación en curso.');return;}busy=true;try{await fn()}catch(e){console.error('Operación administrativa:',e);msg('No se guardó: '+(e.code?e.code+' · ':'')+e.message)}finally{busy=false}}
$('loginForm').addEventListener('submit',e=>{e.preventDefault();const d=new FormData(e.target);act(async()=>{await signInWithEmailAndPassword(auth,String(d.get('email')),String(d.get('password')));e.target.reset()})});$('logout').onclick=()=>signOut(auth);
onAuthStateChanged(auth,async u=>{admin=false;try{if(u){const a=await getDoc(doc(db,'admins',u.uid));admin=a.exists()&&a.data().enabled===true}}catch(e){msg(e.message)}$('loginForm').hidden=admin;$('adminLogged').hidden=!admin;msg(u?.email||'','adminEmail');if(u&&!admin)msg('Cuenta sin autorización.');renderAdmin()});
$('newChamp').addEventListener('submit',e=>{e.preventDefault();const d=new FormData(e.target);act(async()=>{if(!admin)throw Error('Acceso no autorizado');await addDoc(collection(db,'campeonatos'),{name:String(d.get('name')).trim(),game:String(d.get('game')).trim(),date:String(d.get('date')),status:String(d.get('status'))==='finalizado'?'en_curso':String(d.get('status')),description:String(d.get('description')).trim(),tracks:[],createdAt:serverTimestamp(),updatedAt:serverTimestamp()});e.target.reset();msg(String(d.get('status'))==='finalizado'?'Campeonato creado En curso. Registra resultados antes de finalizar.':'Campeonato creado.')})});
$('editChamp').onchange=renderAdmin;
// V24: edición de metadatos y estado mediante controles nativos.
$('adminLogged').addEventListener('submit',e=>{
 const f=e.target;if(f.id!=='champEditForm')return;e.preventDefault();
 const d=new FormData(f),id=f.dataset.champ;
 act(async()=>{
  const current=chosen();if(!current||current.id!==id)throw Error('Selecciona nuevamente el campeonato.');
  const name=String(d.get('champName')||'').trim(),game=String(d.get('champGame')||'').trim(),date=String(d.get('champDate')||''),description=String(d.get('champDescription')||'').trim(),status=String(d.get('champStatus')||'');
  if(!name||!game||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Object.hasOwn(statusLabel,status))throw Error('Completa los datos del campeonato.');
  if(status!==current.status&&!confirm('¿Cambiar el estado a '+statusLabel[status]+'? Los puntos anuales cuentan únicamente cuando la válida está finalizada.'))return;
  await write(c=>{
   if(c.status!==current.status)throw Error('El estado cambió desde otra sesión. Revisa nuevamente.');
   if(c.seasonRound&&date.slice(0,7)!==String(c.date||'').slice(0,7))throw Error('Para cambiar el mes o año, desmarca primero la válida oficial.');
   if(c.grandFinal&&date.slice(0,7)!==String(c.date||'').slice(0,7))throw Error('Desmarca primero la Gran Final para cambiar el mes o año.');
   if(status==='finalizado'&&!closed(c)&&c.seasonRound&&!official(c).some(r=>r.position>=1&&r.position<=10))throw Error('Registra primero las posiciones en Resultados oficiales y puntos; usa Guardar borrador o Guardar puntos y finalizar.');
   if(status==='finalizado'&&!closed(c)&&c.grandFinal&&!finalResults(c).length)throw Error('Registra primero los resultados de las disciplinas.');
   return {name,game,date,description,status};
  });
 });
});
$('adminLogged').addEventListener('change',e=>{if(e.target.closest('#manage')&&e.target.name==='entry')updateLapOptions()});
$('adminLogged').addEventListener('submit',e=>{const f=e.target;if(!['pilotRegister','lapRegister','manage','trackManage','roundForm','officialForm','finalForm'].includes(f.id))return;e.preventDefault();const d=new FormData(f),op=e.submitter?.value,entry=entries(chosen()||{})[Number(d.get('entry'))];act(async()=>{
 if(f.id==='roundForm'){const type=d.get('type'),c=chosen();if(type==='round'&&(![1,3,5,7,9,11].includes(month(c))||champs.some(x=>x.id!==c.id&&x.seasonRound&&year(x)===year(c)&&month(x)===month(c))))throw Error('Debe existir una sola válida por mes impar.');if(type==='final'&&(month(c)!==12||champs.some(x=>x.id!==c.id&&x.grandFinal&&year(x)===year(c))))throw Error('Una Gran Final por temporada, en diciembre.');await write(c=>{guardClosed(c);return {seasonRound:type==='round',grandFinal:type==='final'}});return}
 if(f.id==='pilotRegister'){const name=String(d.get('name')).trim(),l=license(d.get('license')),tid=String(d.get('track'));if(!name)throw Error('Nombre requerido');if(l&&profiles().some(p=>p.key===l&&p.name.toLowerCase()!==name.toLowerCase())&&!confirm('La licencia ya existe con otro nombre. ¿Es el mismo piloto?'))return;await write(c=>{guardClosed(c);const t=mutable(c,tid);if(t.pilots.some(p=>l?p.licenseId===l:p.name.toLowerCase()===name.toLowerCase()))throw Error('Registro duplicado');t.pilots.push({id:uid(),name,laps:[],...(l?{licenseId:l}:{})});return {tracks:c.tracks}});return}
 if(f.id==='trackManage'){if(op==='delete'&&!confirm('¿Eliminar esta pista y todos sus tiempos?'))return;await write(c=>{guardClosed(c);const id=String(d.get('track'));if(op==='delete'){if(official(c).length||finalResults(c).length)throw Error('Quita los resultados oficiales antes de eliminar pistas.');return {tracks:c.tracks.filter(t=>t.id!==id)}}const t=mutable(c,id),n=String(d.get('name')).trim();if(!n)throw Error('Nombre requerido');t.name=n;return {tracks:c.tracks}});return}
 if(!entry)throw Error('Selecciona un piloto');
 if(f.id==='lapRegister'){const lap=String(d.get('lap')).trim();if(!valid(ms(lap)))throw Error('Tiempo inválido. Formato MM:SS.mmm');await write(c=>{guardClosed(c);locate(c,entry).p.laps.push(lap);return {tracks:c.tracks}});return}
 if(f.id==='manage'){const v=String(d.get('value')).trim(),i=Number(d.get('index'));if(['removeLap','removePilot'].includes(op)&&!confirm('¿Confirmar eliminación?'))return;if(op==='link'){const l=license(v);if(!l)throw Error('Licencia requerida');const existing=profiles().find(p=>p.key===l);if(existing&&existing.name.toLowerCase()!==entry.p.name.toLowerCase()&&!confirm('¿Vincular al mismo piloto de licencia '+l+'?'))return}await write(c=>{guardClosed(c);const {t,p}=locate(c,entry),key=p.licenseId||entry.key;if(op==='correct'){if(!p.laps[i]||!valid(ms(v)))throw Error('Vuelta o tiempo inválido');p.laps[i]=v}else if(op==='removeLap'){if(!p.laps[i])throw Error('Vuelta inexistente');p.laps.splice(i,1)}else if(op==='rename'){if(!v)throw Error('Nombre requerido');p.name=v;return {tracks:c.tracks,officialResults:official(c).map(r=>r.key===key?{...r,name:v}:r),finalResults:finalResults(c).map(r=>r.key===key?{...r,name:v}:r)}}else if(op==='link'){const l=license(v);if(t.pilots.some(x=>x.id!==p.id&&x.licenseId===l))throw Error('Licencia duplicada en pista');if(l!==key&&(official(c).some(r=>r.key===key)||finalResults(c).some(r=>r.key===key)))throw Error('Quita sus resultados antes de cambiar la licencia.');p.licenseId=l}else if(op==='removePilot'){if(official(c).some(r=>r.key===key)||finalResults(c).some(r=>r.key===key))throw Error('Quita los resultados del piloto primero');t.pilots=t.pilots.filter(x=>x.id!==p.id)}return {tracks:c.tracks}});return}
 const category=String(d.get('category')),position=Number(d.get('position')),stage=String(d.get('stage'));if(!cats.includes(category)||!Number.isInteger(position)||position<1||position>999)throw Error('Resultado inválido');await write(c=>{guardClosed(c);const {p}=locate(c,entry);if(!p.licenseId)throw Error('Vincula una licencia primero');const key=p.licenseId,r={key,licenseId:key,name:p.name,category,position,points:points[position-1]||0};if(f.id==='officialForm'){const rows=official(c).filter(r=>r.key!==key);if(rows.some(r=>r.category===category&&r.position===position))throw Error('Posición ocupada');return {officialResults:[...rows,r]}}if(!c.grandFinal||!['f1','acc','rally'].includes(stage))throw Error('Etapa inválida');const rows=finalResults(c).filter(r=>!(r.key===key&&r.stage===stage));if(rows.some(r=>r.key===key&&r.category!==category))throw Error('Usa la misma categoría en las tres etapas');if(rows.some(r=>r.stage===stage&&r.category===category&&r.position===position))throw Error('Posición ocupada');return {finalResults:[...rows,{...r,stage}]}})
})});
$('adminLogged').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const action=b.dataset.action;if(!action&&!b.dataset.remove&&!b.dataset.finalRemove)return;act(async()=>{const c=chosen();if(!c)return;if(b.dataset.remove||b.dataset.finalRemove){if(!confirm('¿Quitar resultado?'))return;await write(c=>{guardClosed(c);return b.dataset.remove?{officialResults:official(c).filter(r=>r.key!==b.dataset.remove)}:{finalResults:finalResults(c).filter(r=>!(r.key===b.dataset.finalRemove&&r.stage===b.dataset.stage))}});return}if(action==='delete'){if(!admin||!auth.currentUser)throw Error('Acceso no autorizado');if(!confirm('¿Eliminar permanentemente '+c.name+'? Se borrarán sus tiempos, posiciones y puntos. El ranking anual y la Gran Final se recalcularán.'))return;if(closed(c)||official(c).length||finalResults(c).length){if(prompt('Este campeonato tiene resultados o está finalizado. Escribe ELIMINAR para confirmar:')!=='ELIMINAR')return;}await runTransaction(db,async tx=>{const ref=doc(db,'campeonatos',c.id),snap=await tx.get(ref);if(!snap.exists())throw Error('El campeonato ya no existe');const fresh=snap.data();if(fresh.status!==c.status||JSON.stringify(official(fresh))!==JSON.stringify(official(c))||JSON.stringify(finalResults(fresh))!==JSON.stringify(finalResults(c))||JSON.stringify(fresh.tracks||[])!==JSON.stringify(c.tracks||[]))throw Error('Los datos cambiaron. Revisa y confirma nuevamente.');tx.delete(ref)});msg('Campeonato eliminado. Ranking actualizado.');return}if(action==='track'){const n=prompt('Nombre de la pista')?.trim();if(n)await write(c=>{guardClosed(c);return {tracks:[...(c.tracks||[]),{id:uid(),name:n,pilots:[]}]}});return}if(action==='status'){const s=prompt('Estado: proximo, en_curso, finalizado',c.status);if(!s)return;if(!Object.hasOwn(statusLabel,s))throw Error('Estado inválido');if(s==='finalizado'&&c.seasonRound&&!closed(c)){ showAdminOptionV25('results');$('officialResultsAdmin').scrollIntoView({block:'start'});msg('Completa la planilla y pulsa Guardar puntos y finalizar campeonato.');return;}if(!confirm('¿Confirmar cambio de estado? Los puntos solo cuentan al finalizar.'))return;await write(c=>({status:s}));return}if(action==='edit'){const name=prompt('Nombre',c.name),game=prompt('Juego',c.game),date=prompt('Fecha AAAA-MM-DD',c.date),description=prompt('Descripción',c.description||'');if([name,game,date,description].some(x=>x===null))return;if(!name.trim()||!game.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Datos inválidos');if(c.seasonRound&&date.slice(0,7)!==c.date.slice(0,7))throw Error('Quita primero la marca de válida oficial.');await write(c=>{guardClosed(c);return {name:name.trim(),game:game.trim(),date,description}})}})});
function render(){const old=season(),ys=[...new Set(['2027','2026',...champs.map(year).filter(y=>/^\d{4}$/.test(y))])].sort().reverse();put('seasonSelect',ys.map(y=>`<option>${y}</option>`).join(''));$('seasonSelect').value=ys.includes(old)?old:'2027';try{renderCalendar();renderAnnual();renderResults();renderProfiles();renderFinal()}catch(error){console.error('Vista pública:',error);msg('Error al mostrar una sección: '+error.message,'crStatus')}finally{try{renderAdmin()}catch(error){console.error('Administración:',error);msg('No se pudo cargar la administración: '+error.message)}}}
$('seasonSelect').onchange=()=>{renderCalendar();renderAnnual();renderResults();renderProfiles();renderFinal()};$('rankingSearch').oninput=renderAnnual;$('rankingCategory').onchange=renderAnnual;$('pilotSearch').oninput=renderProfiles;$('championshipFilter').onchange=renderResults;$('gameFilter').onchange=renderResults;
document.addEventListener('click',e=>{if(e.target.closest('[data-champ-live]'))return;const opener=e.target.closest('[data-champ-open]');if(opener){openChampId=opener.dataset.champOpen;refreshChampDialog();if(!champDialog.open)champDialog.showModal();return;}const p=e.target.closest('[data-profile]');if(p){if(champDialog.open)champDialog.close();activeProfile=p.dataset.profile;renderProfiles();$('pilotProfile').scrollIntoView({block:'start'})}const b=e.target.closest('[data-page]');if(b&&!b.disabled){pages.set(b.dataset.key,Math.max(0,(pages.get(b.dataset.key)||0)+Number(b.dataset.page)));renderResults()}});
$('liveRanking').onclick=()=>{const u=new URL(location.href);u.searchParams.set('live','1');u.searchParams.set('season',season());u.hash='ranking-anual';window.open(u.href,'_blank','noopener')};const params=new URLSearchParams(location.search);if(params.get('app')==='1')document.body.classList.add('app-mode');if(params.get('live')==='1')document.body.classList.add('live-mode');if(params.get('season')&&[...$('seasonSelect').options].some(o=>o.value===params.get('season')))$('seasonSelect').value=params.get('season');

// V23: pantalla independiente de cada campeonato, con enlace permanente por ID.
const liveChampId=params.get('champ')||'';
const isChampLive=params.get('live')==='1'&&!!liveChampId;
function champLiveUrl(c){
 const u=new URL(location.href);u.search='';u.hash='';
 u.searchParams.set('live','1');u.searchParams.set('champ',c.id);
 if(year(c))u.searchParams.set('season',year(c));return u.href;
}
function champLiveLink(c){return `<a class="champ-btn blue" data-champ-live href="${esc(champLiveUrl(c))}" target="_blank" rel="noopener">Ranking en vivo ↗</a>`;}
const baseSummaryV23=summaryCard;
summaryCard=function(c){return baseSummaryV23(c).replace(/<\/article>$/,`<div class="cr-live-actions">${champLiveLink(c)}</div></article>`)};
const baseDialogV23=refreshChampDialog;
refreshChampDialog=function(){baseDialogV23();const c=champs.find(x=>x.id===openChampId);if(c)$('champDialogContent').insertAdjacentHTML('afterbegin',`<div class="cr-live-actions">${champLiveLink(c)}</div>`)};
// La tarjeta conserva su modal; el enlace abre otra pestaña sin activar el modal.

const liveChampStyle=document.createElement('style');
liveChampStyle.textContent=`.cr-live-actions{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}.cr-live-actions .champ-btn{text-decoration:none}.cr-campeonatos.champ-live-mode> :not(#champLiveScreen):not(script):not(style){display:none!important}.cr-campeonatos.champ-live-mode{margin:0;background:#07090d;color:#f7f8fb;min-height:100vh}#champLiveScreen{width:96%;max-width:1800px;margin:auto;padding:24px 0 40px;color:#f7f8fb}#champLiveScreen .live-champ-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;flex-wrap:wrap;margin-bottom:22px}#champLiveScreen h1{font-size:clamp(28px,4vw,58px);line-height:1.08;margin:8px 0}#champLiveScreen .champ-card{margin-bottom:16px}#champLiveScreen .champ-table{font-size:clamp(13px,1.2vw,21px);min-width:400px}#champLiveScreen .champ-table th{font-size:clamp(11px,1vw,16px)}#champLiveScreen .champ-table td{padding:13px 9px}#champLiveScreen .champ-table td:first-child{text-align:center}#champLiveScreen .category-grid{align-items:start}#champLiveScreen .live-meta{color:#a8b7ca;margin:6px 0;overflow-wrap:anywhere}#champLiveScreen .live-brand{max-width:150px;max-height:60px;object-fit:contain}#champLiveScreen .live-updated{font-size:12px;color:#a8b7ca}#champLiveScreen .live-track-title{margin:20px 0 10px}#champLiveScreen .live-track-title h2{margin:0}#champLiveScreen .live-gap{white-space:nowrap}@media(max-width:750px){#champLiveScreen .category-grid{grid-template-columns:1fr}#champLiveScreen .champ-table{font-size:13px}#champLiveScreen .champ-card{padding:12px}}`;
document.head.append(liveChampStyle);
let liveScreen=null;
if(isChampLive){
 document.body.classList.add('champ-live-mode');document.body.classList.remove('live-mode');
 liveScreen=document.createElement('main');liveScreen.id='champLiveScreen';
 liveScreen.innerHTML='<p role="status">Conectando con el campeonato…</p>';document.body.append(liveScreen);
}
function renderChampLive(error=''){
 if(!liveScreen)return;
 const c=champs.find(x=>x.id===liveChampId);
 const back=new URL(location.href);back.search='';back.hash='proximos';if(c&&year(c))back.searchParams.set('season',year(c));
 const backLink=`<a class="champ-btn muted" href="${esc(back.href)}">Volver a campeonatos</a>`;
 if(error||!c){liveScreen.innerHTML=`<div class="champ-card"><h2>${error?'No se pudo conectar':'Campeonato no disponible'}</h2><p>${esc(error||'El campeonato no existe o fue eliminado.')}</p>${backLink}</div>`;return;}
 document.title=`${c.name} | Ranking en vivo · Cronos Racing`;
 const count=new Set(entries(c).map(e=>e.key)).size;
 const head=`<header class="live-champ-head"><div><span class="champ-kicker">CRONOS RACING · RANKING EN VIVO</span><h1>${esc(c.name)}</h1><span class="champ-pill ${closed(c)?'red':'green'}">${esc(statusLabel[c.status]||'')}</span><span class="champ-pill">${esc(c.game||'Juego por definir')}</span><p class="live-meta">${esc(c.date||'Fecha por definir')} · ${count} pilotos registrados</p><p class="live-meta">${esc(c.description||'')}</p><p class="live-updated">Actualización automática de Firebase · ${esc(new Date().toLocaleTimeString('es-EC'))}</p></div><div><img class="live-brand" src="assets/images/logo-oficial.png" alt="Cronos Racing"><div class="cr-live-actions">${backLink}</div></div></header>`;
 const blocks=(c.tracks||[]).map(t=>{
  const ps=ranked(t),leader=ps[0],mid=ps.length?(best(ps[0])+best(ps.at(-1)))/2:Infinity;
  const pro=ps.slice(0,10),rookie=ps.slice(10).filter(p=>best(p)>=mid).slice(0,10);
  const rows=(arr,ref)=>arr.map((p,i)=>row([i+1,esc(p.name),`<span class="champ-best">${fmt(best(p))}</span>`,p===ref?'LÍDER':`+${((best(p)-best(ref))/1000).toFixed(3)} s`,p.laps.length]));
  const headers=['Pos.','Piloto','Mejor tiempo','Dif. líder','Intentos'];
  const rankCard=(title,arr,cls='')=>`<article class="champ-card ${cls}"><h3>${esc(title)}</h3>${table(headers,rows(arr,arr[0]))}</article>`;
  const all=`<article class="champ-card"><h3>Clasificación general · ${ps.length} pilotos con tiempo</h3>${table(headers,rows(ps,leader))}</article>`;
  return `<section><div class="live-track-title"><span class="champ-kicker">PISTA / TRAMO</span><h2>${esc(t.name)}</h2></div>${all}<div class="category-grid">${rankCard('Categoría PRO',pro,'pro-ranking')}${rankCard('Categoría ROOKIE',rookie,'rookie-ranking')}</div><p class="hint">Categorías clasificatorias ${closed(c)?'históricas':'provisionales'} · Umbral ROOKIE: ${fmt(Math.round(mid))} · Diferencia respecto al líder de cada tabla.</p></section>`;
 }).join('');
 const rs=official(c);const officialBlock=rs.length?`<article class="champ-card"><h3>Resultados ${closed(c)?'oficiales':'provisionales'} y puntos</h3><div class="category-grid">${cats.map(cat=>`<div><h4>${cat}</h4>${table(['Pos.','Piloto','Puntos'],rs.filter(r=>r.category===cat).sort((a,b)=>a.position-b.position).map(r=>row([r.position,esc(r.name),r.points])))}</div>`).join('')}</div></article>`:'';
 const fs=finalResults(c);const finalBlock=fs.length?`<article class="champ-card"><h3>Resultados ${closed(c)?'oficiales':'provisionales'} por disciplina</h3>${table(['Disciplina','Categoría','Pos.','Piloto','Puntos'],[...fs].sort((a,b)=>String(a.stage).localeCompare(String(b.stage))||String(a.category).localeCompare(String(b.category))||a.position-b.position).map(r=>row([esc(({f1:'F1 25',acc:'ACC',rally:'Rally'})[r.stage]||r.stage),esc(r.category),r.position,esc(r.name),r.points])))}</article>`:'';
 liveScreen.innerHTML=head+officialBlock+finalBlock+(blocks||'<div class="champ-empty">Aún no hay pistas ni tiempos publicados. La pantalla se actualizará automáticamente al registrarlos.</div>');
}
const baseRenderV23=render;
render=function(){if(isChampLive){renderChampLive();return;}baseRenderV23();};

// V25: menú único de gestión. Conserva los formularios y eventos de V24.
const adminMenuItemsV25=[
 ['edit','Editar campeonato y estado'],
 ['pilot','Registrar piloto'],
 ['lap','Registrar vuelta'],
 ['manage','Gestionar piloto y vueltas'],
 ['track','Pistas (agregar, renombrar y eliminar)'],
 ['season','Gestionar temporada'],
 ['results','Resultados oficiales y puntos'],
 ['final','Administrar Gran Final'],
 ['delete','Eliminar campeonato']
];
let adminOptionV25='';
const adminStyleV25=document.createElement('style');
adminStyleV25.textContent=`#crAdminMenu{margin:12px 0;padding:16px;border:1px solid #405068;border-radius:12px;background:#090f19;min-width:0}#crAdminMenu select{width:100%}#crAdminMenu label{display:grid;gap:8px}#crAdminMenu p{margin:8px 0 0}#adminLogged [data-cr-admin-panel][hidden]{display:none!important}#adminLogged [data-cr-admin-panel]{min-width:0}#adminLogged .admin-tools{align-items:start}#adminLogged #editDetails .champ-entry-form{margin-top:12px}#adminLogged #crAdminMenu .hint{font-weight:normal}#adminLogged #crAdminModules{min-width:0}#adminLogged #crAdminModules .category-grid{grid-template-columns:minmax(0,1fr)}#adminLogged #crAdminModules .champ-table{min-width:420px}#adminLogged #crAdminModules .champ-table select{width:100%;min-width:150px}`;
document.head.append(adminStyleV25);
function showAdminOptionV25(value){
 adminOptionV25=adminMenuItemsV25.some(([k])=>k===value)?value:'';
 const menu=$('crAdminOption');if(menu)menu.value=adminOptionV25;
 $('adminLogged').querySelectorAll('[data-cr-admin-panel]').forEach(el=>{el.hidden=el.dataset.crAdminPanel!==adminOptionV25;});
 if($('crAdminMenuHint'))$('crAdminMenuHint').hidden=!!adminOptionV25;
}
function arrangeAdminV25(){
 const details=$('editDetails'), c=chosen();if(!details)return;
 const host=details.parentElement;
 let menu=$('crAdminMenu'), modules=$('crAdminModules');
 if(!menu){
  menu=document.createElement('div');menu.id='crAdminMenu';
  menu.innerHTML=`<label for="crAdminOption">Opciones de gestión<select id="crAdminOption"><option value="">Selecciona una opción…</option>${adminMenuItemsV25.map(([k,label])=>`<option value="${k}">${esc(label)}</option>`).join('')}</select></label><p class="hint" id="crAdminMenuHint">Selecciona una opción para abrir su formulario.</p>`;
  host.insertBefore(menu,details);
  $('crAdminOption').addEventListener('change',e=>showAdminOptionV25(e.target.value));
 }
 if(!modules){modules=document.createElement('div');modules.id='crAdminModules';details.after(modules);}
 const mapping=[['seasonAdmin','season'],['officialResultsAdmin','results'],['grandFinalAdmin','final']];
 for(const [id,key] of mapping){const el=$(id);if(el){el.dataset.crAdminPanel=key;if(el.parentElement!==modules)modules.append(el);}}
 menu.hidden=!c;
 if(!c){showAdminOptionV25('');return;}
 for(const [id,key] of [['champEditForm','edit'],['pilotRegister','pilot'],['lapRegister','lap'],['manage','manage'],['trackManage','track']]){const el=$(id);if(el)el.dataset.crAdminPanel=key;}
 // Separa los dos botones existentes sin cambiar sus acciones delegadas.
 const add=details.querySelector('button[data-action="track"]'), del=details.querySelector('button[data-action="delete"]');
 const actions=add?.parentElement;
 if(add&&$('trackManage')){const row=document.createElement('div');row.className='champ-action-row';row.dataset.crAdminPanel='track';row.append(add);$('trackManage').before(row);}
 if(del){const row=document.createElement('div');row.className='champ-action-row';row.dataset.crAdminPanel='delete';row.append(del);details.append(row);}
 if(actions&&!actions.children.length)actions.remove();
 showAdminOptionV25(adminOptionV25);
}
const renderAdminV24=renderAdmin;
renderAdmin=function(){renderAdminV24();if(admin)arrangeAdminV25();};
$('editChamp').onchange=()=>{adminOptionV25='';renderAdmin();};

onSnapshot(collection(db,'campeonatos'),s=>{champs=s.docs.map(d=>({...d.data(),id:d.id}));msg('Campeonatos actualizados','crStatus');render()},e=>{msg('Error de conexión: '+e.message,'crStatus');if(isChampLive)renderChampLive(e.message)});

/*
 * CRONOS RACING V26
 * Agregar AL FINAL de campeonatos.js
 *
 * - Calendario automático
 * - Válidas internas por campeonato
 * - Puntos acumulados
 * - Recuperaciones con penalización
 * - Fotografía de pilotos
 * - Compatibilidad con V25
 */

const cr26StorageSDK = () =>
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js');

const cr26FirestoreSDK = () =>
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');

const cr26Rounds = c =>
  Array.isArray(c?.validas) ? c.validas : [];

const cr26Photos = new Map();

let cr26Selected = '';

const cr26Today = () =>
  new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Guayaquil'
  });

const cr26UTC = s =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(s))
    ? Date.parse(s + 'T00:00:00Z')
    : NaN;

const cr26Late = (date, closeDate) =>
  Math.max(
    0,
    Math.floor(
      (cr26UTC(date) - cr26UTC(closeDate)) / 86400000
    )
  );

const cr26SafePhoto = u =>
  /^https:\/\/[^\s"'<>]+$/i.test(String(u || ''))
    ? u
    : '';

const cr26ResultMonth = v =>
  Number(String(v.date || '').slice(5, 7));

const cr26AsNumber = (v, fallback = 0) =>
  Number.isFinite(Number(v)) ? Number(v) : fallback;

/* ===================================================
   CÁLCULO DE RESULTADOS Y PENALIZACIONES
   =================================================== */

function cr26Scores(v) {
  const penalty = v.penalty || {};

  const mode =
    penalty.mode === 'position'
      ? 'position'
      : 'seconds';

  const seconds = Math.max(
    0,
    cr26AsNumber(penalty.secondsPerDay, 0)
  );

  const positions = Math.max(
    0,
    Math.floor(
      cr26AsNumber(penalty.positionsPerDay, 0)
    )
  );

  const byPilot = new Map();

  for (const lap of v.laps || []) {
    if (
      lap.valid === false ||
      !valid(ms(lap.time)) ||
      !lap.licenseId
    ) {
      continue;
    }

    const days = Math.max(
      0,
      Math.floor(cr26AsNumber(lap.daysLate, 0))
    );

    const raw = ms(lap.time);

    const adjusted =
      raw +
      (
        mode === 'seconds'
          ? Math.round(days * seconds * 1000)
          : 0
      );

    const item = {
      key: lap.licenseId,
      name: lap.name || lap.licenseId,
      category: cats.includes(lap.category)
        ? lap.category
        : 'PRO',
      raw,
      adjusted,
      days,
      places:
        mode === 'position'
          ? days * positions
          : 0
    };

    const previous = byPilot.get(item.key);

    if (
      !previous ||
      adjusted < previous.adjusted ||
      (
        adjusted === previous.adjusted &&
        days < previous.days
      )
    ) {
      byPilot.set(item.key, item);
    }
  }

  const result = [];

  for (const category of cats) {
    const list = [...byPilot.values()]
      .filter(p => p.category === category)
      .sort(
        (a, b) =>
          a.adjusted - b.adjusted ||
          a.name.localeCompare(b.name, 'es')
      );

    if (mode === 'position') {
      const penalized = list.filter(
        x => x.places > 0
      );

      for (const p of penalized) {
        const index = list.indexOf(p);

        if (index < 0) continue;

        list.splice(index, 1);

        list.splice(
          Math.min(index + p.places, list.length),
          0,
          p
        );
      }
    }

    list.forEach((p, i) => {
      result.push({
        ...p,
        position: i + 1,
        points: points[i] || 0
      });
    });
  }

  return result;
}

/* ===================================================
   PERFILES DE PILOTOS
   =================================================== */

const cr26ProfilesV25 = profiles;

profiles = function () {
  const ps = cr26ProfilesV25();

  const map = new Map(
    ps.map(p => [p.key, p])
  );

  for (const c of champs) {
    for (const v of cr26Rounds(c)) {
      const fake = {
        id: c.id + ':valida:' + v.id,
        name: v.name,
        game: v.game || c.game,
        date: v.date,
        status: v.status,
        seasonRound: true
      };

      for (const lap of v.laps || []) {
        if (!lap.licenseId) continue;

        let p = map.get(lap.licenseId);

        if (!p) {
          p = {
            key: lap.licenseId,
            name: lap.name || lap.licenseId,
            license: lap.licenseId,
            entries: [],
            results: []
          };

          map.set(p.key, p);
        }

        if (
          !p.entries.some(
            e =>
              e.c.id === fake.id &&
              e.p.id === lap.licenseId
          )
        ) {
          const laps = (v.laps || [])
            .filter(
              x => x.licenseId === lap.licenseId
            )
            .map(x => x.time);

          p.entries.push({
            c: fake,
            t: {
              id: v.id,
              name: v.track || v.name
            },
            p: {
              id: lap.licenseId,
              name: p.name,
              licenseId: lap.licenseId,
              laps
            },
            key: p.key
          });
        }
      }

      if (v.status === 'finalizado') {
        for (const r of cr26Scores(v)) {
          let p = map.get(r.key);

          if (!p) {
            p = {
              key: r.key,
              name: r.name,
              license: r.key,
              entries: [],
              results: []
            };

            map.set(r.key, p);
          }

          p.results.push({
            key: r.key,
            licenseId: r.key,
            name: r.name,
            category: r.category,
            position: r.position,
            points: r.points,
            c: fake
          });
        }
      }
    }
  }

  return [...map.values()];
};

/* ===================================================
   RANKING ANUAL Y ACUMULACIÓN DE PUNTOS
   =================================================== */

const cr26AnnualV25 = annual;

annual = function () {
  const previous = cr26AnnualV25();

  const map = new Map(
    previous.map(p => [
      p.key,
      {
        ...p,
        rs: [...(p.rs || [])],
        es: [...(p.es || [])]
      }
    ])
  );

  const directory = new Map(
    profiles().map(p => [p.key, p])
  );

  for (const c of champs) {
    for (const v of cr26Rounds(c)) {
      if (
        String(v.date || '').slice(0, 4) !==
          season() ||
        v.status !== 'finalizado'
      ) {
        continue;
      }

      const fake = {
        id: c.id + ':valida:' + v.id,
        name: v.name,
        date: v.date,
        status: 'finalizado',
        game: v.game || c.game,
        seasonRound: true
      };

      for (const r of cr26Scores(v)) {
        let p = map.get(r.key);

        if (!p) {
          const source = directory.get(r.key);

          p = {
            key: r.key,
            name: source?.name || r.name,
            license: source?.license || r.key,
            entries: source?.entries || [],
            results: source?.results || [],
            rs: [],
            es: [],
            avg: Infinity,
            total: 0,
            wins: 0,
            podiums: 0,
            participations: 0,
            category: r.category
          };

          map.set(r.key, p);
        }

        p.rs.push({
          key: r.key,
          name: r.name,
          category: r.category,
          position: r.position,
          points: r.points,
          c: fake
        });

        p.total += r.points;

        if (r.position === 1) {
          p.wins += 1;
        }

        if (r.position <= 3) {
          p.podiums += 1;
        }

        p.category = Number.isFinite(p.avg)
          ? p.category
          : r.category;

        const ids = new Set([
          ...p.es.map(e => e.c.id),
          ...p.rs.map(x => x.c.id)
        ]);

        p.participations = ids.size;
      }
    }
  }

  return [...map.values()].sort(
    (a, b) =>
      b.total - a.total ||
      a.avg - b.avg ||
      a.name.localeCompare(b.name, 'es')
  );
};

/* ===================================================
   CALENDARIO ANUAL AUTOMÁTICO
   =================================================== */

renderCalendar = function () {
  const cs = sorted().filter(
    c => year(c) === season()
  );

  const events = cs.flatMap(c => [
    {
      name: c.name,
      date: c.date,
      game: c.game,
      status: c.status,
      parent: ''
    },
    ...cr26Rounds(c)
      .filter(
        v =>
          String(v.date || '').slice(0, 4) ===
          season()
      )
      .map(v => ({
        name: v.name,
        date: v.date,
        game: v.game || c.game,
        status: v.status,
        parent: c.name
      }))
  ]);

  put(
    'annualCalendar',
    months.map((m, i) => {
      const list = events
        .filter(
          e => cr26ResultMonth(e) === i + 1
        )
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date)
        );

      return `
        <article class="calendar-month ${
          i === 11
            ? 'grand-final'
            : i % 2 === 0
              ? 'official'
              : 'special'
        }">
          <span class="month-name">
            ${m}
          </span>

          ${
            list.length
              ? list.map(e => `
                <h3>${esc(e.name)}</h3>

                <p>
                  ${esc(e.date)}
                  ·
                  ${esc(e.game || '')}
                </p>

                ${
                  e.parent
                    ? `<p class="hint">
                         Válida de ${esc(e.parent)}
                       </p>`
                    : ''
                }

                <p>
                  ${
                    esc(
                      statusLabel[e.status] ||
                      e.status ||
                      'Próximo'
                    )
                  }
                </p>
              `).join('')
              : '<p>Sin eventos registrados.</p>'
          }
        </article>
      `;
    }).join('')
  );

  const n = cs.reduce(
    (sum, c) =>
      sum +
      Number(!!c.seasonRound) +
      cr26Rounds(c).length,
    0
  );

  const completed = cs.reduce(
    (sum, c) =>
      sum +
      Number(
        !!c.seasonRound && closed(c)
      ) +
      cr26Rounds(c).filter(
        v => v.status === 'finalizado'
      ).length,
    0
  );

  msg(n, 'statRounds');
  msg(completed, 'statCompleted');

  const es = cs.flatMap(entries);

  const extra = cs
    .flatMap(c => cr26Rounds(c))
    .flatMap(v => v.laps || []);

  msg(
    new Set([
      ...es.map(x => x.key),
      ...extra.map(l => l.licenseId)
    ].filter(Boolean)).size,
    'statPilots'
  );

  msg(
    es.reduce(
      (n, e) => n + e.p.laps.length,
      0
    ) + extra.length,
    'statLaps'
  );
};

/* ===================================================
   MOSTRAR VÁLIDAS EN CAMPEONATOS
   =================================================== */

const cr26CardV25 = card;

card = function (c, detail) {
  let html = cr26CardV25(c, detail);

  if (
    !detail ||
    !cr26Rounds(c).length
  ) {
    return html;
  }

  const content = cr26Rounds(c)
    .slice()
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date)
    )
    .map(v => {
      const scored = cr26Scores(v);

      const penalty = v.penalty || {};

      const tables = cats.map(
        cat => `
          <h4>${esc(cat)}</h4>

          ${
            table(
              [
                'Pos.',
                'Piloto',
                'Vuelta',
                'Penalización',
                'Tiempo ajustado',
                'Puntos'
              ],
              scored
                .filter(
                  x => x.category === cat
                )
                .map(r => row([
                  r.position,
                  esc(r.name),
                  fmt(r.raw),

                  penalty.mode === 'position'
                    ? (
                      r.places
                        ? '+' + r.places +
                          ' posiciones'
                        : '—'
                    )
                    : (
                      r.days
                        ? '+' +
                          (
                            (r.adjusted - r.raw) /
                            1000
                          ).toFixed(3) +
                          ' s'
                        : '—'
                    ),

                  fmt(r.adjusted),
                  r.points
                ]))
            )
          }
        `
      ).join('');

      return `
        <details class="champ-track" open>
          <summary>
            🏁 ${esc(v.name)}
            · ${esc(v.date)}
            · ${
              esc(
                statusLabel[v.status] ||
                v.status
              )
            }
          </summary>

          <p>
            ${esc(v.game || c.game)}
            ·
            ${
              esc(
                v.track ||
                'Pista por definir'
              )
            }
          </p>

          ${tables}
        </details>
      `;
    })
    .join('');

  return html.replace(
    /<\/article>$/,
    content + '</article>'
  );
};

/* ===================================================
   FOTOGRAFÍAS Y PERFIL DEL PILOTO
   =================================================== */

const cr26ProfilesViewV25 = renderProfiles;

renderProfiles = function () {
  cr26ProfilesViewV25();

  const img = $('profilePhoto');

  const initials = $('profileInitials');

  const src = cr26SafePhoto(
    cr26Photos.get(activeProfile)
  );

  if (img) {
    img.hidden = !src;

    if (src) {
      img.src = src;
    } else {
      img.removeAttribute('src');
    }
  }

  if (initials) {
    initials.hidden = !!src;
  }

  document
    .querySelectorAll(
      '#pilotDirectory .pilot-card'
    )
    .forEach(button => {
      const url = cr26SafePhoto(
        cr26Photos.get(
          button.dataset.profile
        )
      );

      if (!url) return;

      const avatar =
        button.querySelector(
          '.pilot-avatar'
        );

      if (!avatar) return;

      avatar.textContent = '';

      const image =
        document.createElement('img');

      image.src = url;

      image.alt =
        'Fotografía del piloto';

      image.loading = 'lazy';

      image.style.cssText = `
        width:100%;
        height:100%;
        object-fit:cover;
        border-radius:50%;
      `;

      avatar.append(image);
    });
};

/* ===================================================
   AMPLIAR MENÚ DE ADMINISTRACIÓN
   =================================================== */

adminMenuItemsV25.splice(
  6,
  0,
  [
    'validas',
    'Válidas del campeonato'
  ],
  [
    'recuperaciones',
    'Tiempos y recuperaciones'
  ],
  [
    'fotografias',
    'Fotografías de pilotos'
  ]
);

const cr26ArrangeV25 = arrangeAdminV25;

arrangeAdminV25 = function () {
  cr26ArrangeV25();

  if (admin) {
    cr26DrawAdmin();
  }
};

/* ===================================================
   FORMULARIOS ADMINISTRATIVOS
   =================================================== */

function cr26DrawAdmin() {
  const c = chosen();

  const host = $('crAdminModules');

  if (!c || !host) return;

  let holder = $('cr26Modules');

  if (!holder) {
    holder =
      document.createElement('div');

    holder.id = 'cr26Modules';

    host.append(holder);
  }

  const rounds = cr26Rounds(c);

  const current =
    cr26Selected === '__new__'
      ? null
      : (
        rounds.find(
          v => v.id === cr26Selected
        ) ||
        rounds[0] ||
        null
      );

  const selected = current?.id || '';

  const options = rounds.map(
    v => `
      <option
        value="${esc(v.id)}"
        ${
          v.id === selected
            ? 'selected'
            : ''
        }
      >
        ${esc(v.name)}
        (${esc(v.date)})
      </option>
    `
  ).join('');

  const names = [...profiles()]
    .sort(
      (a, b) =>
        a.name.localeCompare(
          b.name,
          'es'
        )
    );

  const pilots = names.map(
    p => `
      <option value="${esc(p.key)}">
        ${esc(p.name)}
        ·
        ${
          esc(
            p.license || p.key
          )
        }
      </option>
    `
  ).join('');

  const form = `
    <section
      data-cr-admin-panel="validas"
      class="admin-module"
    >
      <h3>
        Crear o modificar válidas internas
      </h3>

      <p class="hint">
        El calendario se actualiza
        con las fechas guardadas.
        Las válidas finalizadas
        suman puntos automáticamente.
      </p>

      <form
        id="cr26ValidForm"
        class="admin-form"
      >

        <label>
          Seleccionar válida

          <select name="id">
            <option
              value="__new__"
              ${
                !current
                  ? 'selected'
                  : ''
              }
            >
              + Crear nueva válida
            </option>

            ${options}
          </select>
        </label>

        <label>
          Nombre

          <input
            name="name"
            required
            maxlength="100"
            value="${
              esc(
                current?.name || ''
              )
            }"
          >
        </label>

        <label>
          Fecha de la válida

          <input
            name="date"
            type="date"
            required
            value="${
              esc(
                current?.date || ''
              )
            }"
          >
        </label>

        <label>
          Juego

          <input
            name="game"
            maxlength="80"
            required
            value="${
              esc(
                current?.game ||
                c.game ||
                ''
              )
            }"
          >
        </label>

        <label>
          Pista

          <input
            name="track"
            maxlength="100"
            value="${
              esc(
                current?.track || ''
              )
            }"
          >
        </label>

        <label>
          Estado

          <select name="status">
            ${
              Object.entries(
                statusLabel
              ).map(
                ([k, label]) => `
                  <option
                    value="${k}"
                    ${
                      current?.status === k
                        ? 'selected'
                        : ''
                    }
                  >
                    ${label}
                  </option>
                `
              ).join('')
            }
          </select>
        </label>

        <label>
          Plazo máximo para recuperar
          (días)

          <input
            name="maxDays"
            type="number"
            min="0"
            max="60"
            value="${
              esc(
                current?.penalty
                  ?.maxDays ?? 7
              )
            }"
            required
          >
        </label>

        <label>
          Modalidad de penalización

          <select name="mode">
            <option
              value="seconds"
              ${
                current?.penalty
                  ?.mode !== 'position'
                    ? 'selected'
                    : ''
              }
            >
              Segundos por día
            </option>

            <option
              value="position"
              ${
                current?.penalty
                  ?.mode === 'position'
                    ? 'selected'
                    : ''
              }
            >
              Posiciones por día
            </option>
          </select>
        </label>

        <label>
          Segundos por día

          <input
            name="secondsPerDay"
            type="number"
            step="0.001"
            min="0"
            max="10"
            value="${
              esc(
                current?.penalty
                  ?.secondsPerDay ??
                0.25
              )
            }"
          >
        </label>

        <label>
          Posiciones por día

          <input
            name="positionsPerDay"
            type="number"
            step="1"
            min="0"
            max="10"
            value="${
              esc(
                current?.penalty
                  ?.positionsPerDay ??
                1
              )
            }"
          >
        </label>

        <div class="champ-action-row">
          <button class="champ-btn">
            Guardar válida
          </button>

          <button
            type="button"
            class="champ-btn muted"
            data-cr26-delete="${
              esc(selected)
            }"
            ${
              !selected
                ? 'disabled'
                : ''
            }
          >
            Eliminar válida
          </button>
        </div>
      </form>

      ${
        table(
          [
            'Válida',
            'Fecha',
            'Estado',
            'Pilotos'
          ],
          rounds.map(
            v => row([
              esc(v.name),
              esc(v.date),
              esc(
                statusLabel[v.status] ||
                v.status
              ),
              cr26Scores(v).length
            ])
          )
        )
      }
    </section>
  `;

  const recovery = `
    <section
      data-cr-admin-panel="recuperaciones"
      class="admin-module"
    >
      <h3>
        Registrar vueltas y recuperaciones
      </h3>

      <p class="hint">
        El sistema calcula la penalización
        por los días transcurridos desde
        la válida. Los puntos se suman
        cuando se finaliza.
      </p>

      <form
        id="cr26LapForm"
        class="admin-form"
      >
        <label>
          Válida

          <select
            name="id"
            required
          >
            ${options}
          </select>
        </label>

        <label>
          Licencia del piloto

          <select
            name="pilot"
            required
          >
            <option value="">
              Seleccionar piloto…
            </option>

            ${pilots}
          </select>
        </label>

        <label>
          Categoría

          <select name="category">
            <option>PRO</option>
            <option>ROOKIE</option>
          </select>
        </label>

        <label>
          Vuelta (MM:SS.mmm)

          <input
            name="time"
            placeholder="01:42.350"
            required
          >
        </label>

        <label>
          Fecha de participación

          <input
            name="date"
            type="date"
            value="${cr26Today()}"
            required
          >
        </label>

        <label>
          <input
            type="checkbox"
            name="valid"
            checked
          >
          Vuelta válida
        </label>

        <button
          class="champ-btn"
          ${
            !rounds.length
              ? 'disabled'
              : ''
          }
        >
          Guardar vuelta
        </button>
      </form>

      ${
        current
          ? table(
            [
              'Pos.',
              'Piloto',
              'Vuelta',
              'Ajustado',
              'Puntos'
            ],
            cr26Scores(current)
              .map(
                r => row([
                  r.position,
                  esc(r.name),
                  fmt(r.raw),
                  fmt(r.adjusted),
                  r.points
                ])
              )
          )
          : ''
      }
    </section>
  `;

  const photo = `
    <section
      data-cr-admin-panel="fotografias"
      class="admin-module"
    >
      <h3>
        Fotografías de pilotos
      </h3>

      <p class="hint">
        Solo administradores pueden
        subir imágenes.
        Requiere configurar permisos
        de Firebase Storage y Firestore.
      </p>

      <form
        id="cr26PhotoForm"
        class="admin-form"
      >
        <label>
          Piloto

          <select
            name="pilot"
            required
          >
            <option value="">
              Seleccionar piloto…
            </option>

            ${pilots}
          </select>
        </label>

        <label>
          Foto (JPG, PNG o WebP,
          máximo 2 MB)

          <input
            type="file"
            name="photo"
            accept="
              image/jpeg,
              image/png,
              image/webp
            "
            required
          >
        </label>

        <button class="champ-btn">
          Subir fotografía
        </button>
      </form>
    </section>
  `;

  holder.innerHTML =
    form + recovery + photo;

  if (
    selected &&
    $('cr26ValidForm')
  ) {
    $('cr26ValidForm')
      .elements.id.value = selected;
  }

  if (
    selected &&
    $('cr26LapForm')
  ) {
    $('cr26LapForm')
      .elements.id.value = selected;
  }

  holder
    .querySelectorAll(
      '[data-cr-admin-panel]'
    )
    .forEach(el => {
      el.hidden =
        el.dataset.crAdminPanel !==
        adminOptionV25;
    });
}

/* ===================================================
   SELECCIÓN DE VÁLIDAS
   =================================================== */

$('adminLogged').addEventListener(
  'change',
  e => {
    if (
      e.target.name === 'id' &&
      e.target.closest(
        '#cr26ValidForm'
      )
    ) {
      cr26Selected = e.target.value;

      renderAdmin();
    }
  }
);

/* ===================================================
   GUARDAR VÁLIDAS, VUELTAS Y FOTOS
   =================================================== */

$('adminLogged').addEventListener(
  'submit',
  e => {
    const f = e.target;

    if (
      ![
        'cr26ValidForm',
        'cr26LapForm',
        'cr26PhotoForm'
      ].includes(f.id)
    ) {
      return;
    }

    e.preventDefault();

    const d = new FormData(f);

    act(async () => {
      if (!admin) {
        throw Error(
          'Acceso no autorizado'
        );
      }

      /* GUARDAR VÁLIDA */

      if (
        f.id === 'cr26ValidForm'
      ) {
        const id = String(
          d.get('id') || ''
        );

        const name = String(
          d.get('name') || ''
        ).trim();

        const date = String(
          d.get('date') || ''
        );

        const game = String(
          d.get('game') || ''
        ).trim();

        const track = String(
          d.get('track') || ''
        ).trim();

        const status = String(
          d.get('status') || 'proximo'
        );

        const maxDays = Number(
          d.get('maxDays')
        );

        const secondsPerDay = Number(
          d.get('secondsPerDay')
        );

        const positionsPerDay = Number(
          d.get('positionsPerDay')
        );

        if (
          !name ||
          !game ||
          !Number.isFinite(
            cr26UTC(date)
          ) ||
          !statusLabel[status]
        ) {
          throw Error(
            'Completa nombre, juego, fecha y estado.'
          );
        }

        if (
          !Number.isInteger(maxDays) ||
          maxDays < 0 ||
          maxDays > 60 ||
          !Number.isFinite(secondsPerDay) ||
          secondsPerDay < 0 ||
          secondsPerDay > 10 ||
          !Number.isInteger(positionsPerDay) ||
          positionsPerDay < 0 ||
          positionsPerDay > 10
        ) {
          throw Error(
            'Configuración de penalización fuera de rango.'
          );
        }

        const mode =
          String(d.get('mode')) ===
          'position'
            ? 'position'
            : 'seconds';

        await write(c => {
          const vals =
            cr26Rounds(c).map(
              v => ({ ...v })
            );

          const index =
            vals.findIndex(
              v => v.id === id
            );

          const info = {
            name,
            date,
            game,
            track,
            status,
            penalty: {
              maxDays,
              mode,
              secondsPerDay,
              positionsPerDay
            }
          };

          if (index >= 0) {
            vals[index] = {
              ...vals[index],
              ...info
            };
          } else {
            const v = {
              id: uid(),
              ...info,
              laps: []
            };

            vals.push(v);

            cr26Selected = v.id;
          }

          return {
            validas: vals
          };
        });

        msg(
          'Válida guardada. Calendario y clasificación actualizados.'
        );

        return;
      }

      /* REGISTRAR VUELTA */

      if (
        f.id === 'cr26LapForm'
      ) {
        const id = String(
          d.get('id') || ''
        );

        const pilotKey = String(
          d.get('pilot') || ''
        );

        const category = String(
          d.get('category') || ''
        );

        const time = String(
          d.get('time') || ''
        ).trim();

        const date = String(
          d.get('date') || ''
        );

        const lapValid =
          d.has('valid');

        const p = profiles().find(
          x => x.key === pilotKey
        );

        if (
          !p ||
          !p.license ||
          p.key !== p.license
        ) {
          throw Error(
            'Vincula primero la licencia del piloto.'
          );
        }

        if (
          !cats.includes(category) ||
          !valid(ms(time)) ||
          !Number.isFinite(cr26UTC(date))
        ) {
          throw Error(
            'Categoría, tiempo o fecha inválidos.'
          );
        }

        if (
          date > cr26Today()
        ) {
          throw Error(
            'No se pueden registrar fechas futuras.'
          );
        }

        await write(c => {
          const vals =
            cr26Rounds(c).map(
              v => ({ ...v })
            );

          const v = vals.find(
            v => v.id === id
          );

          if (!v) {
            throw Error(
              'Selecciona una válida registrada.'
            );
          }

          if (
            v.status === 'proximo'
          ) {
            throw Error(
              'La válida debe estar en curso o finalizada.'
            );
          }

          const lateDays =
            cr26Late(
              date,
              v.date
            );

          if (
            lateDays >
            (
              v.penalty?.maxDays ?? 0
            )
          ) {
            throw Error(
              'Fuera del plazo permitido para recuperación.'
            );
          }

          if (
            (v.laps || []).some(
              l =>
                l.licenseId === p.key &&
                l.category !== category
            )
          ) {
            throw Error(
              'El piloto ya está inscrito en otra categoría de esta válida.'
            );
          }

          v.laps = [
            ...(v.laps || []),
            {
              id: uid(),
              licenseId: p.key,
              name: p.name,
              category,
              time,
              valid: lapValid,
              registeredDate: date,
              daysLate: lateDays,
              capturedAt:
                new Date().toISOString(),
              source: 'admin'
            }
          ];

          return {
            validas: vals
          };
        });

        msg(
          'Tiempo guardado. Ranking actualizado automáticamente.'
        );

        return;
      }

      /* SUBIR FOTO */

      const pilotKey = String(
        d.get('pilot') || ''
      );

      const file =
        f.elements.photo.files?.[0];

      if (
        !profiles().some(
          p =>
            p.key === pilotKey &&
            p.license === pilotKey
        )
      ) {
        throw Error(
          'Selecciona un piloto con licencia vinculada.'
        );
      }

      if (
        !file ||
        ![
          'image/jpeg',
          'image/png',
          'image/webp'
        ].includes(file.type) ||
        file.size >
          2 * 1024 * 1024
      ) {
        throw Error(
          'Imagen inválida. Máximo 2 MB, JPG, PNG o WebP.'
        );
      }

      const storage =
        await cr26StorageSDK();

      const firestore =
        await cr26FirestoreSDK();

      const path =
        'pilotos/' +
        pilotKey +
        '/' +
        uid() +
        '-' +
        file.name.replace(
          /[^\w.-]/g,
          '_'
        );

      const target =
        storage.ref(
          storage.getStorage(app),
          path
        );

      await storage.uploadBytes(
        target,
        file,
        {
          contentType: file.type
        }
      );

      const photoUrl =
        await storage.getDownloadURL(
          target
        );

      await firestore.setDoc(
        doc(
          db,
          'pilotProfiles',
          pilotKey
        ),
        {
          photoUrl,
          photoPath: path,
          updatedAt:
            serverTimestamp()
        },
        {
          merge: true
        }
      );

      cr26Photos.set(
        pilotKey,
        photoUrl
      );

      renderProfiles();

      msg(
        'Fotografía subida para ' +
        pilotKey +
        '.'
      );
    });
  }
);

/* ===================================================
   ELIMINAR VÁLIDAS
   =================================================== */

$('adminLogged').addEventListener(
  'click',
  e => {
    const b = e.target.closest(
      '[data-cr26-delete]'
    );

    if (!b) return;

    const id =
      b.dataset.cr26Delete;

    if (
      !id ||
      !confirm(
        '¿Eliminar esta válida, sus vueltas y sus puntos?'
      )
    ) {
      return;
    }

    act(async () => {
      const c = chosen();

      const v = cr26Rounds(c)
        .find(
          x => x.id === id
        );

      if (
        v?.laps?.length &&
        prompt(
          'La válida tiene tiempos. Escribe ELIMINAR para confirmar:'
        ) !== 'ELIMINAR'
      ) {
        return;
      }

      await write(
        c => ({
          validas:
            cr26Rounds(c).filter(
              v => v.id !== id
            )
        })
      );

      cr26Selected = '';

      msg(
        'Válida eliminada. Calendario y puntos recalculados.'
      );
    });
  }
);

/* ===================================================
   ACTUALIZACIÓN AUTOMÁTICA DE FOTOGRAFÍAS
   =================================================== */

onSnapshot(
  collection(
    db,
    'pilotProfiles'
  ),
  snapshot => {
    cr26Photos.clear();

    snapshot.forEach(d => {
      const u = cr26SafePhoto(
        d.data().photoUrl
      );

      if (u) {
        cr26Photos.set(
          d.id,
          u
        );
      }
    });

    if (!isChampLive) {
      renderProfiles();
    }
  },
  e => {
    console.warn(
      'Para mostrar fotos, configura lectura de pilotProfiles:',
      e.message
    );
  }
);

/* ===================================================
   INICIAR V26
   =================================================== */

if (!isChampLive) {
  render();
}

/* =====================================================
   CRONOS RACING V27
   MENÚ DE CAMPEONATOS CON VENTANAS EMERGENTES
   Agregar al FINAL de campeonatos.js
   ===================================================== */

(() => {
  if (document.getElementById('crMenuV27')) return;

  const menuItems = [
    ['calendario', 'Calendario', 'calendar'],
    ['resumen-temporada', 'Temporada', 'chart'],
    ['proximos', 'Campeonatos', 'flag'],
    ['ranking-anual', 'Ranking anual', 'trophy'],
    ['pilotos', 'Pilotos', 'users'],
    ['gran-final', 'Gran Final', 'medal'],
    ['admin', 'Administración', 'settings']
  ];

  const main = document.querySelector('.champ-main');

  if (!main) return;

  // 1. Crear nueva navegación
  const nav = document.createElement('section');
  nav.id = 'crMenuV27';

  const icons = {
    calendar: '📅',
    chart: '📊',
    flag: '🏁',
    trophy: '🏆',
    users: '👥',
    medal: '🥇',
    settings: '⚙️'
  };

  nav.innerHTML = `
    <div class="cr-v27-title">
      <span>CRONOS RACING</span>
      <h1>Campeonatos</h1>
      <p>
        Calendario, clasificaciones,
        pilotos y resultados oficiales.
      </p>
    </div>

    <div class="cr-v27-buttons">
      ${menuItems.map(([id, name, icon]) => `
        <button
          type="button"
          class="cr-v27-btn"
          data-cr-open="${id}"
        >
          <span class="cr-v27-icon">
            ${icons[icon]}
          </span>
          <span>${name}</span>
        </button>
      `).join('')}
    </div>
  `;

  main.prepend(nav);

  // 2. Crear ventana emergente
  const modal = document.createElement('dialog');
  modal.id = 'crModalV27';

  modal.innerHTML = `
    <div class="cr-v27-modal-header">
      <div>
        <span class="cr-v27-kicker">
          CRONOS RACING
        </span>
        <h2 id="crModalTitleV27"></h2>
      </div>

      <button
        type="button"
        id="crCloseV27"
        aria-label="Cerrar ventana"
      >
        ✕
      </button>
    </div>

    <div id="crModalContentV27"></div>
  `;

  document.body.append(modal);

  const container =
    document.getElementById('crModalContentV27');

  const title =
    document.getElementById('crModalTitleV27');

  // 3. Abrir secciones existentes
  function openSection(id) {
    const item = menuItems.find(x => x[0] === id);

    if (!item) return;

    const sections =
      id === 'calendario'
        ? [document.getElementById('calendario')]
        : id === 'proximos'
          ? [
              document.getElementById('proximos'),
              document.getElementById('resultados')
            ]
          : [document.getElementById(id)];

    const available = sections.filter(Boolean);

    if (!available.length) return;

    title.textContent = item[1];

    // Reutilizar las secciones originales.
    // No se duplican formularios ni identificadores.
    container.replaceChildren(...available);

    // Mantener la administración operativa.
    available.forEach(section => {
      section.hidden = false;
    });

    if (!modal.open) {
      modal.showModal();
    }

    container.scrollTop = 0;
    modal.scrollTop = 0;
  }

  nav.addEventListener('click', e => {
    const button = e.target.closest('[data-cr-open]');

    if (!button) return;

    openSection(button.dataset.crOpen);
  });

  document.getElementById('crCloseV27')
    .addEventListener('click', () => modal.close());

  modal.addEventListener('click', e => {
    if (e.target === modal) {
      modal.close();
    }
  });

  // Compatibilidad con enlaces internos.
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');

    if (!link) return;

    const id = link.getAttribute('href').slice(1);

    if (menuItems.some(item => item[0] === id)) {
      e.preventDefault();
      openSection(id);
    }
  });

  // 4. Estilos visuales
  const style = document.createElement('style');

  style.textContent = `
    .cr-campeonatos:not(.champ-live-mode):not(.live-mode)
    .champ-hero {
      display: none !important;
    }

    .cr-campeonatos:not(.champ-live-mode):not(.live-mode)
    .champ-main > .champ-content {
      display: none !important;
    }

    #crMenuV27 {
      width: min(1200px, 94%);
      margin: 0 auto;
      padding: 36px 0 70px;
    }

    .cr-v27-title {
      margin-bottom: 26px;
    }

    .cr-v27-title > span {
      color: #ed1b35;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 3px;
    }

    .cr-v27-title h1 {
      margin: 8px 0;
      font-size: clamp(28px, 4vw, 48px);
      color: #fff;
      text-transform: uppercase;
    }

    .cr-v27-title p {
      color: #aab7c8;
      font-size: 14px;
    }

    .cr-v27-buttons {
      display: grid;
      grid-template-columns:
        repeat(auto-fit, minmax(160px, 1fr));
      gap: 15px;
    }

    .cr-v27-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 26px 12px;
      min-height: 120px;
      background: #111c2b;
      color: #fff;
      border: 1px solid #263b54;
      border-radius: 14px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 800;
      transition:
        transform .2s,
        background .2s,
        border-color .2s;
    }

    .cr-v27-btn:hover {
      background: #1a2b42;
      border-color: #ed1b35;
      transform: translateY(-3px);
    }

    .cr-v27-icon {
      font-size: 29px;
    }

    #crModalV27 {
      width: min(1250px, 95vw);
      max-width: 95vw;
      max-height: 90vh;
      padding: 0;
      overflow: auto;
      background: #0b1420;
      color: #fff;
      border: 1px solid #304761;
      border-radius: 16px;
      color-scheme: dark;
    }

    #crModalV27::backdrop {
      background: rgba(0, 0, 0, .85);
      backdrop-filter: blur(5px);
    }

    .cr-v27-modal-header {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      padding: 20px 25px;
      background: #101e30;
      border-bottom: 1px solid #2d435b;
    }

    .cr-v27-kicker {
      color: #ed1b35;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 2px;
    }

    #crModalTitleV27 {
      margin: 5px 0 0;
      color: #fff;
      font-size: 24px;
    }

    #crCloseV27 {
      width: 42px;
      height: 42px;
      flex-shrink: 0;
      background: #ed1b35;
      color: #fff;
      border: 0;
      border-radius: 10px;
      cursor: pointer;
      font-size: 20px;
    }

    #crModalContentV27 {
      padding: 22px;
      min-width: 0;
    }

    #crModalContentV27 .champ-section {
      display: block;
      width: 100%;
      max-width: 100%;
      margin: 0 0 24px;
    }

    #crModalContentV27 .champ-section[hidden] {
      display: none;
    }

    #crModalContentV27 .champ-scroll {
      overflow-x: auto;
      max-width: 100%;
    }

    #crModalContentV27 .champ-heading {
      margin-bottom: 22px;
    }

    #crModalContentV27 .annual-calendar {
      width: 100%;
    }

    @media (max-width: 600px) {
      #crMenuV27 {
        padding-top: 20px;
      }

      .cr-v27-buttons {
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
      }

      .cr-v27-btn {
        min-height: 100px;
        padding: 16px 8px;
        font-size: 12px;
      }

      .cr-v27-modal-header {
        padding: 13px;
      }

      #crModalTitleV27 {
        font-size: 19px;
      }

      #crModalContentV27 {
        padding: 12px;
      }
    }
  `;

  document.head.append(style);

  // Compatibilidad con enlaces existentes y la app Android.
  function cr27OpenHash() {
    const hash = location.hash.replace('#', '');
    const targets = {
      calendario: 'calendario',
      proximos: 'proximos',
      resultados: 'proximos',
      'ranking-anual': 'ranking-anual',
      pilotos: 'pilotos',
      'gran-final': 'gran-final',
      admin: 'admin'
    };
    if (targets[hash]) openSection(targets[hash]);
  }
  window.addEventListener('hashchange', cr27OpenHash);
  queueMicrotask(cr27OpenHash);
})();
/* ============================================================
   CRONOS RACING V28 — PODIOS EN LA PANTALLA PRINCIPAL
   PEGAR UNA SOLA VEZ AL FINAL DE sitio/assets/js/campeonatos.js
   Requiere V25 + V26 + V27. No cambia datos de Firebase.
   ============================================================ */
(() => {
  'use strict';
  const ID = 'cr28Podiums';
  if (document.getElementById(ID)) return;
  const safe = value => esc(String(value ?? ''));
  const getSeason = () => String(season());
  const getValidas = c => Array.isArray(c.validas) ? c.validas : [];
  const statuses = new Set(['proximo','en_curso']);
  const asPoints = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const dateInSeason = c => String(c.date || '').startsWith(getSeason());
  const formatTime = n => Number.isFinite(n) ? fmt(n) : '—';
  const isGeneral = c => c.isGeneral === true || c.generalChampionship === true ||
    /campeonato\s+(anual|general)|temporada\s+cronos/i.test(String(c.name || '')) ||
    (getValidas(c).length >= 4 && getValidas(c).some(v => v.status === 'finalizado'));

  const getMain = () => {
    // La función annual() ya es la clasificación oficial de la temporada.
    const data = annual().filter(p => asPoints(p.total) > 0);
    return data.sort((a,b) => asPoints(b.total) - asPoints(a.total) ||
      String(a.name).localeCompare(String(b.name), 'es')).slice(0,3)
      .map(p => ({ name: p.name, category: p.category, value: `${asPoints(p.total)} pts`, key: p.key }));
  };

  function fromOfficial(c) {
    const rows = Array.isArray(c.officialResults) ? c.officialResults : [];
    if (!rows.length) return [];
    const combined = new Map();
    for (const r of rows) {
      const key = String(r.key || r.licenseId || r.name || '');
      if (!key) continue;
      const value = asPoints(r.points);
      const old = combined.get(key);
      if (!old || old.points < value) combined.set(key, {
        key, name: r.name || key, category: r.category || '', points: value
      });
    }
    return [...combined.values()].sort((a,b) => b.points-a.points ||
      a.name.localeCompare(b.name,'es')).slice(0,3)
      .map(p => ({name:p.name,category:p.category,key:p.key,value:`${p.points} pts`}));
  }

  function fromSubRounds(c) {
    const validas = getValidas(c).filter(v => v.status === 'finalizado');
    if (!validas.length || typeof cr26Scores !== 'function') return [];
    const map = new Map();
    for (const v of validas) {
      for (const p of cr26Scores(v)) {
        const key = String(p.key || '');
        if (!key) continue;
        const old = map.get(key) || { key, name:p.name || key, category:p.category || '', points:0 };
        old.points += asPoints(p.points);
        map.set(key,old);
      }
    }
    return [...map.values()].sort((a,b) => b.points-a.points ||
      a.name.localeCompare(b.name,'es')).slice(0,3)
      .map(p=>({name:p.name,category:p.category,key:p.key,value:`${p.points} pts`}));
  }

  function fromLaps(c) {
    // Solo comparamos vueltas si hay UNA pista: mezclar circuitos da posiciones incorrectas.
    const tracks = Array.isArray(c.tracks) ? c.tracks : [];
    if (tracks.length !== 1) return [];
    const pilots = ranked(tracks[0]).slice(0,3);
    return pilots.map(p => ({
      name:p.name, category:'',
      key:p.licenseId || `${c.id}:${tracks[0].id}:${p.id}`,
      value:formatTime(best(p))
    }));
  }

  function otherChampionships() {
    const candidates = champs.filter(c =>
      statuses.has(c.status) &&
      (dateInSeason(c) || getValidas(c).some(v => String(v.date || '').startsWith(getSeason()))) &&
      !c.seasonRound && !c.grandFinal && !isGeneral(c)
    );
    return candidates.sort((a,b) => String(a.date || '').localeCompare(String(b.date || '')))
      .map(c => {
        const hasRounds = getValidas(c).length > 0;
        // Si un campeonato tiene válidas propias, solo sus puntos acumulados son comparables.
        const podium = hasRounds ? fromSubRounds(c) :
          (fromOfficial(c).length ? fromOfficial(c) : fromLaps(c));
        return { c, podium, mode: hasRounds || (c.officialResults || []).length ? 'Puntos acumulados' : 'Mejor vuelta' };
      });
  }

  function card(title,subtitle,pilots,champId = '') {
    const symbols = ['🥇','🥈','🥉'];
    const people = pilots.length ? pilots.map((p,i) => {
      const photo = typeof cr26Photos !== 'undefined' ? cr26Photos.get(String(p.key)) : null;
      const safePhoto = typeof cr26SafePhoto === 'function' ? cr26SafePhoto(photo) : '';
      return `<div class="cr28-pilot">
        <div class="cr28-place" aria-label="Posición ${i+1}">${symbols[i]}</div>
        ${safePhoto ? `<img class="cr28-avatar" src="${safe(safePhoto)}" alt="Fotografía de ${safe(p.name)}" loading="lazy">` : `<span class="cr28-avatar cr28-initials">${safe(String(p.name||'?').trim().slice(0,2).toUpperCase())}</span>`}
        <div class="cr28-pilot-name"><strong>${safe(p.name)}</strong>${p.category ? `<small>${safe(p.category)}</small>` : ''}</div>
        <strong class="cr28-score">${safe(p.value)}</strong>
      </div>`;
    }).join('') : '<p class="cr28-no-results">Aún no hay resultados para mostrar el podio.</p>';
    return `<article class="cr28-card">
      <div class="cr28-card-head"><div><h3>${safe(title)}</h3><p>${safe(subtitle)}</p></div><span class="cr28-flag">🏁</span></div>
      ${people}
      ${champId ? `<button type="button" class="cr28-detail" data-champ-open="${safe(champId)}">Ver campeonato</button>` : '<button type="button" class="cr28-detail" data-cr-open="ranking-anual">Ver ranking anual</button>'}
    </article>`;
  }

  const style = document.createElement('style');
  style.textContent = `
    #cr28Podiums{width:100%;margin:20px 0 28px;color:#f8fbff}
    #cr28Podiums .cr28-title{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
    #cr28Podiums .cr28-title h2{font-size:clamp(21px,3vw,29px);margin:0;font-weight:900;text-transform:uppercase}
    #cr28Podiums .cr28-title small{color:#8dabc9}
    #cr28Podiums .cr28-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px}
    #cr28Podiums .cr28-card{background:linear-gradient(145deg,#17243a,#0a101c);border:1px solid #31445f;border-radius:15px;padding:18px;min-width:0}
    #cr28Podiums .cr28-card-head{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #344159}
    #cr28Podiums .cr28-card-head h3{margin:0;font-size:18px;line-height:1.35;color:#fff}
    #cr28Podiums .cr28-card-head p{margin:5px 0 0;color:#a4b5cc;font-size:12px}
    #cr28Podiums .cr28-flag{font-size:25px}
    #cr28Podiums .cr28-pilot{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #26364a}
    #cr28Podiums .cr28-place{min-width:32px;font-size:23px;text-align:center}
    #cr28Podiums .cr28-avatar{width:39px;height:39px;border-radius:50%;object-fit:cover;flex-shrink:0;background:#23334c}
    #cr28Podiums .cr28-initials{display:flex;align-items:center;justify-content:center;font-weight:900;color:#d7e8ff;font-size:12px}
    #cr28Podiums .cr28-pilot-name{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
    #cr28Podiums .cr28-pilot-name strong{overflow-wrap:anywhere;font-size:14px;color:#fff}
    #cr28Podiums .cr28-pilot-name small{font-size:11px;color:#92b9e4}
    #cr28Podiums .cr28-score{white-space:nowrap;color:#73eeb6;font-size:14px;font-variant-numeric:tabular-nums}
    #cr28Podiums .cr28-no-results{color:#b3c3d6;font-size:13px;margin:12px 0}
    #cr28Podiums .cr28-detail{margin-top:15px;background:#da1932;color:white;border:0;border-radius:9px;padding:10px 15px;font-weight:800;cursor:pointer}
    #cr28Podiums .cr28-detail:hover{background:#f02a45}
    .cr-campeonatos.champ-live-mode #cr28Podiums,.cr-campeonatos.live-mode #cr28Podiums{display:none!important}
  `;
  document.head.appendChild(style);

  function draw() {
    if (typeof isChampLive !== 'undefined' && isChampLive) return;
    if (document.body.classList.contains('live-mode')) return;
    const menu = document.getElementById('crMenuV27');
    if (!menu) return;
    let node = document.getElementById(ID);
    if (!node) {
      node = document.createElement('section');
      node.id = ID;
      node.setAttribute('aria-label','Podios de Cronos Racing');
      const buttons = menu.querySelector('.cr-v27-buttons');
      if (buttons) buttons.before(node); else menu.append(node);
      // V27 gestiona sus propias aperturas; adaptamos los botones que aparecen en el podio.
      node.addEventListener('click',e=>{
        const btn=e.target.closest('button[data-cr-open]');
        if (!btn) return;
        const destination=menu.querySelector(`.cr-v27-btn[data-cr-open="${btn.dataset.crOpen}"]`);
        if (destination) destination.click();
      });
    }
    const main = getMain();
    const others = otherChampionships();
    node.innerHTML = `<div class="cr28-title"><h2>🏆 Podios de la temporada ${safe(getSeason())}</h2><small>Resultados actualizados desde Firebase</small></div>
      <div class="cr28-grid">${card('Campeonato general','Ranking acumulado de la temporada',main)}
        ${others.map(x => card(x.c.name, x.mode, x.podium, x.c.id)).join('')}</div>`;
  }

  // Sobrescribimos solo la función de presentación; el render original sigue intacto.
  const previousRender = render;
  render = function(...args) {
    const result = previousRender.apply(this,args);
    draw();
    return result;
  };
  document.getElementById('seasonSelect')?.addEventListener('change', draw);
  // El módulo se ejecuta al terminar de cargar; los próximos onSnapshot activarán render().
  draw();
})();

/* ============================================================
   CRONOS RACING V30 — CORRECCIÓN DE VÁLIDAS Y CALENDARIO
   Pegar UNA SOLA VEZ al final de sitio/assets/js/campeonatos.js
   Requiere V25+V26; compatible con V27/V28.
   No cambia datos anteriores ni reglas de Firebase.
   ============================================================ */
(() => {
  'use strict';
  if (document.getElementById('cr30-calendar-fix')) return;
  const style = document.createElement('style');
  style.id = 'cr30-calendar-fix';
  style.textContent = `
    .cr30-event{margin:8px 0 13px;padding:12px;border:1px solid #314258;border-radius:10px;background:#0c1524}
    .cr30-event button{display:block;width:100%;background:none;border:0;color:#eef4ff;cursor:pointer;text-align:left;padding:0;font-size:15px;font-weight:800}
    .cr30-event button:hover{text-decoration:underline;text-decoration-color:#eb2038}
    .cr30-event p{margin:3px 0;color:#aabed5;font-size:12px}
    .cr30-status{margin:12px 0;padding:12px 14px;border-radius:10px;border:1px solid #315c88;background:#12223a;color:#e5f3ff;font-size:13px}
    .cr30-status[data-error="true"]{border-color:#b53245;background:#33131c;color:#ffd4d9}
  `;
  document.head.append(style);

  const strictDate = s => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false;
    const d = new Date(String(s) + 'T12:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === s;
  };
  const yr = value => String(value || '').slice(0,4);
  const getValidas = c => Array.isArray(c.validas) ? c.validas : [];
  const eventStatus = s => statusLabel[s] || 'Por definir';
  let requestedSeason = '';

  // Permite seleccionar años de las válidas aunque el campeonato padre pertenezca a otro año.
  function syncYears() {
    const select = $('seasonSelect');
    if (!select) return false;
    const current = requestedSeason || select.value || '2027';
    const years = new Set(['2026','2027']);
    champs.forEach(c => {
      if (/^\d{4}$/.test(yr(c.date))) years.add(yr(c.date));
      getValidas(c).forEach(v => {
        if (/^\d{4}$/.test(yr(v.date))) years.add(yr(v.date));
      });
    });
    const sortedYears = [...years].sort((a,b) => b.localeCompare(a));
    const desired = sortedYears.includes(current) ? current : sortedYears[0];
    if ([...select.options].map(o=>o.value).join('|') !== sortedYears.join('|')) {
      select.replaceChildren(...sortedYears.map(y => new Option(y,y)));
    }
    const changed = select.value !== desired;
    select.value = desired;
    requestedSeason = desired;
    return changed;
  }

  // A diferencia del filtro V26, se incluyen las válidas de TODOS los campeonatos
  // cuyo propio año coincida con la temporada visible.
  renderCalendar = function () {
    const activeYear = season();
    const events = [];
    champs.forEach(c => {
      if (yr(c.date) === activeYear) events.push({
        id: c.id, parent:'', name:c.name || 'Campeonato',
        date:c.date, game:c.game || '', status:c.status,
        type: c.grandFinal ? 'Gran Final' : 'Campeonato'
      });
      getValidas(c).forEach(v => {
        if (yr(v.date) === activeYear) events.push({
          id:c.id,parent:c.name || 'Campeonato', name:v.name || 'Válida',
          date:v.date,game:v.game || c.game || '',status:v.status,type:'Válida'
        });
      });
    });
    events.sort((a,b)=>String(a.date).localeCompare(String(b.date)) ||
      String(a.name).localeCompare(String(b.name),'es'));

    const html = months.map((monthName,index) => {
      const monthly = events.filter(e => Number(String(e.date).slice(5,7)) === index+1);
      return `<article class="calendar-month ${index===11?'grand-final':index%2===0?'official':'special'}">
        <span class="month-name">${esc(monthName)}</span>
        ${monthly.length ? monthly.map(e => `<div class="cr30-event">
          <button type="button" data-champ-open="${esc(e.id)}">${esc(e.name)}</button>
          <p>${esc(e.type)} · ${esc(e.date)} · ${esc(e.game)}</p>
          ${e.parent ? `<p>Campeonato: ${esc(e.parent)}</p>` : ''}
          <p>Estado: ${esc(eventStatus(e.status))}</p>
        </div>`).join('') : '<p>Sin eventos registrados.</p>'}
      </article>`;
    }).join('');
    put('annualCalendar',html);
    const roundsInYear = champs.reduce((count,c)=>count +
      (c.seasonRound && yr(c.date)===activeYear ? 1:0) +
      getValidas(c).filter(v=>yr(v.date)===activeYear).length,0);
    const completedInYear = champs.reduce((count,c)=>count +
      (c.seasonRound && yr(c.date)===activeYear && c.status==='finalizado'?1:0) +
      getValidas(c).filter(v=>yr(v.date)===activeYear && v.status==='finalizado').length,0);
    msg(roundsInYear,'statRounds');
    msg(completedInYear,'statCompleted');
    const entriesInYear = champs.flatMap(c=>yr(c.date)===activeYear?entries(c):[]);
    const lapsInYear = champs.flatMap(c=>getValidas(c).filter(v=>yr(v.date)===activeYear).flatMap(v=>v.laps||[]));
    msg(new Set([...entriesInYear.map(x=>x.key),...lapsInYear.map(l=>l.licenseId)].filter(Boolean)).size,'statPilots');
    msg(entriesInYear.reduce((n,e)=>n+(e.p.laps||[]).length,0)+lapsInYear.length,'statLaps');
  };

  // Integramos la lista de años con el render de Firebase y del podio actual.
  const baseRender = render;
  render = function (...args) {
    const result = baseRender.apply(this,args);
    if (!document.body.classList.contains('champ-live-mode') &&
        !document.body.classList.contains('live-mode')) {
      const yearChanged = syncYears();
      renderCalendar();
      if (yearChanged) {
        renderAnnual();renderResults();renderProfiles();renderFinal();
        // Actualiza los podios existentes, que escuchan los cambios de temporada.
        $('seasonSelect')?.dispatchEvent(new Event('change'));
      }
    }
    return result;
  };

  // Conserva la elección del usuario entre actualizaciones de Firestore.
  $('seasonSelect')?.addEventListener('change', () => {
    requestedSeason = $('seasonSelect').value;
  });

  function report(text,isError=false) {
    const f=$('cr26ValidForm');
    const panel=$('cr26Modules') || $('adminLogged');
    if (!panel) {msg(text);return;}
    let note=$('cr30SaveFeedback');
    if (!note) {
      note=document.createElement('div');note.id='cr30SaveFeedback';
      note.className='cr30-status';note.setAttribute('role','status');
      if (f) f.after(note); else panel.prepend(note);
    }
    note.dataset.error=String(isError);
    note.textContent=text;
    msg(text);
  }

  // Este manejador utiliza captura para evitar dobles guardados con el formulario V26.
  // Las demás operaciones del administrador mantienen sus eventos existentes.
  $('adminLogged')?.addEventListener('submit',e => {
    const f=e.target;
    if (!f || f.id !== 'cr26ValidForm') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const formData = new FormData(f);
    const id = String(formData.get('id')||'');
    const fields = {
      name: String(formData.get('name')||'').trim(),
      date: String(formData.get('date')||''),
      game: String(formData.get('game')||'').trim(),
      track: String(formData.get('track')||'').trim(),
      status: String(formData.get('status')||'proximo')
    };
    const penalty = {
      maxDays: Number(formData.get('maxDays')),
      mode: formData.get('mode')==='position'?'position':'seconds',
      secondsPerDay: Number(formData.get('secondsPerDay')),
      positionsPerDay: Number(formData.get('positionsPerDay'))
    };
    if (!fields.name || !fields.game || !strictDate(fields.date) ||
        !Object.hasOwn(statusLabel,fields.status)) {
      report('Revisa el nombre, juego, fecha y estado de la válida.',true);return;
    }
    if (!Number.isInteger(penalty.maxDays) || penalty.maxDays<0 || penalty.maxDays>60 ||
        !Number.isFinite(penalty.secondsPerDay) || penalty.secondsPerDay<0 || penalty.secondsPerDay>10 ||
        !Number.isInteger(penalty.positionsPerDay) || penalty.positionsPerDay<0 || penalty.positionsPerDay>10) {
      report('La penalización está fuera de los límites permitidos.',true);return;
    }
    const c = chosen();
    if (!admin || !c) {report('Selecciona un campeonato e inicia sesión de administrador.',true);return;}
    const newId = id && id!=='__new__' ? id : uid();
    const saveChampId = c.id;
    report('Guardando válida en Firebase…');
    act(async()=>{
      try {
        await write(fresh => {
          if (fresh.id!==saveChampId) throw Error('El campeonato seleccionado cambió.');
          const vals=getValidas(fresh).map(v=>({...v}));
          const at=vals.findIndex(v=>v.id===newId);
          if (id && id!=='__new__' && at===-1) throw Error('Esta válida ya no existe; vuelve a seleccionarla.');
          if (at>=0) vals[at]={...vals[at],...fields,penalty};
          else vals.push({id:newId,...fields,penalty,laps:[]});
          return {validas:vals};
        });
        // Leer después del commit distingue guardado real de un cambio solo visual.
        const snap=await getDoc(doc(db,'campeonatos',saveChampId));
        const saved=snap.exists() && getValidas(snap.data()).some(v=>
          v.id===newId && v.name===fields.name && v.date===fields.date);
        if(!saved)throw Error('Firebase no devolvió la válida guardada. Revisa conexión y permisos.');
        cr26Selected=newId;
        requestedSeason=yr(fields.date);
        syncYears();
        render();
        report('✓ Válida guardada y verificada en Firebase. Calendario '+requestedSeason+' actualizado.');
      } catch(err) {
        console.error('CRONOS V30: error al guardar válida',err);
        report('No se guardó la válida: '+(err?.message||String(err)),true);
      }
    });
  },true);

  // V27 utiliza el ID "calendario" en el botón, pero el HTML real
  // llama "proximos" a esa sección. Se corrige la ventana emergente.
  const mainMenu = $('crMenuV27');
  mainMenu?.addEventListener('click', e => {
    const button = e.target.closest('[data-cr-open="calendario"]');
    if (!button) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const dialog = $('crModalV27');
    const body = $('crModalContentV27');
    const title = $('crModalTitleV27');
    const calendar = $('proximos');
    if (!dialog || !body || !calendar) return;
    if (title) title.textContent = 'Calendario anual';
    body.replaceChildren(calendar);
    calendar.hidden = false;
    syncYears();
    renderCalendar();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }, true);

  // Forzar una primera presentación coherente tras cargar el módulo.
  syncYears();
  renderCalendar();
})();

/* CRONOS RACING V31 — Guardado verificado de válidas.
   Agregar AL FINAL de sitio/assets/js/campeonatos.js, después de V30.
   No modificar reglas ni eliminar datos de Firestore. */
(() => {
  'use strict';
  const KEY = 'cr31-validas';
  if (document.getElementById(KEY)) return;
  const style = document.createElement('style');
  style.id = KEY;
  style.textContent = `
    #cr31Status{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);
      z-index:100000;max-width:min(96vw,680px);padding:15px 20px;background:#13263a;
      border:1px solid #4773a0;border-radius:13px;color:#f1f7ff;box-shadow:0 12px 30px #0009;
      font-size:14px;line-height:1.5;white-space:pre-wrap}
    #cr31Status[data-error="true"]{background:#421c24;border-color:#e0505d}
    #cr31Status[hidden]{display:none!important}`;
  document.head.append(style);
  const notice = document.createElement('div');
  notice.id = 'cr31Status';
  notice.setAttribute('role','status');
  notice.setAttribute('aria-live','polite');
  notice.hidden = true;
  document.body.append(notice);
  const show = (message, error = false) => {
    notice.textContent = message;
    notice.dataset.error = String(error);
    notice.hidden = false;
    const adminMessage = document.getElementById('adminMsg');
    if (adminMessage) adminMessage.textContent = message;
  };
  const validDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
  };
  const allValidas = record => Array.isArray(record?.validas) ? record.validas : [];
  let saving = false;

  // Captura EN DOCUMENT antes de los manejadores anteriores V26 y V30.
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.id !== 'cr26ValidForm') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (saving) { show('Ya se está guardando una válida. Evita pulsar dos veces.', true); return; }

    const data = new FormData(form);
    const selectedId = String(data.get('id') || '');
    const fields = {
      name: String(data.get('name') || '').trim(),
      date: String(data.get('date') || '').trim(),
      game: String(data.get('game') || '').trim(),
      track: String(data.get('track') || '').trim(),
      status: String(data.get('status') || '').trim()
    };
    const penalty = {
      maxDays: Number(data.get('maxDays')),
      mode: data.get('mode') === 'position' ? 'position' : 'seconds',
      secondsPerDay: Number(data.get('secondsPerDay')),
      positionsPerDay: Number(data.get('positionsPerDay'))
    };
    if (!fields.name || !fields.game || !validDate(fields.date) ||
        !Object.prototype.hasOwnProperty.call(statusLabel, fields.status)) {
      show('Completa el nombre, juego, fecha y estado de la válida.', true);return;
    }
    if (!Number.isInteger(penalty.maxDays) || penalty.maxDays < 0 || penalty.maxDays > 60 ||
        !Number.isFinite(penalty.secondsPerDay) || penalty.secondsPerDay < 0 || penalty.secondsPerDay > 10 ||
        !Number.isInteger(penalty.positionsPerDay) || penalty.positionsPerDay < 0 || penalty.positionsPerDay > 10) {
      show('Revisa las penalizaciones: 0–60 días y valores de 0–10.', true);return;
    }
    const current = typeof chosen === 'function' ? chosen() : null;
    const user = auth.currentUser;
    if (!user || !admin || !current) {
      show('Inicia sesión como administrador y selecciona un campeonato.', true);return;
    }
    const id = selectedId && selectedId !== '__new__' ? selectedId : crypto.randomUUID();
    const championshipId = current.id;
    const button = form.querySelector('[type="submit"],button:not([type="button"])');
    saving = true;
    if (button) button.disabled = true;
    show('Guardando la válida en Firebase…');
    try {
      const adminSnapshot = await getDoc(doc(db, 'admins', user.uid));
      if (!adminSnapshot.exists() || adminSnapshot.data().enabled !== true) {
        throw Object.assign(new Error('Tu cuenta no está habilitada en admins/{UID}.'), {code:'permission-denied'});
      }
      const ref = doc(db, 'campeonatos', championshipId);
      await runTransaction(db, async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error('El campeonato fue eliminado o no existe.');
        const previous = allValidas(snap.data());
        const position = previous.findIndex(v => v.id === id);
        if (selectedId && selectedId !== '__new__' && position === -1) {
          throw new Error('La válida seleccionada ya no existe. Selecciona «Crear nueva válida».');
        }
        const next = previous.map(v => ({...v}));
        if (position >= 0) next[position] = {...next[position], ...fields, penalty};
        else next.push({id, ...fields, penalty, laps:[]});
        tx.update(ref, {validas:next, updatedAt:serverTimestamp()});
      });
      const verified = await getDoc(ref);
      const found = verified.exists() && allValidas(verified.data()).some(v =>
        v.id === id && v.name === fields.name && v.date === fields.date);
      if (!found) throw new Error('No se pudo verificar el guardado. Comprueba la conexión y vuelve a consultar Firebase.');

      cr26Selected = id;
      champs = champs.map(c => c.id === championshipId ? {...verified.data(), id:c.id} : c);
      render();
      const seasonInput = document.getElementById('seasonSelect');
      const year = fields.date.slice(0,4);
      if (seasonInput) {
        if (![...seasonInput.options].some(o=>o.value === year)) seasonInput.add(new Option(year,year));
        seasonInput.value = year;
        seasonInput.dispatchEvent(new Event('change'));
      }
      renderCalendar();
      show('✓ Guardado comprobado en Firebase: '+fields.name+' · '+fields.date+'. Revisa el calendario '+year+'.');
    } catch (error) {
      console.error('CRONOS V31 · No se guardó la válida', error);
      const code = String(error?.code || 'error');
      const hint = code.includes('permission-denied') ?
        'Firebase rechazó la escritura. Revisa las reglas de Firestore de campeonatos y la autorización admins/{UID}.' :
        code.includes('unavailable') ? 'Firebase no está disponible. Revisa internet e inténtalo nuevamente.' :
        code.includes('resource-exhausted') ? 'Se alcanzó una cuota o límite de Firebase.' :
        'Revisa el detalle del error en la consola del navegador (F12).';
      show('NO SE GUARDÓ · '+code+'\n'+String(error?.message || error)+'\n'+hint, true);
    } finally {
      saving = false;
      if (button?.isConnected) button.disabled = false;
    }
  }, true);
})();

/* ===============================================================
 CRONOS RACING V32 — ADMINISTRACIÓN DE VÁLIDAS Y CATEGORÍAS
 Instalar UNA SOLA VEZ al final de:
 sitio/assets/js/campeonatos.js
 Requiere V25, V26, V27, V28, V30 y V31.
 =============================================================== */
(() => {
  'use strict';
  if (document.getElementById('cr32Style')) return;
  const style = document.createElement('style');
  style.id = 'cr32Style';
  style.textContent = `
    #cr32ValidForm,#cr32ChampCategories{display:grid;gap:12px;margin:16px 0 20px;
      padding:17px;border:1px solid #34506e;background:#0b1726;border-radius:13px}
    .cr32-field{display:grid;gap:5px}
    .cr32-field span{font-size:12px;color:#c5d7ed;font-weight:800}
    .cr32-label{font-size:12px;color:#9db8d6}
    .cr32-category-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    #cr32Status{padding:12px 15px;margin:12px 0;background:#0d2736;
      border:1px solid #258eab;color:#f0fbff;border-radius:12px;white-space:pre-wrap}
    #cr32Status[data-error="true"]{background:#3b1824;border-color:#da4767}
    .cr32-tip{color:#bed3e7;font-size:12px;line-height:1.5}
    .cr32-subtitle{font-size:17px;color:#fff;margin:5px 0;font-weight:900}
    .cr32-ranking{margin-top:14px;padding:12px;background:#101c2c;border-radius:10px}
    .cr32-ranking h4{font-size:14px;margin:8px 0}
    .cr32-ranking p{font-size:13px;margin:5px 0;color:#bfd1e4}
    @media(max-width:600px){.cr32-category-fields{grid-template-columns:1fr}}
  `;
  document.head.append(style);

  const clean = x => String(x ?? '').trim();
  const safe = x => esc(clean(x));
  const getValidas = c => Array.isArray(c?.validas) ? c.validas : [];
  const unique = list => [...new Set(list)];
  const validDate = value => {
    const s = clean(value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(s + 'T12:00:00Z');
    return Number.isFinite(d.valueOf()) && d.toISOString().slice(0,10) === s;
  };
  const defaultPenalty = {maxDays:7,mode:'seconds',secondsPerDay:0.25,positionsPerDay:1};
  const categories = record => Array.isArray(record?.categories) ? record.categories
    .map(clean).filter(Boolean).slice(0,4) : null;
  const parentOf = v => champs.find(c=>getValidas(c).some(x=>x.id===v.id));
  const hasLegacy = c => Boolean(
    (c.officialResults||[]).length ||
    getValidas(c).some(v=>(v.laps||[]).some(l=>l.category==='PRO'||l.category==='ROOKIE'))
  );
  const champCategories = c => categories(c) ?? (hasLegacy(c)?['PRO','ROOKIE']:[]);
  const validCategories = (c,v) => categories(v) ?? champCategories(c);
  const groupName = (c,v) => validCategories(c,v).length ? validCategories(c,v) : ['GENERAL'];

  function readCategoryInputs(container, prefix) {
    const values = Array.from(container.querySelectorAll(`[name^="${prefix}"]`))
      .map(el=>clean(el.value)).filter(Boolean);
    if (values.length>4) throw Error('Se permiten máximo cuatro categorías.');
    if (values.some(x=>x.length>35)) throw Error('Cada categoría admite máximo 35 caracteres.');
    if (unique(values.map(x=>x.toLocaleLowerCase('es'))).length!==values.length)
      throw Error('No se puede repetir el nombre de una categoría.');
    return values;
  }
  function inputs(prefix, list) {
    return `<div class="cr32-category-fields">${[0,1,2,3].map(i=>`
      <label class="cr32-field"><span>Categoría ${i+1}${i===0?' (opcional)':''}</span>
        <input name="${prefix}${i+1}" maxlength="35" placeholder="${i===0?'Ej.: PRO':'Opcional'}"
        value="${safe(list[i]||'')}"></label>`).join('')}</div>`;
  }
  let selectedId = '__new__';
  let champId = '';
  let saving=false;
  let lastMessage='';
  let lastError=false;

  function notice(message,error=false) {
    lastMessage=message;lastError=error;
    let el=$('cr32Status');
    if(!el){
      const host=$('cr32ValidForm')||$('cr32ChampCategories')||$('adminLogged');
      if(!host)return;
      el=document.createElement('p');el.id='cr32Status';el.setAttribute('role','status');
      host.prepend(el);
    }
    el.textContent=message;el.dataset.error=String(error);
    if($('adminMsg'))$('adminMsg').textContent=message;
  }
  const checkAdmin=async()=>{
    if(!admin || !auth.currentUser) throw Error('Inicia sesión con una cuenta administradora.');
    const a=await getDoc(doc(db,'admins',auth.currentUser.uid));
    if(!a.exists() || a.data().enabled!==true)
      throw Error('Tu cuenta no figura como administrador autorizado en Firebase.');
  };
  async function saveChampCategories(event) {
    event.preventDefault();event.stopPropagation();
    if(saving)return;
    const c=chosen();if(!c)return notice('Selecciona primero un campeonato.',true);
    let names;
    try { names=readCategoryInputs(event.target,'champCategory'); }
    catch(e){return notice(e.message,true);}
    saving=true;notice('Guardando categorías del campeonato…');
    try {
      await checkAdmin();
      const ref=doc(db,'campeonatos',c.id);
      await runTransaction(db,async tx=>{
        const snap=await tx.get(ref);
        if(!snap.exists())throw Error('El campeonato no existe en Firebase.');
        const current={id:c.id,...snap.data()};
        const oldNames=new Set([
          ...official(current).map(r=>r.category).filter(Boolean),
          ...getValidas(current).filter(v=>!Array.isArray(v.categories))
            .flatMap(v=>(v.laps||[]).map(l=>l.category).filter(Boolean))
        ]);
        const allowed=names.length ? names : ['GENERAL'];
        if([...oldNames].some(n=>!allowed.includes(n))) {
          throw Error('Hay resultados o vueltas con categorías distintas. Debes conservarlas o corregir los resultados antes de quitarlas.');
        }
        tx.update(ref,{categories:names,updatedAt:serverTimestamp()});
      });
      const check=await getDoc(ref);
      if(!check.exists()||JSON.stringify(categories(check.data()))!==JSON.stringify(names))
        throw Error('Firebase no confirmó las categorías. Comprueba las reglas de seguridad.');
      champId=c.id;
      champs=champs.map(x=>x.id===c.id?{...check.data(),id:x.id}:x);
      render();
      notice('✓ Categorías del campeonato guardadas: '+(names.join(', ')||'sin categorías.'));
    }catch(e){console.error('CR32 categorías',e);notice('No se guardaron las categorías: '+(e.code||'')+' '+e.message,true)}
    finally{saving=false;}
  }

  function renderManager() {
    if(!admin)return;
    const c=chosen(), legacy=$('cr26ValidForm');
    const holder=legacy?.closest('[data-cr-admin-panel="validas"]');
    if(!holder||!c)return;
    // El formulario V26 se sustituye, no se superpone: el código V31 queda sin formulario objetivo.
    legacy.remove();
    if(champId!==c.id){selectedId='__new__';champId=c.id;}
    const vals=getValidas(c);
    const selected=vals.find(v=>v.id===selectedId);
    const current=selected||null;
    const penalty={...defaultPenalty,...(current?.penalty||{})};
    const inherited=categories(current)===null;
    holder.querySelector('#cr32ValidForm')?.remove();
    holder.querySelector('#cr32ChampCategories')?.remove();
    holder.querySelector('#cr32Scores')?.remove();

    const form=document.createElement('form');
    form.id='cr32ValidForm';form.className='admin-form';
    form.innerHTML=`
      <h3 class="cr32-subtitle">Válidas del campeonato: ${safe(c.name)}</h3>
      <p class="cr32-tip">Se guardan directamente dentro de este campeonato en Firebase. Las categorías son opcionales (0 a 4).</p>
      <label class="cr32-field"><span>Seleccionar válida</span>
        <select name="id" id="cr32Select">
          <option value="__new__" ${!current?'selected':''}>+ Crear nueva válida</option>
          ${vals.map(v=>`<option value="${safe(v.id)}" ${selected?.id===v.id?'selected':''}>${safe(v.name)} · ${safe(v.date)}</option>`).join('')}
        </select></label>
      <label class="cr32-field"><span>Nombre de la válida</span>
        <input name="name" maxlength="100" required value="${safe(current?.name||'')}"></label>
      <label class="cr32-field"><span>Fecha</span>
        <input name="date" type="date" required value="${safe(current?.date||'')}"></label>
      <label class="cr32-field"><span>Juego</span>
        <input name="game" maxlength="80" required value="${safe(current?.game||c.game||'')}"></label>
      <label class="cr32-field"><span>Pista (opcional)</span>
        <input name="track" maxlength="100" value="${safe(current?.track||'')}"></label>
      <label class="cr32-field"><span>Estado</span><select name="status">
        ${Object.entries(statusLabel).map(([key,label])=>`<option value="${key}" ${current?.status===key?'selected':(!current&&key==='proximo'?'selected':'')}>${safe(label)}</option>`).join('')}
      </select></label>
      <label class="cr32-field"><span>Uso de categorías</span><select name="categoryMode" id="cr32CategoryMode">
        <option value="inherit" ${inherited?'selected':''}>Heredar las del campeonato (${safe(champCategories(c).join(', ')||'ninguna')})</option>
        <option value="custom" ${!inherited?'selected':''}>Personalizar categorías para esta válida</option>
      </select></label>
      <div id="cr32ValidCategories" ${inherited?'hidden':''}>
        ${inputs('validCategory',categories(current)||[])}
      </div>
      <p class="cr32-tip">Sin categorías: todos los pilotos compiten en una clasificación GENERAL. Si defines categorías, cada piloto deberá pertenecer a una de ellas.</p>
      <label class="cr32-field"><span>Días máximos para recuperar</span>
        <input name="maxDays" type="number" min="0" max="60" required value="${safe(penalty.maxDays)}"></label>
      <label class="cr32-field"><span>Penalización</span><select name="mode">
        <option value="seconds" ${penalty.mode!=='position'?'selected':''}>Segundos por día</option>
        <option value="position" ${penalty.mode==='position'?'selected':''}>Posiciones por día</option>
      </select></label>
      <label class="cr32-field"><span>Segundos por día</span>
        <input name="secondsPerDay" type="number" min="0" max="10" step="0.001" required value="${safe(penalty.secondsPerDay)}"></label>
      <label class="cr32-field"><span>Posiciones por día</span>
        <input name="positionsPerDay" type="number" min="0" max="10" step="1" required value="${safe(penalty.positionsPerDay)}"></label>
      <button type="submit" class="champ-btn">Guardar válida en Firebase</button>
    `;
    holder.prepend(form);
    const champForm=document.createElement('form');
    champForm.id='cr32ChampCategories';champForm.className='admin-form';
    champForm.innerHTML=`<h3 class="cr32-subtitle">Categorías del campeonato</h3>
       <p class="cr32-tip">Entre cero y cuatro. Si no introduces ninguna, el campeonato tendrá una sola clasificación GENERAL. Las válidas pueden heredarlas o utilizar las suyas.</p>
       ${inputs('champCategory',champCategories(c))}
       <button type="submit" class="champ-btn muted">Guardar categorías del campeonato</button>`;
    holder.insertBefore(champForm,form);
    if(lastMessage)notice(lastMessage,lastError);

    const scored=vals.filter(v=>Array.isArray(v.laps)&&v.laps.length);
    if(scored.length){
      const div=document.createElement('div');div.id='cr32Scores';div.className='cr32-ranking';
      div.innerHTML='<h3>Clasificaciones por válida</h3>'+scored.map(v=>{
        const data=cr26Scores(v);
        const groups=groupName(c,v);
        return `<h4>${safe(v.name)} · ${safe(v.date)}</h4>${groups.map(cat=>
          `<p><strong>${safe(cat)}</strong> — ${data.filter(p=>p.category===cat).slice(0,3)
            .map(x=>safe(x.position)+'. '+safe(x.name)+' ('+x.points+' pts)').join(' · ')||'Sin vueltas'}</p>`).join('')}`;
      }).join('');
      holder.append(div);
    }
  }

  async function saveValida(event){
    event.preventDefault();event.stopPropagation();
    if(saving)return;
    const f=event.target,c=chosen();
    if(!c)return notice('Selecciona primero un campeonato.',true);
    const d=new FormData(f);
    const fields={
      name:clean(d.get('name')),date:clean(d.get('date')),game:clean(d.get('game')),
      track:clean(d.get('track')),status:clean(d.get('status'))
    };
    const penalty={
      maxDays:Number(d.get('maxDays')),
      mode:d.get('mode')==='position'?'position':'seconds',
      secondsPerDay:Number(d.get('secondsPerDay')),
      positionsPerDay:Number(d.get('positionsPerDay'))
    };
    let custom=null;
    try{
      if(!fields.name||!fields.game||!validDate(fields.date)||!Object.hasOwn(statusLabel,fields.status))
        throw Error('Faltan nombre, juego, fecha válida o estado.');
      if(!Number.isInteger(penalty.maxDays)||penalty.maxDays<0||penalty.maxDays>60||
        !Number.isFinite(penalty.secondsPerDay)||penalty.secondsPerDay<0||penalty.secondsPerDay>10||
        !Number.isInteger(penalty.positionsPerDay)||penalty.positionsPerDay<0||penalty.positionsPerDay>10)
        throw Error('Las penalizaciones están fuera del rango permitido.');
      if(d.get('categoryMode')==='custom')
        custom=readCategoryInputs(f,'validCategory');
    }catch(e){return notice(e.message,true)}
    const id=selectedId!=='__new__'?selectedId:uid();
    saving=true;notice('Guardando válida en Firebase…');
    try{
      await checkAdmin();
      const ref=doc(db,'campeonatos',c.id);
      await runTransaction(db,async tx=>{
        const snap=await tx.get(ref);
        if(!snap.exists())throw Error('El campeonato seleccionado no existe en Firebase.');
        const previous=getValidas(snap.data());
        const pos=previous.findIndex(v=>v.id===id);
        if(selectedId!=='__new__'&&pos<0)throw Error('La válida fue eliminada. Selecciona crear nueva válida.');
        const effective=custom ?? champCategories(snap.data());
        if(pos>=0){
          const old=previous[pos];
          const used=unique((old.laps||[]).map(l=>clean(l.category)).filter(Boolean));
          const allowed=effective.length?effective:['GENERAL'];
          if(used.some(cat=>!allowed.includes(cat)))
            throw Error('Hay vueltas registradas con otras categorías. No puedes eliminarlas sin corregir esos registros.');
        }
        const updated=previous.map(v=>({...v}));
        const patch={...fields,penalty};
        if(custom!==null)patch.categories=custom;
        if(pos>=0) {
          const merged={...updated[pos],...patch};
          if(custom===null)delete merged.categories;
          updated[pos]=merged;
        }else{
          updated.push({id,...patch,...(custom===null?{}:{categories:custom}),laps:[]});
        }
        tx.update(ref,{validas:updated,updatedAt:serverTimestamp()});
      });
      const snap=await getDoc(ref);
      if(!snap.exists()||!getValidas(snap.data()).some(v=>v.id===id&&v.name===fields.name&&v.date===fields.date))
        throw Error('No se pudo verificar el guardado en Firebase. Revisa permisos o conexión.');
      selectedId=id;cr26Selected=id;
      champs=champs.map(x=>x.id===c.id?{...snap.data(),id:c.id}:x);
      render();
      const year=fields.date.slice(0,4);
      const y=$('seasonSelect');
      if(y){
        if(![...y.options].some(o=>o.value===year))y.add(new Option(year,year));
        y.value=year;y.dispatchEvent(new Event('change'));
      }
      renderCalendar();
      notice('✓ Válida guardada y comprobada en Firebase. Fecha: '+fields.date+'.');
    }catch(e){
      console.error('CRONOS V32 guardado de válida',e);
      notice('NO SE GUARDÓ: '+(e.code||'error')+'\n'+e.message+
        (e.code==='permission-denied'?'\nDebes revisar las reglas Firestore: el usuario autorizado necesita permiso para actualizar validas y categories del campeonato.':''),true);
    }finally{saving=false;}
  }

  // Un solo cálculo para 0-4 categorías. Conserva las vueltas y penalizaciones.
  cr26Scores=function(v){
    const c=parentOf(v);
    const groups=c?groupName(c,v):['GENERAL'];
    const pen={...defaultPenalty,...(v.penalty||{})};
    const byPilot=new Map();
    for(const l of (v.laps||[])){
      if(l.valid===false||!valid(ms(l.time))||!l.licenseId)continue;
      const cat=groups.length===1&&groups[0]==='GENERAL'?'GENERAL':clean(l.category);
      if(!groups.includes(cat))continue;
      const days=Math.max(0,Math.floor(Number(l.daysLate)||0));
      const raw=ms(l.time),adjusted=raw+(pen.mode==='seconds'?Math.round(days*pen.secondsPerDay*1000):0);
      const key=cat+':'+l.licenseId,old=byPilot.get(key);
      const next={key:l.licenseId,name:l.name||l.licenseId,category:cat,
        raw,adjusted,days,places:pen.mode==='position'?days*pen.positionsPerDay:0};
      if(!old||next.adjusted<old.adjusted||(next.adjusted===old.adjusted&&days<old.days))byPilot.set(key,next);
    }
    const results=[];
    for(const cat of groups){
      const ordered=[...byPilot.values()].filter(p=>p.category===cat)
        .sort((a,b)=>a.adjusted-b.adjusted||a.name.localeCompare(b.name,'es'));
      if(pen.mode==='position'){
        for(const p of [...ordered].filter(x=>x.places>0)){
          const from=ordered.indexOf(p);
          if(from<0)continue;
          ordered.splice(from,1);
          ordered.splice(Math.min(from+p.places,ordered.length),0,p);
        }
      }
      ordered.forEach((p,i)=>results.push({...p,position:i+1,points:points[i]||0}));
    }
    return results;
  };

  // V26 genera el panel de gestión de forma dinámica; lo adaptamos en cada render.
  const oldDraw=cr26DrawAdmin;
  cr26DrawAdmin=function(...args){
    oldDraw.apply(this,args);
    renderManager();
    updateLapCategory();
  };

  function updateLapCategory(){
    const f=$('cr26LapForm'),c=chosen();
    if(!f||!c)return;
    const select=f.elements.namedItem('id');
    const v=getValidas(c).find(x=>x.id===select?.value);
    const categoriesToShow=groupName(c,v);
    const sel=f.elements.namedItem('category');
    if(!sel)return;
    const old=sel.value;
    sel.replaceChildren(...categoriesToShow.map(x=>new Option(x,x)));
    if(categoriesToShow.includes(old))sel.value=old;
  }

  $('adminLogged')?.addEventListener('change',event=>{
    if(event.target?.id==='cr32Select'){
      selectedId=event.target.value;
      cr26Selected=selectedId;
      renderAdmin();
    }
    if(event.target?.id==='cr32CategoryMode'){
      const block=$('cr32ValidCategories');
      if(block)block.hidden=event.target.value!=='custom';
    }
    if(event.target?.closest('#cr26LapForm')&&event.target.name==='id')
      updateLapCategory();
  });

  // CAPTURA EN WINDOW: ocurre antes de las capturas del DOCUMENT de V30/V31.
  // Impide que V26 intente guardar categorías personalizadas usando PRO/ROOKIE.
  window.addEventListener('submit',async e=>{
    const f=e.target;
    if(!(f instanceof HTMLFormElement))return;
    if(f.id==='cr32ValidForm'||f.id==='cr32ChampCategories'){
      e.preventDefault();e.stopImmediatePropagation();
      if(f.id==='cr32ValidForm')await saveValida(e);
      else await saveChampCategories(e);
      return;
    }
    if(f.id!=='cr26LapForm')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(saving)return;
    const c=chosen();
    if(!c)return notice('Selecciona un campeonato.',true);
    const d=new FormData(f),id=clean(d.get('id')),licenseId=clean(d.get('pilot')),
      category=clean(d.get('category')),time=clean(d.get('time')),
      date=clean(d.get('date'));
    const v=getValidas(c).find(x=>x.id===id);
    const pilot=profiles().find(x=>x.key===licenseId);
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Guayaquil',
      year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    if(!v||!pilot||!pilot.license||pilot.key!==pilot.license)
      return notice('Selecciona una válida y un piloto con licencia vinculada.',true);
    if(!groupName(c,v).includes(category))
      return notice('Selecciona una categoría válida para esta válida.',true);
    if(!valid(ms(time))||!validDate(date)||date>today)
      return notice('La vuelta o fecha no es válida.',true);
    const days=Math.max(0,Math.floor((Date.parse(date+'T00:00:00Z')-Date.parse(v.date+'T00:00:00Z'))/86400000));
    if(days>(v.penalty?.maxDays??0))
      return notice('El registro supera el plazo máximo de recuperación.',true);
    saving=true;notice('Guardando vuelta…');
    try{
      await checkAdmin();
      const ref=doc(db,'campeonatos',c.id),lapId=uid();
      await runTransaction(db,async tx=>{
        const snap=await tx.get(ref);
        if(!snap.exists())throw Error('Campeonato inexistente.');
        const vals=getValidas(snap.data()).map(x=>({...x}));
        const round=vals.find(x=>x.id===id);
        if(!round)throw Error('La válida ya no existe.');
        if(round.status==='proximo')throw Error('Pon la válida En curso antes de registrar vueltas.');
        if(!groupName(snap.data(),round).includes(category))
          throw Error('La categoría ya no es válida para este evento.');
        if((round.laps||[]).some(x=>x.licenseId===licenseId && x.category!==category))
          throw Error('Este piloto ya tiene tiempos registrados en otra categoría.');
        round.laps=[...(round.laps||[]),{id:lapId,licenseId,name:pilot.name,category,
          time,valid:d.has('valid'),registeredDate:date,daysLate:days,
          capturedAt:new Date().toISOString(),source:'admin'}];
        tx.update(ref,{validas:vals,updatedAt:serverTimestamp()});
      });
      const check=await getDoc(ref);
      if(!check.exists()||!getValidas(check.data()).some(x=>x.id===id&&(x.laps||[]).some(l=>l.id===lapId)))
        throw Error('No se verificó la vuelta guardada.');
      champs=champs.map(x=>x.id===c.id?{...check.data(),id:c.id}:x);
      render();notice('✓ Vuelta guardada correctamente en '+category+'.');
    }catch(err){console.error('CR32 guardar vuelta',err);notice('No se guardó la vuelta: '+(err.code||'')+' '+err.message,true);}
    finally{saving=false;}
  },true);


  // Planillas oficiales: las categorías dejan de estar limitadas a PRO y ROOKIE.
  const previousFinishSheet=renderFinishSheet;
  renderFinishSheet=function(c){
    if(c.grandFinal)return previousFinishSheet(c);
    const used=groupName(c,null),candidates=finishCandidates(c),saved=official(c),locked=closed(c);
    const groups=used.map(cat=>`<article class="champ-card"><h3>${safe(cat)}</h3>${
      table(['Posición','Piloto','Puntos'],points.map((pts,i)=>{
        const old=saved.find(r=>r.category===cat&&r.position===i+1);
        const options=[...candidates].sort((a,b)=>a[1].name.localeCompare(b[1].name,'es'))
          .map(([key,p])=>`<option value="${safe(key)}" ${old?.key===key?'selected':''}>${safe(p.name)} · ${safe(key)}</option>`).join('');
        return row([i+1,`<select name="${safe(cat)}-${i+1}" aria-label="${safe(cat)} posición ${i+1}" ${locked?'disabled':''}>
          <option value="">Sin piloto</option>${options}</select>`,pts]);
      }))}</article>`).join('');
    put('officialResultsContent',`<p class="hint">Categorías actuales: ${used.map(safe).join(', ')}.
      ${locked?'Reabre el campeonato para modificar resultados.':'Hasta 10 pilotos por categoría. Los puntos se asignan al guardar la planilla.'}</p>
      <form id="finishSheet" class="admin-form" data-champ="${safe(c.id)}"><div class="category-grid">${groups}</div>
        ${locked?'':'<div class="champ-action-row"><button class="champ-btn muted" type="submit" value="draft">Guardar borrador</button> <button class="champ-btn" type="submit" value="close">Guardar puntos y finalizar campeonato</button></div>'}</form>`);
  };
  finishRows=function(c,selections){
    const candidates=finishCandidates(c),used=new Set(),rows=[];
    for(const cat of groupName(c,null)){
      for(let i=0;i<points.length;i++){
        const key=selections[`${cat}-${i+1}`];if(!key)continue;
        if(used.has(key))throw Error('Un piloto no puede tener dos posiciones.');
        const p=candidates.get(key);if(!p)throw Error('Vincula la licencia del piloto.');
        used.add(key);
        rows.push({key,licenseId:key,name:p.name,category:cat,position:i+1,points:points[i]});
      }
    }
    return [...rows,...official(c).filter(r=>r.position>10&&!used.has(r.key)).map(r=>({...r,points:0}))];
  };

  // En el formulario de las disciplinas de Gran Final se ofrecen las categorías configuradas.
  const oldRenderAdmin=renderAdmin;
  renderAdmin=function(...args){
    const ret=oldRenderAdmin.apply(this,args);
    const c=chosen(),select=$('finalForm')?.elements?.namedItem('category');
    if(c&&select){
      const old=select.value,opts=groupName(c,null);
      select.replaceChildren(...opts.map(n=>new Option(n,n)));
      if(opts.includes(old))select.value=old;
    }
    return ret;
  };

  // Render público de válidas con las 0-4 categorías configuradas.
  card=function(c,detail){
    const base=cr26CardV25(c,detail);
    if(!detail||!getValidas(c).length)return base;
    const html=getValidas(c).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)))
      .map(v=>{
        const scores=cr26Scores(v),pen=v.penalty||{};
        const groups=groupName(c,v);
        return `<details class="champ-track" open><summary>🏁 ${safe(v.name)} · ${safe(v.date)} ·
          ${safe(statusLabel[v.status]||v.status)}</summary>
          <p>${safe(v.game||c.game)} · ${safe(v.track||'Pista por definir')}</p>
          ${groups.map(cat=>`<h4>${safe(cat)}</h4>${
            table(['Pos.','Piloto','Vuelta','Penalización','Tiempo ajustado','Puntos'],
              scores.filter(x=>x.category===cat).map(r=>row([
                r.position,safe(r.name),fmt(r.raw),
                pen.mode==='position'?(r.places?`+${r.places} posiciones`:'—'):
                  (r.days?`+${((r.adjusted-r.raw)/1000).toFixed(3)} s`:'—'),
                fmt(r.adjusted),r.points
              ])))}`).join('')}
          </details>`;
      }).join('');
    return base.replace(/<\/article>$/,html+'</article>');
  };

  // Guardado de resultados de Gran Final con categorías personalizadas.
  window.addEventListener('submit',async event=>{
    const form=event.target;
    if(!(form instanceof HTMLFormElement)||form.id!=='finalForm')return;
    event.preventDefault();event.stopImmediatePropagation();
    if(saving)return;
    const c=chosen(),d=new FormData(form);
    if(!c?.grandFinal)return notice('Selecciona un campeonato marcado como Gran Final.',true);
    const category=clean(d.get('category')),stage=clean(d.get('stage'));
    const position=Number(d.get('position')),entryIndex=Number(d.get('entry'));
    const entry=entries(c)[entryIndex];
    if(!groupName(c,null).includes(category)||!['f1','acc','rally'].includes(stage)||
      !Number.isInteger(position)||position<1||position>999||!entry?.p.licenseId)
      return notice('Datos de Gran Final inválidos. El piloto debe tener licencia.',true);
    saving=true;notice('Guardando resultado de Gran Final…');
    try{
      await checkAdmin();
      const ref=doc(db,'campeonatos',c.id),key=entry.p.licenseId;
      await runTransaction(db,async tx=>{
        const snap=await tx.get(ref);
        if(!snap.exists())throw Error('Campeonato inexistente.');
        const data=snap.data(),current=finalResults(data);
        if(!groupName(data,null).includes(category))throw Error('Categoría desactualizada.');
        const filtered=current.filter(r=>!(r.key===key&&r.stage===stage));
        if(filtered.some(r=>r.stage===stage&&r.category===category&&r.position===position))
          throw Error('Posición ya ocupada.');
        if(filtered.some(r=>r.key===key&&r.category!==category))
          throw Error('El piloto ya compite en otra categoría.');
        tx.update(ref,{finalResults:[...filtered,{key,licenseId:key,name:entry.p.name,
          category,stage,position,points:points[position-1]||0}],updatedAt:serverTimestamp()});
      });
      const snapshot=await getDoc(ref);
      if(!snapshot.exists()||!finalResults(snapshot.data()).some(r=>
        r.key===key&&r.stage===stage&&r.category===category&&r.position===position))
        throw Error('Firebase no confirmó el resultado.');
      champs=champs.map(x=>x.id===c.id?{...snapshot.data(),id:c.id}:x);
      render();notice('✓ Resultado de Gran Final guardado en '+category+'.');
    }catch(error){console.error('CR32 Gran Final',error);
      notice('No se guardó: '+(error.code||'')+' '+error.message,true);}
    finally{saving=false;}
  },true);

  // Primer render. Los cambios de Firestore también reactivan el render normal.
  if(admin) renderAdmin();
})();
/* ==============================================================
   CRONOS RACING V34 — NÚMERO DE PILOTO ÚNICO CR-000, CR-001...
   PEGAR UNA SOLA VEZ AL FINAL DE sitio/assets/js/campeonatos.js
   Conserva licencia deportiva, vueltas, categorías y resultados.
   Los números se guardan en pilotNumber y el registro maestro
   en crPilotNumberRegistry dentro de un campeonato existente.
   ============================================================== */

import {
  getDocsFromServer as cr34GetDocsFromServer
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

(() => {
  'use strict';

  if (document.getElementById('cr34NumberStyle')) return;

  const style = document.createElement('style');
  style.id = 'cr34NumberStyle';
  style.textContent = `
    #cr34Tools{margin:12px 0;padding:16px;border:1px solid #3a607f;
      background:#0a1828;border-radius:13px}
    #cr34Tools h3{margin:0 0 8px;font-size:20px;color:#fff}
    #cr34Tools p{font-size:13px;color:#c0d2e4;margin:8px 0}
    #cr34Tools button{background:#e11939;color:#fff;border:0;
      border-radius:9px;padding:10px 15px;cursor:pointer;font-weight:900}
    #cr34Tools button:disabled{opacity:.55;cursor:wait}
    #cr34Status{font-size:13px;white-space:pre-wrap;padding:10px;
      border-radius:9px;border:1px solid #365c78;margin-top:12px}
    #cr34Status[data-error="true"]{color:#ffcfda;border-color:#e24c62}
    #pilotRegister .cr34-number-field{margin:10px 0;display:grid;gap:8px}
    #pilotRegister .cr34-number-field select{width:100%}
    .cr34-number{color:#85ccff;font-weight:900;font-size:12px;
      margin-left:7px;white-space:nowrap}
  `;
  document.head.append(style);

  const N = n => 'CR-' + String(n).padStart(3, '0');
  const numberPattern = /^CR-(\d{3,})$/;
  const clean = value => String(value ?? '').trim();
  const norm = value => clean(value).normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/\s+/g,' ');
  const validNumber = x => numberPattern.test(clean(x)) && Number.isSafeInteger(Number(clean(x).slice(3)));
  const identity = p => p.licenseId
    ? 'lic:' + norm(p.licenseId)
    : 'name:' + norm(p.name);
  const refFor = id => doc(db,'campeonatos',id);
  let working = false;
  let registry = {};
  let lastReported = '';

  // Siempre se recorren tanto las listas actuales como los grupos antiguos.
  function eachPilot(c, fn) {
    for (const t of c.tracks || []) {
      for (const p of t.pilots || []) fn(p,c,t);
      for (const g of t.groups || [])
        for (const p of g.pilots || []) fn(p,c,t);
    }
    for (const v of c.validas || []) {
      for (const p of v.laps || []) fn(p,c,v);
      for (const p of v.officialResults || []) fn(p,c,v);
    }
    for (const p of c.officialResults || []) fn(p,c,null);
    for (const p of c.finalResults || []) fn(p,c,null);
  }

  function allPilots(data) {
    const array = [];
    for (const c of data) eachPilot(c,p=>{
      if (clean(p.name)) array.push(p);
    });
    return array;
  }

  function usedNumbers(data, saved={}) {
    const used = new Set();
    for (const x of Object.values(saved))
      if(validNumber(x)) used.add(x);
    for (const p of allPilots(data))
      if(validNumber(p.pilotNumber)) used.add(p.pilotNumber);
    return used;
  }

  function nextFree(used) {
    for(let i=0;i<=999999;i++){
      const n=N(i);
      if(!used.has(n)) return n;
    }
    throw Error('No quedan números libres dentro del rango permitido.');
  }

  function cloneTracks(c) {
    return (c.tracks||[]).map(t=>({
      ...t,
      ...(Array.isArray(t.pilots)?{
        pilots:t.pilots.map(p=>({...p}))
      }:{}),
      ...(Array.isArray(t.groups)?{
        groups:t.groups.map(g=>({
          ...g,
          ...(Array.isArray(g.pilots)?{
            pilots:g.pilots.map(p=>({...p}))
          }:{})
        }))
      }:{})
    }));
  }

  // Devuelve identidad -> número, combinando datos públicos y maestro.
  function visibleNumbers() {
    const map = new Map();
    for (const [id,n] of Object.entries(registry))
      if(validNumber(n)) map.set(id,n);
    for (const c of champs) eachPilot(c,p=>{
      if(validNumber(p.pilotNumber)) map.set(identity(p),p.pilotNumber);
    });
    return map;
  }

  function report(message, error=false) {
    lastReported = message;
    const status = $('cr34Status');
    if(status){
      status.textContent=message;
      status.dataset.error=String(error);
    }
    if(error) console.error('CRONOS NÚMEROS:',message);
  }

  // El registro maestro se guarda en un documento ya existente de campeonatos.
  function masterOf(data) {
    const withMaster=data.filter(c=>
      c.crPilotNumberRegistry && typeof c.crPilotNumberRegistry==='object');
    const chosenMaster=(withMaster.length?withMaster:data)
      .slice().sort((a,b)=>a.id.localeCompare(b.id))[0];
    if(!chosenMaster) throw Error('Crea al menos un campeonato antes de asignar números.');
    return chosenMaster;
  }

  // Un único proceso transaccional asigna números a los pilotos ya inscritos.
  async function synchronizeExisting() {
    if(working) return;
    if(!admin || !auth.currentUser)
      return report('Inicia sesión como administrador.',true);
    working=true;
    const button=$('cr34Sync');
    if(button) button.disabled=true;
    report('Leyendo pilotos y comprobando números disponibles…');
    try {
      const snapshot=await cr34GetDocsFromServer(collection(db,'campeonatos'));
      const ids=snapshot.docs.map(x=>x.id).sort();
      if(!ids.length)throw Error('No existen campeonatos.');
      const references=ids.map(refFor);
      let updated=0,persons=0,masterRegistry={};

      await runTransaction(db,async tx=>{
        // Firestore exige leer todos los documentos ANTES de las escrituras.
        const snaps=[];
        for(const ref of references) snaps.push(await tx.get(ref));
        const documents=snaps.filter(s=>s.exists()).map(s=>({id:s.id,...s.data()}));
        const master=masterOf(documents);
        const oldRegistry=master.crPilotNumberRegistry||{};
        const map={...oldRegistry};
        const used=usedNumbers(documents,map);

        // Conservar los números ya válidos sin duplicarlos entre identidades.
        const ownership=new Map();
        for(const [id,num] of Object.entries(map)){
          if(!validNumber(num)||ownership.has(num)&&ownership.get(num)!==id){
            delete map[id];
          }else ownership.set(num,id);
        }
        for(const p of allPilots(documents)){
          const id=identity(p),num=p.pilotNumber;
          if(validNumber(num) && !map[id] &&
              (!ownership.has(num)||ownership.get(num)===id)){
            map[id]=num;ownership.set(num,id);
          }
        }
        // Apartar únicamente los números que realmente están asignados.
        const assigned=new Set(Object.values(map).filter(validNumber));
        const sortedPilots=allPilots(documents).sort(
          (a,b)=>norm(a.name).localeCompare(norm(b.name),'es'));
        for(const p of sortedPilots){
          const id=identity(p);
          if(!map[id]) {
            const num=nextFree(assigned);
            map[id]=num;
            assigned.add(num);
            ownership.set(num,id);
          }
        }

        const byId=new Map(documents.map(c=>[c.id,c]));
        for(const snap of snaps){
          if(!snap.exists())continue;
          const c=byId.get(snap.id);
          let changed=false;
          const tracks=cloneTracks(c);
          for(const t of tracks){
            const arrays=[
              ...(Array.isArray(t.pilots)?[t.pilots]:[]),
              ...(t.groups||[]).map(g=>g.pilots||[])
            ];
            for(const list of arrays) for(const p of list){
              if(!clean(p.name))continue;
              const expected=map[identity(p)];
              if(p.pilotNumber!==expected){
                p.pilotNumber=expected;changed=true;updated++;
              }
            }
          }
          // Incluye participantes que solo existen en vueltas de válidas
          // y en resultados oficiales, además de las pistas.
          const validas=(c.validas||[]).map(v=>({
            ...v,
            ...(Array.isArray(v.laps)?{laps:v.laps.map(p=>({...p}))}:{}),
            ...(Array.isArray(v.officialResults)?{
              officialResults:v.officialResults.map(p=>({...p}))
            }:{})
          }));
          const officialResults=(c.officialResults||[]).map(p=>({...p}));
          const finalResults=(c.finalResults||[]).map(p=>({...p}));
          const extras=[
            ...validas.flatMap(v=>[...(v.laps||[]),...(v.officialResults||[])]),
            ...officialResults,...finalResults
          ];
          for(const p of extras){
            if(!clean(p.name))continue;
            const expected=map[identity(p)];
            if(p.pilotNumber!==expected){
              p.pilotNumber=expected;changed=true;updated++;
            }
          }
          const patch={};
          if(changed){
            patch.tracks=tracks;
            if(Array.isArray(c.validas))patch.validas=validas;
            if(Array.isArray(c.officialResults))patch.officialResults=officialResults;
            if(Array.isArray(c.finalResults))patch.finalResults=finalResults;
          }
          if(c.id===master.id &&
              JSON.stringify(c.crPilotNumberRegistry||{})!==JSON.stringify(map)){
            patch.crPilotNumberRegistry=map;
          }
          if(Object.keys(patch).length) {
            patch.updatedAt=serverTimestamp();
            tx.update(refFor(c.id),patch);
          }
        }
        persons=Object.keys(map).length;
        masterRegistry=map;
      });
      registry=masterRegistry;
      report(`✓ Numeración sincronizada. ${persons} pilotos identificados; ${updated} registros actualizados. Los tiempos y resultados se conservaron.`);
      render();
    }catch(err){
      report('No se pudieron asignar los números: '+(err.code||'error')+
        ' · '+err.message,true);
    }finally{
      working=false;
      if(button?.isConnected)button.disabled=false;
    }
  }

  function decorateAdmin() {
    if(!admin)return;
    const logged=$('adminLogged');
    if(!logged)return;

    let host=$('cr34Tools');
    if(!host){
      host=document.createElement('section');
      host.id='cr34Tools';
      host.innerHTML=`<h3>🔢 Numeración oficial de pilotos</h3>
        <p>Formato CR-000, CR-001… Los números no reemplazan la licencia deportiva ni borran tiempos.</p>
        <button type="button" id="cr34Sync">Asignar números a los pilotos existentes</button>
        <p id="cr34Status" role="status" aria-live="polite"></p>`;
      const session=logged.querySelector('.admin-session');
      if(session)session.after(host);else logged.prepend(host);
      $('cr34Sync').addEventListener('click',()=>void synchronizeExisting());
      if(lastReported)report(lastReported);
    }

    const f=$('pilotRegister');
    if(!f)return;
    let select=$('cr34PilotNumber');
    if(!select) {
      const label=document.createElement('label');
      label.className='cr34-number-field';
      label.textContent='Número oficial de piloto (opcional)';
      select=document.createElement('select');
      select.name='cr34Number';
      select.id='cr34PilotNumber';
      label.append(select);
      const manual=document.createElement('input');
      manual.type='number';
      manual.name='cr34ManualNumber';
      manual.id='cr34ManualNumber';
      manual.min='0';manual.max='999999';manual.step='1';
      manual.placeholder='O escribe un número: 0, 25, 150… (opcional)';
      label.append(manual);
      const save=f.querySelector('button[type="submit"],button:not([type])');
      if(save)save.before(label);else f.append(label);
    }
    const previous=select.value||'';
    const busyNumbers=usedNumbers(champs,registry);
    const options=[new Option('Automático — siguiente número libre','')];
    for(let i=0,n=0;i<=999999 && n<80;i++){
      const value=N(i);
      if(!busyNumbers.has(value)){
        options.push(new Option(value,value));n++;
      }
    }
    select.replaceChildren(...options);
    if(options.some(x=>x.value===previous))select.value=previous;
  }

  // Agregamos el identificador visible a las fichas del directorio.
  function decorateDirectory() {
    const numbers=visibleNumbers();
    for(const el of document.querySelectorAll('.pilot-card[data-profile]')){
      const key=el.dataset.profile;
      const p=profiles().find(x=>x.key===key);
      if(!p)continue;
      let num=numbers.get(p.license?'lic:'+norm(p.license):'name:'+norm(p.name));
      if(!num) num=p.entries?.map(e=>e.p.pilotNumber).find(validNumber);
      if(!num)continue;
      let span=el.querySelector('.cr34-number');
      if(!span){
        span=document.createElement('span');
        span.className='cr34-number';el.append(span);
      }
      span.textContent=num;
    }
    // También en tablas de vueltas, ranking y resultados (sin duplicar).
    for(const el of document.querySelectorAll('.pilot-link[data-profile]')){
      const key=el.dataset.profile;
      const person=profiles().find(p=>p.key===key);
      if(!person)continue;
      const num=numbers.get(person.license?'lic:'+norm(person.license):'name:'+norm(person.name))||
        person.entries?.map(e=>e.p.pilotNumber).find(validNumber);
      if(!num)continue;
      let span=el.querySelector('.cr34-number');
      if(!span){span=document.createElement('span');span.className='cr34-number';el.append(span);}
      span.textContent=num;
    }
  }

  const oldRenderAdmin=renderAdmin;
  renderAdmin=function(...args){
    const r=oldRenderAdmin.apply(this,args);
    decorateAdmin();
    return r;
  };

  const oldRenderProfiles=renderProfiles;
  renderProfiles=function(...args){
    const r=oldRenderProfiles.apply(this,args);
    decorateDirectory();
    return r;
  };

  // CAPTURA de registro de pilotos antes del manejador original.
  // No modifica otros formularios ni inscripciones externas.
  window.addEventListener('submit', e=>{
    const f=e.target;
    if(!(f instanceof HTMLFormElement)||f.id!=='pilotRegister')return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(working)return;
    const c=chosen();
    if(!c||!admin||!auth.currentUser)
      return report('Inicia sesión y selecciona un campeonato.',true);
    const data=new FormData(f);
    const name=clean(data.get('name'));
    const licenseId=clean(data.get('license')).toUpperCase();
    const trackId=clean(data.get('track'));
    const manual=clean(data.get('cr34ManualNumber'));
    const requested=manual!=='' ? N(Number(manual)) : clean(data.get('cr34Number'));
    if(manual!==''&&(!/^\d+$/.test(manual)||!Number.isSafeInteger(Number(manual))||
       Number(manual)<0||Number(manual)>999999))
      return report('Introduce un número entero entre 0 y 999999.',true);
    if(!name||!trackId)return report('Completa el nombre y la pista.',true);
    if(licenseId&&!/^CR-[A-Z0-9-]{3,37}$/.test(licenseId))
      return report('Licencia deportiva inválida.',true);
    const idForPilot=identity({name,licenseId});
    working=true;
    report('Registrando piloto y reservando número…');
    (async()=>{
      try{
        // Se comprueba el maestro global; además se revisan las inscripciones.
        const list=await cr34GetDocsFromServer(collection(db,'campeonatos'));
        const docs=list.docs.map(d=>({id:d.id,...d.data()}));
        const master=masterOf(docs);
        const target=refFor(c.id),masterRef=refFor(master.id);
        let assigned='';
        await runTransaction(db,async tx=>{
          const main=await tx.get(masterRef);
          const targetSnap=master.id===c.id?main:await tx.get(target);
          if(!main.exists()||!targetSnap.exists())
            throw Error('Campeonato inexistente.');
          const old={...main.data().crPilotNumberRegistry};
          const used=usedNumbers(docs,old);
          const recorded=old[idForPilot];
          const numbersToIdentity=new Map(Object.entries(old).map(([key,n])=>[n,key]));
          const samePerson=allPilots(docs).find(p=>identity(p)===idForPilot&&validNumber(p.pilotNumber));
          if(samePerson&&!recorded)old[idForPilot]=samePerson.pilotNumber;
          if(old[idForPilot]){
            assigned=old[idForPilot];
            if(requested&&requested!==assigned)
              throw Error('Este piloto ya tiene asignado el número '+assigned+'.');
          }else if(requested){
            if(!validNumber(requested)||used.has(requested)||
              numbersToIdentity.has(requested))
              throw Error('El número '+requested+' no está disponible.');
            assigned=requested;old[idForPilot]=assigned;
          }else {
            assigned=nextFree(used);
            old[idForPilot]=assigned;
          }
          const record={id:c.id,...targetSnap.data()};
          if(record.status==='finalizado')
            throw Error('Reabre el campeonato antes de registrar pilotos.');
          const tracks=cloneTracks(record),track=tracks.find(x=>x.id===trackId);
          if(!track)throw Error('La pista seleccionada ya no existe.');
          const existing=allPilots([record]).find(p=>
            identity(p)===idForPilot && (record.tracks||[]).find(t=>t.id===trackId&&
              [...(t.pilots||[]),...(t.groups||[]).flatMap(g=>g.pilots||[])]
                .some(x=>identity(x)===idForPilot)));
          if(existing)throw Error('Este piloto ya está registrado en el campeonato.');
          if(!Array.isArray(track.pilots))track.pilots=[];
          track.pilots.push({
            id:uid(),name,laps:[],pilotNumber:assigned,
            ...(licenseId?{licenseId}:{})
          });
          if(master.id===c.id){
            tx.update(target,{
              tracks,crPilotNumberRegistry:old,
              updatedAt:serverTimestamp()
            });
          }else{
            tx.update(masterRef,{
              crPilotNumberRegistry:old,updatedAt:serverTimestamp()
            });
            tx.update(target,{tracks,updatedAt:serverTimestamp()});
          }
          registry=old;
        });
        report(`✓ Piloto registrado: ${name} — ${assigned}.`);
        f.reset();
        render();
      }catch(err){
        report('No se guardó el piloto: '+(err.code||'error')+' · '+err.message,true);
      }finally{working=false;}
    })();
  },true);

  // Cargar el registro público si está disponible en los campeonatos.
  function refreshRegistry(){
    for(const c of champs){
      if(c.crPilotNumberRegistry&&typeof c.crPilotNumberRegistry==='object'){
        registry={...c.crPilotNumberRegistry};
        break;
      }
    }
  }
  const oldRender=render;
  render=function(...args){
    const r=oldRender.apply(this,args);
    refreshRegistry();
    decorateAdmin();
    decorateDirectory();
    return r;
  };
  refreshRegistry();
  if(admin)decorateAdmin();
  decorateDirectory();
})();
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
