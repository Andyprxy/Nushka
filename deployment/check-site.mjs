// Validate the existing static build without contacting external services.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve, sep, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { packages } from '../assets/js/config.js';
import { album } from '../assets/js/album.js';
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const load = file => readFileSync(resolve(dist,file),'utf8');
const domain = 'https://www.afrikadzongatravel.co.za/';
const paths = new Set();
function check(raw) {
  const url = new URL(raw,domain);
  if (url.origin !== new URL(domain).origin) return;
  const path = resolve(dist,decodeURIComponent(url.pathname).slice(1));
  assert(path.startsWith(dist) || path + sep === dist,'Outside public build: '+raw);
  const target = url.pathname.endsWith('/') ? resolve(path,'index.html') : path;
  assert(existsSync(target) && statSync(target).isFile(), 'Missing site file: '+raw);
  paths.add(relative(dist,target));
}
for (const file of ['deployment','.git','.github','README.md','.env']) {
  assert(!existsSync(resolve(dist,file)), 'Private build file copied to dist: '+file);
}
for (const path of ['index.html','admin/index.html','admin/bookings/','gallery/','packages/','robots.txt','sitemap.xml']) check(path);
for (const match of load('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)) {
  assert(match[1].startsWith(domain));
  check(match[1]);
}
for(const p of packages.filter(p=>p.published)){
  check('packages/'+p.id+'/');
  for (const size of ['','-sm','-mini']) check('assets/images/'+p.image+size+'.webp');
}
for(const item of album) {
  check('assets/images/gallery/'+item.file+'.webp');
  check('assets/images/gallery/'+item.file+'-sm.webp');
}
let pages=0, images=0;
for (const file of readdirSync(dist,{recursive:true})) {
  const absolute = resolve(dist,file);
  if (!statSync(absolute).isFile()) continue;
  if (file.startsWith('assets'+sep+'images'+sep)) {
    const data = readFileSync(absolute);
    assert(file.endsWith('.webp') && data.toString('ascii',0,4)==='RIFF' && data.toString('ascii',8,12)==='WEBP',file);
    images++;
  }
  if(!file.endsWith('.html'))continue;
  pages++;
  const html=load(file);
  if (html.includes("data-snapshot")) {
    const header=html.match(/<header\b[\s\S]*?<\/header>/)?.[0] || "";
    assert(header.includes('class="adminLink" href="./admin/"'), file+' is missing the admin shortcut');
  }
  const page=new URL(file.split(sep).join('/'),domain);
  const base=new URL(html.match(/<base href="([^"]+)"/)?.[1] || '.',page);
  assert.equal(base.href,domain,file+' base path');
  for (const match of html.matchAll(/(?:src|href|action)="([^"]+)"/g)) check(new URL(match[1].replaceAll('&amp;','&'),base));
  for (const match of html.matchAll(/srcset="([^"]+)"/g)) {
    for(const choice of match[1].split(',')) check(new URL(choice.trim().split(/\s+/)[0],base));
  }
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(match[1]);
}
console.log('Checked',pages,'HTML pages,',images,'WebP images and',paths.size,'referenced files.');
