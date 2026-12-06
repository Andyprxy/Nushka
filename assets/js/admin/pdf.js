// Both the live preview and the downloaded A4 pages use the same drawing.
const crest=new Image();
crest.src=api.url('assets/images/brand/nushkas-crest.webp');
function linesFor(ctx,text,width){
  const lines=[];let line='';
  for(const word of String(text||'').split(/\s+/)){
    const next=line?line+' '+word:word;
    if(line && ctx.measureText(next).width>width){lines.push(line);line='';}
    for(const ch of word){
      if(ctx.measureText(line+ch).width>width){lines.push(line);line='';}
      line+=ch;
    }
    line+=' ';
  }
  if(line.trim())lines.push(line.trimEnd());
  return lines;
}
function paperPages(record){
  const pages=[];let c,y;
  const ink='#183c35',mint='#4c8275';
  function write(t,x,top,size=10,bold=false,color=ink,align='left'){
    c.fillStyle=color;c.font=(bold?'bold ':'')+size+'px Arial, sans-serif';c.textAlign=align;c.fillText(t,x,top);c.textAlign='left';
  }
  function stripe(x,top,w,h,color){c.fillStyle=color;c.fillRect(x,top,w,h);}
  function page(){
    const canvas=document.createElement('canvas');canvas.width=1190;canvas.height=1684;
    canvas.className='a4';c=canvas.getContext('2d');c.scale(2,2);pages.push(canvas);
    stripe(0,0,595,842,'white');stripe(0,0,595,8,ink);stripe(386,0,209,8,'#7caa97');
    if(crest.complete && crest.naturalWidth){
      c.save();c.beginPath();c.arc(65,62,28,0,2*Math.PI);c.clip();
      c.drawImage(crest,37,34,56,56);c.restore();
      c.beginPath();c.arc(65,62,28.5,0,2*Math.PI);c.lineWidth=1;c.strokeStyle='#b49a60';c.stroke();
    }
    c.fillStyle=ink;c.font='bold 24px Georgia, serif';c.fillText('Nushka’s',104,62);write('R U S T I C   T A B L E',105,78,8,true);
    write(record.kind.toUpperCase(),555,58,22,true,ink,'right');write(record.id,555,78,9,false,ink,'right');
    stripe(39,108,516,1,'#cbd7d2');write('PREPARED FOR',40,144,8,true,mint);
    c.font='bold 12px Arial';const names=linesFor(c,record.client||'Client name',265);
    names.forEach((name,i)=>write(name,40,167+i*15,12,true));
    c.font='10px Arial';
    const addressLines=String(record.address || '').split(/\r?\n/).flatMap(line=>linesFor(c,line,265));
    const addressTop=167+names.length*15;
    addressLines.forEach((line,i)=>write(line,40,addressTop+i*14));
    write('DOCUMENT DETAILS',338,144,8,true,mint);write('Issued',338,167);write(record.date||'—',555,167,10,false,ink,'right');
    write(record.kind==='quotation'?'Valid until':'Due date',338,184);write(record.due||'—',555,184,10,false,ink,'right');
    write('Status',338,201);write(record.status||'Draft',555,201,10,false,ink,'right');
    y=Math.max(248,addressTop+addressLines.length*14+22);
    write('SERVICES & ITEMS',40,y,9,true,mint);write('AMOUNTS IN ZAR',555,y,8,false,ink,'right');y+=13;
    stripe(39,y,516,28,ink);write('DESCRIPTION',49,y+18,8,true,'white');write('QTY',350,y+18,8,true,'white','right');write('RATE',440,y+18,8,true,'white','right');write('AMOUNT',545,y+18,8,true,'white','right');y+=28;
    stripe(39,777,516,1,'#cbd7d2');write(adminLive?'Nushka’s Rustic Table':'Fictional demonstration document',40,801,9,false,mint);write('Page '+pages.length,555,801,9,false,mint,'right');
  }
  page();
  for(const item of recordItems(record)){
    c.font='10px Arial';const lines=linesFor(c,item.description||'Item description',266);
    const height=Math.max(36,lines.length*14+18);if(y+height>709)page();
    lines.forEach((t,i)=>write(t,49,y+19+i*14));write(String(item.quantity),350,y+19,10,false,ink,'right');write(currency.format(item.unitPrice),440,y+19,9,false,ink,'right');write(currency.format(lineAmount(item)),545,y+19,9,true,ink,'right');
    y+=height;stripe(39,y,516,1,'#dfe6e1');
  }
  if(y+62>752)page();y+=18;stripe(301,y,254,43,'#eaf1ec');write('TOTAL',314,y+27,10,true);write(currency.format(amount(record)),545,y+27,15,true,ink,'right');
  pages.forEach(canvas=>{canvas.setAttribute('role','img');canvas.setAttribute('aria-label',record.kind+' for '+(record.client||'client')+', '+currency.format(amount(record)));});
  return pages;
}
// Embed JPEG pages in a PDF with byte-accurate object offsets. No network or print dialog.
function pdfBlob(canvases){
  const chunks=[],offsets=[0];let length=0;
  const add=value=>{const bytes=typeof value==='string'?new TextEncoder().encode(value):value;chunks.push(bytes);length+=bytes.length;};
  function object(id,body){offsets[id]=length;add(id+' 0 obj\n');body();add('\nendobj\n');}
  add('%PDF-1.4\n');
  object(1,()=>add('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2,()=>add('<< /Type /Pages /Count '+canvases.length+' /Kids ['+canvases.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>'));
  canvases.forEach((canvas,i)=>{
    const id=3+i*3;
    const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.92).split(',')[1]),ch=>ch.charCodeAt(0));
    object(id,()=>add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Photo '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>'));
    object(id+1,()=>{add('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');add(jpeg);add('\nendstream');});
    const draw='q 595.28 0 0 841.89 0 0 cm /Photo Do Q\n';
    object(id+2,()=>add('<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream'));
  });
  const xref=length;
  add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  offsets.slice(1).forEach(n=>add(String(n).padStart(10,'0')+' 00000 n \n'));
  add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}
async function downloadRecord(record){
  if(!crest.complete && crest.decode)await crest.decode().catch(()=>{});
  const blob=pdfBlob(paperPages(record)),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=record.id.replace(/[^\w-]/g,'-')+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
