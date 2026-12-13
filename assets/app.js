const prefersReducedMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!prefersReducedMotion){document.documentElement.classList.add('has-motion');}

const money=n=>'¥'+Math.round(n).toLocaleString('zh-CN');
const toastEl=document.getElementById('toast');
let toastTimer=null;
function showToast(msg){
  if(!toastEl)return;
  toastEl.textContent=msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2500);
}
async function copyText(text,msg){
  if(navigator.clipboard&&window.isSecureContext){
    try{
      await navigator.clipboard.writeText(text);
      showToast(msg||'已复制到剪贴板');
      return;
    }catch(_){/* WeChat/WebView rejection -> fall through */}
  }
  try{
    const ta=document.createElement('textarea');
    ta.value=text;
    ta.setAttribute('readonly','');
    ta.style.position='fixed';
    ta.style.top='-9999px';
    ta.style.left='0';
    ta.style.opacity='0';
    document.body.appendChild(ta);
    ta.focus({preventScroll:true});
    ta.select();
    ta.setSelectionRange(0,text.length);
    const ok=document.execCommand('copy');
    ta.remove();
    if(ok){showToast(msg||'已复制到剪贴板');}
    else{showToast('当前浏览器不支持一键复制，请长按文本手动复制');}
  }catch(_){
    showToast('当前浏览器不支持一键复制，请长按文本手动复制');
  }
}

/* Smooth number ticker for budget values */
const numberAnimFrames=new Map();
function animateNumber(id,target,formatter){
  if(numberAnimFrames.has(id)){
    cancelAnimationFrame(numberAnimFrames.get(id));
    numberAnimFrames.delete(id);
  }
  const el=document.getElementById(id);
  if(!el)return;
  const fmt=formatter||money;
  if(prefersReducedMotion){el.textContent=fmt(target);return;}
  const currentText=el.textContent.replace(/[^0-9.-]/g,'');
  const start=Number(currentText);
  if(!Number.isFinite(start)||start===target){el.textContent=fmt(target);return;}
  const duration=260,t0=performance.now();
  function step(now){
    const p=Math.min(1,(now-t0)/duration);
    const eased=1-Math.pow(1-p,3);
    el.textContent=fmt(start+(target-start)*eased);
    if(p<1){numberAnimFrames.set(id,requestAnimationFrame(step));}
    else{el.textContent=fmt(target);numberAnimFrames.delete(id);}
  }
  numberAnimFrames.set(id,requestAnimationFrame(step));
}

