import {esc, pic, today} from './ui.js?v=release27';
import {packages} from './config.js?v=release27';
import {active} from './store.js?v=release27';

const day=86400000;
const fmt=(ms,opts)=>new Date(ms).toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
const colors=['#2164df','#00a78f','#f38c28','#795ac9','#1689ab'];
const headcount=rows=>rows.reduce((n,b)=>n+b.count,0);
const people=n=>n===1?'1 traveller':n.toLocaleString('en-GB')+' travellers';
const isoDay=b=>{
  const ms=Date.parse(b.created);
  return ms>=Date.UTC(1900,0,1)?Math.floor((ms+7200000)/day):NaN;
};
const monthIndex=d=>new Date(d*day).getUTCFullYear()*12+new Date(d*day).getUTCMonth();

function distribution(rows,total) {
  const routes=new Map();
  for(const p of packages){
    const name=p.name.replace(/^New Year in /,'');
    const group=routes.get(name) || {p:{...p,name},n:0};
    group.n+=headcount(rows.filter(b=>b.p.id===p.id));
    routes.set(name,group);
  }
  const ranked=[...routes.values()]
    .filter(item=>item.n).sort((a,b)=>b.n-a.n);
  return ranked.map(({p,n},j)=>{
    const share=n*100/total;
    return `<div class="rankTrip">
      <div class="tripHalo" style="--ink:${colors[j%colors.length]};--share:${share}%">${pic(p.image,false,true)}</div>
      <div><strong>${esc(p.name)}</strong><span>${people(n)}</span></div>
      <b>${share<0.1?'&lt;0.1':+share.toFixed(1)}%</b>
    </div>`;
  }).join('') || '<p>No destinations for this selection.</p>';
}

function paintChart(box,points) {
  const width=Math.max(260,box.clientWidth), height=214;
  const left=40,right=width-21,bottom=height-30;
  const peak=Math.max(...points.map(p=>p.n));
  const unit=10**Math.floor(Math.log10(Math.max(1,peak/4)));
  const tick=unit*[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>Number.isInteger(unit*v)&&unit*v>=peak/4);
  const step=(right-left)/(points.length-1);
  const y=n=>bottom-n*38/tick;
  const x=j=>left+j*step;
  const stride=Math.ceil((points.length-1)/Math.max(1,Math.floor((right-left)/69)));
  let path='M'+left+' '+y(points[0].n);
  points.slice(1).forEach((p,j)=>{
    const mid=x(j)+step/2;
    path+=' C'+mid+' '+y(points[j].n)+' '+mid+' '+y(p.n)+' '+x(j+1)+' '+y(p.n);
  });
  box.innerHTML=`<svg aria-hidden="true" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="blueFade" x2="0" y2="1"><stop stop-color="#397efa" stop-opacity=".35"/><stop offset="1" stop-color="#519dff" stop-opacity=".045"/></linearGradient></defs>
    ${[0,1,2,3,4].map(i=>`<path d="M${left} ${y(i*tick)}H${right}" stroke="#e5ebf4"/><text x="30" y="${y(i*tick)+4}" text-anchor="end">${new Intl.NumberFormat('en',{notation:'compact'}).format(i*tick)}</text>`).join('')}
    <path d="${path}V${bottom}H${left}Z" fill="url(#blueFade)"/>
    <path d="${path}" fill="none" stroke="#2568ef" stroke-width="2.6" stroke-linecap="round"/>
    ${points.map((p,j)=>j===points.length-1 || (j%stride===0 && points.length-1-j>=stride*.7)?`<text x="${x(j)}" y="207" text-anchor="middle">${p.label}</text>`:'').join('')}
    <g class="guide"><path stroke="#397efa" stroke-dasharray="3 3"/><circle r="5" fill="white" stroke="#2164df" stroke-width="2.5"/></g>
    </svg><output></output>`;
  const show=j=>{
    const p=points[j],cx=x(j),cy=y(p.n),tip=box.querySelector('output');
    box.querySelector('.guide path').setAttribute('d',`M${cx} ${cy}V${bottom}`);
    box.querySelector('circle').setAttribute('cx',cx);
    box.querySelector('circle').setAttribute('cy',cy);
    tip.innerHTML=`${p.name}<strong>${people(p.n)}</strong>`;
    tip.style.left=Math.max(66,Math.min(width-66,cx))+'px';
    tip.style.top=(cy-62)+'px';
    box.setAttribute('aria-valuenow',j);
    box.setAttribute('aria-valuetext',p.name+', '+people(p.n));
  };
  box.setAttribute('aria-valuemax',points.length-1);
  box.onpointermove=box.onpointerdown=e=>show(Math.min(points.length-1,Math.max(0,Math.round((e.clientX-box.getBoundingClientRect().left-left)/step))));
  box.onkeydown=e=>{
    const j=+box.getAttribute('aria-valuenow');
    const to={ArrowRight:j+1,ArrowLeft:j-1,Home:0,End:points.length-1}[e.key];
    if(to!=null){e.preventDefault();show(Math.min(points.length-1,Math.max(0,to)))}
  };
  show(points.findIndex(p=>p.n===peak));
}

