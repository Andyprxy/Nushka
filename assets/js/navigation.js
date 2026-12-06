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