/* Budget calculator + per-family sync + localStorage */
const BUDGET_KEY='yunnan2027_budget_v1';
const BUDGET_DEFAULTS={hotelRate:450,carRate:450,adultFare:2200,childFare:1800};
function readNum(id){return Math.max(0,Number(document.getElementById(id)?.value)||0);}
function saveBudget(){
  try{
    const data={hotelRate:readNum('hotelRate'),carRate:readNum('carRate'),adultFare:readNum('adultFare'),childFare:readNum('childFare')};
    localStorage.setItem(BUDGET_KEY,JSON.stringify(data));
  }catch(_){}
}
function loadBudget(){
  try{
    const raw=localStorage.getItem(BUDGET_KEY);
    if(!raw)return;
    const data=JSON.parse(raw);
    Object.keys(BUDGET_DEFAULTS).forEach(k=>{
      const el=document.getElementById(k);
      if(el&&typeof data[k]==='number'&&data[k]>=0)el.value=data[k];
    });
  }catch(_){}
}
function calculate(animate=false){
  const h=readNum('hotelRate'),c=readNum('carRate'),af=readNum('adultFare'),cf=readNum('childFare');
  const hotel=h*7,car=c*7;
  const air3=af*2+cf*1,air4=af*2+cf*2;
  const local3=hotel+car+560+720+1890+1080+840;
  const total3=local3+air3;
  const local4=hotel+car+560+720+2520+1440+1120;
  const total4=local4+air4;
  const setTxt=(id,val)=>{const el=document.getElementById(id);if(el)el.textContent=val;};
  const updateNum=(id,val,fmt)=>{
    if(animate)animateNumber(id,val,fmt);
    else setTxt(id,(fmt||money)(val));
  };
  const plainNum=n=>Math.round(n).toLocaleString('zh-CN');
  updateNum('cellAir3',air3,plainNum);updateNum('cellAir4',air4,plainNum);
  updateNum('cellHotel3',hotel,plainNum);updateNum('cellHotel4',hotel,plainNum);
  updateNum('cellCar3',car,plainNum);updateNum('cellCar4',car,plainNum);
  updateNum('fam3TotalTop',total3);updateNum('fam3LocalTop',local3);
  updateNum('fam3PerCapita',total3/3,v=>'人均约 '+money(v));
  updateNum('fam4TotalTop',total4);updateNum('fam4LocalTop',local4);
  updateNum('fam4PerCapita',total4/4,v=>'人均约 '+money(v));
  updateNum('budgetSevenDaySave',c+80);
  setTxt('ovRateSummary','住宿 '+money(h)+'/晚、租车 '+money(c)+'/天、成人机票 '+money(af)+'、儿童机票 '+money(cf));
  updateNum('fam3Local',local3);updateNum('fam3Total',total3);
  updateNum('fam4Local',local4);updateNum('fam4Total',total4);
  updateNum('ovFam3Local',local3);updateNum('ovFam3Total',total3);
  updateNum('ovFam4Local',local4);updateNum('ovFam4Total',total4);
}
loadBudget();
['hotelRate','carRate','adultFare','childFare'].forEach(id=>{
  document.getElementById(id)?.addEventListener('input',()=>{calculate(true);saveBudget();});
});
calculate(false);
document.getElementById('resetBudgetBtn')?.addEventListener('click',()=>{
  Object.entries(BUDGET_DEFAULTS).forEach(([k,v])=>{const el=document.getElementById(k);if(el)el.value=v;});
  try{localStorage.removeItem(BUDGET_KEY);}catch(_){}
  calculate(true);
  showToast('已恢复默认舒适档估算');
});

/* Generic copy buttons */
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>copyText(b.dataset.copy,'已复制，可粘贴到地图或群里')));
document.querySelectorAll('[data-copy-target]').forEach(b=>b.addEventListener('click',()=>{
  const el=document.getElementById(b.dataset.copyTarget);
  if(el)copyText(el.textContent.trim(),'已复制文本到剪贴板');
}));

/* Checklist persistence */
const CHECKS_KEY='yunnan2027_checks_v1';
const checkBoxes=[...document.querySelectorAll('[data-check-id]')];
function updateCheckProgress(){
  const done=checkBoxes.filter(x=>x.checked).length;
  const el=document.getElementById('checkProgress');
  if(el)el.textContent='已确认 '+done+' / '+checkBoxes.length+' 项';
}
try{
  const saved=JSON.parse(localStorage.getItem(CHECKS_KEY)||'{}');
  checkBoxes.forEach(cb=>{if(saved[cb.dataset.checkId])cb.checked=true;});
}catch(_){}
updateCheckProgress();
checkBoxes.forEach(cb=>cb.addEventListener('change',()=>{
  const state={};checkBoxes.forEach(x=>{if(x.checked)state[x.dataset.checkId]=true;});
  try{localStorage.setItem(CHECKS_KEY,JSON.stringify(state));}catch(_){}
  updateCheckProgress();
}));
document.getElementById('clearChecksBtn')?.addEventListener('click',()=>{
  checkBoxes.forEach(x=>x.checked=false);
  try{localStorage.removeItem(CHECKS_KEY);}catch(_){}
  updateCheckProgress();
  showToast('已清空行前勾选');
});

/* Photo wall collapse toggle */
const extraPhotos=[...document.querySelectorAll('#photos .photo-extra')];
const togglePhotosBtn=document.getElementById('togglePhotosBtn');
let photosExpanded=false;
togglePhotosBtn?.addEventListener('click',()=>{
  photosExpanded=!photosExpanded;
  extraPhotos.forEach(f=>f.classList.toggle('is-collapsed',!photosExpanded));
  togglePhotosBtn.setAttribute('aria-expanded',String(photosExpanded));
  togglePhotosBtn.textContent=photosExpanded?'收起部分明信片（仅留精选 4 张）':'展开其余 '+extraPhotos.length+' 张风景明信片（共 8 张 · 其余景点实景见每日路书）';
  if(photosExpanded){requestAnimationFrame(()=>extraPhotos.forEach(f=>f.classList.add('is-visible')));}
});

