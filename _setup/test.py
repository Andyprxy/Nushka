from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path(__file__).resolve().parents[1]
shots=root/'_setup/screenshots'
shots.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(reduced_motion="reduce")
 p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 p.on('dialog',lambda d:d.accept())
 def go(url):
  p.goto('http://localhost:3000/'+url)
  p.wait_for_selector('header,aside')
  p.evaluate('document.fonts.ready')
 def snap(name):
  if w in (390,1440):p.screenshot(path=shots/f'{name}-{w}.jpg',quality=90)
 def check():
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),(w,p.url)
  assert p.evaluate("Array.from(document.querySelectorAll('img')).every(x=>!x.complete||x.naturalWidth>0)"),p.url
  assert p.evaluate("Array.from(document.links).every(a=>a.origin!==location.origin||a.pathname.endsWith('/'))")
 def click(s):p.locator(s).first.click()
 def fill(k,v):p.locator('dialog [name='+k+']').fill(str(v))
 def details():
  fill('name','Test Guest');fill('mobile','0000000000');fill('email','test@example.com');click('[name=consent]')
 for w in [1440,390,320,375,430,768,1024,1366,1920]:
  p.set_viewport_size(dict(width=w,height=1000 if w>700 else 844))
  for route in ['', 'packages/','admin/','admin/bookings/','admin/departures/','transport/','custom-travel/']:
   go(route);check();snap(route.replace('/','-') or 'home')
   if route=='packages/':
    click('article button');check();snap('drawer')
    assert p.inner_text('#total')=='R7,700'
    assert p.evaluate("document.querySelector('dialog').scrollWidth<=innerWidth")
    p.keyboard.press('Escape')
    assert p.evaluate("document.activeElement.textContent==='Book Now'")
  print('width',w,flush=True)
 for path in root.rglob('index.html'):
  go(str(path.parent.relative_to(root)).strip('.')+'/');check()
  for link in p.evaluate("Array.from(document.links).filter(a=>a.origin===location.origin).map(a=>a.pathname)"):
   assert (root/link.lstrip('/')/'index.html').exists(),link
 go('packages/')
 p.select_option('[name=cap]',index=1)
 assert p.locator('article').count()==1
 click('article button')
 click('#request .primary');assert p.locator('#request').is_visible()
 for n,total in [(9,'R34,650'),(10,'R36,575'),(11,'R40,232.50')]:
  fill('count',n);assert p.inner_text('#total')==total,p.inner_text('#total')
 fill('count',2);fill('rooms',1);assert p.inner_text('#total')=='R9,200'
 fill('date','2027-02-12');details()
 p.evaluate("window.old=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Storage unavailable')}; true")
 click('#request .primary');p.wait_for_selector('[role=alert]:not(:empty)')
 assert p.input_value('[name=name]')=='Test Guest'
 p.evaluate('Storage.prototype.setItem=window.old; true')
 click('#request .primary');p.wait_for_selector('text=Request received')
 go('admin/bookings/');p.fill('#search','Test Guest');assert p.locator('tbody tr').count()==1
 click('[data-act^="view:"]')
 def approve():
  p.select_option('dialog [name=status]','Confirmed');p.check('[name=available]');click('dialog form .primary')
 approve();assert 'deposit' in p.inner_text('[role=alert]')
 click('[data-act^="pay:"]');fill('reference','TEST-1');fill('amount',1000);click('dialog .primary')
 approve();assert 'deposit' in p.inner_text('[role=alert]')
 click('[data-act^="verify:"]');approve()
 assert not p.locator('dialog').is_visible()
 go('admin/');click('[data-act^="view:"]');click('[data-act^="Invoice:"]')
 assert 'R8,200' in p.inner_text('.sheet')
 p.pdf(path='/tmp/invoice.pdf',format='A4')
 go('admin/packages/');click('[data-act^="package:"]');fill('price',4800);click('dialog .primary')
 go('admin/invoices/');click('[data-act^="doc:"]');assert 'R9,200' in p.inner_text('.sheet')
 for page,act in [('transport','transport'),('custom-travel','enquiry')]:
  go(page+'/');click('[data-act='+act+']');fill('destination','Cape Town');fill('date','2027-04-05')
  if act=='transport':
   fill('from','Airport');fill('time','10:00');fill('luggage','2 bags')
   p.select_option('[name=journey]','Return');fill('back','2027-04-06T10:00')
  else:fill('interests','Beaches')
  details();click('#request .primary');p.wait_for_selector('text=Request received')
  go('admin/'+('transport' if act=='transport' else 'enquiries')+'/');click('[data-act^="lead:"]')
  assert 'Cape Town' in p.inner_text('dialog')
 assert not errors,errors
 print('PASS')
 p.set_viewport_size(dict(width=375,height=820))
 go('admin/')
 click('[data-act^="view:"]')
 click('[data-act^="Receipt:"]')
 assert 'R1,000' in p.inner_text('.sheet')
 p.pdf(path='/tmp/receipt.pdf',format='A4')
 p.keyboard.press('Escape')
 go('admin/departures/');click('[data-act^="group:"]')
 with p.expect_download() as download:
  click('[data-act^="csv:"]')
 assert 'Lead passenger' in download.value.path().read_text()
 go('')
 p.select_option('[name=month]',index=3);p.fill('[name=count]','10')
 click('.discover button');p.wait_for_selector('article')
 click('article .photo');p.wait_for_selector('[data-act^="book:"]')
 click('[data-act^="book:"]')
 assert p.input_value('[name=count]')=='10' and p.input_value('[name=date]')=='2027-03-01'
 assert not errors,errors
 print('PASS mobile and discovery')
