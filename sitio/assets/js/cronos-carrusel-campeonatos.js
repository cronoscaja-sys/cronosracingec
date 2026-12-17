/* CRONOS RACING V29 — diapositivas dinámicas de campeonatos y Gran Final.
   Instalar en sitio/assets/js/cronos-carrusel-campeonatos.js.
   Lee solamente Firestore; no altera los resultados ni los campeonatos. */
import {initializeApp, getApp, getApps} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getFirestore, collection, onSnapshot} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const config = {
  apiKey: 'AIzaSyCoKEKqgzYSiCGd-FoFdH6p_5PbDWil8zo',
  authDomain: 'cronos-racing.firebaseapp.com',
  projectId: 'cronos-racing',
  storageBucket: 'cronos-racing.firebasestorage.app',
  messagingSenderId: '282283581966',
  appId: '1:282283581966:web:e70b06ab7e7a0a8686925f'
};
const app = getApps().length ? getApp() : initializeApp(config);
const db = getFirestore(app);
const root = document.querySelector('[data-featured-slider]');
const anchor = root?.querySelector('.featured-arrow.prev');
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g,
  ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const topThree = values => values.sort((a,b) => b.points-a.points || a.name.localeCompare(b.name,'es')).slice(0,3);
const yearOf = value => String(value?.date || '').slice(0,4);
const validas = champ => Array.isArray(champ.validas) ? champ.validas : [];
const status = s => ({proximo:'Próximo',en_curso:'En curso',finalizado:'Finalizado'})[s] || 'Programado';
const medals = ['🥇','🥈','🥉'];
const points = [25,18,15,12,10,8,6,4,2,1];
const timeMs = input => {
  const m = /^(\d{1,3}):([0-5]\d)\.(\d{3})$/.exec(String(input ?? ''));
  return m ? Number(m[1])*60000+Number(m[2])*1000+Number(m[3]) : Infinity;
};
const fmtTime = milliseconds => Number.isFinite(milliseconds)
  ? `${String(Math.floor(milliseconds/60000)).padStart(2,'0')}:${String(Math.floor(milliseconds%60000/1000)).padStart(2,'0')}.${String(milliseconds%1000).padStart(3,'0')}` : '—';
const formatDate = text => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(text || ''))) return 'Por confirmar';
  return new Date(text+'T12:00:00').toLocaleDateString('es-EC',{day:'numeric',month:'long',year:'numeric'});
};
const isGeneral = c => c.isGeneral === true || c.generalChampionship === true ||
  /campeonato\s+(general|anual)|temporada\s+cronos/i.test(c.name || '');