/* Smooth WAAPI accordion on user click */
function attachSmoothDetails(selector){
  if(prefersReducedMotion||typeof Element.prototype.animate!=='function')return;
  document.querySelectorAll(selector).forEach(det=>{
    const sum=det.querySelector(':scope > summary');
    if(!sum)return;
    let anim=null;
    sum.addEventListener('click',e=>{
      e.preventDefault();
      if(anim){anim.cancel();anim=null;}
      det.style.overflow='hidden';
      const startH=det.offsetHeight;
      if(!det.open){
        det.open=true;
        syncDayControls();
        const endH=det.scrollHeight;
        anim=det.animate([{height:startH+'px'},{height:endH+'px'}],{duration:280,easing:'cubic-bezier(.22,1,.36,1)'});
        anim.onfinish=()=>{det.style.height='';det.style.overflow='';anim=null;};
        anim.oncancel=()=>{det.style.height='';det.style.overflow='';anim=null;};
      }else{
        const endH=sum.offsetHeight;
        anim=det.animate([{height:startH+'px'},{height:endH+'px'}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});
        anim.onfinish=()=>{det.open=false;syncDayControls();det.style.height='';det.style.overflow='';anim=null;};
        anim.oncancel=()=>{det.style.height='';det.style.overflow='';anim=null;};
      }
    });
  });
}

/* Print */
document.getElementById('printBtn')?.addEventListener('click',()=>window.print());
let printStates=[];
window.addEventListener('beforeprint',()=>{
  printStates=[...document.querySelectorAll('details')].map(d=>[d,d.open]);
  document.querySelectorAll('details').forEach(d=>d.open=true);
});
window.addEventListener('afterprint',()=>{
  printStates.forEach(([d,o])=>d.open=o);
  printStates=[];
});

/* Lightbox viewer: scoped per gallery + touch swipe */
const viewer=document.getElementById('viewer'),vb=document.getElementById('viewerBody'),vc=document.getElementById('viewerCaption'),vt=document.getElementById('viewerTitle');
const prevBtn=document.getElementById('prevPhoto'),nextBtn=document.getElementById('nextPhoto'),counterEl=document.getElementById('viewerCounter');
let returnFocus=null,activeGroup=[],currentPhotoIdx=-1;

