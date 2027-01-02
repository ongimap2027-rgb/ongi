'use strict';
// Run after node scripts/build.cjs. No browser, SDK or network required.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const {places, photos, chabakExtras, courseStops, routes, guideLink, tripUrl, guideThemes, mapLink, areaOnly} = require('./catalog.cjs');
const root=path.resolve(__dirname,'..');
const base='https://ongimap.com';
const read=url=>fs.readFileSync(path.join(root,url.endsWith('/')?url+'index.html':url),'utf8');
const data=[...places,...chabakExtras,...routes];
const all=[...places,...chabakExtras];
const directories=['/sauna/','/camping/','/course/','/course/theme/winter/',
  ...guideThemes.filter(t=>all.some(p=>t.accepts(p))).map(t=>t.url)];
const pages=[...data.map(guideLink),...directories];
for(const term of ['근처 사우나','근처 캠핑장','사우나 추천','캠핑장 추천','근처 찜질방'])
  assert(read('/index.html').split('<body>')[1].includes(term),term);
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
  assert.match(html, /id="home-back">.*홈으로<\/a>/,p.id);
  if(!p.title){
    assert(html.includes('id="favorite" data-id="'+p.id+'"'));
    for(const label of ['사진 갤러리','시설 정보','방문 꿀팁','연계 코스']) assert(html.includes('<h2>'+label+'</h2>'),url);
    const album=html.split('id="photos">')[1].split('</section>')[0];
    const images=[...album.matchAll(/<img [^>]*src="([^"]+)"/g)];
    const own=photos[p.id]?.file;
    assert.equal(images.length,own&&!['car005','car011','car014','car024','car031','car040'].includes(p.id)?1:0,url);
    for(const [,src] of images) assert.equal(src.replaceAll('&amp;','&'),own.startsWith('http')?own:'/'+own,url);
    assert(!album.includes('다른 장소')&&!album.includes('주변 ·'),url);
    assert(album.includes('네이버 사진 검색')||album.includes('네이버 플레이스 사진'),url);
    const term=p.type==='camp'?'근처 사우나':'근처 캠핑장';
    assert(html.match(/<title>(.*?)<\/title>/)[1].includes(term),url);
    assert(html.match(/<meta name="description" content="([^"]+)/)[1].includes(term),url);
    assert.equal(html.includes('네이버 길찾기'),!areaOnly(p));
  }
  assert.equal(listed.has(base+url),!!((p.desc?.trim()||p.address?.trim())&&!p.inactive&&!areaOnly(p)),url);
  if(!listed.has(base+url)){
    assert(html.includes('noindex,follow'));
    assert(!html.includes('adsbygoogle'));
  }
}
for(const p of courseStops){
  const [url,fragment]=tripUrl(p).split('#');
  assert(pages.includes(url)&&read(url).includes('id="'+fragment+'"'),p.id);
}
console.log('Checked',pages.length,'HTML pages,',listed.size,'sitemap URLs and',n,'local references.');
