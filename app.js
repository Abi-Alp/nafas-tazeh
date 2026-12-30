'use strict';
const KEY='nafas-tazeh-v1';
const $=id=>document.getElementById(id);
const DEF_ITEMS=['مصرف وارنیکلین صبح، بعد از غذا','مصرف وارنیکلین شب، بعد از غذا','نوشیدن آب','دور نگه‌داشتن فندک و پاکت','تایمر ۳ دقیقه‌ای هنگام وسوسه'];
const fa=n=>Number(n).toLocaleString('fa-IR');
const pad=n=>String(n).padStart(2,'0');
const faDigits=s=>String(s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const dayKey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const faDate=(k,o={year:'numeric',month:'2-digit',day:'2-digit'})=>new Date(k+'T12:00').toLocaleDateString('fa-IR-u-ca-persian',o);

function fresh(){return{settings:{start:'21:00',end:'12:00',limit:10,base:20,price:10000,quotes:[]},
  today:{date:dayKey(),count:0,done:[]},history:{},items:DEF_ITEMS.map((t,i)=>({id:'d'+i,t}))}}
let memoryOnly=false;
function load(){
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.settings&&s.today){const f=fresh();return{...f,...s,settings:{...f.settings,...s.settings}}}}catch(e){}
  return fresh();
}
let state=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){if(!memoryOnly){memoryOnly=true;toast('ذخیره‌سازی در دسترس نیست؛ داده‌ها ماندگار نمی‌شوند')}}}

const saving=c=>Math.max(0,(state.settings.base-c)*state.settings.price);
const total=()=>Object.values(state.history).reduce((a,h)=>a+h.saving,0)+saving(state.today.count);

/* قفل کردن روز قبل */
function rollover(){
  const k=dayKey(),t=state.today;
  if(t.date===k)return false;
  state.history[t.date]={count:t.count,limit:state.settings.limit,saving:saving(t.count)};
  const back=state.history[k];delete state.history[k]; /* اگر ساعت دستگاه عقب رفته باشد */
  state.today={date:k,count:back?back.count:0,done:[]};
  save();return true;
}

/* پنجرهٔ زمانی */
function at(base,hm,shift){const[h,m]=hm.split(':').map(Number);return new Date(base.getFullYear(),base.getMonth(),base.getDate()+shift,h,m)}
function windowNow(now=new Date()){
  const{start,end}=state.settings;
  if(start===end)return{ban:false,from:at(now,'00:00',0),to:at(now,'00:00',1)};
  const ev=[];
  for(let d=-2;d<=2;d++){ev.push({t:at(now,start,d),ban:true},{t:at(now,end,d),ban:false})}
  ev.sort((a,b)=>a.t-b.t);
  const i=ev.findIndex(e=>e.t>now);
  return{ban:ev[i-1].ban,from:ev[i-1].t,to:ev[i].t};
}
const hms=s=>faDigits(`${pad(Math.floor(s/3600))}:${pad(Math.floor(s%3600/60))}:${pad(s%60)}`);

const R=124;
const polar=min=>{const a=min/1440*2*Math.PI;return[(150+R*Math.sin(a)).toFixed(2),(150-R*Math.cos(a)).toFixed(2)]};
function drawArc(){
  const m=t=>{const[h,i]=t.split(':').map(Number);return h*60+i},a=m(state.settings.start),b=m(state.settings.end),len=(b-a+1440)%1440;
  $('banArc').setAttribute('d',len?`M${polar(a)}A${R} ${R} 0 ${len>720?1:0} 1 ${polar(a+len)}`:'');
}

