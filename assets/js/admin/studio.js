function documentStudio(kind){
  const title=kind==='invoice'?'Invoice':'Quotation';
  const form=node('form',undefined,'editor');
  form.id='document-form';
  form.innerHTML='<div class="panel-head"><h2>Document details</h2><small>Editing</small></div><div class="fields"><h3>Reference & client</h3><label>Client name<input name="client" required maxlength="90" placeholder="Client or company name"></label><label>Client address<textarea name="address" rows="3" maxlength="200"></textarea></label><div class="pair"><label>Issue date<input required name="date" type="date"></label><label>'+ (kind==='invoice'?'Due date':'Valid until')+'<input name="due" type="date"></label></div><label>Status<select name="status"><option>Draft</option><option>Issued</option></select></label><h3>Items & pricing</h3><div class="items"></div><button class="add-line" type="button">+ Add item</button></div>';
  const area=node('div',undefined,'studio'),top=node('div',undefined,'studio-actions'),panel=node('div',undefined,'paper-panel'),canvases=node('div',undefined,'paper-stack'),info=node('p','','studio-status');
  info.setAttribute('role','status');
  const lineBox=form.querySelector('.items');
  function addLine(){
    const group=node('fieldset');group.innerHTML='<legend>Line item</legend><label>Description<input name="description" required maxlength="240" placeholder="e.g. Private pod lunch"></label><div class="pair"><label>Quantity<input type="number" name="quantity" value="1" min="1" max="10000" required></label><label>Rate (R)<input type="number" name="unitPrice" min="0" max="9999999" step=".01" value="0" required></label></div>';
    group.append(action('Remove item',()=>{if(lineBox.children.length>1){group.remove();change();}}));
    lineBox.append(group);
  }
  let docId,submissionId,saved=false,dirty=false;
  function reset(){
    docId=(adminLive?'DRAFT':'DEMO')+'-'+(kind==='invoice'?'INV':'QUO')+'-'+newSubmissionId().slice(0,8).toUpperCase();
    form.reset();dirty=false;
    if(!adminLive){
      form.elements.client.value='Brian/Automania';
      form.elements.address.value='455 Frederic Street\nPretoria\n0183';
    }
    form.elements.date.value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Johannesburg'}).format(new Date());
    lineBox.textContent='';addLine();saved=false;submissionId=undefined;info.textContent='';
    for(const el of form.elements)el.disabled=false;
    render();
  }
  function record(){
    const items=Array.from(lineBox.children,group=>({description:group.querySelector('[name=description]').value.trim(),quantity:Number(group.querySelector('[name=quantity]').value),unitPrice:Number(group.querySelector('[name=unitPrice]').value)}));
    return {id:docId,kind,client:form.elements.client.value.trim(),address:form.elements.address.value.trim(),date:form.elements.date.value,due:form.elements.due.value,status:form.elements.status.value,description:items.map(i=>i.description).join(' · '),quantity:items[0].quantity,unitPrice:items[0].unitPrice,items};
  }
  function render(){
    canvases.textContent='';canvases.append(...paperPages(record()));
    lineBox.querySelectorAll('button').forEach(b=>{b.hidden=lineBox.children.length===1;});
    form.elements.due.min=form.elements.date.value;
  }
  function change(){dirty=true;submissionId=undefined;info.textContent='';render();}
  function valid(){return saved||form.reportValidity();}
  const save=action('Save document',async()=>{
    if(saved||!valid())return;
    const r=record();submissionId=submissionId||newSubmissionId();
    save.disabled=true;fresh.disabled=true;for(const el of form.elements)el.disabled=true;
    try{
      if(adminLive){const result=await api.request('records',{method:'POST',body:{...r,submissionId},csrf:session.csrf});if(result.id)docId=result.id;}
      else{const rows=demoRecords();rows.push(r);sessionStorage.setItem(demoKey('records'),JSON.stringify(rows));}
      saved=true;render();info.textContent=title+' saved. Open Saved documents to find it again.';
    }catch(error){info.textContent=error.message;for(const el of form.elements)el.disabled=false;}
    finally{save.disabled=saved;fresh.disabled=false;}
  });
  const fresh=action('+ New',()=>{if(!saved && dirty && !confirm('Discard this draft and start a new document?'))return;save.disabled=false;reset();});
  const download=action('↓ Download PDF',()=>{if(valid())downloadRecord(record());});
  const print=action('Print',()=>{if(valid())window.print();});
  form.onsubmit=e=>{e.preventDefault();save.click();};form.oninput=change;
  form.querySelector('.add-line').onclick=()=>{addLine();change();};
  const previewHead=node('div',undefined,'panel-head');previewHead.append(node('strong','Live document preview'),node('small','A4 · 210 × 297 mm'));
  top.append(fresh,save,print,download);panel.append(previewHead,canvases);area.append(form,panel);work.append(top,info,area);
  reset();if(!crest.complete)crest.addEventListener('load',render,{once:true});
}
