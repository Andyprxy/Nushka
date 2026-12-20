"""Simulate an unconfigured live build entirely in the browser."""
from playwright.sync_api import sync_playwright
from pathlib import Path
config=(Path(__file__).resolve().parents[1]/'assets/js/config.js').read_text()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=browser.new_page()
 external=[]
 def intercept(r):
  if not r.request.url.startswith('http://localhost:3000/'):
   external.append(r.request.url)
   r.abort()
  elif r.request.url.endswith('/config.js'):
   r.fulfill(content_type='text/javascript',body=config.replace('"demo"','"live"'))
  else:r.continue_()
 p.route('**/*',intercept)
 p.goto('http://localhost:3000/')
 p.wait_for_selector('main[role=alert]',timeout=4000)
 assert p.locator('article').count()==0
 p.goto('http://localhost:3000/admin/')
 assert 'Staff access disabled' in p.inner_text('main')
 assert p.evaluate('localStorage.length')==0 and not external
 print('PASS disabled live')
