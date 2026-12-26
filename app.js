import{defaultColors}from './palette.js?v=217';
import{online,load,flatten,el,photo,stats,options,imageOK,hydrate,loadMeta,metaURL}from './db.js?v=21';const $=s=>document.getElementById(s);let packs=[],cards=[],tab='전체';let notice=$('notice');if(!online){notice.hidden=false;notice.textContent='체험 모드 · 변경 사항은 이 브라우저에만 저장됩니다.'}try{packs=await hydrate(await load());cards=flatten(packs)}catch(e){notice.hidden=false;notice.textContent=e.message}let meta=[];try{meta=await loadMeta();for(let r of meta)for(let k of ['avatar','cover','background','logo'])r.data[k+'URL']=await metaURL(r.data[k]);cards=cards.map(c=>({...c,group:meta.find(r=>r.kind==='member'&&r.name===c.name)?.data.group||c.group}))}catch(e){notice.hidden=false;notice.textContent='대표 이미지 설정 로드 실패 · 기본 도감 표시'};const md=(kind,name)=>meta.find(r=>r.kind===kind&&r.name===name)?.data||{};let selected={};let appliedFilter={search:'',group:'',member:'',stars:[],packs:[]},sortMode='original',columnCount='3';
const filterKeys=['search','group','member'];
const sortNames={original:'등록 순서',star:'높은 등급순',starAsc:'낮은 등급순',member:'멤버 이름순'};
function filterCards(input,filters,sort){
 let v=input.filter(c=>(!filters.group||c.group===filters.group)&&(!filters.member||c.name===filters.member)&&(!filters.packs.length||filters.packs.includes(c.pack))&&(!filters.stars.length||filters.stars.includes(Number(c.star)))&&[c.name,c.pack,c.group].join(' ').toLowerCase().includes(filters.search.trim().toLowerCase()));
 if(sort==='star')v.sort((a,b)=>b.star-a.star);if(sort==='starAsc')v.sort((a,b)=>a.star-b.star);if(sort==='member')v.sort((a,b)=>a.name.localeCompare(b.name,'ja'));return v;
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
function setupCatalogControls(){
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
}stats($('stats'),[['카드팩',packs.length+'개'],['전체 카드',cards.length+'종'],['공개 이미지',cards.filter(imageOK).length+'종']]);const unique=a=>[...new Set(a)].sort((a,b)=>a.localeCompare(b,'ja'));options($('group'),unique(cards.map(c=>c.group)),'전체 그룹');options($('member'),unique(cards.map(c=>c.name)),'전체 멤버');for(let name of ['전체','그룹별','멤버별','팩별']){let b=el('button','',name);b.onclick=()=>{tab=name;render();window.scrollTo(0,0)};$('tabs').append(b)}function render(){let v=filterCards(cards,appliedFilter,sortMode);renderControls();$('result').textContent=v.length+'종의 토레카';[...$('tabs').children].forEach(b=>b.classList.toggle('active',b.textContent===tab));let selector=$('selector21'),summary=$('summary21');selector.replaceChildren();summary.replaceChildren();$('publicHero').hidden=true;if(tab!=='전체'){let kind=tab==='그룹별'?'group':tab==='멤버별'?'member':'pack',key=kind==='member'?'name':kind,names=unique(v.map(c=>c[key]));if(kind==='pack'&&!selected[tab]){let g=el('div','packGrid21');for(let name of names){let m=md(kind,name),b=el('button','packTile21'),art=el('div','packArt21',name);if(/^#[0-9a-f]{6}$/i.test(m.color||''))art.style.background=m.color;if(m.coverURL)art.append(img(m.coverURL));b.append(art,el('small','',name));b.onclick=()=>{selected[tab]=name;rerenderTop()};g.append(b)}$('catalog').replaceChildren(g);if(!names.length)$('catalog').append(el('p','muted','조건에 맞는 카드팩이 없습니다.'));$('result').textContent=names.length+'개 카드팩';return}if(!names.includes(selected[tab]))selected[tab]=names[0]||'';if(kind==='pack'){let b=el('button','packBack21','팩 목록');b.setAttribute('aria-label','전체 팩 목록');b.onclick=()=>{selected[tab]='';rerenderTop()};selector.append(b);for(let name of names){let m=md(kind,name),t=el('button','packSwitch21',name);if(m.coverURL)t.append(img(m.coverURL));t.classList.toggle('chosen',name===selected[tab]);t.setAttribute('aria-pressed',String(name===selected[tab]));t.onclick=()=>{selected[tab]=name;render()};selector.append(t)}}else for(let name of names){let m=md(kind,name),b=el('button','avatarTile21'),a=el('div','avatar21',name);let src=m.avatarURL||m.coverURL||(kind==='member'?cards.find(c=>c.name===name&&imageOK(c))?.display||cards.find(c=>c.name===name&&imageOK(c))?.image:'');if(src)a.append(img(src));b.append(a,el('small','',name));b.classList.toggle('chosen',name===selected[tab]);b.setAttribute('aria-pressed',String(name===selected[tab]));b.onclick=()=>{selected[tab]=name;render()};selector.append(b)}let chosen=selector.querySelector('.chosen');if(chosen){let a=chosen.getBoundingClientRect(),b=selector.getBoundingClientRect();if(a.right>b.right)selector.scrollLeft+=a.right-b.right+8;else if(a.left<b.left)selector.scrollLeft-=b.left-a.left+8;}let name=selected[tab];if(name){let all=cards.filter(c=>c[key]===name),m=md(kind,name),panel=el('section','summary21'),art=el('div','portrait21'),body=el('div','summaryBody21');panel.style.background=/^#[0-9a-f]{6}$/i.test(m.color||'')?m.color:defaultColors(kind,name)[0];panel.dataset.kind=kind;panel.style.setProperty('--bar-color',/^#[0-9a-f]{6}$/i.test(m.bar_color||'')?m.bar_color:defaultColors(kind,name)[1]);if(kind==='member'){for(let [k,min,max,def,unit,css] of [['photo_scale',50,250,100,'','--photo-scale'],['photo_x',-100,100,0,'%','--photo-x'],['photo_y',-100,100,0,'%','--photo-y']]){let v=Number(m[k]??def);v=Number.isFinite(v)?Math.min(max,Math.max(min,v)):def;panel.style.setProperty(css,(k==='photo_scale'?v/100:v)+unit)}}if(kind!=='group'&&m.backgroundURL)panel.append(img(m.backgroundURL,'bg21'));let src=(kind==='pack'?m.logoURL:'')||m.coverURL||m.avatarURL||(kind==='member'?all.find(imageOK)?.display||all.find(imageOK)?.image:'');if(src)art.append(img(src));else art.textContent=name;body.append(el('h2','',name),el('small','','공개 이미지 / 등록 카드'),el('strong','',all.filter(imageOK).length+' / '+all.length+'종'));for(let n of [5,4,3,2]){let a=all.filter(c=>c.star===n),j=a.filter(imageOK).length,r=el('div','rarity21'),track=el('div','track21'),bar=el('i');bar.style.width=(a.length?100*j/a.length:0)+'%';track.append(bar);r.append(el('span','stars','★'.repeat(n)),track,el('small','',j+'/'+a.length));body.append(r)}panel.append(art,body);summary.append(panel);v=v.filter(c=>c[key]===name);$('result').textContent=v.length+'종의 토레카'}}let groups=new Map;for(let c of v){let k=tab==='전체'?'':tab==='그룹별'?c.group:tab==='멤버별'?c.name:c.pack;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c)}$('catalog').replaceChildren();if(!v.length)$('catalog').append(el('p','muted','조건에 맞는 카드가 없습니다.'));for(let [k,items]of groups){let grid=el('div','cards');grid.style.setProperty('--cols',columnCount);grid.dataset.cols=columnCount;for(let c of items){let b=el('button','card');b.append(photo(c),el('div','cardname',c.name),el('div','stars','★'.repeat(c.star)),el('div','subtitle',c.pack));b.onclick=()=>{let content=$('detailContent');content.replaceChildren(photo(c),el('h2','',c.name),el('div','stars','★'.repeat(c.star)),el('p','',c.pack),el('p','muted',(imageOK(c)?'이미지 공개':'이미지 미등록')));$('detail').showModal()};grid.append(b)}$('catalog').append(grid)}}setupCatalogControls();$('detail').querySelector('.close').onclick=()=>$('detail').close();$('detail').onclick=e=>{if(e.target===$('detail'))$('detail').close()};render();

function img(src,cls=''){let i=el('img',cls);i.src=src;i.alt='';i.loading='lazy';i.referrerPolicy='no-referrer';i.onerror=()=>i.remove();return i}
