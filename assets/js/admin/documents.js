function showDocuments(records){
  const label=node('label','Search documents'),input=node('input');
  input.type='search';input.placeholder='Client name or document number';label.append(input);work.append(label);
  let list=listRecords(records.slice().reverse());
  input.oninput=()=>{
    const term=input.value.trim().toLowerCase();
    list.remove();list=listRecords(records.filter(r=>(r.id+' '+r.client).toLowerCase().includes(term)).reverse());
  };
}