function tickWindow(){
  const now=new Date(),w=windowNow(now);
  const left=Math.max(0,Math.ceil((w.to-now)/1000)),pct=Math.min(100,(now-w.from)/(w.to-w.from)*100);
  document.body.classList.toggle('ban',w.ban);
  drawArc();
  $('nowDot').setAttribute('transform',`rotate(${(now.getHours()*60+now.getMinutes())/4} 150 150)`);
  $('winBadge').textContent=w.ban?'تایم ممنوع':'تایم آزاد';
  $('winTimer').textContent=hms(left);
  $('winInfo').textContent=(w.ban?'تا پایان ممنوعیت، ساعت ':'تا شروع ممنوعیت، ساعت ')+faDigits(`${pad(w.to.getHours())}:${pad(w.to.getMinutes())}`);
  if(state.settings.start===state.settings.end)$('winInfo').textContent='ممنوعیتی تنظیم نشده (شروع و پایان یکسان است)';
  $('winBar').style.width=pct+'%';
  $('winPct').textContent=fa(Math.floor(pct))+'٪ از این بازه گذشته';
}

for(let i=0;i<24;i++){
  const l=document.createElementNS('http://www.w3.org/2000/svg','line');
  for(const[k,v]of Object.entries({x1:150,x2:150,y1:i%6?48:45,y2:52,transform:`rotate(${i*15} 150 150)`}))l.setAttribute(k,v);
  if(i%6)$('ticks').append(l);
}

/* جمله‌ها */
function quote(){
  const all=QUOTES.concat(state.settings.quotes.map(q=>[q,'جملهٔ دلخواه من']));
  const[y,m,d]=dayKey().split('-').map(Number);
  return all[Math.floor(Date.UTC(y,m-1,d)/864e5)%all.length];
}

function el(tag,text,props){const e=document.createElement(tag);if(text!=null)e.textContent=text;Object.assign(e,props||{});return e}

function render(){
  const s=state.settings,c=state.today.count,[q,src]=quote();
  for(const[a,b]of[['splashQuote','splashSrc'],['todayQuote','todaySrc']]){$(a).textContent=q;$(b).textContent=src;$(a).style.whiteSpace='pre-line'}
  $('dateLabel').textContent=faDate(state.today.date,{weekday:'long',day:'numeric',month:'long'});
  $('count').textContent=fa(c);$('limit').textContent=fa(s.limit);
  $('limitBar').style.width=(s.limit?Math.min(100,c/s.limit*100):(c?100:0))+'%';
  $('limitBar').style.background=c>=s.limit?'var(--bad)':'';
  $('limitMsg').textContent=c>s.limit?`${fa(c-s.limit)} نخ بیشتر از سقف. فردا فرصت تازه‌ای است.`:c===s.limit?'به سقف امروز رسیدی.':`${fa(s.limit-c)} نخ تا سقف مانده`;
  const many=Math.max(s.limit,c)>30;
  $('slots').hidden=many;$('limitWrap').hidden=!many;
  $('slots').replaceChildren(...Array.from({length:many?0:Math.max(s.limit,c)},(_,i)=>el('i',null,{className:(i<c?'used':'')+(i>=s.limit?' over':'')})));
  $('saveToday').textContent=fa(saving(c));
  $('saveTotal').textContent=$('repTotal').textContent=fa(total());
  $('repDays').textContent=fa(Object.keys(state.history).length+1);

  $('checkList').replaceChildren(...state.items.map(it=>{
    const done=state.today.done.includes(it.id),li=el('li',null,{className:done?'done':''}),lab=el('label');
    const box=el('input',null,{type:'checkbox',checked:done,onchange:()=>{
      state.today.done=box.checked?[...state.today.done,it.id]:state.today.done.filter(x=>x!==it.id);save();render()}});
    const del=el('button','✕',{className:'ghost danger',ariaLabel:'حذف',onclick:()=>openModal('حذف مورد',[it.t],[
      ['حذف شود','danger',()=>{state.items=state.items.filter(x=>x.id!==it.id);state.today.done=state.today.done.filter(x=>x!==it.id);save();render();closeModal()}],
      ['انصراف','',closeModal]])});
    lab.append(box,el('span',it.t));li.append(lab,del);return li}));
  $('checkSum').textContent=`(${fa(state.items.filter(i=>state.today.done.includes(i.id)).length)} از ${fa(state.items.length)})`;

  const rows=Object.keys(state.history).sort().reverse().map(k=>{
    const h=state.history[k],tr=el('tr');
    tr.append(el('td',faDate(k)),el('td',fa(h.count)),el('td',fa(h.limit)),el('td',fa(h.saving)));return tr});
  if(!rows.length){const tr=el('tr');tr.append(el('td','هنوز روز قفل‌شده‌ای نیست.',{colSpan:4}));rows.push(tr)}
  $('histBody').replaceChildren(...rows);
}
function fillSettings(){
  const s=state.settings;
  $('sStart').value=s.start;$('sEnd').value=s.end;$('sLimit').value=s.limit;$('sBase').value=s.base;$('sPrice').value=s.price;$('sQuotes').value=s.quotes.join('\n');
}

