const choiceKey="adt_choice_v1", partyKey="adt_party_v1";
const scope=new URL(document.baseURI).pathname;
function get(key){
  try{return document.cookie.split("; ").find(v=>v.startsWith(key+"="))?.split("=")[1]}catch{return null}
}
function set(key,value,days){
  try{
    document.cookie=key+"="+value+"; Max-Age="+(86400*days)+"; Path="+scope+"; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");
  }catch{/* Booking remains available when cookies are blocked. */}
}
function remember(){
  const input=document.querySelector(".discover [name=count]");
  if(input?.validity.valid && input.value && get(choiceKey)==="allow") set(partyKey,input.value,30);
}
export const partySize=()=>get(choiceKey)==="allow" ? get(partyKey) : "";
export function cookies(){
  const trigger=document.querySelector("#preferences");
  const banner=document.createElement("div");
  banner.className="cookiePanel";
  banner.setAttribute("role","region");
  banner.setAttribute("aria-label","Cookie preferences");
  banner.innerHTML=`<div><strong>Your cookie choices</strong><p>We save your choice for 180 days. May we also remember your traveller count for 30 days? You can book either way. <a href="./privacy/#cookies">Privacy notice</a></p></div><div class="cookieButtons"><button class="essential">Essential only</button><button class="blue">Accept cookies</button></div>`;
  document.body.append(banner);
  const show=()=>{banner.hidden=false;trigger.setAttribute("aria-expanded","true")};
  const hide=()=>{banner.hidden=true;trigger.setAttribute("aria-expanded","false")};
  let manual=false;
  trigger.onclick=()=>{manual=true;show();banner.querySelector("button").focus()};
  banner.onclick=e=>{
    if(e.target.tagName!=="BUTTON")return;
    const accept=e.target.classList.contains("blue");
    set(choiceKey,accept?"allow":"essential",180);
    if(accept)remember();
    else set(partyKey,"",0);
    hide();
    if(manual)trigger.focus();
  };
  if(["allow","essential"].includes(get(choiceKey)))hide();
  else show();
  const form=document.querySelector(".discover");
  form?.addEventListener("change",remember);
  form?.addEventListener("submit",remember);
}
