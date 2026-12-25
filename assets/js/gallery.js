import { $, pic, esc, photos, i, dialog, newPhotos } from "./ui.js?v=adt33";
import { album } from "./album.js?v=adt33";

const destinations = [
  ["namibia", "Desert meets ocean", "Namibia", "namibia-via-botswana"],
  ["afriski", "Afriski", "Lesotho", "lesotho-afriski"],
  ["bushfire-camp", "MTN Bushfire campsite", "Eswatini", "bushfire-camping"],
  ["bushfire", "Festival evenings", "Eswatini", "bushfire-camping"],
  ["walvis", "Walvis Bay", "Namibia", "namibia-by-air"],
  ["mauritius", "Le Morne", "Mauritius", "mauritius-island-escape"],
  ["durban", "Golden Mile", "South Africa", "durban-vacation"],
  ["snowday", "A day in the snow", "Lesotho", "lesotho-snow-day"],
  ["ponta", "Ponta D’Ouro", "Mozambique", "maputo-ponta"],
  ["snowcation", "Maluti Mountains", "Lesotho", "lesotho-snowcation"],
  ["coast", "The coast", "Mozambique", "mozambique-trio"],
  ["cape", "Cape Town", "South Africa"],
  ["zebra","At the waterhole","More ideas"],
  ["falls","Victoria Falls","More ideas"],
  ["zanzibar","Zanzibar","More ideas"],
  ["suncity","Sun City","South Africa"],
  ["safari","Wildebeest crossing","More ideas"],
  ["road","Safari at sunset","More ideas"],
].map(([key,title,group,slug])=>({key,title,group,slug,alt:photos[key]}));
const all = [...album,...destinations];
const groups = ["All photos",...new Set(all.map(item=>item.group))];
function photo(item, full, fast) {
  if(item.key) return pic(item.key,fast,false,full?"95vw":"(max-width:650px) 94vw, 47vw");
  const src = "./assets/images/gallery/"+esc(item.file);
  return `<img src="${src}${full?"":"-sm"}.webp" alt="${esc(item.alt)}" loading="${fast?"eager":"lazy"}" decoding="async">`;
}
const mosaic = items => items.map((item,n)=>`<button type="button" class="frame" data-index="${n}" aria-label="Open photo · ${esc(item.title)}">
  ${photo(item,false,n<3)}<span class="zoom">${i("expand")}</span><span class="caption"><small>${esc(item.group)}</small>${esc(item.title)}</span></button>`).join("");

export const gallery = () => `<div class="wrap galleryPage"><div class="row galleryHeading"><div><small>Afrika Dzonga Travel &amp; Tours</small><h1>Travel gallery</h1></div>
  <a href="./packages/">Explore packages ${i("arrow")}</a></div>
  <div class="chips galleryGroups" role="group" aria-label="Filter photos">
  ${groups.map((g,n)=>`<button type="button" data-category="${n}" aria-pressed="${n===0}">${esc(g)}</button>`).join("")}</div>
  <div id="mosaic">${mosaic(all)}</div><p class="photoNote">Destination images include AI-generated illustrations. Accommodation, weather and activities may vary.</p></div>`;

export function startGallery() {
  const grid = $("#mosaic");
  let active = all, current = 0, startX = null;
  $(".galleryGroups").onclick = e => {
    const el = e.target.closest("[data-category]");
    if (!el) return;
    const choice = +el.dataset.category;
    active = choice === 0 ? all : all.filter(item=>item.group===groups[choice]);
    document.querySelectorAll("[data-category]").forEach(b=>b.setAttribute("aria-pressed",String(b===el)));
    grid.innerHTML=mosaic(active);
  };
  function render(index) {
    current = (index+active.length)%active.length;
    const item = active[current];
    const href = item.slug ? "./packages/"+item.slug+"/" : item.file ? "./packages/" : "./custom-travel/?place="+encodeURIComponent(item.title);
    $("#displayPhoto").innerHTML = photo(item,true,true);
    $("#photoDetails").innerHTML = `<div><small>${current+1} / ${active.length} &nbsp;·&nbsp; ${esc(item.group)}${item.key==="bushfire-camp"?" · AI-retouched photo":Object.hasOwn(newPhotos,item.key)?" · AI illustration":""}</small>
      <h2>${esc(item.title)}</h2></div><a class="primary" href="${href}">${item.slug?"View trip":item.file?"Explore trips":"Plan a trip"} ${i("arrow")}</a>`;
  }
  grid.onclick = e => {
    const button = e.target.closest("[data-index]");
    if (!button) return;
    dialog.classList.add("lightbox");
    dialog.setAttribute("aria-label","Travel photos");
    dialog.innerHTML = `<button id="close" class="circle" aria-label="Close photo">${i("close")}</button>
      <div id="displayPhoto"></div><div id="photoDetails" aria-live="polite"></div>
      ${active.length<2?"":`<button class="circle" id="prevPhoto" aria-label="Previous photo">${i("back")}</button>
      <button class="circle" id="nextPhoto" aria-label="Next photo">${i("next")}</button>`}`;
    render(+button.dataset.index);
    $("#close").onclick = ()=>dialog.close();
    if(active.length>1) {
      $("#prevPhoto").onclick = ()=>render(current-1);
      $("#nextPhoto").onclick = ()=>render(current+1);
    }
    dialog.onkeydown = ev => {
      if(ev.key==="ArrowRight") render(current+1);
      if(ev.key==="ArrowLeft") render(current-1);
    };
    dialog.ontouchstart = ev=>{startX = ev.touches.length===1 ? ev.touches[0].clientX : null};
    dialog.ontouchend = ev=>{
      if(startX===null || ev.touches.length) return;
      const dx=ev.changedTouches[0].clientX-startX;
      if(Math.abs(dx)>60) render(current+(dx<0?1:-1));
      startX=null;
    };
    dialog.onclose = ()=>{
      dialog.classList.remove("lightbox");
      dialog.replaceChildren();
      dialog.onkeydown=dialog.ontouchstart=dialog.ontouchend=dialog.onclose=null;
      button.focus({preventScroll:true});
    };
    dialog.showModal();
  };
}

