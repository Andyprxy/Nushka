const currency=new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'});
const samples=[
  {id:'DEMO-INV-001',kind:'invoice',client:'Fictional Garden Club',description:'Private lunch for eight',quantity:8,unitPrice:210,date:'2026-12-01'},
  {id:'DEMO-QUO-001',kind:'quotation',client:'Fictional Willow Studio',description:'Celebration lunch',quantity:12,unitPrice:240,date:'2026-12-04'}
];
function demoRecords(){return JSON.parse(sessionStorage.getItem(demoKey('records')) || JSON.stringify(samples));}
function recordItems(r){return Array.isArray(r.items)&&r.items.length?r.items:[r];}
function lineAmount(item){return Math.round(Number(item.quantity)*Math.round(Number(item.unitPrice)*100))/100;}
function amount(r){return recordItems(r).reduce((n,item)=>n+Math.round(lineAmount(item)*100),0)/100;}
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
  const box=node('dialog',undefined,'sheet');box.setAttribute('aria-label','Document preview');
  const controls=node('div',undefined,'doc-actions');
  controls.append(action('Download PDF',()=>downloadRecord(r)),action('Print',()=>window.print()),action('Close',()=>box.close()));
  box.append(controls,...paperPages(r));document.body.append(box);box.onclose=()=>box.remove();box.showModal();
}
function ledger(records,kind){documentStudio(kind);}