let toastT;
function toast(m){$('toast').textContent=m;$('toast').classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('show'),2500)}

function openModal(title,lines,actions){
  $('toast').classList.remove('show');
  $('mTitle').textContent=title;
  const list=el(lines.length>1?'ol':'div');
  list.append(...lines.map(l=>el(lines.length>1?'li':'p',l,{style:'display:'+(lines.length>1?'list-item':'block')})));
  $('mBody').replaceChildren(list);
  $('mActions').replaceChildren(...actions.map(([t,cls,fn])=>el('button',t,{className:'wide '+cls,onclick:fn})));
  $('modal').hidden=false;
}
const closeModal=()=>{$('modal').hidden=true};

function record(){rollover();state.today.count++;save();render();toast('ثبت شد')}
function goTimer(){closeModal();showTab('crave');startTimer(3)}

function onAdd(){
  rollover();render();
  const ban=windowNow().ban,over=state.today.count>=state.settings.limit;
  if(!ban&&!over)return record();
  openModal(ban?'الان تایم ممنوع است؛ صبر کن!':'به سقف امروز رسیدی',
    ban?['یک لیوان آب را جرعه‌جرعه بنوش.','پنج نفس عمیق بکش؛ بازدم طولانی‌تر از دم.','فندک و پاکت را از جلوی چشم دور کن.','سه دقیقه صبر کن؛ موج وسوسه معمولاً فروکش می‌کند.']
       :['از جایت بلند شو و چند دقیقه قدم بزن.','دست و دهان را مشغول کن: آب، میوه یا آدامس بدون قند.','به دلیلی که برای ترک داری فکر کن.','به یک دوست پیام بده یا تایمر را بزن.'],
    [['رفتن به تایمر ۳ دقیقه‌ای','primary',goTimer],
     [ban?'مجبور شدم و کشیدم؛ ثبت کن':'مجبور شدم، ثبت کن','danger',()=>{closeModal();record()}],
     ['منصرف شدم، نمی‌کشم 💪','',()=>{closeModal();toast('آفرین! این یک برد بود')}]]);
}

/* تایمر وسوسه و تنفس جعبه‌ای (بر پایهٔ ساعت، تا در پس‌زمینه هم دقیق بماند) */
let timer=null,timerStart=0,timerLen=180;
const mmss=s=>faDigits(`${pad(Math.floor(s/60))}:${pad(s%60)}`);
function startTimer(min){
  clearInterval(timer);timerLen=min*60;timerStart=Date.now();timer=setInterval(tickTimer,200);tickTimer();
}
function stopTimer(msg){
  clearInterval(timer);timer=null;$('craveTime').textContent=mmss(timerLen);$('boxText').textContent=msg||'آماده';$('boxOrb').style.transform='scale(.55)';$('boxDot').style.opacity=0;
}
function tickTimer(){
  const e=Math.floor((Date.now()-timerStart)/1000),left=timerLen-e;
  if(left<=0){stopTimer('آفرین!');toast('موج وسوسه را رد کردی');navigator.vibrate&&navigator.vibrate(200);return}
  const phase=Math.floor(e/4)%4;
  $('craveTime').textContent=mmss(left);
  $('boxText').textContent=['دم','حبس','بازدم','مکث'][phase]+' '+fa(4-e%4);
  $('boxOrb').style.transform=phase<2?'scale(1)':'scale(.55)';
  const f=((Date.now()-timerStart)/4000)%1,[x,y]=[[0,1-f],[f,0],[1,f],[1-f,1]][Math.floor((Date.now()-timerStart)/4000)%4];
  $('boxDot').style.cssText=`left:${x*100}%;top:${y*100}%;opacity:1`;
}

