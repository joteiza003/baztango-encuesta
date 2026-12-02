import { PROFILE_TEXT, SUMMARY_LAYOUT, LUNCHES, DINNERS } from './profile-labels.js?v=resumen-entrada2';

export const MEALS = ['dJue','lVie','dVie','lSab','dSab','lDom','dExtra'];
const CODES = new Set(['mJue','mVie','mSab','mBienvenida','mVespertina','mAtardecer',
  'coctel','sidra','txakoli','claseA','claseB','hotel','breakfast',...MEALS]);

export function decodeProfile(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,1800}$/.test(value)) throw new Error('Invalid profile');
  const raw = atob(value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'='));
  const p = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
  if (!p || Array.isArray(p) || Object.keys(p).sort().join(',') !== 'i,id,p,v,x,y') throw new Error('Invalid fields');
  if (p.v !== 1 || typeof p.y !== 'string' || !/^20\d{2}$/.test(p.y)) throw new Error('Invalid version');
  if (typeof p.id !== 'string' || !/^[A-Za-z0-9_+.-]{1,100}$/.test(p.id)) throw new Error('Invalid ID');
  if (typeof p.p !== 'string' || !p.p.trim() || p.p.length > 100 || /[\x00-\x1f]/.test(p.p)) throw new Error('Invalid pack');
  for (const key of ['i','x']) {
    if (!Array.isArray(p[key]) || p[key].length > CODES.size || new Set(p[key]).size !== p[key].length ||
      p[key].some(c=>typeof c !== 'string' || !CODES.has(c))) throw new Error('Invalid activities');
  }
  if (p.i.some(c=>p.x.includes(c))) throw new Error('Duplicate activities');
  return p;
}

export function hasActivity(p, code) { return !p || p.i.includes(code) || p.x.includes(code); }
export function hasMeals(p) { return !p || MEALS.some(c=>hasActivity(p,c)); }
export function hasClasses(p) { return !p || hasActivity(p,'claseA') || hasActivity(p,'claseB'); }
export function packKey(p) {
  const name = p.p.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9+]/g,'');
  if (name.startsWith('estadopuro')) return 'ep';
  for (const [prefix,key] of [['darienzo','dar'],['troilo','tro'],['pugliese','pug'],['disarli','dis'],['canaro','can'],['ultimoabrazo','uab'],['p1','p1'],['p2','p2']]) {
    if (name.startsWith(prefix)) return key;
  }
  return 'ext';
}

export function questionApplies(p, key) {
  if (!p) return true;
  if (CODES.has(key)) return hasActivity(p,key);
  if (key === 'comida') return false;
  if (key === 'hPension') return hasMeals(p);
  if (key === 'hDesayuno') return hasActivity(p,'breakfast');
  if (key.startsWith('h') || key === 'repetirHotel' || key === 'notaHotel') return hasActivity(p,'hotel');
  if (['tomoClases','formatoClases','clasesNiveles','sugerencias'].includes(key)) return hasClasses(p);
  return true;
}

export function stepsFor(p, legacyHotel) {
  if (!p) return legacyHotel ? [1,2,3,4,5,6,7] : [1,2,3,4,5,7];
  const steps=[1,2];
  if (hasClasses(p)) steps.push(3);
  if (hasMeals(p) || ['coctel','sidra','txakoli'].some(c=>hasActivity(p,c))) steps.push(4);
  steps.push(5);
  if (hasActivity(p,'hotel')) steps.push(6);
  steps.push(7);
  return steps;
}

export function summarySections(p, language) {
  if (!p) return [];
  const t=PROFILE_TEXT[language] || PROFILE_TEXT.es;
  const rights=new Set([...p.i,...p.x]), extras=new Set(p.x);
  const aLaCarte=p.p.toUpperCase().replace(/ /g,'')==='CANARO+';
  const fullBoard=p.p.trim().replace(/\s+/g,' ').toUpperCase().startsWith('ESTADO PURO');
  const item=(text,codes)=>{
    const selected=codes.filter(c=>rights.has(c));
    const extra=!aLaCarte && selected.some(c=>extras.has(c));
    const all=selected.every(c=>extras.has(c));
    return {text,extra:extra && all,mixed:extra && !all};
  };
  return SUMMARY_LAYOUT.map(group=>{
    const items=group.codes.filter(code=>rights.has(code) && code!=='breakfast' && !LUNCHES.includes(code) && !DINNERS.includes(code) &&
      !(code==='mBienvenida' && rights.has('coctel'))).map(code=>item(t.summaryActivities[code],[code]));
    if(group.key==='meals'){
      const lunch=LUNCHES.some(c=>rights.has(c)), dinner=DINNERS.some(c=>rights.has(c));
      if(fullBoard) items.push(item(t.summary.fullBoard,['breakfast',...LUNCHES,...DINNERS]));
      else if(lunch || dinner) items.push(item(t.summary[lunch && dinner ? 'both' : lunch ? 'lunch' : 'dinner'],[...LUNCHES,...DINNERS]));
    }
    return {key:group.key,title:t.summary[group.key],items};
  }).filter(group=>group.items.length);
}

export function displayPackName(pack) {
  return pack.trim().replace(/\s+/g,' ').toUpperCase().startsWith('ESTADO PURO') ? 'Estado Puro' : pack;
}

export function summaryHtml(p, language) {
  if (!p) return '';
  const t=PROFILE_TEXT[language] || PROFILE_TEXT.es;
  const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sections=summarySections(p,language).map(group=>`<div class="booking-group" data-booking-group="${group.key}"><h3>${escape(group.title)}</h3><ul>${group.items.map(item=>{
    const badge=item.extra ? t.summary.extra : item.mixed ? t.summary.mixedExtra : '';
    return `<li><span>${escape(item.text)}</span>${badge ? ` <small class="booking-extra">${escape(badge)}</small>` : ''}</li>`;
  }).join('')}</ul></div>`).join('');
  const hotel=hasActivity(p,'hotel') ? `<br><span>${escape(t.hotel)}</span>` : '';
  return `<section class="booking-summary"><h2>${escape(t.title)}</h2><p><strong class="booking-pack">${escape(t.summary.pack)}: ${escape(displayPackName(p.p))}</strong><br><span>${escape(t.code)}: ${escape(p.id)}</span>${hotel}</p><div class="booking-columns">${sections}</div></section>`;
}

export function applyResponseProfile(out, p) {
  if (!p) return out;
  const result={...out};
  for (const key of Object.keys(result)) if (!questionApplies(p,key)) delete result[key];
  result.clientId=p.id;
  result.pack=p.p;
  result.surveyVersion='personalizada-v2';
  for (const key of ['formatoClases','clasesNiveles','sugerencias']) delete result[key];
  const {id,...analysis}=p;
  result.surveyProfile=JSON.stringify(analysis);
  result.alojadoHotel=hasActivity(p,'hotel');
  result.tomoClases=hasClasses(p) ? 'Sí' : 'No';
  delete result.comida;
  return result;
}
