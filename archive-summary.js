import{el,imageOK}from './db.js?v=21';
import{defaultColors}from './palette.js?v=217';
function img(src,cls=''){let i=el('img',cls);i.src=src;i.alt='';i.referrerPolicy='no-referrer';i.onerror=()=>i.remove();return i}
const photoFields=[['photo_scale',50,250,100],['photo_x',-100,100,0],['photo_y',-100,100,0]];
const clamp=(v,min,max,def)=>v!==null&&v!==''&&Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):def;
const defaults=mode=>mode==='pc'?26:34;
function normalizePhoto(meta,mode,existing){
 const saved=meta.photo_positions?.[mode]||{};
 const d=Object.fromEntries(photoFields.map(([k,min,max,def])=>[k,clamp(saved[k]??meta[k],min,max,def)]));
 d.mode=saved.mode==='auto'||saved.mode==='manual'?saved.mode:existing?'manual':'auto';
 d.info_start=clamp(saved.info_start,18,48,defaults(mode));
 const f=saved.auto_fit;
 if(f&&['info_start','height_pct','height_cqw','shift_pct','bottom_pad'].every(k=>typeof f[k]==='number'&&Number.isFinite(f[k])))d.auto_fit={
  info_start:clamp(f.info_start,18,48,defaults(mode)),height_pct:clamp(f.height_pct,1,2000,94),height_cqw:clamp(f.height_cqw,0.5,2000,50),shift_pct:clamp(f.shift_pct,-100,0,0),bottom_pad:clamp(f.bottom_pad,0,1,0),status:['alpha','opaque','restricted'].includes(f.status)?f.status:'opaque'};
 return d;
}
export function getPhotoDrafts(meta={},existing=Object.keys(meta).length>0){return {pc:normalizePhoto(meta,'pc',existing),mobile:normalizePhoto(meta,'mobile',existing)}}
export function boundsFromAlpha(data,w,h,aspect){
 let l=w,r=-1,t=h,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=24){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 if(r<0)return {x:0,y:0,w:1,h:1,aspect,status:'opaque'};
 return {x:l/w,y:t/h,w:(r-l+1)/w,h:(b-t+1)/h,aspect,status:l===0&&r===w-1&&t===0&&b===h-1?'opaque':'alpha'};
}
function readPhoto(src,cors){return new Promise(resolve=>{
 const im=new Image();let timer=setTimeout(()=>done(null),3500);
 function done(value){clearTimeout(timer);im.onload=im.onerror=null;resolve(value)}
 if(cors)im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';
 im.onload=()=>done(im);im.onerror=()=>done(null);im.src=src;
})}
export async function analyzePhotoBounds(src){
 if(!src)return null;
 const im=await readPhoto(src,true);
 if(!im){const plain=await readPhoto(src,false);return plain?.naturalWidth&&plain.naturalHeight?{x:0,y:0,w:1,h:1,aspect:plain.naturalWidth/plain.naturalHeight,status:'restricted'}:null}
 if(!im.naturalWidth||!im.naturalHeight)return null;
 const aspect=im.naturalWidth/im.naturalHeight;
 try{const c=document.createElement('canvas'),ratio=Math.min(1,256/Math.max(im.naturalWidth,im.naturalHeight));c.width=Math.max(1,Math.round(im.naturalWidth*ratio));c.height=Math.max(1,Math.round(im.naturalHeight*ratio));const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,c.width,c.height);return boundsFromAlpha(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,aspect)}catch{return {x:0,y:0,w:1,h:1,aspect,status:'restricted'}}
}
export function fitPhoto(bounds,mode){
 if(!bounds)return undefined;
 const {x,y,w,h,aspect,status}=bounds;
 const [refW,refH,min,max]=mode==='pc'?[710,250,18,43]:[362,196,24,46];
 const visibleWidth=100*aspect*w/h*refH*.94/refW;
 const info_start=Math.round(clamp(visibleWidth+2.8,min,max,defaults(mode))*10)/10;
 return {info_start,height_pct:Math.min(2000,94/h),height_cqw:Math.min(2000,(info_start-2.8)/(aspect*w)),shift_pct:-100*x,bottom_pad:Math.max(0,1-y-h),status};
}
export function applyPhotoPositions(panel,meta={}){
 const modes=getPhotoDrafts(meta);
 for(let mode of ['pc','mobile']){
  const d=modes[mode],f=d.mode==='auto'?d.auto_fit:null,info=f?.info_start??d.info_start,pre='--photo-'+mode+'-';
  for(let [k] of photoFields){let v=d[k];panel.style.setProperty(pre+k.slice(6),k==='photo_scale'?String(v/100):v+'%')}
  panel.dataset[mode==='pc'?'photoPcMode':'photoMobileMode']=f?'auto':'manual';
  panel.style.setProperty(pre+'info',info+'%');
  panel.style.setProperty(pre+'stage',(mode==='pc'?41.002:40.12)/info*100+'%');
  panel.style.setProperty(pre+'anchor',(mode==='pc'?13:17)/info*100+'%');
  for(let [k,v] of Object.entries({height:f?f.height_pct+'%':'94%',cap:f?f.height_cqw+'cqw':'40cqw',shift:(f?.shift_pct??0)+'%',pad:String(f?.bottom_pad??0)}))panel.style.setProperty(pre+'auto-'+k,v);
 }
}
export function renderArchiveSummary(panel,{kind,name,cards:all,meta:m={}}){
 panel.replaceChildren();panel.className='summary21 archiveSummary25';
 let art=el('div','portrait21'),body=el('div','summaryBody21');
 panel.style.background=/^#[0-9a-f]{6}$/i.test(m.color||'')?m.color:defaultColors(kind,name)[0];panel.dataset.kind=kind;panel.style.setProperty('--bar-color',/^#[0-9a-f]{6}$/i.test(m.bar_color||'')?m.bar_color:defaultColors(kind,name)[1]);if(kind==='member'){applyPhotoPositions(panel,m);panel.style.setProperty('grid-template-columns','minmax(0,var(--member-photo-width,34%)) minmax(0,1fr)')}else panel.style.removeProperty('grid-template-columns');if(kind!=='group'&&m.backgroundURL)panel.append(img(m.backgroundURL,'bg21'));let src=(kind==='pack'?m.logoURL:'')||m.coverURL||m.avatarURL||(kind==='member'?all.find(imageOK)?.display||all.find(imageOK)?.image:'');if(src)art.append(img(src));else art.textContent=name;let totalRow=el('div','summaryTotal24');totalRow.append(el('small','','등록 카드'),el('strong','',all.length+'종'));body.append(el('h2','',name),totalRow,el('small','rarityCaption24','등급별 등록 카드'));let rarityCounts=[5,4,3,2].map(n=>all.filter(c=>Number(c.star)===n).length),maxCount=Math.max(1,...rarityCounts);for(let [idx,n] of [5,4,3,2].entries()){let count=rarityCounts[idx],r=el('div','rarity21'),track=el('div','track21'),bar=el('i');bar.style.width=(100*count/maxCount)+'%';track.setAttribute('aria-hidden','true');track.title='가장 많은 등급 대비 등록 수';track.append(bar);r.append(el('span','stars','★'.repeat(n)),track,el('small','',count+'종'));body.append(r)}panel.append(art,body);
}
export function renderArchiveAvatar(avatar,name,src){avatar.replaceChildren();avatar.textContent=name;if(src)avatar.append(img(src));}
