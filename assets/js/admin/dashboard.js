const currency=new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'});
const samples=[
  {id:'DEMO-INV-001',kind:'invoice',client:'Fictional Garden Club',description:'Private lunch for eight',quantity:8,unitPrice:210,date:'2026-12-01'},
  {id:'DEMO-QUO-001',kind:'quotation',client:'Fictional Willow Studio',description:'Celebration lunch',quantity:12,unitPrice:240,date:'2026-12-04'}
];
function demoRecords(){return JSON.parse(sessionStorage.getItem(demoKey('records')) || JSON.stringify(samples));}
function amount(r){return Math.round(Number(r.quantity)*Number(r.unitPrice)*100)/100;}
async function showWorkspace(){
  try{
    if(section==='settings'){
      work.append(node('h2','Workspace settings'),node('p',adminLive?'Live staff session':'Environment · Pitch demonstration'),node('p','Currency · South African rand (ZAR)'));
      if(adminLive)work.append(action('Sign out',async()=>{try{await api.request('logout',{method:'POST',csrf:session.csrf});await openWorkspace();}catch(e){work.append(node('p',e.message));}}));
      return;
    }
    const records=adminLive?(await api.request('records')).records:demoRecords();
    if(!Array.isArray(records))throw Error('Unexpected records response.');
    if(section==='overview'||section===''){
      const tiles=node('div',undefined,'tiles');
      for(const [kind,title] of [['invoice','Invoiced'],['quotation','Quoted']]){
        const list=records.filter(r=>r.kind===kind),card=node('article');
        card.append(node('small',title),node('h3',currency.format(list.reduce((sum,r)=>sum+amount(r),0))),node('p',list.length+' '+kind+(list.length===1?'':'s')));
        tiles.append(card);
      }
      work.append(tiles,node('h2','Recent documents'));listRecords(records.slice().reverse().slice(0,5));return;
    }
    if(section==='documents'){showDocuments(records);return;}
    if(section==='invoices')showInvoices(records);
    if(section==='quotations')showQuotations(records);
  }catch(e){work.append(node('p',e.message));}
}
function listRecords(records){
  const list=node('div');
  if(!records.length)list.append(node('p','No documents to display.'));
  records.forEach(r=>{
    const row=node('div',undefined,'record'),details=node('div');
    details.append(node('small',r.id+' · '+r.date),node('h3',r.client),node('p',r.description+' · '+currency.format(amount(r))));
    row.append(details,action('View document',()=>preview(r)));list.append(row);
  });
  work.append(list);return list;
}
function preview(r){
  const box=node('dialog',undefined,'sheet');
  box.setAttribute('aria-label','Document preview');
  const controls=node('div',undefined,'doc-actions');
  controls.append(action('Print / save PDF',()=>window.print()),action('Close',()=>box.close()));
  box.append(node('small',adminLive?'Nushka’s Rustic Table':'Fictional demonstration · Nushka’s Rustic Table'),node('h2',r.kind==='invoice'?'Invoice':'Quotation'),node('p',r.id+' · '+r.date),node('h3',r.client),node('p',r.description),node('p',r.quantity+' × '+currency.format(r.unitPrice)),node('h3','Total '+currency.format(amount(r))),controls);
  document.body.append(box);box.onclose=()=>box.remove();box.showModal();
}
function ledger(records,kind){
  const create=action('New '+kind,()=>editRecord(kind));work.append(create);
  listRecords(records.filter(r=>r.kind===kind).reverse());
}
function editRecord(kind){
  const box=node('dialog'),f=node('form');
  box.setAttribute('aria-label','New '+kind);
  f.innerHTML='<label>Client name<input name="client" maxlength="90" required></label><label>Description<textarea name="description" maxlength="500" required></textarea></label><div class="pair"><label>Quantity<input name="quantity" type="number" value="1" min="1" max="10000" required></label><label>Unit price (R)<input name="unitPrice" type="number" step=".01" min="0" max="9999999" required></label></div><label>Document date<input type="date" name="date" required></label><button class="btn">Save document</button><p role="status"></p>';
  f.date.value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Johannesburg'}).format(new Date());
  box.append(node('h2','New '+kind),node('p',adminLive?'Enter document details.':'Use fictional client details.'),f,action('Cancel',()=>box.close()));
  document.body.append(box);box.onclose=()=>box.remove();box.showModal();
  let requestId;
  f.oninput=()=>{requestId=undefined;};
  f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector('button');b.disabled=true;
    try{
      requestId = requestId || newSubmissionId();
      const record={...Object.fromEntries(new FormData(f)),kind,submissionId:requestId};
      record.quantity=Number(record.quantity);record.unitPrice=Number(record.unitPrice);
      if(adminLive)await api.request('records',{method:'POST',body:record,csrf:session.csrf});
      else{const records=demoRecords();records.push({...record,id:'DEMO-'+(kind==='invoice'?'INV':'QUO')+'-'+requestId.slice(0,8)});sessionStorage.setItem(demoKey('records'),JSON.stringify(records));}
      box.close();await openWorkspace();
    }catch(error){f.querySelector('[role=status]').textContent=error.message;}finally{b.disabled=false;}
  };
}
