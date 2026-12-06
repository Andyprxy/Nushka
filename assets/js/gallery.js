(async () => {
  const root=document.querySelector('[data-gallery]');
  try {
    const images=await api.data('gallery'),grid=document.createElement('div'),box=document.createElement('dialog');
    grid.className='album';root.append(grid);box.className='lightbox';box.setAttribute('aria-label','Photo viewer');
    box.innerHTML='<div class="modalhead"><h2>Gallery</h2><button class="close" aria-label="Close photo">×</button></div><img alt=""><div class="lightnav"><button aria-label="Previous photo">←</button><p aria-live="polite"></p><button aria-label="Next photo">→</button></div>';
    document.body.append(box);box.querySelector('.close').onclick=()=>box.close();
    let visible=[],index=0;
    function display(i){
      index=(i+visible.length)%visible.length;
      const item=visible[index],img=box.querySelector('img');
      img.src=api.url(item.src);img.alt=item.alt;box.querySelector('p').textContent=item.alt;
    }
    box.querySelectorAll('.lightnav button').forEach((b,i)=>b.onclick=()=>display(index+(i?1:-1)));
    box.onkeydown=e=>{if(e.key==='ArrowLeft')display(index-1);if(e.key==='ArrowRight')display(index+1);};
    makeFilters(root,images.map(i=>i.category),filter=>{
      visible=images.filter(i=>filter==='All'||i.category===filter);grid.textContent='';
      visible.forEach((item,i)=>{
        const b=document.createElement('button'),img=document.createElement('img');
        img.src=api.url(item.src);img.alt=item.alt;img.loading='lazy';b.append(img);grid.append(b);
        b.onclick=()=>{display(i);box.showModal();};
      });
    });
  } catch(error){root.textContent=error.message;}
})();
