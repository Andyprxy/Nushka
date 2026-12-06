const siteLink = (path, title) => {
  const current = document.body.dataset.page === path.replace(/\/$/,'');
  return '<a href="'+api.url(path)+'"'+(current?' aria-current="page"':'')+'>'+title+'</a>';
};
const brand = '<a class="brand" href="'+api.url('./')+'"><img src="'+api.url('assets/images/brand/nushkas-crest.webp')+'" alt=""><span><strong>Nushka’s</strong><b>Rustic Table</b></span></a>';
const staff = document.body.dataset.page.startsWith('admin');
const publicNav = [['experiences/','Experiences'],['menu/','Menu'],['events/','Events'],['gallery/','Gallery'],['about/','Our story']];
const adminNav = ['Overview','Invoices','Quotations','Documents','Settings'].map(n=>['admin/'+n.toLowerCase()+'/',n]);
document.querySelector('header').innerHTML = brand+'<button class="toggle" aria-expanded="false" aria-controls="nav">Menu ☰</button><nav id="nav" aria-label="Main navigation">'+(staff?adminNav:publicNav).map(([p,n])=>siteLink(p,n)).join('')+(staff?siteLink('./','View bistro'):'<a class="btn" href="'+api.url('contact/')+'">Plan a visit ↗</a>')+'</nav>';
document.querySelector('.toggle').onclick = e => e.currentTarget.setAttribute('aria-expanded',document.querySelector('#nav').classList.toggle('open'));
document.querySelector('footer').innerHTML='<div class="foot"><div>'+brand+'<p>31 High Street · Founders Hill · Modderfontein</p></div><nav aria-label="Footer navigation">'+[...publicNav,['pods/','Private pods'],['special-occasions/','Special occasions'],['pamper-pod/','Pamper pod'],['contact/','Visit us'],['admin/','Staff workspace']].map(([p,n])=>siteLink(p,n)).join('')+'</nav></div>';
const header=document.querySelector('header');
const iconPaths={
  account:'<circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
  overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  invoices:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5"/>',
  quotations:'<path d="M4 5h16v13H9l-5 3zM8 10h8M8 14h5"/>',
  documents:'<path d="M3 6h7l2 3h9v11H3z"/>',
  settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>'
};
function icon(name){return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPaths[name]+'</svg>';}
if(!staff){
  header.insertAdjacentHTML('beforeend','<a class="staff-icon" href="'+api.url('admin/')+'" aria-label="Open admin workspace" title="Admin workspace">'+icon('account')+'</a>');
}else{
  document.body.classList.add('staff-shell');
  const nav=header.querySelector('nav');
  nav.innerHTML=adminNav.map(([path,name])=>siteLink(path,icon(name.toLowerCase())+'<span>'+(name==='Documents'?'Saved documents':name)+'</span>')).join('');
  header.insertAdjacentHTML('beforeend','<a class="back-bistro" href="'+api.url('./')+'">↗ &nbsp; View public website</a>');
  const h=document.querySelector('main h1');
  const top=document.createElement('div');top.className='workbar';
  top.innerHTML='<span>Workspace &nbsp; / &nbsp; <b>'+h.textContent+'</b></span><small>'+ (NUSHKA.environment==='live'?'Staff workspace':'● &nbsp; Pitch workspace')+'</small>';
  document.querySelector('main').prepend(top);
}