let observer;
export function renderTravellers(all) {
  observer?.disconnect();
  const root=document.querySelector('#travellers');
  if(!root)return;
  const end=Date.parse(today())/day;
  root.innerHTML=`<div class="card timeline"><div class="insightHead"><h3>Travellers over time</h3>
    <div><select aria-label="Traveller status"><option>Confirmed</option><option>All bookings</option><option>Pending</option></select>
    <select aria-label="Booking period"><option value="0">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="12">Last 12 months</option></select></div></div>
    <p class="chartInfo"></p><div class="plotHost"></div></div>
    <div class="card rankings"><h3>Top destinations</h3><p></p><div class="rankList"></div></div>`;
  const [status,period]=root.querySelectorAll('select');
  const update=()=>{
    observer?.disconnect();
    const span=+period.value;
    const filtered=all.filter(b=>status.selectedIndex===1 || active(b)===(status.selectedIndex===0));
    const dated=filtered.filter(b=>Number.isFinite(isoDay(b))&&isoDay(b)<=end);
    const first=dated.reduce((a,b)=>Math.min(a,isoDay(b)),end);
    const monthly=span===12 || (!span && end-first>=70);
    const weekly=!span && !monthly && end-first>=21;
    const last=monthly?monthIndex(end):end;
    const length=span || (monthly?last-monthIndex(first)+1:Math.max(7,Math.ceil((end-first+1)/(weekly?7:1))));
    const points=Array.from({length},(_,j)=>{
      const key=last-(length-1-j)*(weekly?7:1);
      const ms=monthly?Date.UTC(Math.floor(key/12),key%12,1):key*day;
      const label=fmt(ms,monthly?{month:'short',year:'2-digit'}:{day:'numeric',month:'short'});
      const name=weekly?fmt(ms-6*day,{day:'numeric',month:'short'})+' – '+label:fmt(ms,monthly?{month:'short',year:'numeric'}:{day:'numeric',month:'short',year:'numeric'});
      return {label,name,n:0};
    });
    const rows=dated.filter(b=>{
      const d=isoDay(b);
      const index=length-1-(monthly?last-monthIndex(d):Math.floor((end-d)/(weekly?7:1)));
      if(index<0)return false;
      points[index].n+=b.count;
      return true;
    });
    const total=headcount(rows);
    root.querySelector('.chartInfo').textContent=people(total)+' · '+(monthly?'Monthly':weekly?'Weekly':'Daily')+' by booking date'+(filtered.length>dated.length?' · '+(filtered.length-dated.length)+' missing or future booking dates excluded':'');
    root.querySelector('.rankings p').textContent='Share of '+people(total)+' by route';
    root.querySelector('.rankList').innerHTML=distribution(rows,total);
    const host=root.querySelector('.plotHost');
    host.innerHTML=total?'<div class="travelPlot" role="slider" tabindex="0" aria-label="Travellers by booking date" aria-valuemin="0"></div>':'<p>No travellers for this selection.</p>';
    if(total){
      const box=host.firstChild;
      observer=new ResizeObserver(()=>paintChart(box,points));
      observer.observe(box);
    }
  };
  root.onchange=update;
  update();
}