const safePhoto = value => /^https:\/\/[^\s<>"']+$/i.test(String(value || '')) ? value : '';
let championships = [], photos = new Map();

function addScore(map, raw, value = raw?.points) {
  const key = String(raw?.key || raw?.licenseId || raw?.pilotId || raw?.name || '').trim();
  if (!key) return;
  let entry = map.get(key);
  if (!entry) {
    entry = {key, name:String(raw?.name || key), category:String(raw?.category || ''), points:0};
    map.set(key,entry);
  }
  entry.points += Math.max(0,number(value));
  if (!entry.category && raw?.category) entry.category = String(raw.category);
}
function resultFromValidas(v) {
  // Mantiene la regla V26: una mejor vuelta válida por licencia y categoría.
  const penalty = v.penalty || {};
  const secs = Math.max(0,number(penalty.secondsPerDay));
  const slots = Math.max(0,Math.floor(number(penalty.positionsPerDay)));
  const positionMode = penalty.mode === 'position';
  const best = new Map();
  for (const l of (v.laps || [])) {
    if (l.valid === false || !l.licenseId) continue;
    const original = timeMs(l.time);
    if (!Number.isFinite(original) || original <= 0) continue;
    const delay = Math.max(0,Math.floor(number(l.daysLate)));
    const adjusted = original + (positionMode ? 0 : Math.round(delay * secs * 1000));
    const id = String(l.licenseId);
    const prev = best.get(id);
    if (!prev || adjusted < prev.adjusted) {
      best.set(id,{key:id,name:l.name || id,category:l.category || 'PRO',adjusted,places:positionMode?delay*slots:0});
    }
  }
  const result = [];
  for (const cat of ['PRO','ROOKIE']) {
    const arr = [...best.values()].filter(p=>p.category===cat)
      .sort((a,b)=>a.adjusted-b.adjusted || a.name.localeCompare(b.name,'es'));
    if (positionMode) {
      for (const pilot of arr.filter(p=>p.places > 0)) {
        const index = arr.indexOf(pilot);
        arr.splice(index,1);
        arr.splice(Math.min(index + pilot.places,arr.length),0,pilot);
      }
    }
    arr.forEach((p,i)=>result.push({...p,points:points[i] || 0}));
  }
  return result;
}
function accumulatedFromValidas(c) {
  const scores = new Map();
  for (const v of validas(c).filter(v=>v.status==='finalizado')) {
    for (const r of resultFromValidas(v)) addScore(scores,r,r.points);
  }
  return [...scores.values()];
}
function officialScores(c) {
  const scores = new Map();
  for (const r of (Array.isArray(c.officialResults)?c.officialResults:[])) addScore(scores,r);
  return [...scores.values()];
}
function overallScores(champs) {
  const scores = new Map();
  for (const c of champs) {
    if (c.grandFinal === true) continue;
    if (c.seasonRound === true && c.status === 'finalizado') {
      for (const r of officialScores(c)) addScore(scores,r);
    }
    if (isGeneral(c)) {
      for (const r of accumulatedFromValidas(c)) addScore(scores,r);
      if (c.seasonRound !== true && c.status === 'finalizado') {
        for (const r of officialScores(c)) addScore(scores,r);
      }
    }
  }
  return [...scores.values()];
}
function bestSingleTrack(c) {
  const tracks = Array.isArray(c.tracks) ? c.tracks : [];
  if (tracks.length !== 1) return [];
  const t = tracks[0];
  const pilots = [...(t.pilots || []),...(t.groups || []).flatMap(g=>g.pilots || [])];
  const seen = new Set(), bests=[];
  for (const p of pilots) {
    const key = String(p.licenseId || p.id || p.name || '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const best = Math.min(Infinity,...(p.laps || []).map(timeMs));
    if (Number.isFinite(best)) bests.push({key,name:p.name||key,category:'',time:best});
  }
  return bests.sort((a,b)=>a.time-b.time).slice(0,3);
}
function championshipScores(c) {
  if (validas(c).length) return accumulatedFromValidas(c);
  if (c.officialResults?.length) return officialScores(c);
  return bestSingleTrack(c);
}
function finalScores(finalChamp) {
  const map = new Map();
  for (const r of (finalChamp?.finalResults || [])) addScore(map,r);
  return [...map.values()];
}
function renderList(scores, type='points') {
  if (!scores.length) return '<p class="crc-empty">Aún no hay resultados registrados.</p>';
  const results = type === 'time' ? scores.slice(0,3) : topThree([...scores]);
  return `<ol class="crc-podium">${results.map((p,i)=>{
    const photo=safePhoto(photos.get(p.key));
    const badge = photo ? `<img src="${escapeHTML(photo)}" alt="Fotografía de ${escapeHTML(p.name)}" loading="lazy">`
      : `<span class="crc-initials">${escapeHTML(p.name.trim().slice(0,2).toUpperCase())}</span>`;
    return `<li><span class="crc-medal">${medals[i]}</span><span class="crc-face">${badge}</span>
      <span class="crc-driver"><strong>${escapeHTML(p.name)}</strong>${p.category?`<small>${escapeHTML(p.category)}</small>`:''}</span>
      <b class="crc-score">${type==='time'?escapeHTML(fmtTime(p.time)):`${escapeHTML(p.points)} pts`}</b></li>`;
  }).join('')}</ol>`;
}
function renderPodium(scores, type='points') {
  const categories=[...new Set(scores.map(x=>x.category).filter(c=>c==='PRO'||c==='ROOKIE'))];
  if (type==='points' && categories.length>1) {
    return `<div class="crc-category-grid">${categories.map(cat=>`<div><span class="crc-cat">${cat}</span>${renderList(scores.filter(p=>p.category===cat),type)}</div>`).join('')}</div>`;
  }
  return renderList(scores,type);
}
function nextRound(c) {
  return [...validas(c)].filter(v=>v.status!=='finalizado' && v.date)
    .sort((a,b)=>String(a.date).localeCompare(String(b.date)))[0];
}
function championshipLink(c) {
  return `campeonatos.html?live=1&champ=${encodeURIComponent(c.id)}&season=${encodeURIComponent(yearOf(c))}`;
}
function makeSlide(kind, c, season) {
  const slide=document.createElement('article');
  slide.className='featured-slide crc-slide';
  slide.dataset.crcSlide=kind==='final'?'final':kind==='general'?'general':c.id;
  const title=kind==='general'?'Campeonato general':kind==='final'?'Gran Final Cronos':c.name;
  const label=kind==='general'?'RANKING DE TEMPORADA':kind==='final'?'LA DEFINICIÓN DEL CAMPEONATO':'CAMPEONATO CRONOS RACING';
  const special=kind==='final';
  const upcoming=c && kind==='champ' ? nextRound(c) : null;
  const details=c && (c.date || '') || '';
  const entries=kind==='general'?overallScores(championships.filter(x=>yearOf(x)===season)):
    special?finalScores(c):championshipScores(c);
  const isLapOnly=kind==='champ' && !validas(c).length && !(c.officialResults||[]).length &&
    Array.isArray(c.tracks) && c.tracks.length===1;
  const subtitle=kind==='general'?`Temporada ${season} · puntos acumulados`:
    special?(c?`${formatDate(c.date)} · ${status(c.status)}`:'Fecha pendiente de confirmar'):
    `${formatDate(details)} · ${status(c.status)}`;
  const url=kind==='champ'?championshipLink(c):
    kind==='final'?'campeonatos.html#gran-final':'campeonatos.html#ranking-anual';
  const extra=upcoming?`<p class="crc-next">📅 Próxima válida: <b>${escapeHTML(upcoming.name)}</b> · ${escapeHTML(formatDate(upcoming.date))}</p>`:
    (c?.game?`<p class="crc-next">🎮 ${escapeHTML(c.game)}</p>`:'');
  slide.innerHTML=`<div class="crc-art" aria-hidden="true"></div><div class="crc-layout">
    <div class="crc-heading"><span class="crc-kicker">${label}</span><h3>${escapeHTML(title)}</h3>
    <p>${escapeHTML(subtitle)}</p>${extra}<a class="crc-link" href="${url}">${special?'Ver Gran Final':kind==='general'?'Ver ranking anual':'Ver campeonato'} ↗</a></div>
    <div class="crc-standing"><strong class="crc-standing-title">${special?'Clasificación Gran Final':isLapOnly?'Mejores vueltas':'TOP 3 · CLASIFICACIÓN'}</strong>
      ${kind==='final'&&!c?'<p class="crc-empty">La Gran Final todavía no está registrada.</p>':renderPodium(entries,isLapOnly?'time':'points')}</div>
  </div>`;
  return slide;
}
function chooseSeason() {
  const years=[...new Set(championships.flatMap(c=>[yearOf(c),...validas(c).map(yearOf)]).filter(y=>/^20\d{2}$/.test(y)))].sort();
  const now=new Date().getFullYear();
  return years.includes(String(now+1))?String(now+1):years.filter(y=>Number(y)>=now).at(-1)||years.at(-1)||String(now);
}
function updateSlides() {
  if(!root||!anchor)return;
  root.querySelectorAll('[data-crc-slide]').forEach(n=>n.remove());
  const season=chooseSeason();
  const current=championships.filter(c=>yearOf(c)===season || validas(c).some(v=>yearOf(v)===season));
  const general=makeSlide('general',null,season);
  root.insertBefore(general,anchor);
  for (const c of current.filter(c=>c.grandFinal!==true).sort((a,b)=>String(a.date).localeCompare(String(b.date)))) {
    root.insertBefore(makeSlide('champ',c,season),anchor);
  }
  const final=current.find(c=>c.grandFinal===true) || null;
  root.insertBefore(makeSlide('final',final,season),anchor);
  // El controlador del carrusel en app.js observa estos cambios y reconstruye los puntos.
}
const style=document.createElement('style');
style.textContent=`
  .featured-slider:has(.crc-slide){height:440px}
  .crc-slide{color:#fff;background:#07101f;overflow:hidden}
  .crc-slide::after{background:linear-gradient(90deg,rgba(3,6,12,.96),rgba(7,15,30,.88) 65%,rgba(11,24,45,.7));z-index:0}
  .crc-art{position:absolute;inset:0;background:radial-gradient(circle at 82% 48%,rgba(17,104,209,.32),transparent 45%),radial-gradient(circle at 20% 80%,rgba(236,25,47,.16),transparent 45%),url('assets/images/hero.jpg') center/cover;opacity:.35}
  .crc-layout{position:relative;z-index:2;display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,.86fr);align-items:center;gap:24px;max-width:1200px;height:100%;padding:44px 88px;margin:0 auto}
  .crc-heading{min-width:0}
  .crc-kicker{font-size:11px;font-weight:900;letter-spacing:.19em;color:#f65263}
  .crc-heading h3{font-size:clamp(26px,3.3vw,52px);line-height:1.05;margin:9px 0 12px;color:#fff;overflow-wrap:anywhere}
  .crc-heading p{color:#c2d0e0;font-size:14px;margin:5px 0 10px}
  .crc-next{margin:9px 0 16px!important}
  .crc-link{display:inline-flex;margin-top:12px;padding:10px 18px;color:white;background:#e51b32;border-radius:9px;font-size:12px;font-weight:900;text-transform:uppercase}
  .crc-standing{background:rgba(3,8,17,.86);border:1px solid rgba(119,156,201,.35);border-radius:15px;padding:17px 19px;min-width:0;max-height:340px;overflow:auto}
  .crc-standing-title{display:block;font-size:13px;letter-spacing:.12em;color:#eaf3ff;margin-bottom:10px}
  .crc-podium{list-style:none;margin:0;padding:0}
  .crc-podium li{display:flex;align-items:center;gap:9px;border-bottom:1px solid rgba(181,201,231,.15);padding:9px 0}
  .crc-podium li:last-child{border-bottom:0}
  .crc-medal{font-size:22px;width:28px;flex:none}
  .crc-face,.crc-face img,.crc-initials{width:36px;height:36px;flex:none;border-radius:50%}
  .crc-face img{object-fit:cover}
  .crc-initials{display:grid;place-items:center;background:#263d60;font-size:12px;font-weight:900}
  .crc-driver{display:flex;flex-direction:column;min-width:0;flex:1;font-size:13px}
  .crc-driver strong{overflow-wrap:anywhere;line-height:1.25}
  .crc-driver small{color:#93bedf;font-size:10px}
  .crc-score{color:#75f4b4;font-size:13px;white-space:nowrap}
  .crc-empty{font-size:14px;color:#bed0e4;margin:10px 0}
  .crc-category-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
  .crc-category-grid .crc-medal{font-size:17px;width:22px}
  .crc-category-grid .crc-face,.crc-category-grid .crc-face img,.crc-category-grid .crc-initials{width:29px;height:29px}
  .crc-category-grid .crc-driver{font-size:11px}
  .crc-category-grid .crc-score{font-size:11px}
  .crc-cat{display:inline-block;font-size:11px;font-weight:900;color:#84b8ff;margin:0 0 4px}
  @media(max-width:800px){
    .featured-slider:has(.crc-slide){height:530px}
    .crc-layout{grid-template-columns:1fr;gap:10px;align-content:center;padding:36px 48px 36px}
    .crc-heading h3{font-size:clamp(25px,5vw,38px);margin:5px 0}
    .crc-heading p,.crc-next{font-size:12px;margin:4px 0!important}
    .crc-link{padding:8px 12px;margin-top:5px}
    .crc-standing{padding:10px 13px;max-height:245px}
  }
  @media(max-width:460px){
    .featured-slider:has(.crc-slide){height:560px}
    .crc-layout{padding:35px 32px 40px}
    .crc-category-grid{grid-template-columns:1fr;gap:7px}
    .crc-category-grid .crc-podium li{padding:3px 0}
    .crc-standing{max-height:275px}
    .crc-medal{font-size:17px;width:20px}
    .crc-face,.crc-face img,.crc-initials{width:29px;height:29px}
    .crc-podium li{padding:6px 0}
  }
`;
document.head.append(style);
if (root && anchor) {
  onSnapshot(collection(db,'campeonatos'),snap=>{
    championships=snap.docs.map(d=>({id:d.id,...d.data()}));
    updateSlides();
  },error=>{
    console.warn('Cronos: no se pudieron cargar los campeonatos',error);
  });
  onSnapshot(collection(db,'pilotProfiles'),snap=>{
    photos=new Map();
    snap.forEach(d=>{const value=safePhoto(d.data().photoUrl);if(value)photos.set(d.id,value)});
    if(championships.length)updateSlides();
  },error=>console.info('Cronos: fotos no disponibles; se mostrarán iniciales.',error.code));
}

/* CRONOS RACING — CARRUSEL COMPACTO V30 */

const crCompactStyle = document.createElement('style');

crCompactStyle.textContent = `
  /* Computadoras: 440 px → 265 px */
  .featured-slider:has(.crc-slide) {
    height: 265px !important;
  }

  /* Reducir contenido de las diapositivas */
  .crc-layout {
    padding: 15px 70px;
    gap: 16px;
  }

  .crc-heading h3 {
    font-size: clamp(22px, 2.5vw, 34px);
    margin: 5px 0;
  }

  .crc-heading p {
    font-size: 12px;
    margin: 3px 0;
  }

  .crc-next {
    margin: 5px 0 8px !important;
  }

  .crc-standing {
    max-height: 220px;
    padding: 9px 13px;
  }

  .crc-podium li {
    padding: 4px 0;
  }

  .crc-face,
  .crc-face img,
  .crc-initials {
    width: 28px;
    height: 28px;
  }

  .crc-medal {
    font-size: 17px;
    width: 22px;
  }

  .crc-link {
    padding: 7px 12px;
    margin-top: 6px;
  }

  /* Promociones normales */
  .featured-wrap .featured-overlay h3 {
    font-size: clamp(22px, 3vw, 32px);
  }

  .featured-wrap .featured-overlay p {
    font-size: 12px;
    margin-bottom: 9px;
  }

  /* Tablets */
  @media (max-width: 800px) {
    .featured-slider:has(.crc-slide) {
      height: 335px !important;
    }

    .crc-layout {
      padding: 25px 45px;
      gap: 8px;
    }

    .crc-standing {
      max-height: 170px;
    }
  }

  /* Celulares */
  @media (max-width: 460px) {
    .featured-slider:has(.crc-slide) {
      height: 350px !important;
    }

    .crc-layout {
      padding: 25px 28px 30px;
    }

    .crc-heading h3 {
      font-size: 24px;
    }

    .crc-standing {
      max-height: 175px;
    }

    .crc-category-grid {
      grid-template-columns: 1fr;
    }
  }
`;

document.head.appendChild(crCompactStyle);
