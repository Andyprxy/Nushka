import {esc, pic, today} from './ui.js?v=release27';
import {packages} from './config.js?v=release27';
import {active} from './store.js?v=release27';

const day=86400000;
const fmt=(ms,opts)=>new Date(ms).toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
const colors=['#2164df','#00a78f','#f38c28','#795ac9','#1689ab'];
const headcount=rows=>rows.reduce((n,b)=>n+b.count,0);
const people=n=>n===1?'1 traveller':n.toLocaleString('en-GB')+' travellers';
const reservations=n=>n.toLocaleString('en-GB')+(n===1?' booking':' bookings');
const isoDay=b=>{
  const ms=Date.parse(b.created);
  return ms>=Date.UTC(1900,0,1)?Math.floor((ms+7200000)/day):NaN;
};
const monthIndex=d=>new Date(d*day).getUTCFullYear()*12+new Date(d*day).getUTCMonth();

function distribution(rows,total,byBooking) {
  const routes=new Map();
  for(const p of packages){
    const name=p.name.replace(/^New Year in /,'');
    const group=routes.get(name) || {p:{...p,name},n:0,count:0,size:0};
    const matches=rows.filter(b=>b.p.id===p.id);
    group.count+=matches.length;
    group.size+=headcount(matches);
    group.n=byBooking?group.count:group.size;
    routes.set(name,group);
  }
  const ranked=[...routes.values()]
    .filter(item=>item.n).sort((a,b)=>b.n-a.n);
  return ranked.map(({p,n,size,count},j)=>{
    const share=n*100/total;
    return `<div class="rankTrip">
      <div class="tripHalo" style="--ink:${colors[j%colors.length]};--share:${share}%">${pic(p.image,false,true)}</div>
      <div><strong>${esc(p.name)}</strong><span>${byBooking?reservations(count)+' · '+people(size):people(size)+' · '+reservations(count)}</span></div>
      <b>${share<0.1?'&lt;0.1':+share.toFixed(1)}%</b>
    </div>`;
  }).join('') || '<p>No destinations for this selection.</p>';
}

function paintChart(box,points,byBooking) {
  const width=Math.max(210,box.clientWidth), height=214;
  const left=40,right=width-32,bottom=height-30;
  const peak=Math.max(...points.map(p=>p.n));
  const unit=10**Math.floor(Math.log10(Math.max(1,peak/4)));
  const tick=unit*[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>Number.isInteger(unit*v)&&unit*v>=peak/4);
  const step=(right-left)/(points.length-1);
  const y=n=>bottom-n*38/tick;
  const x=j=>left+j*step;
  const stride=Math.ceil((points.length-1)/Math.max(1,Math.floor((right-left)/82)));
  // Monotone cubic interpolation preserves each observed peak and trough.
  const delta=points.slice(1).map((p,j)=>y(p.n)-y(points[j].n));
  const slopes=points.map((p,j)=>{
    const a=delta[j-1]??delta[0], b=delta[j]??delta.at(-1);
    return a*b>0?2*a*b/(a+b):0;
  });
  let path='M'+left+' '+y(points[0].n);
  points.slice(1).forEach((p,j)=>{
    path+=' C'+(x(j)+step/3)+' '+(y(points[j].n)+slopes[j]/3)+' '+(x(j+1)-step/3)+' '+(y(p.n)-slopes[j+1]/3)+' '+x(j+1)+' '+y(p.n);
  });
  box.innerHTML=`<svg aria-hidden="true" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="blueFade" x2="0" y2="1"><stop stop-color="#397efa" stop-opacity=".35"/><stop offset="1" stop-color="#519dff" stop-opacity=".045"/></linearGradient></defs>
    ${[0,1,2,3,4].map(i=>`<path d="M${left} ${y(i*tick)}H${right}" stroke="#e5ebf4"/><text x="30" y="${y(i*tick)+4}" text-anchor="end">${new Intl.NumberFormat('en',{notation:'compact'}).format(i*tick)}</text>`).join('')}
    <path d="${path}V${bottom}H${left}Z" fill="url(#blueFade)"/>
    <path d="${path}" fill="none" stroke="#2568ef" stroke-width="2.6" stroke-linecap="round"/>
    ${points.map((p,j)=>j===points.length-1 || (j%stride===0 && points.length-1-j>=stride*.7)?`<text x="${x(j)}" y="207" text-anchor="middle">${p.label}</text>`:'').join('')}
    ${step>26?points.map((p,j)=>`<circle cx="${x(j)}" cy="${y(p.n)}" r="3.2" stroke="#2568ef" fill="white" stroke-width="2"/>`).join(''):''}
    <g class="guide"><path stroke="#397efa" stroke-dasharray="3 3"/><circle r="5" fill="white" stroke="#2164df" stroke-width="2.5"/></g>
    </svg><output></output>`;
  const show=j=>{
    const p=points[j],cx=x(j),cy=y(p.n),tip=box.querySelector('output');
    box.querySelector('.guide path').setAttribute('d',`M${cx} ${cy}V${bottom}`);
    box.querySelector('.guide circle').setAttribute('cx',cx);
    box.querySelector('.guide circle').setAttribute('cy',cy);
    const first=byBooking?reservations(p.count):people(p.size);
    const second=byBooking?people(p.size):reservations(p.count);
    tip.innerHTML=`${p.name}<strong>${first}</strong><span>${second}</span>`;
    tip.style.left=Math.max(73,Math.min(width-73,cx))+'px';
    tip.style.top=(Math.min(cy,y(peak)+12)-81)+'px';
    box.setAttribute('aria-valuenow',j);
    box.setAttribute('aria-valuetext',p.name+', '+first+', '+second);
  };
  box.setAttribute('aria-valuemax',points.length-1);
  box.onpointermove=box.onpointerdown=e=>show(Math.min(points.length-1,Math.max(0,Math.round((e.clientX-box.getBoundingClientRect().left-left)/step))));
  box.onkeydown=e=>{
    const j=+box.getAttribute('aria-valuenow');
    const to={ArrowRight:j+1,ArrowLeft:j-1,Home:0,End:points.length-1}[e.key];
    if(to!=null){e.preventDefault();show(Math.min(points.length-1,Math.max(0,to)))}
  };
  show(points.length-1);
}

