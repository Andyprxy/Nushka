(async () => {
  const root=document.querySelector('[data-menu]');
  try {
    const items=await api.data('menu'), list=document.createElement('div');
    list.className='tiles'; root.append(list);
    makeFilters(root,items.map(i=>i[0]),filter=>{
      list.textContent='';
      items.filter(i=>filter==='All'||i[0]===filter).forEach(([category,title,description])=>{
        const el=document.createElement('article');
        for(const [tag,text] of [['small',category],['h3',title],['p',description]]) {
          const child=document.createElement(tag);child.textContent=text;el.append(child);
        }
        list.append(el);
      });
    });
  } catch(error) {root.textContent=error.message;}
})();
