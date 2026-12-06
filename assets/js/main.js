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
