from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
host='https://afrikadzongatravel.co.za/'
agency='Afrika Dzonga Travel & Tours'
routes={'':'African Holidays & Private Transfers','packages':'Holiday Packages','packages/maputo-ponta':'Maputo & Ponta D’Ouro','packages/maputo-bilene':'Maputo & Bilene','packages/mozambique-trio':'Maputo, Ponta D’Ouro & Bilene','packages/details':'Trip details'}
images={'packages/maputo-ponta':'ponta','packages/maputo-bilene':'bilene','packages/mozambique-trio':'coast','transport':'van','experiences':'road','destinations':'cape'}
for r in 'destinations experiences transport custom-travel about gallery contact faq privacy terms admin admin/bookings admin/customers admin/departures admin/packages admin/payments admin/invoices admin/transport admin/enquiries admin/reports admin/settings'.split():
 routes[r]=r.split('/')[-1].replace('-',' ').title()
urls=[]
for r,title in routes.items():
 admin=r.startswith('admin')
 app='admin' if admin else 'public'
 link=host+r+('/' if r else '')
 if not admin and r!='packages/details':urls.append('<url><loc>'+link+'</loc></url>')
 folder=root/r
 folder.mkdir(parents=True,exist_ok=True)
 photo=host+'assets/images/'+images.get(r,'zanzibar')+'.webp'
 desc=f'{title} | Explore travel options and plan your next journey with {agency} in Southern Africa.'
 schema={'@context':'https://schema.org','@graph':[{'@type':'TravelAgency','name':agency,'url':host,'telephone':'+27799138831','logo':host+'assets/images/logo.png'},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':n,'item':u} for i,(n,u) in enumerate([('Home',host)]+([(title,link)] if r else []))]}]}
 (folder/'index.html').write_text(f'''<!doctype html><html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">
<title>{title} | {agency}</title><meta name="description" content="{desc}"><link rel="canonical" href="{link}"><meta name="robots" content="noindex,nofollow"><meta property="og:title" content="{title} | {agency}"><meta property="og:type" content="website"><meta property="og:url" content="{link}"><meta property="og:description" content="{desc}"><meta property="og:image" content="{photo}"><link rel="icon" href="/assets/images/logo.png">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script>
<link rel="stylesheet" href="/assets/css/base.css"><link rel="stylesheet" href="/assets/css/{app}.css"><script type="module" src="/assets/js/{app}.js"></script></head>
<body><main><h1>{title}</h1><noscript>Enable JavaScript to view travel options.</noscript></main><dialog></dialog></body></html>''')
(root/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(urls)+'</urlset>')
