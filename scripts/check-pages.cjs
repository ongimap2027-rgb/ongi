'use strict';
// Run after node scripts/build.cjs. No browser, SDK or network required.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const {places, chabakExtras, courseStops, routes, guideLink, tripUrl, guideThemes, mapLink, areaOnly} = require('./catalog.cjs');
const root=path.resolve(__dirname,'..');
const base='https://ongimap.com';
const read=url=>fs.readFileSync(path.join(root,url.endsWith('/')?url+'index.html':url),'utf8');
const data=[...places,...routes];
const all=[...places,...chabakExtras];
const directories=['/sauna/','/camping/','/course/','/course/theme/winter/',
  ...guideThemes.filter(t=>all.some(p=>t.accepts(p))).map(t=>t.url)];
const pages=[...data.map(guideLink),...directories];
const site=read('/sitemap.xml');
const listed=new Set([...site.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));
const rss=read('/rss.xml');
const titles=new Set();
let n=0;
assert.equal(pages.length,new Set(pages).size);
for(const url of pages){
  const page=read(url);
  const title=page.match(/<title>([^<]+)<\/title>/)[1];
  assert(!titles.has(title),title);
  titles.add(title);
  assert.equal((page.match(/<h1>/g)||[]).length,1,url);
  assert(page.includes('<link rel="canonical" href="'+base+url+'">'),url);
  const graph=JSON.parse(page.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
  assert.equal(graph[0].url,base+url);
  if(graph[0]['@type']==='TouristTrip') {
    assert.deepEqual(graph[0].itinerary.itemListElement.map(x=>x.position),[1,2]);
    assert(rss.includes('<link>'+base+url+'</link>'),url);
  }
  for(const [,link] of page.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
    const target=new URL(link,base);
    const file=target.pathname+(target.pathname.endsWith('/')?'index.html':'');
    assert(fs.existsSync(path.join(root,file)),url+' → '+file);
    if(target.hash) assert(read(file).includes('id="'+target.hash.slice(1)+'"'),link);
    n++;
  }
}
for(const p of data) {
  const url=guideLink(p), html=read(url);
  assert(html.includes('href="'+mapLink(p.id)+'"'),p.id);
  assert.equal(listed.has(base+url),!!(p.desc?.trim()&&!p.inactive&&!areaOnly(p)),url);
  if(!listed.has(base+url)){
    assert(html.includes('noindex,follow'));
    assert(!html.includes('adsbygoogle'));
  }
}
for(const p of [...chabakExtras,...courseStops]){
  const [url,fragment]=tripUrl(p).split('#');
  assert(pages.includes(url)&&read(url).includes('id="'+fragment+'"'),p.id);
}
console.log('Checked',pages.length,'HTML pages,',listed.size,'sitemap URLs and',n,'local references.');
