import{createImageViewer}from './image-viewer.js?v=327';
import{renderArchiveSummary,renderArchiveAvatar}from './archive-summary.js?v=301';
import{online,load,flatten,el,photo,stats,options,imageOK,hydrate,loadMeta,metaURL}from './db.js?v=300';const $=s=>document.getElementById(s);let packs=[],cards=[],tab='전체';let notice=$('notice');if(!online){notice.hidden=false;notice.textContent='체험 모드 · 변경 사항은 이 브라우저에만 저장됩니다.'}try{packs=await hydrate(await load());cards=flatten(packs)}catch(e){notice.hidden=false;notice.textContent=e.message}let meta=[];try{meta=await loadMeta();for(let r of meta)for(let k of ['avatar','cover','background','logo'])r.data[k+'URL']=await metaURL(r.data[k]);cards=cards.map(c=>({...c,group:meta.find(r=>r.kind==='member'&&r.name===c.name)?.data.group||c.group}))}catch(e){notice.hidden=false;notice.textContent='대표 이미지 설정 로드 실패 · 기본 도감 표시'};const md=(kind,name)=>meta.find(r=>r.kind===kind&&r.name===name)?.data||{};let selected={},lastRenderedTab='';let appliedFilter={search:'',group:'',member:'',stars:[],packs:[]},sortMode='original',columnCount='3';
const filterKeys=['search','group','member'];
const sortNames={original:'등록 순서',star:'높은 등급순',starAsc:'낮은 등급순',member:'멤버 이름순',pack:'팩 이름순',reverse:'등록 역순'};
function normalize27(s){return String(s??'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))}
function searchMatch27(c,q){let hay=normalize27([c.name,c.pack,c.group].join(' '));return normalize27(q).trim().split(/\s+/).every(t=>hay.includes(t))}
function filterCards(input,filters,sort){
 let v=input.filter(c=>(!filters.group||c.group===filters.group)&&(!filters.member||c.name===filters.member)&&(!filters.packs.length||filters.packs.includes(c.pack))&&(!filters.stars.length||filters.stars.includes(Number(c.star)))&&searchMatch27(c,filters.search));
 if(sort==='star')v.sort((a,b)=>b.star-a.star);if(sort==='starAsc')v.sort((a,b)=>a.star-b.star);if(sort==='member')v.sort((a,b)=>a.name.localeCompare(b.name,'ja'));if(sort==='pack')v.sort((a,b)=>a.pack.localeCompare(b.pack,'ja'));if(sort==='reverse')v.reverse();return v;
}
let draftPacks=[],seriesDraft=new Set();
function packSeriesOf(name){
 const rules=[
  ['릴리즈 기념 / リリース記念', /リリース記念/],
  ['생일 비주얼 / 生誕ビジュアル', /生誕ビジュアル/],
  ['생탄제 / 生誕祭', /生誕祭|誕生日/],
  ['뮤직비디오 / MV', /MV\s*カードパック/i],
  ['특전회 / 特典会', /特典会/],
  ['라이브·공연 / LIVE', /LIVE|TOUR|ツアー|公演|単独/i]
 ];
 return rules.find(([,pattern])=>pattern.test(name))?.[0]||name;
}
function seriesGroups(){let groups=new Map();for(let name of unique(packs.map(p=>p.pack).filter(Boolean))){let key=packSeriesOf(name);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(name)}return [...groups];}
function packLabel(names){return !names.length?'전체 팩':names.length===1?names[0]:names.length+'개 팩 선택';}
function renderPackLabel(){$('packSelectionLabel').textContent=packLabel(draftPacks);}
function renderSeriesPicker(){
 let list=$('seriesList');list.replaceChildren();let groups=seriesGroups(),checks=[];
 const sync=()=>{for(let {parent,children} of checks){let count=children.filter(({name})=>seriesDraft.has(name)).length;parent.checked=count===children.length;parent.indeterminate=count>0&&count<children.length;for(let {input,name} of children)input.checked=seriesDraft.has(name)}$('seriesSelectionCount').textContent=packLabel([...seriesDraft]);};
 for(let [key,names] of groups){
  let section=el('section','seriesGroup23'),head=el('label','seriesParent23'),parent=el('input');parent.type='checkbox';head.append(parent,el('span','',key),el('small','',names.length+'개'));section.append(head);
  let children=[];
  for(let name of names){
   let input=el('input');input.type='checkbox';children.push({input,name});
   if(names.length===1&&key===name){children[0].input=parent;continue;}
   let label=el('label','seriesChild23');label.append(input,el('span','',name));section.append(label);
   input.onchange=()=>{if(input.checked)seriesDraft.add(name);else seriesDraft.delete(name);sync();};
  }
  parent.onchange=()=>{for(let name of names)if(parent.checked)seriesDraft.add(name);else seriesDraft.delete(name);sync();};
  checks.push({parent,children});list.append(section);
 }
 if(!groups.length)list.append(el('p','muted','등록된 카드팩이 없습니다.'));
 sync();
}
function loadFilterDraft(f){draftPacks=[...f.packs];renderPackLabel();$('extraFilters').open=!!(f.group||f.member);for(let k of filterKeys)$(k).value=f[k];for(let e of document.querySelectorAll('#filterForm input[name=rarity]'))e.checked=f.stars.includes(Number(e.value));}
function readFilterDraft(){let f=Object.fromEntries(filterKeys.map(k=>[k,$(k).value]));f.packs=[...draftPacks];f.stars=[...document.querySelectorAll('#filterForm input[name=rarity]:checked')].map(e=>Number(e.value));return f;}
function renderControls(){let count=filterKeys.filter(k=>appliedFilter[k]).length+(appliedFilter.stars.length?1:0)+(appliedFilter.packs.length?1:0);$('filterCount').hidden=!count;$('filterCount').textContent=count;$('openFilters').classList.toggle('hasFilters22',!!count);$('sortLabel').textContent=sortNames[sortMode];$('colsLabel').textContent=columnCount+'열';for(let b of document.querySelectorAll('[data-sort]'))b.setAttribute('aria-pressed',String(b.dataset.sort===sortMode));for(let b of document.querySelectorAll('[data-cols]'))b.setAttribute('aria-pressed',String(b.dataset.cols===columnCount));}
function rerenderTop(){render();window.scrollTo(0,0);}
function filterChips27(){let result=$('result'),bar=$('filterChips27');if(!bar){bar=el('div');bar.id='filterChips27';bar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';result.parentElement.after(bar)}bar.replaceChildren();let f=appliedFilter;function chip(label,clear){let b=el('button','',label+' ×');b.type='button';b.style.cssText='border:1px solid #e6cbd6;border-radius:20px;background:#fff;color:#63354b;padding:5px 10px;font-size:12px;max-width:100%;white-space:normal;overflow-wrap:anywhere';b.onclick=()=>{clear();rerenderTop()};bar.append(b)}for(let k of filterKeys)if(f[k])chip(f[k],()=>f[k]='');for(let star of f.stars)chip('★'.repeat(star),()=>f.stars=f.stars.filter(x=>x!==star));for(let pack of f.packs)chip(pack,()=>f.packs=f.packs.filter(x=>x!==pack));if(bar.children.length>1)chip('전체 해제',()=>appliedFilter={search:'',group:'',member:'',stars:[],packs:[]});bar.hidden=!bar.children.length;bar.style.display=bar.hidden?'none':'flex'}

function setupCatalogControls(){
 for(let key of ['pack','reverse']){let b=el('button','',sortNames[key]);b.type='button';b.dataset.sort=key;$('sortOptions').append(b)}
 $('openFilters').onclick=()=>{loadFilterDraft(appliedFilter);$('filterDialog').showModal();};
 $('resetFilters').onclick=()=>loadFilterDraft({search:'',group:'',member:'',stars:[],packs:[]});
 $('openPackSeries').onclick=()=>{seriesDraft=new Set(draftPacks);renderSeriesPicker();$('packSeriesDialog').showModal();};
 $('packSeriesClear').onclick=()=>{seriesDraft.clear();renderSeriesPicker();};
 $('packSeriesApply').onclick=()=>{draftPacks=[...seriesDraft];renderPackLabel();$('packSeriesDialog').close();};
 $('filterForm').onsubmit=e=>{e.preventDefault();appliedFilter=readFilterDraft();$('filterDialog').close();rerenderTop();};
 $('openSort').onclick=()=>{$('sortDialog').showModal()};$('openCols').onclick=()=>{$('colsDialog').showModal()};
 for(let b of document.querySelectorAll('[data-close]'))b.onclick=()=>$(b.dataset.close).close();
 for(let b of document.querySelectorAll('[data-sort]'))b.onclick=()=>{sortMode=b.dataset.sort;$('sortDialog').close();rerenderTop();};
 for(let b of document.querySelectorAll('[data-cols]'))b.onclick=()=>{columnCount=b.dataset.cols;$('colsDialog').close();render();};
 for(let id of ['filterDialog','sortDialog','colsDialog','packSeriesDialog'])$(id).onclick=e=>{if(e.target===$(id)){const r=$(id).getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$(id).close();}};
}stats($('stats'),[['카드팩',packs.length+'개'],['전체 카드',cards.length+'종'],['공개 이미지',cards.filter(imageOK).length+'종']]);const unique=a=>[...new Set(a)].sort((a,b)=>a.localeCompare(b,'ja'));options($('group'),unique([...cards.map(c=>c.group),...meta.filter(x=>x.kind==='group').map(x=>x.name),...meta.filter(x=>x.kind==='member').map(x=>x.data.group)].filter(Boolean)).sort((a,b)=>rosterCompare324('group',a,b,meta,cards)),'전체 그룹');options($('member'),unique([...cards.map(c=>c.name),...meta.filter(x=>x.kind==='member').map(x=>x.name)].filter(Boolean)).sort((a,b)=>rosterCompare324('member',a,b,meta,cards)),'전체 멤버');for(let name of ['전체','그룹별','멤버별','팩별']){let b=el('button','',name);b.onclick=()=>{tab=name;render();window.scrollTo(0,0)};$('tabs').append(b)}function render(){let v=filterCards(cards,appliedFilter,sortMode);renderControls();filterChips27();$('result').textContent=v.length+'종의 토레카';[...$('tabs').children].forEach(b=>{let active=b.textContent===tab;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});let selector=$('selector21'),summary=$('summary21');const priorScroll=lastRenderedTab===tab?selector.scrollLeft:0;lastRenderedTab=tab;selector.replaceChildren();summary.replaceChildren();$('publicHero').hidden=true;if(tab!=='전체'){let kind=tab==='그룹별'?'group':tab==='멤버별'?'member':'pack',key=kind==='member'?'name':kind,names=unique([...v.map(c=>c[key]),...(!appliedFilter.search&&!appliedFilter.group&&!appliedFilter.member&&!appliedFilter.stars.length&&!appliedFilter.packs.length&&kind!=='pack'?meta.filter(r=>r.kind===kind).map(r=>r.name):[])]);if(kind!=='pack')names.sort((a,b)=>rosterCompare324(kind,a,b,meta,cards));if(kind==='pack'&&!selected[tab]){let g=el('div','packGrid21');for(let name of names){let m=md(kind,name),b=el('button','packTile21'),art=el('div','packArt21',name);if(/^#[0-9a-f]{6}$/i.test(m.color||''))art.style.background=m.color;if(m.coverURL||m.logoURL)art.append(img(m.coverURL||m.logoURL));b.append(art,el('small','',name));b.onclick=()=>{selected[tab]=name;rerenderTop()};g.append(b)}$('catalog').replaceChildren(g);if(!names.length)$('catalog').append(el('p','muted','조건에 맞는 카드팩이 없습니다.'));$('result').textContent=names.length+'개 카드팩';return}if(!names.includes(selected[tab]))selected[tab]=names[0]||'';if(kind==='pack'){let b=el('button','packBack21','⌄');b.setAttribute('aria-label','전체 팩 목록');b.onclick=()=>{selected[tab]='';rerenderTop()};selector.append(b);for(let name of names){let m=md(kind,name),t=el('button','packSwitch21',name);if(m.coverURL||m.logoURL)t.append(img(m.coverURL||m.logoURL));t.classList.toggle('chosen',name===selected[tab]);t.setAttribute('aria-pressed',String(name===selected[tab]));t.onclick=()=>{selected[tab]=name;render()};selector.append(t)}}else for(let name of names){let m=md(kind,name),b=el('button','avatarTile21'),a=el('div','avatar21',name);let src=m.avatarURL||m.coverURL||(kind==='member'?cards.find(c=>c.name===name&&imageOK(c))?.display||cards.find(c=>c.name===name&&imageOK(c))?.image:'');renderArchiveAvatar(a,name,src);b.append(a,el('small','',name));b.classList.toggle('chosen',name===selected[tab]);b.setAttribute('aria-pressed',String(name===selected[tab]));b.onclick=()=>{selected[tab]=name;render()};selector.append(b)}selector.scrollLeft=priorScroll;let chosen=selector.querySelector('.chosen');if(chosen){let a=chosen.getBoundingClientRect(),b=selector.getBoundingClientRect();if(a.right>b.right)selector.scrollLeft+=a.right-b.right+8;else if(a.left<b.left)selector.scrollLeft-=b.left-a.left+8;}let name=selected[tab];if(name){let all=cards.filter(c=>c[key]===name),m=md(kind,name),panel=el('section','summary21 archiveSummary25');renderArchiveSummary(panel,{kind,name,cards:all,meta:m});summary.append(panel);v=v.filter(c=>c[key]===name);if(kind==='member'&&(sortMode==='original'||sortMode==='reverse')){v.sort((a,b)=>(a.memberOrder??999999)-(b.memberOrder??999999));if(sortMode==='reverse')v.reverse()}$('result').textContent=v.length+'종의 토레카'}}let groups=new Map;for(let c of v){let k=tab==='전체'?'':tab==='그룹별'?c.group:tab==='멤버별'?c.name:c.pack;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c)}$('catalog').replaceChildren();if(!v.length)$('catalog').append(el('p','muted','조건에 맞는 카드가 없습니다.'));for(let [k,items]of groups){let grid=el('div','cards');grid.style.setProperty('--cols',columnCount);grid.dataset.cols=columnCount;for(let c of items){let b=el('button','card');b.append(photo(c),el('div','cardname',c.name),el('div','stars','★'.repeat(c.star)),el('div','subtitle',c.pack));b.onclick=()=>openDetail(v,v.indexOf(c));grid.append(b)}$('catalog').append(grid)}}setupCatalogControls();$('detail').querySelector('.close').onclick=()=>$('detail').close();$('detail').onclick=e=>{if(e.target===$('detail'))$('detail').close()};render();

function img(src,cls=''){let i=el('img',cls);i.src=src;i.alt='';i.loading='lazy';i.referrerPolicy='no-referrer';i.onerror=()=>i.remove();return i}

let detailCards=[],detailIndex=0,touchStart=null;
const imageViewer327=createImageViewer({
 current:()=>{const c=detailCards[detailIndex];return{name:c.name,src:imageOK(c)?c.display||c.image:'',index:detailIndex,total:detailCards.length}},
 navigate:delta=>moveDetail(delta),
 restoreFocus:()=>{if($('detail').open)($('detailContent').querySelector('.detailZoom26:not(:disabled)')||$('detail').querySelector('.close')).focus({preventScroll:true})}
});
const detailStyle=document.createElement('style');
detailStyle.textContent=`#detail{width:min(94vw,540px);max-height:94dvh;padding:18px;overflow:auto;border-radius:18px}#detailContent{text-align:center}#detailContent .detailStage26{display:flex;justify-content:center;overflow:auto;touch-action:pan-y}#detailContent .photo{width:min(100%,340px,48dvh);flex:none;aspect-ratio:384/535;max-height:none}#detailContent .photo img{object-fit:contain}#detailContent .detailNav26{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px 0}#detailContent .detailNav26 button,#detailContent .detailZoom26{padding:9px 14px;border:1px solid #ddd;border-radius:10px;background:white;color:#63354b}#detailContent button:disabled{opacity:.35}#detailContent h2{margin:8px 0 4px}#detailContent p{margin:5px 0;overflow-wrap:anywhere}`;
document.head.append(detailStyle);
function openDetail(list,index){detailCards=list.slice();detailIndex=index;drawDetail();$('detail').showModal()}
function moveDetail(delta){let next=detailIndex+delta;if(next<0||next>=detailCards.length)return;detailIndex=next;drawDetail()}
function drawDetail(){touchStart=null;let c=detailCards[detailIndex],content=$('detailContent'),stage=el('div','detailStage26'),p=photo(c);stage.append(p);let image=p.querySelector('img');if(image)image.loading='eager';let nav=el('div','detailNav26'),prev=el('button','','‹ 이전'),next=el('button','','다음 ›'),count=el('span','', (detailIndex+1)+' / '+detailCards.length);prev.disabled=detailIndex===0;next.disabled=detailIndex===detailCards.length-1;prev.onclick=()=>moveDetail(-1);next.onclick=()=>moveDetail(1);nav.append(prev,count,next);let zoom=el('button','detailZoom26','이미지 확대');zoom.disabled=!image;if(image)image.addEventListener('error',()=>{zoom.disabled=true});const openZoom=()=>{if(image&&image.isConnected)imageViewer327.open()};zoom.setAttribute('aria-haspopup','dialog');zoom.onclick=openZoom;stage.ondblclick=openZoom;stage.addEventListener('touchstart',e=>{touchStart=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});stage.addEventListener('touchend',e=>{if(!touchStart)return;let dx=e.changedTouches[0].clientX-touchStart[0],dy=e.changedTouches[0].clientY-touchStart[1];touchStart=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)moveDetail(dx<0?1:-1)},{passive:true});stage.addEventListener('touchcancel',()=>{touchStart=null},{passive:true});content.replaceChildren(stage,nav,zoom,el('h2','',c.name),el('div','stars','★'.repeat(c.star)),el('p','',c.pack),el('p','muted',imageOK(c)?'이미지 공개':'이미지 미등록'));$('detail').scrollTop=0}
document.addEventListener('keydown',e=>{if(!$('detail').open||imageViewer327.isOpen())return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveDetail(e.key==='ArrowLeft'?-1:1)}});

/* V2.6.1: mouse drag for horizontal profile selection, native touch scrolling retained. */
{
 const selectorDrag261=$('selector21');
 let drag=null,suppressClick=false;
 selectorDrag261.style.userSelect='none';
 selectorDrag261.addEventListener('dragstart',e=>e.preventDefault());
 selectorDrag261.addEventListener('pointerdown',e=>{
  suppressClick=false;
  if(e.pointerType!=='mouse'||e.button!==0||selectorDrag261.scrollWidth<=selectorDrag261.clientWidth)return;
  drag={id:e.pointerId,x:e.clientX,left:selectorDrag261.scrollLeft,moved:false};
 });
 window.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!(e.buttons&1)){drag=null;selectorDrag261.style.cursor='';return}
  const dx=e.clientX-drag.x;
  if(!drag.moved&&Math.abs(dx)<6)return;
  drag.moved=true;suppressClick=true;selectorDrag261.style.cursor='grabbing';
  selectorDrag261.scrollLeft=drag.left-dx;e.preventDefault();
 },{passive:false});
 function finishDrag261(e){if(!drag||e.pointerId!==drag.id)return;suppressClick=drag.moved;drag=null;selectorDrag261.style.cursor='';}
 window.addEventListener('pointerup',finishDrag261);
 window.addEventListener('pointercancel',finishDrag261);
 window.addEventListener('blur',()=>{drag=null;suppressClick=false;selectorDrag261.style.cursor=''});
 selectorDrag261.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();suppressClick=false}},true);
}

function rosterCompare324(kind,a,b,meta,cards){const md=(k,n)=>meta.find(x=>x.kind===k&&x.name===n)?.data||{},rank=(k,n)=>md(k,n).order??999999,group=n=>md('member',n).group||cards.find(c=>c.name===n)?.group||'미분류',gc=(x,y)=>(x==='미분류')-(y==='미분류')||rank('group',x)-rank('group',y)||x.localeCompare(y,'ja');return kind==='group'?gc(a,b):gc(group(a),group(b))||rank('member',a)-rank('member',b)||a.localeCompare(b,'ja')}