const ALTS=['خسته‌ای؟ ۲ دقیقه بایست، شانه‌ها و گردن را آرام بکش.','تمرکزت رفت؟ یک لیوان آب خنک بنوش و پنجره را باز کن.','یک خلاصهٔ سه‌خطی از آنچه همین حالا خواندی بنویس.','چشم‌ها را ۲۰ ثانیه به نقطه‌ای دور بدوز و پلک بزن.','خیار یا هویج خردشده کنار دستت بگذار.','۲۵ دقیقه درس، ۵ دقیقه قدم زدن؛ بدون رفتن سراغ پاکت.','صورتت را با آب بشوی و مسواک بزن.','اگر خوابت می‌آید، ۱۵ دقیقه چرت کوتاه بزن.'];
let alt=Math.floor(Math.random()*ALTS.length);
const showAlt=()=>{$('altText').textContent=ALTS[alt++%ALTS.length]};

function showTab(t){
  document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('active',s.id==='tab-'+t));
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));
  if(t==='settings')fillSettings();
  scrollTo(0,0);
}

const num=v=>{const s=v.trim().replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬،\s]/g,'');return /^\d{1,9}$/.test(s)?Number(s):null};

document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
document.querySelectorAll('[data-min]').forEach(b=>b.onclick=()=>startTimer(+b.dataset.min));
$('stopTimer').onclick=()=>stopTimer();
$('add').onclick=onAdd;
$('minus').onclick=()=>{rollover();if(state.today.count>0){state.today.count--;save();toast('یک نخ کم شد')}render()};
$('craveBtn').onclick=goTimer;
$('altNext').onclick=showAlt;
$('addForm').onsubmit=e=>{e.preventDefault();const t=$('newItem').value.trim();if(!t)return;state.items.push({id:'u'+Date.now(),t});$('newItem').value='';save();render()};
$('setForm').onsubmit=e=>{
  e.preventDefault();rollover();
  const limit=num($('sLimit').value),base=num($('sBase').value),price=num($('sPrice').value);
  if(limit===null||base===null||price===null)return toast('عددها را درست وارد کنید');
  state.settings={start:$('sStart').value,end:$('sEnd').value,limit,base,price,quotes:$('sQuotes').value.split('\n').map(x=>x.trim()).filter(Boolean)};
  save();render();tickWindow();toast('تنظیمات ذخیره شد');
};
$('wipe').onclick=()=>openModal('پاک کردن داده‌ها',['همهٔ تاریخچه، پس‌انداز، چک‌لیست و تنظیمات برای همیشه پاک می‌شود. مطمئن هستید؟'],[
  ['بله، پاک شود','danger',()=>{state=fresh();save();fillSettings();render();tickWindow();closeModal();toast('پاک شد')}],
  ['انصراف','',closeModal]]);
$('modal').onclick=e=>{if(e.target===$('modal'))closeModal()};

function tick(){if(rollover())render();tickWindow()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();if(timer)tickTimer()}});
window.addEventListener('storage',e=>{if(e.key===KEY){state=load();render()}});

rollover();save();render();fillSettings();showAlt();tickWindow();setInterval(tick,1000);

/* صفحهٔ آغازین */
const t0=Date.now();
const splashT=setInterval(()=>{
  const e=Date.now()-t0;
  $('splashBar').style.width=Math.min(100,e/100)+'%';
  $('splashCount').textContent=fa(Math.max(0,Math.ceil((10000-e)/1000)));
  if(e>=10000)endSplash();
},100);
function endSplash(){clearInterval(splashT);$('splash').hidden=true}
$('skip').onclick=endSplash;

if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
