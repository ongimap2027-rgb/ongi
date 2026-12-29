'use strict';
// Generate static HTML with no build-time downloads. The map and the guides use the same records.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {
  places, chabakExtras, photos, routes, courseStops, guideThemes, guideTags, themedPlaces,
  guideLink, guideGroup, tripUrl, mapLink, tripStops, eq, km, kmText, naverDrive, naverPlaceLink,
  icon, areaOnly, nearbyCandidate, winterNote, freeCampNotice
} = require('./catalog.cjs');

const root = path.resolve(__dirname, '..');
const origin = 'https://ongimap.com';
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const write = (name, html) => {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive:true });
  fs.writeFileSync(file, html);
};
const home = read('index.html');
const adScript = home.match(/<script async src="https:\/\/pagead2[^>]*><\/script>/)[0];
const adTemplate = home.match(/<template id="header-banner">[\s\S]*?<\/template>/)[0]
  .replace('data-ad-format="auto"','data-ad-format="horizontal"');
const titles = { sauna:'사우나', camping:'캠핑장', course:'추천코스' };
const sections = Object.keys(titles);
const kind = p => titles[guideGroup(p)];
const records = [...places, ...chabakExtras, ...courseStops, ...routes];
const index = new Map(records.map(p => [p.id,p]));
const get = id => index.get(id);
assert.equal(index.size, records.length, 'Duplicate ID');
const candidates = [...places, ...chabakExtras];
const inSearch = p => !!(p.desc?.trim() && !p.inactive && !areaOnly(p));
const e = v => String(v ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clean = s => String(s || '').replace(/\s*;\s*/g,' · ').replace(/\s+/g,' ').trim();
const absolute = url => new URL(url,origin).href;
const area = p => p.area || [p.region,p.city].filter(Boolean).join(' ');
const name = p => p.title || p.name;
const dist = (a,b) => '직선 ' + (km(a,b)<.05 ? '50m 이내' : kmText(km(a,b)));
const web = url => /^https?:\/\/[^/]/i.test(url || '');
const out = (url,label,cls='') => web(url) && label ?
  `<a href="${e(url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${e(label)}${icon('external',14)}</a>` : '';
const link = (url,label,cls='') => `<a href="${e(url)}" class="${cls}">${e(label)}</a>`;
const svg = p => p.title?'route':p.chabak?'car':p.type;
const image = p => photos[p.id]?.file ? photos[p.id] : null;
const hero = p => p.title ? image(get(p.a)) || image(get(p.b)) : image(p);
const localPhoto = m => m && !web(m.file) && fs.existsSync(path.join(root,m.file));
const photoUrl = m => web(m.file) ? m.file : '/' + m.file;
const section = (title,body) => body ? `<section class="block"><h2>${e(title)}</h2>${body}</section>` : '';
const info = text => `<p class="note">${e(text)}</p>`;
const chips = links => links.filter(Boolean).length ? `<div class="chips">${links.join('')}</div>` : '';
const mapButton = (url,text='지도에서 보기') => `<a class="button" href="${e(url)}">${icon('map',18)}${e(text)}</a>`;
const actions = (p,target,from) => `<div class="actions">${out(naverDrive(from,target),from?'네이버 경로 보기':'네이버 길찾기','button solid')}${mapButton(mapLink(p.id))}</div>`;
const imageSearch = p => 'https://search.naver.com/search.naver?where=image&query='+encodeURIComponent(area(p)+' '+p.name);
const nav = group => sections.map(k => `<a href="/${k}/"${group===k?' aria-current="page"':''}>${titles[k]}</a>`).join('');
const figure = p => {
  const m = image(p);
  if (!m) return '';
  const credit = [out(m.record || m.source,m.credit||'사진 출처'),out(m.licenseUrl,m.license),m.record&&!m.external&&out(m.source,'원본')].filter(Boolean);
  return `<figure><div class="frame${m.license?.includes('3유형')?' full':''}">
    <img referrerpolicy="no-referrer" src="${e(photoUrl(m))}" alt="${e(m.caption||p.name)}" width="${Number(m.width)||600}" height="${Number(m.height)||410}"${web(m.fallback)?' data-fallback="'+e(m.fallback)+'"':''}>
    </div><figcaption>${e(m.caption||p.name)} ${credit.join(' · ')}</figcaption></figure>`;
};
function sources(p) {
  const d = image(p);
  const urls = new Set();
  const counts = new Map();
  const list = [];
  function add(href,label) {
    if(!web(href) || urls.has(href) || !label) return;
    urls.add(href);
    const i = (counts.get(label)||0)+1;
    counts.set(label,i);
    list.push(out(href,label+(i>1?' '+i:''),'tag'));
  }
  for(const l of [...(p.reviews||[]),...(p.chabak?.links||[]),...(p.spa?.links||[]),...(p.auto?.links||[])]) add(l.href,l.label);
  // Keep the official label when the same URL also supplies the place info.
  const officialSource = d?.galleryLabel==='공식 홈페이지' && d.gallery===p.source;
  if(p.source!==p.freeCamp?.source) add(p.source,officialSource?d.galleryLabel:'장소 정보 출처');
  add(p.chabak?.guide,'이용 구역 안내');
  add(p.auto?.reference,'고캠핑 정보');
  add(p.priceSource,'이용 요금 출처');
  add(p.coordSource || p.spa?.geoSource,'위치 출처');
  add(p.openSource,'개장 소식');
  add(naverPlaceLink(p),'네이버 장소 검색');
  add(d?.naver || imageSearch(p),d?.naver?'네이버 플레이스 사진':'네이버 사진 검색');
  add(d?.gallery,d?.galleryLabel);
  return chips(list);
}
const details = pairs => {
  const lines = pairs.filter(([,v])=>!!v).map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(clean(v))}</dd></div>`);
  return lines.length?`<dl>${lines.join('')}</dl>`:'';
};
function notes(p) {
  const spa = p.spa, auto = p.auto, car = p.chabak;
  const fields = spa ? [['유형',spa.kind],['추천 대상',spa.who],['주요 시설',spa.facilities],
    ['심야·수면',spa.nights],['참고 사항',spa.notes]] :
    auto ? [['경관',auto.scene],['추천 대상',auto.who],['운영 계절',auto.season],['주요 시설',auto.facilities],
      ['차량·반려동물',auto.limits],['참고 사항',auto.notes],['고캠핑 등록명',auto.nameNote && auto.registryName],
      ['고캠핑 주소',auto.mapAddress],['후기 속 주소',auto.reviewAddress]] : [];
  const summary = [...new Set([spa?.summary,auto?.summary,car?.summary].filter(t=>t&&t!==p.desc))];
  return summary.map(t=>`<p>${e(clean(t))}</p>`).join('')+details(fields);
}
function limits(p) {
  let body = '';
  if (p.freeCamp) {
    const f = p.freeCamp;
    body += `<aside><strong>무료 캠핑</strong><p>${e(f.note)}</p>${out(f.source,'한국관광공사 안내')} · ${e(f.checked)} 확인</aside>`;
  }
  if (p.chabak) {
    const label = p.chabak.kind==='주차장' ? '주차 전용 · 차박과 취사 금지' : '차박 전 확인할 점';
    body += `<aside><strong>${label}</strong><p>${e(clean(p.chabak.tip))}</p></aside>`;
  }
  return body;
}
const card = (p,sub=area(p),url=tripUrl(p)) => `<a class="card ${guideGroup(p)}" href="${e(url)}"><span class="badge">${icon(svg(p),21)}</span><span><small>${e(sub)}</small><b>${e(name(p))}</b></span>${icon('right',16)}</a>`;
const cards = items => items.length?`<div class="grid">${items.join('')}</div>`:'';
function extraPoint(q) {
  return `<section id="${q.id}" class="block"><span class="eyebrow">같은 여행지의 별도 지점</span><h2>${e(q.name)}</h2>
    <p>${e(q.address)}</p>${limits(q)}${sources(q)}${mapButton(mapLink(q.id),'별도 지점 지도')}</section>`;
}
function renderPlace(p) {
  const tags = themedPlaces.get(p.id);
  const photo = figure(p);
  const near = places.filter(q=>!areaOnly(p) && p.type!==q.type && nearbyCandidate(q))
    .map(q=>[q,km(p,q)]).sort((a,b)=>a[1]-b[1]).slice(0,3);
  const trips = routes.filter(r=>tripStops(r).includes(p.id));
  const text = p.desc || p.address;
  const directions = areaOnly(p) ? '<div class="actions">'+out(naverPlaceLink(p),'네이버 장소 검색','button solid')+mapButton(mapLink(p.id))+'</div>' : actions(p,p);
  const facts = details([['주소',p.address],[p.type==='camp'?'입실·퇴실':'운영 시간',p.hours],['참고 요금',p.price]]);
  const chipsHtml = chips(tags.map(t=>link(t.url,t.label,'tag')).concat(
    guideTags(p).filter(x=>!x.split(/\s+/).every(word=>tags.some(t=>t.label===word))).slice(0,3).map(x=>`<span>${e(x)}</span>`)));
  return `<div class="intro ${photo?'paired':''}"><div>
    <div class="eyebrow">${icon(svg(p),22)} ${e(area(p))} · ${p.chabak?.kind==='주차장'?'주차 전용':kind(p)}</div>
    <h1>${e(p.name)}</h1>${chipsHtml}<p class="lead">${e(text)}</p>${directions}
    </div>${photo}</div>
    ${limits(p)}
    ${section('방문 정보',facts+info((areaOnly(p)?'지역 단위로만 표시된 곳이에요. 네이버에서 상세 주소를 확인하세요. ':p.approx?'지도 핀은 대략적인 위치예요. ':'')+'운영 시간과 요금, 입장 조건은 출발 전에 시설에 확인해 주세요.'))}
    ${section('후기로 보는 이용 팁',notes(p))}
    ${section('사진과 참고 자료',sources(p))}
    ${chabakExtras.filter(q=>q.chabak.related===p.id).map(extraPoint).join('')}
    ${section('이곳을 지나는 추천코스',cards(trips.map(r=>card(r))))}
    ${near.length===0?'':section(p.type==='sauna'?'가까운 캠핑장':'가까운 사우나',cards(near.map(([q])=>card(q,area(q)+' · '+dist(p,q))))+info('지도 핀 사이의 직선거리예요. 도로를 따라 이동하는 거리는 네이버 길찾기에서 확인하세요.'))}`;
}
function day(r,p,num) {
  const first = num===1;
  const photo = figure(p);
  const label = first?(r.visit?'산책':'캠핑장 1박'):'사우나';
  const title = !first && r.secondName || p.name;
  const specific = first?r.first:r.second;
  const detailsLink = p.courseOnly?'':link(tripUrl(p),'장소 자세히 보기','tag');
  const coast = (r.coast||[]).map(name=>out(naverPlaceLink({...p,name}),name,'tag'));
  return `<section class="day ${photo?'paired':''}" id="day-${num}">
    <div><div class="eyebrow">${icon(first&&r.visit?'pin':p.type,20)} DAY 0${num} · ${label}</div>
    <h2>${e(title)}</h2><p class="address">${e(p.address)}</p>
    <p>${e(specific||p.desc||area(p))}</p>${p.courseOnly?info(p.desc):''}
    ${chips([detailsLink,p.courseOnly?'':out(naverPlaceLink(p),'네이버 지도','tag'),...(first?coast:[])])}
    ${p.courseOnly?sources(p):''}</div>${photo}</section>`;
}
function renderCourse(r) {
  const a=get(r.a), b=get(r.b);
  assert.equal(a.type,'camp');assert.equal(b.type,'sauna');
  const options=[...(r.overnight?[card(get(r.overnight),'첫날 · 별도 예약 캠핑장')]:[]),
    ...(r.alternatives||[]).map(id=>card(get(id),'둘째 날 · 다른 사우나'))];
  return `<div class="intro">
    <div class="eyebrow">${icon('route',20)} ${e(r.area)} · 1박 2일 · ${dist(a,b)}</div>
    <h1>${e(r.title)}</h1>
    <p class="lead">${e(a.name)} → ${e(r.secondName||b.name)}</p>
    ${r.winter?link('/course/theme/winter/','겨울 차박과 사우나','tag'):'<p>'+e(r.desc)+'</p>'}
    ${eq(a,b)?actions(r,a)+info('두 곳이 같은 단지에 있어요. 길찾기는 첫날 도착하는 캠핑장으로 안내해요.'):actions(r,b,a)}</div>
    ${r.visit?'<aside>첫날은 산책이나 관광 일정이에요. 숙박은 따로 예약해 주세요.</aside>':''}
    ${day(r,a,1)}${day(r,b,2)}
    ${section('일정에 맞게 고르세요',cards(options))}
    ${section('출발 전 확인',info('거리 표시는 두 지점 사이의 직선 기준이에요. 실제 이동 경로와 소요 시간은 네이버 지도에서 확인하세요.')+
      (r.guide?out(...r.guide,'tag'):'')+(r.winter?info(winterNote):''))}
    ${section('다른 추천코스',cards(routes.filter(t=>t!==r).sort((x,y)=>km(a,get(x.a))-km(a,get(y.a))).slice(0,3).map(q=>card(q))))}`;
}
function placeSchema(p) {
  const obj = {'@type':'Place',name:p.name,address:p.address,url:absolute(tripUrl(p))};
  if(!p.approx) obj.geo={'@type':'GeoCoordinates',latitude:p.lat,longitude:p.lng};
  return obj;
}
const schema = p => p.title?{'@type':'TouristTrip',name:p.title,
  itinerary:{'@type':'ItemList',itemListElement:[p.a,p.b].map((id,i)=>({
    '@type':'ListItem',position:i+1,item:placeSchema(get(id))
  }))}}:placeSchema(p);
const pages = new Set(), listed = new Set(['/','/about.html','/privacy.html','/terms.html']);
const preview = Boolean(process.env.WORKERS_CI_BRANCH && process.env.WORKERS_CI_BRANCH!=='main');
function page({url,group,title,subtitle,description,body,data,shot,searchable=true,showAd=false}) {
  assert(!pages.has(url) && /^\/(camping|course|sauna)\/([a-zA-Z0-9_-]+\/)*$/.test(url),url);
  pages.add(url);
  if(searchable) listed.add(url);
  const canonical = absolute(url);
  const fullTitle = title+' | 온기맵';
  const desc = clean(description);
  const m = localPhoto(shot)?shot:photos.e19;
  const img = e(absolute(photoUrl(m)));
  const crumbs = [['온기맵','/'],[titles[group],'/'+group+'/']];
  if(url!==crumbs[1][1]) crumbs.push([subtitle,url]);
  const graph = {'@context':'https://schema.org','@graph':[
    {...data,url:canonical,description:desc,...(localPhoto(shot)?{image:img}:{})},
    {'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,href],i)=>({'@type':'ListItem',position:i+1,name,item:absolute(href)}))}
  ]};
  const ad = showAd && searchable && !preview;
  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(fullTitle)}</title>
<meta name="description" content="${e(desc)}">
<meta name="theme-color" content="#fbf6ed">
${searchable && !preview?'':'<meta name="robots" content="noindex,follow">'}
<link rel="canonical" href="${e(canonical)}">
<link rel="icon" href="/assets/ongi.svg">
<link rel="stylesheet" href="/pages.css?v=guide2">
<link rel="alternate" type="application/rss+xml" title="차박 성지와 추천코스" href="/rss.xml">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="온기맵">
<meta property="og:title" content="${e(fullTitle)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${e(canonical)}">
<meta property="og:image" content="${img}">
<meta property="og:image:alt" content="${e(m.caption)} · ${e(m.credit)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">
<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script>
<script src="/pages.js?v=guide3" defer></script>
${ad?adScript+'<script defer src="/sponsor.js?v=guide2"></script>':''}
</head>
<body>
${ad?adTemplate:''}
<header><div class="wrap"><a href="/" class="logo" aria-label="온기맵 처음으로"><img src="/assets/ongi.svg" width="40" height="40" alt="">온기<span>ONGI</span></a>
<nav aria-label="주 메뉴">${nav(group)}</nav></div></header>
<main class="wrap"><div class="tools"><nav aria-label="현재 위치">${crumbs.slice(0,-1).map(([label,u])=>link(u,label)).join(icon('right',12))}${icon('right',12)}<span>${e(crumbs.at(-1)[0])}</span></nav>
<button id="share" hidden>${icon('link',16)}공유</button></div>
${body}
</main>
<footer>${link('/about.html','온기맵 소개')}${link('/about.html#operator','사업자 정보')}${link('/terms.html#copyright','© 2026 ONGI')}</footer>
</body></html>\n`;
  assert(!/undefined|NaN|href=""|고독한사우너/.test(html),url+' invalid content');
  write(url.slice(1)+'index.html',html);
}
for(const p of [...places,...routes]) {
  const group=guideGroup(p);
  const desc=p.title?get(p.a).name+'에서 '+(p.secondName||get(p.b).name)+'까지. '+p.desc:
    p.name+' · '+area(p)+'. '+(p.desc||p.address)+(p.price?' 참고 요금 '+p.price:'');
  page({url:guideLink(p),group,title:area(p)+' '+name(p)+' · '+kind(p),subtitle:name(p),description:desc,
    data:schema(p),shot:hero(p),body:p.title?renderCourse(p):renderPlace(p),searchable:inSearch(p),showAd:true});
}
const winter = {type:'course',slug:'winter',label:'겨울 차박과 사우나',url:'/course/theme/winter/',accepts:r=>r.winter};
const published = [...guideThemes.filter(t=>candidates.some(p=>t.accepts(p))),winter];
const themeMessage = {
  'car-camping':'주차 전용 지점과 산책로도 포함돼요. 방문 후기를 참고하고 차박 가능 구역은 반드시 따로 확인하세요.',
  free:freeCampNotice, winter:winterNote, value:'기록된 요금표에 1만 원 이하 이용권이 있는 곳이에요. 적용 대상과 주말 요금을 확인하세요.',
  'around-the-clock':'24시간 운영 정보가 있는 곳이에요. 욕탕 청소 시간과 심야 이용 조건은 따로 확인하세요.'
};
function directory(group,theme) {
  const url=theme?.url||'/'+group+'/';
  const source=group==='course'?routes:theme?candidates:places;
  const list=source.filter(p=>guideGroup(p)===group && (!theme || theme.accepts(p)));
  if(group==='course') list.sort((a,b)=>Number(!!b.winter)-Number(!!a.winter));
  else list.sort((a,b)=>area(a).localeCompare(area(b),'ko') || a.name.localeCompare(b.name,'ko'));
  const total=list.length+(group==='course'?'개':'곳');
  const title=theme?.label || '전국 '+titles[group];
  const categories=published.filter(t=>t.url.startsWith('/'+group+'/'));
  const desc=themeMessage[theme?.slug] || (group==='course'?
    '첫날에는 캠핑이나 산책을, 이튿날에는 가까운 사우나를 즐기는 1박 2일 여행이에요.':
    group==='sauna'?'온천과 목욕탕, 찜질방을 지역과 테마별로 살펴보세요.':'오토캠핑부터 무료 캠핑까지, 여행지와 이용 조건을 함께 살펴보세요.');
  const regions=[...new Set(list.map(p=>p.region||p.area.split(' ')[0]))].sort((a,b)=>a.localeCompare(b,'ko'));
  const tiles=list.map(p=>{
    const region=p.region||p.area.split(' ')[0];
    const extra=chabakExtras.includes(p);
    const sub=area(p)+(p.title?' · '+(p.visit?'산책 후 사우나':'캠핑 후 사우나'):p.chabak?.kind==='주차장'?' · 주차 전용':extra?' · 별도 지점':'');
    const more=p.title?[...tripStops(p).map(id=>get(id).name),p.secondName,...(p.coast||[])]:[p.address,...(p.aliases||[])];
    return `<li${extra?' id="'+p.id+'"':''} data-region="${e(region)}" data-words="${e(more.join(' '))}">${card(p,sub,extra?mapLink(p.id):guideLink(p))}</li>`;
  });
  const groups = [link('/'+group+'/','전체','tag'+(!theme?' selected':'')),...categories.map(t=>link(t.url,t.label,'tag'+(t===theme?' selected':'')))];
  const mapURL = theme?mapLink(theme===winter?'winter':theme.type+'-'+theme.slug):group==='course'?'/':mapLink(group);
  const body=`<div class="intro"><div class="eyebrow">ONGI · ${titles[group]} ${total}</div>
    <h1>${e(title)}</h1><p>${e(desc)}</p>${chips(groups)}</div>
    <div class="filters"><select id="area" aria-label="지역"><option value="">전국</option>${regions.map(r=>'<option>'+e(r)+'</option>').join('')}</select>
    <input type="search" placeholder="지역 또는 장소 검색" id="find" aria-label="지역 또는 장소 검색">${mapButton(mapURL)}</div>
    <p id="count" role="status">${total}</p><ul id="directory" class="grid">${tiles.join('')}</ul>`;
  page({url,group,title:title+' '+total,subtitle:title,description:title+' '+total+'. '+desc,body,
    data:{'@type':'CollectionPage',name:title},shot:list.map(hero).find(localPhoto)});
}
for(const group of sections) {
  directory(group);
  for(const t of published.filter(t=>t.url.startsWith('/'+group+'/'))) directory(group,t);
}
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
write('sitemap.xml',xml+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  [...listed].map(u=>'  <url><loc>'+e(absolute(u))+'</loc></url>').join('\n')+'\n</urlset>\n');
const feed=[...routes.filter(r=>r.winter),...routes.filter(r=>!r.winter),...candidates.filter(p=>p.chabak)];
write('rss.xml',xml+`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>온기맵 | 차박 성지와 캠핑·사우나 추천 코스</title>
  <link>${origin}/</link>
  <atom:link href="${origin}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>전국 차박 명소의 이용 팁과 캠핑이나 산책 후 사우나에서 쉬는 1박 2일 여행을 소개합니다.</description>
  <language>ko-KR</language>
${feed.map(p=>`  <item>
    <title>[${e(area(p))}] ${e(name(p))}</title>
    <link>${e(absolute(chabakExtras.includes(p)?mapLink(p.id):guideLink(p)))}</link>
    <guid isPermaLink="true">${e(absolute(mapLink(p.id)))}</guid>
    <description>${e(p.desc)}</description>
  </item>`).join('\n')}
</channel></rss>\n`);
// A preview-only page lets reviewers check the real narrow layouts side by side.
if(preview) write('layout-check.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><title>온기맵 화면 점검</title>
<meta name="robots" content="noindex,nofollow"><style>body{display:flex;gap:10px;background:#ddd}iframe{border:none;flex:none;height:830px}</style>
${['/course/rspa047-car032/','/camping/theme/free/','/sauna/spa047/'].map((url,i)=>'<iframe width="'+[360,320,390][i]+'" src="'+url+'" title="화면 '+(i+1)+'"></iframe>').join('')}</html>`);
console.log({places:places.length, courses:routes.length, winter:routes.filter(r=>r.winter).length,
  themes:published.length, generated:pages.size, excluded:places.filter(p=>!inSearch(p)).length, sitemap:listed.size, feed:feed.length});
