"""Refresh public static HTML and structured data from the local build.
Requires Python Playwright and Chromium. Run from the repository root.
"""
import json, os, pathlib, re, shutil, html
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from functools import partial
root = pathlib.Path(__file__).resolve().parents[1]
os.chdir(root)
origin='https://www.afrikadzongatravel.co.za/'
packages={p["id"]:p for p in json.loads(pathlib.Path('deployment/booking-catalogue.json').read_text())}
def meta(name,desc,img):
 return (name + " | Afrika Dzonga",desc,img)
overrides={
'':meta("Holiday Packages from South Africa 2027","Compare 2027 trips to Mozambique, Lesotho, Namibia, Eswatini, Durban and Mauritius. See dates and deposits and request a booking with Afrika Dzonga.","ocean-md"),
'packages/':meta("Holiday Packages 2027","Compare prices, dates, deposits and transport for holidays from South Africa. Choose a day trip, a festival weekend or a longer escape.","mauritius"),
'gallery/':meta("Travel Gallery","Explore the dunes of Namibia, the Lesotho highlands, Mauritius and more. Open a photo to find a trip or plan a custom holiday.","namibia"),
'destinations/':meta("Holiday Destinations","Discover holiday packages in South Africa, Lesotho, Mozambique, Namibia, Eswatini and Mauritius. Find your dates and plan your next trip.","afriski"),
'faq/':meta("Booking and Payment Questions","Learn how deposits, group discounts, instalments and room arrangements work for Afrika Dzonga holidays.","ponta"),
}
public_dirs = ('about','contact','custom-travel','destinations','experiences','faq','gallery','packages','privacy','terms','transport')
routes=['']+[
 (p.parent.relative_to(root)).as_posix()+'/'
 for subdir in public_dirs for p in sorted((root/subdir).rglob('index.html'))
 if p.parent.name != 'details'
]
for k,p in packages.items():
 sub=root/'packages'/k
 sub.mkdir(exist_ok=True,parents=True)
 if not (sub/'index.html').exists():
  shutil.copy(root/'packages/maputo-ponta/index.html',sub/'index.html')
  routes.append('packages/'+k+'/')
 name=p['name']+(' 2027' if p['year']==2027 else '')
 overrides['packages/'+k+'/']=meta(name,p['description']+" From R{:,} {}.".format(p['price']//100, 'per adult' if p.get('childPrice') else 'per person'),p['image'])
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
http=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=http.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(http.server_port)+'/'
h=html.escape
with sync_playwright() as pl:
 browser=pl.chromium.launch(executable_path=shutil.which("chromium"),args=['--no-sandbox'])
 page=browser.new_page()
 page.context.add_cookies([dict(name="adt_choice_v1",value="essential",url=base)])
 errors=[]
 page.on('pageerror',lambda err:errors.append(str(err)))
 for route in routes:
  f=root/route/'index.html'
  original=f.read_text()
  page.goto(base+route,wait_until='load')
  page.wait_for_selector('#preferences')
  assert not errors,errors
  head=original.split('<body>')[0]
  url=origin+route
  graph=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',head,re.S)[1])
  g=graph['@graph']
  g[0]['logo']=origin+'assets/images/logo.webp'
  g[0]['areaServed']=["South Africa","Mozambique","Lesotho","Namibia","Botswana","Mauritius","Eswatini"]
  if route in overrides:
   title,desc,img=overrides[route]
   src=origin+'assets/images/'+img+'.webp'
   head=re.sub(r'<title>.*?</title>','<title>'+h(title)+'</title>',head)
   for prop,val in [('name="description"',desc),('property="og:title"',title),('property="og:description"',desc),('property="og:url"',url),('property="og:image"',src)]:
    head=re.sub('<meta '+prop+' content="[^"]*">','<meta '+prop+' content="'+h(val)+'">',head)
   head=re.sub('<link rel="canonical" href="[^"]*">','<link rel="canonical" href="'+url+'">',head)
   name=title.split(' | ')[0]
   for ob in g:
    if ob['@type'] in ('WebPage','CollectionPage','FAQPage'): ob.update(name=name,url=url,description=desc)
    if ob['@type']=='BreadcrumbList': ob['itemListElement'][-1].update(name=name,item=url)
   g[:]=[o for o in g if o['@type'] not in ('TouristTrip','ItemList','FAQPage')]
   if route.startswith('packages/') and route!='packages/':
    p=packages[route.split('/')[1]]
    if p['dates'] and p['deposit']:
     g.append({'@type':'TouristTrip','name':p['name'],'description':p['description'],'url':url,'image':src,'provider':{'@id':origin+'#agency'},'offers':{'@type':'Offer','price':p['price']/100,'priceCurrency':'ZAR','url':url,'seller':{'@id':origin+'#agency'}}})
   elif route=='packages/':
    g.append({'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':n,'name':p['name'],'url':origin+'packages/'+p['id']+'/'} for n,p in enumerate(packages.values(),1) if p['published']]})
  head=re.sub(r'(<script type="application/ld\+json">).*?(</script>)',lambda m:m[1]+json.dumps(graph,ensure_ascii=False).replace('<',r'\u003c')+m[2],head,flags=re.S)
  head=re.sub(r'<noscript>.*?</noscript>','''<noscript><style>button:not(.frame),#menu,.discover,.refine,.resultHead,#browse,.chips{display:none!important}.frame,.schedule button{display:block!important;cursor:default}.fallback{padding:1em;background:white;text-align:center}</style></noscript>''',head,flags=re.S)
  parts=page.evaluate("""() => {
   const main=document.querySelector('main');
   main.setAttribute('data-snapshot','');
   return ['header','main','dialog','footer'].map(s=>document.querySelector(s).outerHTML).join('');
  }""")
  assert '127.0.0.1' not in parts and 'localhost' not in parts
  footer='<noscript><div class="fallback">Enable JavaScript to book online or <a href="https://wa.me/27799138831">WhatsApp 079 913 8831</a>.</div></noscript></body></html>'
  f.write_text(head+'<body>'+parts+footer+'\n')
  print(route or 'home',len(parts))
 browser.close()
http.shutdown()
(root/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+origin+r+'</loc></url>\n' for r in routes)+'</urlset>\n')