function getPhotoGroup(button){
  if(button.closest('#photos'))return [...document.querySelectorAll('#photos .photo-section-grid [data-photo]')];
  if(button.closest('#journal'))return [...document.querySelectorAll('#journal [data-photo]')];
  const scope=button.closest('.story-mosaic,.day-mini-gallery,.day-figure')||button.parentElement;
  const list=[...scope.querySelectorAll('[data-photo]')];
  return list.length?list:[button];
}
function renderPhotoAt(idx,animateSwitch=false){
  if(idx<0||idx>=activeGroup.length)return;
  currentPhotoIdx=idx;
  const button=activeGroup[idx];
  const fig=button.closest('figure');
  const img=button.querySelector('img').cloneNode();
  img.loading='eager';
  if(animateSwitch)img.classList.add('is-switching');
  vb.replaceChildren(img);
  const multi=activeGroup.length>1;
  vc.innerHTML=fig.querySelector('figcaption').innerHTML+(multi?'<span style="display:block;margin-top:4px;opacity:.72">提示：手机可左右滑动切换图片</span>':'');
  vt.textContent=img.alt;
  viewer.classList.remove('map-view');
  if(prevBtn&&nextBtn&&counterEl){
    prevBtn.hidden=!multi;nextBtn.hidden=!multi;counterEl.hidden=!multi;
    if(multi)counterEl.textContent=(idx+1)+' / '+activeGroup.length;
  }
}
function showViewer(button){
  returnFocus=button;vb.replaceChildren();vc.replaceChildren();
  if(button.dataset.photo){
    activeGroup=getPhotoGroup(button);
    renderPhotoAt(Math.max(0,activeGroup.indexOf(button)),false);
  }else{
    activeGroup=[];currentPhotoIdx=-1;
    const fig=button.closest('figure');
    const svgClone=fig.querySelector('svg').cloneNode(true);
    svgClone.querySelector('#routeOrb')?.remove();
    svgClone.querySelectorAll('.route-draw').forEach(p=>{p.style.strokeDasharray='';p.style.strokeDashoffset='0';p.style.transition='';});
    svgClone.querySelectorAll('.route-optional').forEach(o=>{o.style.opacity='1';});
    vb.append(svgClone);
    vc.textContent='方位示意，不按比例。点击地图城市圆点可直达对应日程；手机可左右滑动查看大图。';
    vt.textContent=button.textContent.replace('点开放大 ↗','').trim();
    viewer.classList.add('map-view');
    if(prevBtn&&nextBtn&&counterEl){prevBtn.hidden=true;nextBtn.hidden=true;counterEl.hidden=true;}
  }
  if(typeof viewer.showModal==='function'){viewer.showModal();document.body.style.overflow='hidden';}
  else{viewer.setAttribute('open','');viewer.scrollIntoView();}
}
document.querySelectorAll('[data-photo],[data-map]').forEach(b=>b.addEventListener('click',()=>showViewer(b)));
prevBtn?.addEventListener('click',()=>{if(activeGroup.length>1)renderPhotoAt((currentPhotoIdx-1+activeGroup.length)%activeGroup.length,true);});
nextBtn?.addEventListener('click',()=>{if(activeGroup.length>1)renderPhotoAt((currentPhotoIdx+1)%activeGroup.length,true);});
vb?.addEventListener('click',e=>{
  const hit=e.target.closest?.('.map-hit[data-jump-day]');
  if(!hit)return;
  const dayId=hit.dataset.jumpDay;
  viewer?.close();
  requestAnimationFrame(()=>jumpToDay(dayId));
});
vb?.addEventListener('keydown',e=>{
  const hit=e.target.closest?.('.map-hit[data-jump-day]');
  if(!hit||(e.key!=='Enter'&&e.key!==' '))return;
  e.preventDefault();
  const dayId=hit.dataset.jumpDay;
  viewer?.close();
  requestAnimationFrame(()=>jumpToDay(dayId));
});
let touchStartX=0,touchStartY=0;
vb?.addEventListener('touchstart',e=>{
  if(activeGroup.length<=1||!e.changedTouches.length)return;
  touchStartX=e.changedTouches[0].clientX;
  touchStartY=e.changedTouches[0].clientY;
},{passive:true});
vb?.addEventListener('touchend',e=>{
  if(activeGroup.length<=1||!e.changedTouches.length)return;
  const dx=e.changedTouches[0].clientX-touchStartX;
  const dy=e.changedTouches[0].clientY-touchStartY;
  if(Math.abs(dx)>=45&&Math.abs(dx)>Math.abs(dy)*1.2){
    if(dx<0)renderPhotoAt((currentPhotoIdx+1)%activeGroup.length,true);
    else renderPhotoAt((currentPhotoIdx-1+activeGroup.length)%activeGroup.length,true);
  }
},{passive:true});
document.addEventListener('keydown',e=>{
  if(!viewer?.open||activeGroup.length<=1)return;
  if(e.key==='ArrowLeft'){e.preventDefault();renderPhotoAt((currentPhotoIdx-1+activeGroup.length)%activeGroup.length,true);}
  else if(e.key==='ArrowRight'){e.preventDefault();renderPhotoAt((currentPhotoIdx+1)%activeGroup.length,true);}
});
document.getElementById('closeViewer')?.addEventListener('click',()=>viewer.close());
viewer?.addEventListener('close',()=>{document.body.style.overflow='';vb.replaceChildren();activeGroup=[];currentPhotoIdx=-1;returnFocus?.focus({preventScroll:true});});
viewer?.addEventListener('click',e=>{if(e.target===viewer){const r=viewer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close();}});

