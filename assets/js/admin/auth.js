const adminLive=NUSHKA.environment==='live';
const work=document.getElementById('workspace');
const section=document.body.dataset.page.split('/')[1] || '';
let session;
function node(tag,text,style){
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(style)el.className=style;
  return el;
}
function action(text,handler){
  const b=node('button',text,'btn');b.type='button';b.onclick=handler;return b;
}
function demoKey(name){return NUSHKA.base+'demo/'+name;}
async function openWorkspace(){
  work.textContent='';
  if(!adminLive){
    work.append(node('p','Pitch demo · Fictional records only. Changes last for this browser tab.','notice'));
    await showWorkspace();return;
  }
  if(!NUSHKA.features.admin){work.append(node('p','The live staff workspace has not been enabled.'));return;}
  try{
    session=await api.request('session');
    if(!session.authenticated)throw Error();
    await showWorkspace();
  }catch{
    const form=node('form');form.className='staff-form';form.innerHTML='<label>Staff email<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="btn">Sign in</button><p role="status"></p>';
    form.onsubmit=async e=>{
      e.preventDefault();const b=form.querySelector('button');b.disabled=true;
      try{await api.request('login',{method:'POST',body:Object.fromEntries(new FormData(form))});form.reset();await openWorkspace();}
      catch(error){form.querySelector('p').textContent=error.message;}finally{b.disabled=false;}
    };
    work.textContent='';work.append(node('p','Sign in with your staff account.'),form);
  }
}
document.addEventListener('DOMContentLoaded',openWorkspace);
