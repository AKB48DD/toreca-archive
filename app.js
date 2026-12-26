import{load,hydrate,el,photo,imageOK,flatten,groupOf}from './db.js?v=21';
const $=s=>document.getElementById(s);let packs=[],tab='all',selectedKey='';
function fillSelect(sel,label,items){
  let arr=Array.isArray(items)?items:[];
  sel.replaceChildren(new Option(label,''),...arr.map(v=>typeof v==='object'&&v!==null?new Option(v.label??v.value,v.value):new Option(String(v),String(v))));
}
function fillStats(box,items){
  box.replaceChildren(...items.map(([k,v])=>{let d=el('div'),s=el('span','',k),b=el('b','',v);d.append(s,b);return d}));
}
const GROUPS=['CUTIE STREET','CANDY TUNE','MORE STAR','FRUITS ZIPPER','SWEET STEADY','KAWAII LAB. MATES','KAWAII LAB. SOUTH'];
const MEMBERS={'CUTIE STREET':['古澤里紗','佐野愛花','板倉可奈','増田彩乃','川本笑瑠','梅田みゆ','真鍋凪咲','桜庭遥花'],'CANDY TUNE':['桐原美月','福山梨乃','小川奈々子','南なつ','立花琴未','宮野静','村川緋杏'],'MORE STAR':['新井心菜','遠藤まりん','笹原なな花','鈴木花梨','高梨ゆな','中山こハく','萩田そら','森田あみ','山本るしあ'],'FRUITS ZIPPER':['月足天音','鎮西寿々歌','櫻井優衣','仲川瑠夏','真中まな','松本かれん','早瀬ノエル'],'SWEET STEADY':['奥田彩友','音井結衣','栗田なつか','塩川莉世','庄司なぎさ','白石まゆみ','山内咲奈'],'KAWAII LAB. MATES':['橋本けい','鈴木まなみ','加藤好美','辻りりか','嶋崎かるな','横山かのん','中川心','阿部かれん','大森美優','鈴木あいり'],'KAWAII LAB. SOUTH':['門倉彩花','松田奈々','森野めね','大川世莉','鶴田美月','濵嵜愛子','澤村いろは','有村心晴']};
const THEMES={
  'CUTIE STREET':{bg:'linear-gradient(135deg,#fff0f6 0%,#ffe5d9 52%,#e7f5ff 100%)',accent:'#e85d75',soft:'#ffe8ef',line:'#ffd0dc',logo:'https://sukisuki-shop.com'},
  'CANDY TUNE':{bg:'linear-gradient(135deg,#e6fcf5 0%,#e3fafc 55%,#fff3bf 100%)',accent:'#0ca678',soft:'#e6fcf5',line:'#b2f2bb',logo:'https://sukisuki-shop.com'},
  'MORE STAR':{bg:'linear-gradient(135deg,#eef2ff 0%,#e0e7ff 55%,#fff9db 100%)',accent:'#4c6ef5',soft:'#edf2ff',line:'#bac8ff',logo:'https://sukisuki-shop.com'},
  'FRUITS ZIPPER':{bg:'linear-gradient(135deg,#fff0f6 0%,#f3d9fa 55%,#fff9db 100%)',accent:'#d6336c',soft:'#fff0f6',line:'#fcc2d7',logo:'https://sukisuki-shop.com'},
  'SWEET STEADY':{bg:'linear-gradient(135deg,#f3f0ff 0%,#e5dbff 55%,#fff0f6 100%)',accent:'#7950f2',soft:'#f3f0ff',line:'#d0bfff',logo:'https://sukisuki-shop.com'},
  'KAWAII LAB. MATES':{bg:'linear-gradient(135deg,#fff4e6 0%,#ffe8cc 55%,#fff9db 100%)',accent:'#f76707',soft:'#fff4e6',line:'#ffd8a8',logo:'https://sukisuki-shop.com'},
  'KAWAII LAB. SOUTH':{bg:'linear-gradient(135deg,#e7f5ff 0%,#d0ebff 55%,#e6fcf5 100%)',accent:'#1c7ed6',soft:'#e7f5ff',line:'#a5d8ff',logo:'https://sukisuki-shop.com'},
  '기타':{bg:'linear-gradient(135deg,#fff5f7 0%,#f8f0fc 55%,#edf2ff 100%)',accent:'#c2255c',soft:'#fff0f6',line:'#fcc2d7',logo:''}
};
const MEMBER_THEMES={
  '古澤里紗':{bg:'linear-gradient(135deg,#fff9db 0%,#fff3bf 55%,#fff0f6 100%)',accent:'#e67700',soft:'#fff9db',line:'#ffe066'},
  '佐野愛花':{bg:'linear-gradient(135deg,#fff0f6 0%,#ffe3e3 55%,#fff9db 100%)',accent:'#e03131',soft:'#fff5f5',line:'#ffc9c9'},
  '板倉可奈':{bg:'linear-gradient(135deg,#e6fcf5 0%,#c3fae8 55%,#e7f5ff 100%)',accent:'#099268',soft:'#e6fcf5',line:'#96f2d7'},
  '増田彩乃':{bg:'linear-gradient(135deg,#e7f5ff 0%,#d0ebff 55%,#eef2ff 100%)',accent:'#1971c2',soft:'#e7f5ff',line:'#a5d8ff'},
  '川本笑瑠':{bg:'linear-gradient(135deg,#fff4e6 0%,#ffe8cc 55%,#fff9db 100%)',accent:'#d9480f',soft:'#fff4e6',line:'#ffc078'},
  '梅田みゆ':{bg:'linear-gradient(135deg,#e3fafc 0%,#c5f6fa 55%,#e7f5ff 100%)',accent:'#0b7285',soft:'#e3fafc',line:'#99e9f2'},
  '真鍋凪咲':{bg:'linear-gradient(135deg,#f3f0ff 0%,#e5dbff 55%,#f8f0fc 100%)',accent:'#6741d9',soft:'#f3f0ff',line:'#d0bfff'},
  '桜庭遥花':{bg:'linear-gradient(135deg,#fff0f6 0%,#ffdeeb 55%,#f3d9fa 100%)',accent:'#c2255c',soft:'#fff0f6',line:'#faa2c1'}
};
function themeForGroup(g){return THEMES[g]||THEMES['기타']}
function themeForMember(m,g){return MEMBER_THEMES[m]||themeForGroup(g||groupOf(m))}
function setTheme(t){
  let r=document.documentElement.style;
  if(!t){r.removeProperty('--pink');r.removeProperty('--soft');r.removeProperty('--line');r.removeProperty('--hero-bg');return}
  r.setProperty('--pink',t.accent);r.setProperty('--soft',t.soft);r.setProperty('--line',t.line);r.setProperty('--hero-bg',t.bg);
}
const TABS=[['all','전체'],['group','그룹별'],['member','멤버별'],['pack','팩별']];
function showNotice(text){let n=$('notice');n.hidden=!text;n.textContent=text||''}
function renderTabs(){$('tabs').replaceChildren(...TABS.map(([k,l])=>{let b=el('button',tab===k?'on':'',l);b.onclick=()=>{tab=k;selectedKey='';if(k!=='group')$('group').value='';if(k!=='member')$('member').value='';if(k!=='pack')$('pack').value='';render()};return b}))}
function visibleCards(){return flatten(packs)}
function firstImage(list){let c=list.find(imageOK)||list.find(x=>x.image);return c?c.display||c.image:''}
function groupPhoto(g,cards){
  let inGroup=cards.filter(c=>(c.group||groupOf(c.name))===g);
  let groupCard=inGroup.find(c=>imageOK(c)&&/集合|グループ|全員|ALL|GROUP/i.test(c.name));
  return groupCard?(groupCard.display||groupCard.image):firstImage(inGroup);
}
function memberPhoto(m,cards){
  let inMember=cards.filter(c=>c.name===m);
  let best=[...inMember].sort((a,b)=>b.star-a.star).find(imageOK)||inMember.find(imageOK);
  return best?(best.display||best.image):firstImage(inMember);
}
function packCover(p){
  let cards=p.cards||[];
  let explicit=p.cover||p.banner||p.image||(cards.find(c=>c.packImage)?.packImage);
  if(explicit)return explicit;
  let best=[...cards].sort((a,b)=>b.star-a.star).find(imageOK)||cards.find(imageOK)||cards.find(x=>x.image);
  return best?(best.display||best.image):'';
}
function starBars(box,list){
  let wrap=el('div','starBars');
  [5,4,3,2].forEach(s=>{
    let total=list.filter(c=>c.star===s).length,pub=list.filter(c=>c.star===s&&imageOK(c)).length;
    let row=el('div','starRow'),stars=el('span','stars','★'.repeat(s)),bar=el('span','barTrack'),fill=el('i'),num=el('span','barNum',pub+'/'+total);
    fill.style.width=(total?Math.round(pub/total*100):0)+'%';
    bar.append(fill);row.append(stars,bar,num);wrap.append(row);
  });
  box.append(wrap);
}
function summaryCard(title,subtitle,imgSrc,list,theme){
  let pub=list.filter(imageOK).length,card=el('section','summary21');
  if(theme)card.style.background=theme.bg;
  let media=el('div','summaryMedia');
  if(imgSrc){let im=el('img');im.src=imgSrc;im.alt=title;media.append(im)}
  else media.append(el('div','summaryEmpty','이미지 준비중'));
  let info=el('div','summaryInfo');
  info.append(el('h2','',title),el('p','muted',subtitle+' · 공개 이미지 '+pub+' / '+list.length+'종'));
  starBars(info,list);
  card.append(media,info);
  return card;
}
function renderCollectionUI(cards){
  let selector=$('selector21'),summary=$('summary21'),hero=$('publicHero');
  selector.replaceChildren();summary.replaceChildren();
  selector.classList.toggle('pack-grid-21',tab==='pack');
  hero.hidden=tab!=='all';
  if(tab==='all'){setTheme(null);return}
  if(tab==='group'){
    let present=[...new Set(cards.map(c=>c.group||groupOf(c.name)))];
    let list=[...GROUPS.filter(g=>present.includes(g)),...present.filter(g=>!GROUPS.includes(g))];
    if(!list.length){setTheme(null);return}
    if(!selectedKey||!list.includes(selectedKey))selectedKey=list[0];
    $('group').value=selectedKey;
    list.forEach(g=>{
      let th=themeForGroup(g),item=el('button','circlePick'+(selectedKey===g?' on':''));
      let ring=el('span','circleRing');ring.style.borderColor=th.accent;
      if(th.logo){let im=el('img');im.src=th.logo;im.alt=g;ring.append(im)}
      else ring.append(el('b','',g.slice(0,2)));
      item.append(ring,el('span','pickLabel',g));
      item.onclick=()=>{selectedKey=g;render()};
      selector.append(item);
    });
    let gCards=cards.filter(c=>(c.group||groupOf(c.name))===selectedKey),th=themeForGroup(selectedKey);
    setTheme(th);
    summary.append(summaryCard(selectedKey,'그룹 컬렉션',groupPhoto(selectedKey,cards),gCards,th));
    return;
  }
  if(tab==='member'){
    let gFilter=$('group').value;
    let present=[...new Set(cards.filter(c=>!gFilter||(c.group||groupOf(c.name))===gFilter).map(c=>c.name))];
    let ordered=Object.values(MEMBERS).flat().filter(m=>present.includes(m));
    let list=[...ordered,...present.filter(m=>!ordered.includes(m))];
    if(!list.length){setTheme(null);return}
    if(!selectedKey||!list.includes(selectedKey))selectedKey=list[0];
    $('member').value=selectedKey;
    list.forEach(m=>{
      let g=groupOf(m),th=themeForMember(m,g),src=memberPhoto(m,cards),item=el('button','circlePick'+(selectedKey===m?' on':''));
      let ring=el('span','circleRing');ring.style.borderColor=th.accent;
      if(src){let im=el('img');im.src=src;im.alt=m;ring.append(im)}
      else ring.append(el('b','',m.slice(0,1)));
      item.append(ring,el('span','pickLabel',m));
      item.onclick=()=>{selectedKey=m;render()};
      selector.append(item);
    });
    let mCards=cards.filter(c=>c.name===selectedKey),g=mCards[0]?.group||groupOf(selectedKey),th=themeForMember(selectedKey,g);
    setTheme(th);
    summary.append(summaryCard(selectedKey,g+' · 멤버 컬렉션',memberPhoto(selectedKey,cards),mCards,th));
    return;
  }
  if(tab==='pack'){
    setTheme(null);
    packs.forEach(p=>{
      let btn=el('button','packTile'+(selectedKey===p.pack?' on':''));
      let media=el('div','packMedia'),cover=packCover(p);
      if(cover){let im=el('img');im.src=cover;im.alt=p.pack;media.append(im)}
      else media.append(el('div','packFallback',p.pack));
      let pub=(p.cards||[]).filter(imageOK).length;
      btn.append(media,el('div','packTitle',p.pack),el('small','muted','공개 '+pub+' / '+(p.cards||[]).length+'종'));
      btn.onclick=()=>{selectedKey=(selectedKey===p.pack?'':p.pack);$('pack').value=selectedKey;render()};
      selector.append(btn);
    });
    if(selectedKey){
      let p=packs.find(x=>x.pack===selectedKey);
      if(p)summary.append(summaryCard(p.pack,'카드팩 컬렉션',packCover(p),p.cards||[],null));
    }
  }
}
function render(){
  renderTabs();
  let all=visibleCards();
  fillStats($('stats'),[['카드팩',packs.length+'개'],['전체 카드',all.length+'종'],['공개 이미지',all.filter(imageOK).length+'종']]);
  renderCollectionUI(all);
  let q=$('search').value.trim().toLowerCase(),g=$('group').value,m=$('member').value,pk=$('pack').value,st=$('star').value,im=$('imagefilter').value,sort=$('sort').value;
  let list=all.filter(c=>(!q||c.name.toLowerCase().includes(q)||c.pack.toLowerCase().includes(q))&&(!g||(c.group||groupOf(c.name))===g)&&(!m||c.name===m)&&(!pk||c.pack===pk)&&(!st||String(c.star)===st)&&(!im||(im==='yes'?imageOK(c):!imageOK(c))));
  if(sort==='star')list.sort((a,b)=>b.star-a.star||a.order-b.order);
  if(sort==='member')list.sort((a,b)=>a.name.localeCompare(b.name,'ja')||b.star-a.star);
  $('result').textContent=list.length+'종의 토레카';
  let root=$('catalog');
  root.className='grid cols-'+$('cols').value;
  if(!list.length){root.replaceChildren(el('div','empty','표시할 토레카가 없습니다.'));return}
  root.replaceChildren(...list.map(c=>{
    let card=el('article','card');
    let meta=el('div','meta');
    meta.append(el('div','cardname',c.name),el('div','stars','★'.repeat(c.star)),el('div','subtitle',c.pack));
    card.append(photo(c),meta);
    card.onclick=()=>openDetail(c);
    return card;
  }));
}
function openDetail(c){
  let wrap=el('div','detailBody');
  let p=photo(c);
  let info=el('div','detailInfo');
  info.append(el('span','badge',c.group||groupOf(c.name)),el('h2','',c.name),el('div','stars','★'.repeat(c.star)),el('p','muted',c.pack+' · #'+String(c.order).padStart(2,'0')));
  wrap.append(p,info);
  $('detailContent').replaceChildren(wrap);
  $('detail').showModal();
}
$('detail').querySelector('.close').onclick=()=>$('detail').close();
$('detail').onclick=e=>{if(e.target===$('detail'))$('detail').close()};
['search','group','member','pack','star','sort','imagefilter','cols'].forEach(id=>$(id).addEventListener('input',render));
(async()=>{
  try{
    packs=await hydrate(await load());
    let all=visibleCards();
    fillSelect($('group'),'전체 그룹',[...new Set(all.map(c=>c.group||groupOf(c.name)))]);
    fillSelect($('member'),'전체 멤버',[...new Set(all.map(c=>c.name))]);
    fillSelect($('pack'),'전체 팩',packs.map(p=>p.pack));
    render();
  }catch(e){showNotice(e.message)}
})();