/* Nav IntersectionObserver */
if('IntersectionObserver' in window){
  const navLinks=[...document.querySelectorAll('.nav a[href^="#"]:not(.nav-brand)')];
  const sectionToNav={
    overview:'#overview',maps:'#maps',itineraries:'#maps',journal:'#journal',
    'plan-core':'#plan-core',lake:'#lake',restaurants:'#lake',
    prep:'#prep',photos:'#photos',appendix:'#photos'
  };
  function setActiveNav(href){navLinks.forEach(a=>a.classList.toggle('current',a.getAttribute('href')===href));}
  const ob=new IntersectionObserver(entries=>{
    entries.forEach(e=>{if(e.isIntersecting){const href=sectionToNav[e.target.id];if(href)setActiveNav(href);}});
  },{rootMargin:'-12% 0px -65% 0px'});
  Object.keys(sectionToNav).forEach(id=>{const s=document.getElementById(id);if(s)ob.observe(s);});
}

/* Food city filter */
document.querySelectorAll('[data-food-city]').forEach(b=>b.addEventListener('click',()=>{
  const city=b.dataset.foodCity;let count=0;
  document.querySelectorAll('[data-food-city]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});
  document.querySelectorAll('[data-food-location]').forEach(x=>{x.hidden=city!=='全部'&&x.dataset.foodLocation!==city;if(!x.hidden)count++;});
  document.getElementById('foodCount').textContent=(city==='全部'?'全部城市':city)+'：'+count+'家候选。';
}));

/* Mobile Mini-Program H5 Controller */
const isMobileH5=()=>window.innerWidth<=768;
const MOBILE_TAB_NAMES={home:'路线概览',days:'八天路书',journal:'手帐画册',plan:'机酒与预算',guide:'吃玩与清单'};
const mobileTabBtns=[...document.querySelectorAll('[data-mobile-tab]')];
const mobileTabTitle=document.getElementById('mobileTabTitle');
const mobileNavProgress=document.getElementById('mobileNavProgress');
const dayEls=[...document.querySelectorAll('.journey-day')];
const dayPills=[...document.querySelectorAll('[data-day-pill]')];
const expandDays=document.getElementById('expandDays');
const prevDayBtn=document.getElementById('prevDayBtn');
const nextDayBtn=document.getElementById('nextDayBtn');
const mobileDayCounter=document.getElementById('mobileDayCounter');
let activeMobileDayId='forward-day1';

function setActiveMobileDay(dayId,scrollPill=true){
  const target=document.getElementById(dayId);
  if(!target)return;
  activeMobileDayId=dayId;
  dayEls.forEach(d=>d.classList.toggle('is-mobile-active',d.id===dayId));
  target.open=true;
  const idx=dayEls.indexOf(target);
  if(mobileDayCounter)mobileDayCounter.textContent='D'+(idx+1)+' / '+dayEls.length;
  if(prevDayBtn)prevDayBtn.disabled=(idx<=0);
  if(nextDayBtn)nextDayBtn.disabled=(idx>=dayEls.length-1);
  syncDayControls();
  if(scrollPill&&isMobileH5()){
    const activePill=dayPills.find(p=>p.dataset.dayPill===dayId);
    activePill?.scrollIntoView({inline:'center',block:'nearest',behavior:prefersReducedMotion?'auto':'smooth'});
  }
}
function switchMobileTab(tabName,scrollTop=true){
  if(!MOBILE_TAB_NAMES[tabName])return;
  document.body.dataset.mobileView=tabName;
  mobileTabBtns.forEach(b=>{
    const on=b.dataset.mobileTab===tabName;
    b.classList.toggle('is-active',on);
    b.setAttribute('aria-selected',String(on));
  });
  if(mobileTabTitle)mobileTabTitle.textContent=MOBILE_TAB_NAMES[tabName];
  document.querySelectorAll('[data-tab-panel="'+tabName+'"] .reveal').forEach(el=>el.classList.add('is-visible'));
  if(tabName==='days')setActiveMobileDay(activeMobileDayId);
  if(scrollTop)window.scrollTo({top:0,behavior:'auto'});
  requestScrollTick();
}
mobileTabBtns.forEach(b=>b.addEventListener('click',()=>switchMobileTab(b.dataset.mobileTab,true)));
document.querySelectorAll('[data-mobile-home]').forEach(a=>a.addEventListener('click',e=>{
  if(isMobileH5()){e.preventDefault();switchMobileTab('home',true);}
}));
function scrollToMobileDayStart(dayEl){
  if(!dayEl)return;
  requestAnimationFrame(()=>{
    const target=dayEl.querySelector('article.day')||dayEl;
    const topbarH=document.getElementById('mobileTopbar')?.offsetHeight||46;
    const pillsH=document.querySelector('#itineraries .day-pills')?.offsetHeight||54;
    const y=Math.max(0,window.scrollY+target.getBoundingClientRect().top-topbarH-pillsH-10);
    window.scrollTo({top:y,behavior:prefersReducedMotion?'auto':'smooth'});
  });
}
prevDayBtn?.addEventListener('click',()=>{
  const idx=dayEls.findIndex(d=>d.id===activeMobileDayId);
  if(idx>0){const nextEl=dayEls[idx-1];setActiveMobileDay(nextEl.id);scrollToMobileDayStart(nextEl);}
});
nextDayBtn?.addEventListener('click',()=>{
  const idx=dayEls.findIndex(d=>d.id===activeMobileDayId);
  if(idx>=0&&idx<dayEls.length-1){const nextEl=dayEls[idx+1];setActiveMobileDay(nextEl.id);scrollToMobileDayStart(nextEl);}
});

function syncDayControls(){
  if(expandDays)expandDays.textContent=dayEls.every(x=>x.open)?'收起全部八天':'展开全部八天';
  dayPills.forEach(p=>{
    const on=isMobileH5()?(p.dataset.dayPill===activeMobileDayId):Boolean(document.getElementById(p.dataset.dayPill)?.open);
    p.classList.toggle('is-open',on);
  });
}
function jumpToDay(dayId){
  const el=document.getElementById(dayId);
  if(!el)return;
  if(isMobileH5()){
    switchMobileTab('days',false);
    setActiveMobileDay(dayId);
    scrollToMobileDayStart(el);
    return;
  }
  el.open=true;
  syncDayControls();
  requestAnimationFrame(()=>el.scrollIntoView({behavior:prefersReducedMotion?'auto':'smooth',block:'start'}));
}
document.querySelectorAll('[data-jump-day]').forEach(node=>{
  node.addEventListener('click',()=>jumpToDay(node.dataset.jumpDay));
  node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();jumpToDay(node.dataset.jumpDay);}});
});
dayPills.forEach(p=>p.addEventListener('click',()=>jumpToDay(p.dataset.dayPill)));
expandDays?.addEventListener('click',()=>{
  const allOpen=dayEls.every(d=>d.open);
  dayEls.forEach(d=>d.open=!allOpen);
  syncDayControls();
});
dayEls.forEach(d=>d.addEventListener('toggle',syncDayControls));
setActiveMobileDay('forward-day1',false);
attachSmoothDetails('.journey-day,.practical-fold');

