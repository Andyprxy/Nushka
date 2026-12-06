const slider = document.querySelector('[data-slider]');
if (slider) {
  const slides = [['hero/garden-pods-at-dusk','Garden pods at dusk'],['venue/tree-lined-walkway','The tree-lined garden path'],['food/bistro-table','Lunch at the bistro']];
  let index = 0;
  slider.querySelectorAll('[data-slide]').forEach(button => button.onclick = () => {
    index = (index + Number(button.dataset.slide) + slides.length) % slides.length;
    const [path, caption] = slides[index];
    slider.querySelector('img').src = api.url('assets/images/'+path+'.webp');
    slider.querySelector('img').alt = caption;
    slider.querySelector('[data-caption]').textContent = caption;
    slider.querySelector('[data-count]').textContent = '0'+(index+1)+' / 03';
  });
}
function makeFilters(root, categories, show) {
  const bar = document.createElement('div');
  bar.className = 'filters';
  ['All', ...new Set(categories)].forEach(label => {
    const button = document.createElement('button');
    button.textContent = label;
    button.setAttribute('aria-pressed',label === 'All');
    button.onclick = () => {
      bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === button));
      show(label);
    };
    bar.append(button);
  });
  root.prepend(bar);
  show('All');
}
const heroButtons=[...document.querySelectorAll('[data-photo]')];
const labels=['Garden at dusk','Garden by day','The bistro table'];
heroButtons.forEach((button,index)=>button.onclick=()=>{
  const photo=document.querySelector('.hero-photo img');
  photo.src=button.querySelector('img').src;photo.alt=button.querySelector('img').alt;
  document.querySelector('.photo-label').textContent=labels[index];
  heroButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
});
const motion=document.querySelector('[data-motion]');
if(motion){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function setPaused(paused){
    document.querySelector('.reel-track').style.animationPlayState=paused?'paused':'running';
    motion.textContent=paused?'Play':'Pause';motion.setAttribute('aria-label',motion.textContent+' gallery animation');
  }
  setPaused(reduced.matches);
  reduced.addListener(e=>setPaused(e.matches));
  motion.onclick=()=>setPaused(motion.textContent==='Pause');
}
