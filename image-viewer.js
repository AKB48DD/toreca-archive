// Full-viewport viewer. Only the already-approved public photo is supplied by app.js.
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export function fitPhoto(w, h, naturalW, naturalH) {
  const ratio = Math.min(w / naturalW, h / naturalH);
  return { width: naturalW * ratio, height: naturalH * ratio };
}
export function constrainPhoto(x, y, scale, fit, w, h) {
  const maxX = Math.max(0, (fit.width * scale - w) / 2);
  const maxY = Math.max(0, (fit.height * scale - h) / 2);
  return { x: maxX ? clamp(x, -maxX, maxX) : 0, y: maxY ? clamp(y, -maxY, maxY) : 0 };
}
export function anchoredZoom(x, y, oldScale, newScale, oldPoint, newPoint = oldPoint) {
  const ratio = newScale / oldScale;
  return { x: newPoint.x - (oldPoint.x - x) * ratio, y: newPoint.y - (oldPoint.y - y) * ratio };
}
export function createImageViewer({ current, navigate, restoreFocus }) {
  const style = document.createElement('style');
  style.textContent = `
#imageViewer327{position:fixed;inset:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;background:#111;color:#fff;overflow:hidden;overscroll-behavior:none;box-sizing:border-box}
#imageViewer327[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
#imageViewer327::backdrop{background:#111}
#imageViewer327 .ivTop,#imageViewer327 .ivBottom{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#1b1b1b;color:#fff;padding:8px 12px;min-width:0}
#imageViewer327 .ivTop{padding-top:max(8px,env(safe-area-inset-top));padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right))}
#imageViewer327 .ivBottom{padding-bottom:max(8px,env(safe-area-inset-bottom));padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right));justify-content:center;gap:clamp(6px,2vw,16px)}
#imageViewer327 .ivTitle{display:flex;flex-direction:column;gap:3px;overflow:hidden;text-align:left;flex:1}
#imageViewer327 .ivName{font-weight:650;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#imageViewer327 .ivCount{font-size:12px;color:#ccc}
#imageViewer327 button{display:inline-flex;align-items:center;justify-content:center;min-width:44px;height:44px;flex:none;padding:0 10px;margin:0;border:1px solid #555;border-radius:11px;background:#292929;color:#fff;font-size:22px;line-height:1;touch-action:manipulation}
#imageViewer327 button:disabled{opacity:.35;cursor:default}
#imageViewer327 button:focus-visible{outline:2px solid #f2a6ca;outline-offset:2px}
#imageViewer327 .ivReset{font-size:13px;min-width:60px;font-variant-numeric:tabular-nums}
#imageViewer327 .ivStage{min-width:0;min-height:0;position:relative;display:grid;place-items:center;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:none}
#imageViewer327 .ivStage img{position:absolute;left:50%;top:50%;max-width:none;max-height:none;object-fit:contain;transform-origin:center;pointer-events:none;user-select:none}
#imageViewer327 .ivMessage{font-size:14px;color:#bbb;text-align:center;padding:12px}
html.ivOpen327,html.ivOpen327 body{overflow:hidden;overscroll-behavior:none}
`;
  document.head.append(style);
  const dialog = document.createElement('dialog');
  dialog.id = 'imageViewer327';
  dialog.setAttribute('aria-label', '카드 이미지 전체 화면');
  dialog.innerHTML = `<div class="ivTop"><div class="ivTitle"><span class="ivName"></span><span class="ivCount" aria-live="polite"></span></div><button type="button" class="ivClose" aria-label="이미지 확대 닫기" autofocus>×</button></div><div class="ivStage"><span class="ivMessage" role="status"></span></div><div class="ivBottom"><button type="button" class="ivPrev" aria-label="이전 카드">‹</button><button type="button" class="ivMinus" aria-label="축소">−</button><button type="button" class="ivReset" aria-label="확대 비율 초기화">100%</button><button type="button" class="ivPlus" aria-label="확대">+</button><button type="button" class="ivNext" aria-label="다음 카드">›</button></div>`;
  document.body.append(dialog);
  const $ = cls => dialog.querySelector('.' + cls);
  const stage = $('ivStage'), message = $('ivMessage'), prev = $('ivPrev'), next = $('ivNext');
  const minus = $('ivMinus'), plus = $('ivPlus'), reset = $('ivReset'), close = $('ivClose');
  let image = null, loaded = false, scale = 1, x = 0, y = 0, fit = {width:0,height:0};
  let gesture = null, lastTap = null, lastTouchTime = -Infinity;
  const pointers = new Map();
  const midpoint = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function update() {
    ({x,y} = constrainPhoto(x,y,scale,fit,stage.clientWidth,stage.clientHeight));
    if(image) image.style.transform = 'translate(-50%, -50%) translate('+x+'px,'+y+'px) scale('+scale+')';
    reset.textContent = Math.round(scale*100)+'%';
    minus.disabled = !loaded || scale <= 1;
    plus.disabled = !loaded || scale >= 4;
    reset.disabled = !loaded || scale === 1;
    stage.style.cursor = !loaded ? '' : scale > 1 ? 'grab' : 'zoom-in';
  }
  function layout() {
    if(!loaded || !stage.clientWidth || !stage.clientHeight) return;
    fit = fitPhoto(stage.clientWidth, stage.clientHeight, image.naturalWidth, image.naturalHeight);
    image.style.width=fit.width+'px'; image.style.height=fit.height+'px';
    update();
  }
  function zoomTo(value, oldPoint={x:0,y:0}, newPoint=oldPoint) {
    if(!loaded) return;
    const target=clamp(value,1,4);
    ({x,y}=anchoredZoom(x,y,scale,target,oldPoint,newPoint));
    scale=target;
    if(scale===1) x=y=0;
    update();
  }
  function clearGesture() {
    for(const id of pointers.keys()) if(stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
    pointers.clear(); gesture=null; lastTap=null;
  }
  function render() {
    clearGesture(); scale=1; x=y=0; loaded=false; fit={width:0,height:0};
    if(image) {image.onload=image.onerror=null;image.remove();image=null;}
    const {name,src,index,total}=current();
    $('ivName').textContent=name;
    $('ivCount').textContent=(index+1)+' / '+total;
    prev.disabled=index===0; next.disabled=index===total-1;
    message.hidden=false; message.textContent=src?'이미지 불러오는 중…':'공개 이미지가 없습니다.';
    update();
    if(!src) return;
    const img=document.createElement('img');
    image=img; img.alt=name+' 카드'; img.draggable=false;img.referrerPolicy='no-referrer';img.hidden=true;
    img.onload=()=>{if(image!==img)return;loaded=true;message.hidden=true;img.hidden=false;layout();};
    img.onerror=()=>{if(image!==img)return;loaded=false;img.hidden=true;message.hidden=false;message.textContent='이미지를 불러오지 못했습니다.';update();};
    stage.append(img);img.src=src;
  }
  function move(delta) {
    const {index,total}=current();
    if(index+delta<0||index+delta>=total)return;
    navigate(delta); render();
  }
  function open() {
    if(dialog.open)return;
    document.documentElement.classList.add('ivOpen327');
    dialog.showModal();
    render();close.focus({preventScroll:true});
  }
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    clearGesture();
    if(image){image.onload=image.onerror=null;image.remove();image=null;}
    loaded=false;document.documentElement.classList.remove('ivOpen327');
    restoreFocus?.();
  });
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);
  plus.onclick=()=>zoomTo(scale*1.5);minus.onclick=()=>zoomTo(scale/1.5);reset.onclick=()=>zoomTo(1);
  const point=e=>{const r=stage.getBoundingClientRect();return{x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}};
  function resetGesture() {
    const a=[...pointers.values()];
    if(a.length>=2){gesture={kind:'pinch',p:midpoint(a[0],a[1]),d:Math.max(1,distance(a[0],a[1]))};lastTap=null;}
    else if(a.length===1) gesture={kind:'single',start:a[0],p:a[0],moved:true,swipe:false};
    else gesture=null;
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(e.pointerType!=='mouse')lastTouchTime=performance.now();
    const p=point(e);pointers.set(e.pointerId,p);stage.setPointerCapture(e.pointerId);
    if(pointers.size===1) gesture={kind:'single',start:p,p,moved:false,swipe:scale===1};
    else resetGesture();
  });
  stage.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId)||!gesture)return;
    const p=point(e);pointers.set(e.pointerId,p);
    if(gesture.kind==='pinch'){
      const a=[...pointers.values()];if(a.length<2)return;
      const mid=midpoint(a[0],a[1]),d=Math.max(1,distance(a[0],a[1]));
      zoomTo(scale*d/gesture.d,gesture.p,mid);gesture.p=mid;gesture.d=d;
    }else{
      if(distance(p,gesture.start)>8){gesture.moved=true;lastTap=null;}
      if(loaded&&scale>1){x+=p.x-gesture.p.x;y+=p.y-gesture.p.y;update();}
      gesture.p=p;
    }
  });
  function finish(e,canceled=false){
    if(!pointers.has(e.pointerId))return;
    if(e.pointerType!=='mouse')lastTouchTime=performance.now();
    const p=point(e),g=gesture;
    pointers.delete(e.pointerId);
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
    if(pointers.size){resetGesture();return;}
    gesture=null;
    if(canceled||g?.kind!=='single'){lastTap=null;return;}
    const dx=p.x-g.start.x,dy=p.y-g.start.y;
    if(g.swipe&&scale===1&&Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5){move(dx<0?1:-1);lastTap=null;return;}
    if(!g.moved&&distance(p,g.start)<8&&loaded&&e.pointerType!=='mouse'){
      const now=performance.now();
      if(lastTap&&now-lastTap.time<320&&distance(p,lastTap.p)<30){zoomTo(scale===1?2:1,p);lastTap=null;}
      else lastTap={time:now,p};
    }
  }
  stage.addEventListener('pointerup',e=>finish(e));
  stage.addEventListener('pointercancel',e=>finish(e,true));
  stage.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))finish(e,true)});
  stage.addEventListener('dblclick',e=>{if(e.sourceCapabilities?.firesTouchEvents||performance.now()-lastTouchTime<500)return;zoomTo(scale===1?2:1,point(e));});
  stage.addEventListener('wheel',e=>{e.preventDefault();zoomTo(scale*Math.exp(-clamp(e.deltaY,-150,150)*.006),point(e));},{passive:false});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();move(e.key==='ArrowLeft'?-1:1);}
    else if(e.key==='+'||e.key==='='){e.preventDefault();zoomTo(scale*1.5);}
    else if(e.key==='-'){e.preventDefault();zoomTo(scale/1.5);}
    else if(e.key==='0'){e.preventDefault();zoomTo(1);}
  });
  new ResizeObserver(()=>{if(dialog.open)layout();}).observe(stage);
  return {open, isOpen:()=>dialog.open};
}