/* SVG Route Draw-on-Scroll + Continuous Traveling Orb */
(function initRouteDrawAndOrb(){
  const mapArt=document.querySelector('#maps .map-art');
  if(!mapArt||prefersReducedMotion)return;
  const paths=[...mapArt.querySelectorAll('.route-draw')];
  const opts=[...mapArt.querySelectorAll('.route-optional')];
  const orb=document.getElementById('routeOrb');
  if(!paths.length)return;
  const lengths=paths.map(p=>typeof p.getTotalLength==='function'?p.getTotalLength():0);
  const totalLen=lengths.reduce((a,b)=>a+b,0);
  paths.forEach((p,i)=>{
    if(lengths[i]>0){
      p.style.strokeDasharray=lengths[i]+' '+lengths[i];
      p.style.strokeDashoffset=String(lengths[i]);
    }
  });
  opts.forEach(o=>{o.style.opacity='0';});

  let drawn=false,orbRunning=false,orbVisible=true,orbStart=0;
  function stepOrb(now){
    if(!orbRunning){return;}
    if(orbVisible&&orb&&totalLen>0){
      if(!orbStart)orbStart=now;
      const cycle=9500;
      const progress=((now-orbStart)%cycle)/cycle;
      let dist=progress*totalLen;
      for(let i=0;i<paths.length;i++){
        if(dist<=lengths[i]||i===paths.length-1){
          const pt=paths[i].getPointAtLength(Math.min(lengths[i],Math.max(0,dist)));
          orb.setAttribute('cx',pt.x.toFixed(1));
          orb.setAttribute('cy',pt.y.toFixed(1));
          break;
        }
        dist-=lengths[i];
      }
    }
    requestAnimationFrame(stepOrb);
  }
  function playDraw(){
    if(drawn)return;drawn=true;
    paths.forEach((p,i)=>{
      p.style.transition='stroke-dashoffset .35s cubic-bezier(.16,1,.3,1) '+(i*75)+'ms';
      p.style.strokeDashoffset='0';
    });
    if(opts.length)setTimeout(()=>{opts.forEach(o=>{o.style.opacity='1';});},paths.length*75);
    setTimeout(()=>{
      if(orb&&totalLen>0){
        orb.classList.add('is-active');
        orbRunning=true;
        requestAnimationFrame(stepOrb);
      }
    },paths.length*75+250);
  }
  if('IntersectionObserver' in window){
    const obDraw=new IntersectionObserver(entries=>{
      entries.forEach(e=>{
        orbVisible=e.isIntersecting;
        if(e.isIntersecting&&!drawn){playDraw();}
      });
    },{threshold:0.05});
    obDraw.observe(mapArt);
    setTimeout(()=>{const r=mapArt.getBoundingClientRect();if(r.top<window.innerHeight&&r.bottom>0)playDraw();},450);
  }else{playDraw();}
})();

