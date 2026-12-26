import{el,imageOK}from './db.js?v=21';
import{defaultColors}from './palette.js?v=217';
function img(src,cls=''){let i=el('img',cls);i.src=src;i.alt='';i.referrerPolicy='no-referrer';i.onerror=()=>i.remove();return i}
const photoFields=[['photo_scale',50,250,100],['photo_x',-100,100,0],['photo_y',-100,100,0]];
function normalizePhoto(meta,mode){const saved=meta.photo_positions?.[mode]||{};return Object.fromEntries(photoFields.map(([k,min,max,def])=>{let v=Number(saved[k]??meta[k]??def);return [k,Number.isFinite(v)?Math.min(max,Math.max(min,v)):def]}))}
export function getPhotoDrafts(meta={}){return {pc:normalizePhoto(meta,'pc'),mobile:normalizePhoto(meta,'mobile')}}
export function applyPhotoPositions(panel,meta={}){
 const modes=getPhotoDrafts(meta);
 for(let mode of ['pc','mobile'])for(let [k] of photoFields){
  let prop=k.slice(6),v=modes[mode][k];panel.style.setProperty('--photo-'+mode+'-'+prop,k==='photo_scale'?String(v/100):v+'%');
 }
}
export function renderArchiveSummary(panel,{kind,name,cards:all,meta:m={}}){
 panel.replaceChildren();panel.className='summary21 archiveSummary25';
 let art=el('div','portrait21'),body=el('div','summaryBody21');
 panel.style.background=/^#[0-9a-f]{6}$/i.test(m.color||'')?m.color:defaultColors(kind,name)[0];panel.dataset.kind=kind;panel.style.setProperty('--bar-color',/^#[0-9a-f]{6}$/i.test(m.bar_color||'')?m.bar_color:defaultColors(kind,name)[1]);if(kind==='member'){applyPhotoPositions(panel,m);panel.style.setProperty('grid-template-columns','minmax(0,var(--member-photo-width,34%)) minmax(0,1fr)')}else panel.style.removeProperty('grid-template-columns');if(kind!=='group'&&m.backgroundURL)panel.append(img(m.backgroundURL,'bg21'));let src=(kind==='pack'?m.logoURL:'')||m.coverURL||m.avatarURL||(kind==='member'?all.find(imageOK)?.display||all.find(imageOK)?.image:'');if(src)art.append(img(src));else art.textContent=name;let totalRow=el('div','summaryTotal24');totalRow.append(el('small','','등록 카드'),el('strong','',all.length+'종'));body.append(el('h2','',name),totalRow,el('small','rarityCaption24','등급별 등록 카드'));let rarityCounts=[5,4,3,2].map(n=>all.filter(c=>Number(c.star)===n).length),maxCount=Math.max(1,...rarityCounts);for(let [idx,n] of [5,4,3,2].entries()){let count=rarityCounts[idx],r=el('div','rarity21'),track=el('div','track21'),bar=el('i');bar.style.width=(100*count/maxCount)+'%';track.setAttribute('aria-hidden','true');track.title='가장 많은 등급 대비 등록 수';track.append(bar);r.append(el('span','stars','★'.repeat(n)),track,el('small','',count+'종'));body.append(r)}panel.append(art,body);
}
export function renderArchiveAvatar(avatar,name,src){avatar.replaceChildren();avatar.textContent=name;if(src)avatar.append(img(src));}