let observer;
const view={byBooking:false,status:0,period:'0'};
export function renderTravellers(all) {
  observer?.disconnect();
  const root=document.querySelector('#travellers');
  if(!root)return;
  const end=Date.parse(today())/day;
  root.innerHTML=`<div class="insightHead">
    <div class="metricChoice" role="group" aria-label="Chart measure">
      <button type="button">Travellers</button><button type="button">Bookings</button>
    </div>
    <div class="scope">
      <select aria-label="Booking status"><option>Confirmed</option><option>All bookings</option><option>Pending</option></select>
      <select aria-label="Booking period"><option value="0">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="12">Last 12 months</option></select>
    </div>
  </div>
  <div class="card timeline"><div class="activityTop"><h3></h3><span></span></div>
    <p class="chartInfo" aria-live="polite"></p><div class="plotHost"></div></div>
    <div class="card rankings"><h3>Top destinations</h3><p></p><div class="rankList"></div></div>`;
  const [status,period]=root.querySelectorAll('select');
  status.selectedIndex=view.status;
  period.value=view.period;
  const switches=root.querySelectorAll('.metricChoice button');
  const update=()=>{
    observer?.disconnect();
    const byBooking=view.byBooking;
    view.status=status.selectedIndex;
    view.period=period.value;
    switches.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(!!j===byBooking)));
    const subject=byBooking?'Bookings':'Travellers';
    const scope=["Confirmed","All statuses","Pending"][view.status];
    root.querySelector('.timeline h3').textContent=subject+' over time';
    const span=+period.value;
    const filtered=all.filter(b=>status.selectedIndex===1 || active(b)===(status.selectedIndex===0));
    const dated=filtered.filter(b=>Number.isFinite(isoDay(b))&&isoDay(b)<=end);
    const first=all.filter(b=>Number.isFinite(isoDay(b))).reduce((a,b)=>Math.min(a,isoDay(b)),end);
    const monthly=span===12 || (!span && end-first>=70);
    const weekly=!span && !monthly && end-first>=21;
    const last=monthly?monthIndex(end):end;
    const length=span || (monthly?last-monthIndex(first)+1:Math.max(7,Math.ceil((end-first+1)/(weekly?7:1))));
    const points=Array.from({length},(_,j)=>{
      const key=last-(length-1-j)*(weekly?7:1);
      const ms=monthly?Date.UTC(Math.floor(key/12),key%12,1):key*day;
      const label=fmt(ms,monthly?{month:'short',year:'numeric'}:{day:'numeric',month:'short'});
      const name=weekly?fmt(ms-6*day,{day:'numeric',month:'short'})+' – '+label:fmt(ms,monthly?{month:'short',year:'numeric'}:{day:'numeric',month:'short',year:'numeric'});
      return {label,name,n:0,count:0,size:0};
    });
    const rows=dated.filter(b=>{
      const d=isoDay(b);
      const index=length-1-(monthly?last-monthIndex(d):Math.floor((end-d)/(weekly?7:1)));
      if(index<0)return false;
      points[index].count++;
      points[index].size+=b.count;
      points[index].n+=byBooking?1:b.count;
      return true;
    });
    const size=headcount(rows),total=byBooking?rows.length:size;
    const primary=byBooking?reservations(rows.length):people(size);
    const secondary=byBooking?people(size):reservations(rows.length);
    const missing=filtered.length-dated.length;
    root.querySelector('.activityTop span').textContent=(monthly?'Monthly':weekly?'Weekly':'Daily')+' by booking date';
    root.querySelector('.chartInfo').innerHTML=`<strong>${scope} · ${primary}</strong> &nbsp; / &nbsp; ${secondary} &nbsp; · &nbsp; ${period.selectedOptions[0].textContent}`+
      (missing?' · '+missing+' missing or future booking dates excluded':'');
    root.querySelector('.rankings p').textContent=scope+' · Share of '+primary+' by route';
    root.querySelector('.rankList').innerHTML=distribution(rows,total,byBooking);
    const host=root.querySelector('.plotHost');
    host.innerHTML=total?`<div class="travelPlot" role="slider" tabindex="0" aria-label="${subject} by booking date" aria-valuemin="0"></div>`:'<p>No bookings for this selection.</p>';
    if(total){
      const box=host.firstChild;
      observer=new ResizeObserver(()=>paintChart(box,points,byBooking));
      observer.observe(box);
    }
  };
  switches.forEach((btn,j)=>btn.onclick=()=>{view.byBooking=!!j;update()});
  root.onchange=update;
  update();
}