/* True Card-by-Card Staggered Scroll Reveal */
(function initReveal(){
  const targets=[...document.querySelectorAll('.chapter-heading,.fact-ribbon .wrap > div,.quick-card,.family-card,.journey-day,.lake-highlight,.food-card,.prep-card,.pit-group,.photo-section-grid figure')];
  const parentCounters=new Map();
  targets.forEach(el=>{
    el.classList.add('reveal');
    const p=el.parentElement||document.body;
    const idx=parentCounters.get(p)||0;
    parentCounters.set(p,idx+1);
    el.style.transitionDelay=((idx%4)*70)+'ms';
  });
  if(prefersReducedMotion||!('IntersectionObserver' in window)){
    targets.forEach(el=>{el.style.transitionDelay='0ms';el.classList.add('is-visible');});
    return;
  }
  const ob=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting){e.target.classList.add('is-visible');ob.unobserve(e.target);}
    });
  },{threshold:0.06,rootMargin:'0px 0px -3% 0px'});
  targets.forEach(el=>ob.observe(el));
  setTimeout(()=>{
    targets.forEach(el=>{
      const r=el.getBoundingClientRect();
      if(r.top<window.innerHeight*1.08)el.classList.add('is-visible');
    });
  },1200);
})();

/* Reveal folded hash targets */
function routeMobileTabForElement(el){
  if(!isMobileH5()||!el)return;
  const panel=el.closest('[data-tab-panel]');
  const tab=panel?.dataset.tabPanel;
  if(tab)switchMobileTab(tab,false);
  const dayDet=el.closest('.journey-day');
  if(dayDet)setActiveMobileDay(dayDet.id);
}
function openDetailsChain(el){
  routeMobileTabForElement(el);
  let p=el;
  while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement;}
  syncDayControls();
}
function revealSource(){
  if(!location.hash)return;
  const el=document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if(!el)return;
  openDetailsChain(el);
  requestAnimationFrame(()=>el.scrollIntoView({block:'start'}));
}
window.addEventListener('hashchange',revealSource);revealSource();
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
  const id=decodeURIComponent(a.getAttribute('href').slice(1));
  const target=document.getElementById(id);
  if(!target)return;
  openDetailsChain(target);
  requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
}));

/* Scroll: back-top, nav progress bar & layered cover parallax */
const backTop=document.getElementById('backTopBtn');
backTop?.addEventListener('click',()=>{window.scrollTo({top:0,behavior:prefersReducedMotion?'auto':'smooth'});});
const navProgress=document.getElementById('navProgress');
const coverHero=document.querySelector('.cover-hero');
const coverStory=document.querySelector('.cover-story');
let scrollTicking=false;
function onScrollFrame(){
  scrollTicking=false;
  const y=window.scrollY;
  if(backTop)backTop.classList.toggle('show',y>320);
  const maxScroll=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
  const ratio=Math.min(1,Math.max(0,y/maxScroll)).toFixed(4);
  if(navProgress)navProgress.style.transform='scaleX('+ratio+')';
  if(mobileNavProgress)mobileNavProgress.style.transform='scaleX('+ratio+')';
  if(coverStory&&coverHero&&!prefersReducedMotion){
    const h=coverHero.offsetHeight||700;
    if(y<=h){
      const ratio=y/h;
      coverStory.style.opacity=String(Math.max(0.15,1-ratio*1.15).toFixed(3));
    }else{
      coverStory.style.opacity='1';
    }
  }
}
function requestScrollTick(){
  if(!scrollTicking){scrollTicking=true;requestAnimationFrame(onScrollFrame);}
}
window.addEventListener('scroll',requestScrollTick,{passive:true});
onScrollFrame();

/* Embedded 9-Day Journal Flipbook Controller */
(function initJournal(){
  const sec=document.getElementById('journal');
  const grid=document.getElementById('journalGrid');
  if(!sec||!grid)return;
  const chips=[...sec.querySelectorAll('[data-jday]')];
  const cards=[...sec.querySelectorAll('[data-jcard]')];
  const prevBtn=document.getElementById('jPrevBtn');
  const nextBtn=document.getElementById('jNextBtn');
  const counter=document.getElementById('jCounter');
  const modeBtn=document.getElementById('journalModeBtn');
  let cur=1;
  function setMode(single){
    sec.dataset.jmode=single?'single':'book';
    if(modeBtn){
      modeBtn.classList.toggle('is-active',single);
      modeBtn.setAttribute('aria-pressed',String(single));
      modeBtn.textContent=single?'整本八天':'单日翻页';
    }
  }
  function setDay(n,scrollToCard=false){
    cur=Math.max(1,Math.min(8,n));
    chips.forEach(c=>c.classList.toggle('is-active',Number(c.dataset.jday)===cur));
    cards.forEach(c=>c.classList.toggle('is-active',Number(c.dataset.jcard)===cur));
    if(counter)counter.textContent='D'+cur+' / 8';
    if(prevBtn)prevBtn.disabled=(cur<=1);
    if(nextBtn)nextBtn.disabled=(cur>=8);
    const activeChip=chips.find(c=>Number(c.dataset.jday)===cur);
    activeChip?.scrollIntoView({inline:'center',block:'nearest',behavior:prefersReducedMotion?'auto':'smooth'});
    if(scrollToCard){
      if(sec.dataset.jmode==='book'){
        const card=cards.find(c=>Number(c.dataset.jcard)===cur);
        card?.scrollIntoView({block:'start',behavior:prefersReducedMotion?'auto':'smooth'});
      }else if(isMobileH5()){
        const topbarH=document.getElementById('mobileTopbar')?.offsetHeight||46;
        const barH=sec.querySelector('.journal-toolbar')?.offsetHeight||52;
        const y=Math.max(0,window.scrollY+grid.getBoundingClientRect().top-topbarH-barH-10);
        window.scrollTo({top:y,behavior:prefersReducedMotion?'auto':'smooth'});
      }
    }
  }
  setMode(isMobileH5());
  setDay(1,false);
  chips.forEach(c=>c.addEventListener('click',()=>setDay(Number(c.dataset.jday),true)));
  prevBtn?.addEventListener('click',()=>setDay(cur-1,true));
  nextBtn?.addEventListener('click',()=>setDay(cur+1,true));
  modeBtn?.addEventListener('click',()=>setMode(sec.dataset.jmode!=='single'));
  let sx=0,sy=0;
  grid.addEventListener('touchstart',e=>{
    if(sec.dataset.jmode!=='single'||!e.changedTouches.length)return;
    sx=e.changedTouches[0].clientX;sy=e.changedTouches[0].clientY;
  },{passive:true});
  grid.addEventListener('touchend',e=>{
    if(sec.dataset.jmode!=='single'||!e.changedTouches.length)return;
    const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
    if(Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(dy)*1.3){
      if(dx<0&&cur<8)setDay(cur+1,true);
      else if(dx>0&&cur>1)setDay(cur-1,true);
    }
  },{passive:true});
})();
