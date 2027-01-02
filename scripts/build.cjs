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
const inSearch = p => !p.inactive && !areaOnly(p) && !!(p.desc?.trim() || p.address?.trim());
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
const figure = (p,lazy=false) => {
  const m = image(p);
  if (!m) return '';
  const credit = [out(m.record || m.source,m.credit||'사진 출처'),out(m.licenseUrl,m.license),m.record&&!m.external&&out(m.source,'원본')].filter(Boolean);
  return `<figure><div class="frame${m.license?.includes('3유형')?' full':''}">
    <img ${lazy?'loading="lazy" decoding="async" ':''}referrerpolicy="no-referrer" src="${e(photoUrl(m))}" alt="${e(m.caption||p.name)}" width="${Number(m.width)||600}" height="${Number(m.height)||410}"${web(m.fallback)?' data-fallback="'+e(m.fallback)+'"':''}>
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
const nearbyTerm = p => p.type==='camp'?'근처 사우나':'근처 캠핑장';
function visitGuide(p) {
  const {spa,auto,chabak}=p;
  const tags=guideTags(p);
  const fields=[
    ['유형',spa?.kind || chabak?.kind || kind(p)],
    ['주요 시설',spa?.facilities || auto?.facilities],
    ['시설 특징',!spa && !auto && tags.join(' · ')],
    ['추천 대상',spa?.who || auto?.who],
    ['심야·수면',spa?.nights],['경관',auto?.scene],['운영 계절',auto?.season],
    ['차량·반려동물',auto?.limits],['고캠핑 등록명',auto?.nameNote && auto.registryName],
    ['고캠핑 주소',auto?.mapAddress],['후기 속 주소',auto?.reviewAddress]
  ];
  const summary=[...new Set([spa?.summary,auto?.summary,chabak?.summary].filter(t=>t&&t!==p.desc))];
  const tips=[spa?.notes,auto?.notes,spa?.positionNote,auto?.positionNote].filter(Boolean);
  const context=[...tags,p.desc,p.name].join(' ');
  if(p.type==='sauna'){
    if(/예약|프라이빗|개인실/.test(context)) tips.push('예약 시간에 탈의와 샤워 시간이 포함되는지 확인해 두세요.');
    if(/수영복|혼성|풀장|수영장/.test(context)) tips.push('물놀이 구역의 수영복·수모 규정과 대여 여부를 확인하세요.');
    if(/찜질|숯가마|한증막/.test(context)) tips.push('목욕만 할 때와 찜질까지 이용할 때의 요금, 찜질복 대여료를 비교해 보세요.');
    if(!tips.length) tips.push('마지막 입장 시간과 정기 휴무일을 확인하세요. 수건과 세면도구 제공 여부도 미리 물어보세요.');
  } else if(!chabak || auto) {
    if(/데크/.test(context+' '+auto?.facilities)) tips.push('텐트 바닥 크기를 데크 규격과 비교하고 데크용 팩을 준비하세요.');
    else if(/글램핑|카라반/.test(context)) tips.push('침구와 취사도구 제공 범위, 바비큐 추가 비용을 예약 전에 확인하세요.');
    else tips.push('예약 전 사이트 크기와 차량 진입 가능 여부, 전기 사용 한도를 확인하세요.');
  } else tips.push('현장 표지판과 지자체 공지를 먼저 확인하세요. 주차가 가능해도 숙박이나 취사가 제한될 수 있어요.');
  if(p.approx) tips.push('위치는 대략적으로 표시돼요. '+p.name+'의 실제 입구를 지도에서 확인한 뒤 출발하세요.');
  const reviews=[...(p.reviews||[]),...(spa?.links||[]),...(auto?.links||[]),...(chabak?.links||[])];
  return section('시설 정보',details(fields)+(!spa?.facilities&&!auto?.facilities?info('세부 시설과 이용 가능 여부는 방문 전 시설에 문의해 주세요.'):''))
    +section('방문 꿀팁',summary.map(t=>`<p>${e(clean(t))}</p>`).join('')+
      `<ul class="tips">${tips.map(t=>`<li>${icon('check',18)}<span>${e(clean(t))}</span></li>`).join('')}</ul>`+
      chips(reviews.slice(0,3).map((l,i)=>out(l.href,(l.label||'방문 기록')+' '+(i+1),'tag'))));
}
function linkedTrip(p,near,trips) {
  if(trips.length) return trips.map(r=>`<div class="journey"><small>${e(r.area)} · 1박 2일</small>
    <h3>${e(r.title)}</h3><p>${e(get(r.a).name)} → ${e(r.secondName||get(r.b).name)} · ${dist(get(r.a),get(r.b))}</p>
    ${link(guideLink(r),'코스 자세히 보기','button solid')}</div>`).join('');
  if(!near.length) {
    const regional=routes.filter(r=>[get(r.a),get(r.b)].some(q=>q.region===p.region)).slice(0,3);
    return info('이 장소는 지역만 확인돼 거리순으로 연결하기 어려워요. '+(regional.length?p.region+' 지역의 다른 코스를 살펴보세요.':'전국 추천 코스를 살펴보세요.'))+
      (regional.length?cards(regional.map(r=>card(r))):link('/course/','추천 코스 보기','button'));
  }
  const q=near[0][0];
  const [a,b]=p.type==='camp'?[p,q]:[q,p];
  const walk=a.chabak&&!a.auto&&!a.freeCamp;
  const same=eq(a,b);
  return `<div class="journey"><small>거리 기준 제안 · ${same?'같은 위치':dist(a,b)}</small>
    <h3>${walk?'산책 후 사우나':'캠핑 후 사우나'}</h3>
    <div class="stops">${[a,b].map((stop,i)=>`<div>${icon(svg(stop),21)}${stop===p?e(stop.name):link(tripUrl(stop),stop.name)}</div>`).join('')}</div>
    <p>${walk?'산책을 위한 방문 지점이에요. 숙박 가능 여부는 별도로 확인하세요.':'캠핑장을 나서는 시간에 맞춰 사우나 입장 시간을 확인하세요.'}
    ${a.approx||b.approx?'대략적인 위치가 포함돼 있어요. 출발 전 주소를 확인하세요.':''}</p>
    ${same?mapButton(mapLink(p.id)):out(naverDrive(a,b),'네이버 경로 보기','button solid')}</div>`;
}
// These records show surrounding scenery rather than the facility itself.
const sceneryOnly=new Set(['car005','car011','car014','car024','car031','car040']);
function album(p) {
  const m=photos[p.id];
  const shot=image(p)&&!sceneryOnly.has(p.id)
    ? `<div class="shot">${figure(p,true)}</div>`
    : info('등록된 시설 사진이 없어요. 아래 링크에서 사진을 찾아보세요.');
  return `<div class="album">${shot}${chips([
    out(m?.naver||imageSearch(p),m?.naver?'네이버 플레이스 사진':'네이버 사진 검색','tag'),
    out(m?.gallery,m?.galleryLabel,'tag'),out(p.auto?.reference,'고캠핑 시설 사진','tag')
  ])}</div>`;
}
function visitLinks(p) {
  const m=photos[p.id];
  const official=p.officialUrl || (/^공식 (홈페이지|호텔)/.test(m?.galleryLabel)?m.gallery:null);
  const place=m?.naver?.match(/^https:\/\/m\.place\.naver\.com\/place\/\d+\//)?.[0];
  const direct=p.placeUrl || (place && place+'home');
  return chips([
    out(official,'공식 홈페이지','tag'),
    out(direct||naverPlaceLink(p),direct?'네이버 플레이스':'네이버 장소 검색','tag'),
    out(p.priceSource,'요금 안내','tag'),
    ...(p.visitSources||[]).map(([url,label])=>out(url,label,'tag')),
    !official && !p.visitSources?.some(([url])=>url===p.source) ? out(p.source,'장소 정보 출처','tag') : ''
  ]);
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
const badge = p => `<span class="badge">${icon(svg(p),21)}</span>`;
function nearbyThumb(p) {
  const m=image(p);
  if(!m) return badge(p);
  return `<span class="near-thumb${m.license?.includes('3유형')?' full':''}">
    <img alt="" width="72" height="60" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${e(photoUrl(m))}"${web(m.fallback)?' data-fallback="'+e(m.fallback)+'"':''}>
    ${badge(p)}</span>`;
}
const card = (p,sub=area(p),url=tripUrl(p),visual=badge(p)) => `<a class="card ${guideGroup(p)}" href="${e(url)}">${visual}<span><small>${e(sub)}</small><b>${e(name(p))}</b></span>${icon('right',16)}</a>`;
const cards = items => items.length?`<div class="grid">${items.join('')}</div>`:'';
function extraPoint(q) {
  return `<section id="${q.id}" class="block"><span class="eyebrow">같은 여행지의 별도 지점</span><h2>${e(q.name)}</h2>
    <p>${e(q.address)}</p>${limits(q)}${sources(q)}${mapButton(mapLink(q.id),'별도 지점 지도')}</section>`;
}
function renderPlace(p) {
  const tags = themedPlaces.get(p.id);
  const photo = sceneryOnly.has(p.id)?'':figure(p);
  const gallery = link('#photos','사진 갤러리','gallery');
  const near = places.filter(q=>!areaOnly(p) && p.type!==q.type && nearbyCandidate(q))
    .map(q=>[q,km(p,q)]).sort((a,b)=>a[1]-b[1]).slice(0,3);
  const trips = routes.filter(r=>tripStops(r).includes(p.id));
  const search = out(naverPlaceLink(p),'네이버 장소 검색',areaOnly(p)?'button solid':'button');
  const directions = areaOnly(p)?search+mapButton(mapLink(p.id)):
    '<a class="button solid" target="_blank" rel="noopener noreferrer" href="'+e(naverDrive(null,p))+'">'+icon('route',19)+'네이버 길찾기</a>'+search;
  const facts = [['pin','주소',p.address],['clock',p.type==='camp'?'입실·퇴실':'운영 시간',p.hours],['price','참고 요금',p.price || (p.freeCamp?'무료 · 지정 구간에 한함':'')]]
    .filter(([, ,value])=>value).map(([key,label,value])=>`<div><dt>${icon(key,18)}${label}</dt><dd>${e(clean(value))}</dd>
      ${key==='pin'?`<button id="copy-address" hidden>${icon('copy',17)}<span aria-live="polite">복사</span></button>`:''}</div>`).join('');
  const chipsHtml = chips(tags.map(t=>link(t.url,t.label,'tag')).concat(
    guideTags(p).filter(x=>!x.split(/\s+/).every(word=>tags.some(t=>t.label===word))).slice(0,3).map(x=>`<span>${e(x)}</span>`)));
  return `<div class="intro place ${photo?'with-photo':''}">
    <div class="place-heading"><div class="eyebrow">${icon(svg(p),22)} ${e(area(p))} · ${p.chabak?.kind==='주차장'?'주차 전용':kind(p)}
    <button id="favorite" data-id="${e(p.id)}" hidden aria-pressed="false">${icon('bookmark',19)}<span>저장</span></button></div>
    <h1>${e(p.name)}</h1>${chipsHtml}</div>
    ${photo}
    <div class="place-info"><div class="place-links">${areaOnly(p)?'':mapButton(mapLink(p.id),'온기맵에서 보기')}${gallery}</div>
    <div class="actions">${directions}</div>
    ${p.desc?`<p class="lead">${e(p.desc)}</p>`:''}</div></div>
    ${limits(p)}
    ${section('방문 정보','<dl id="visit" class="visit">'+facts+'</dl>'+visitLinks(p)+info((areaOnly(p)?'지역 단위로만 표시된 곳이에요. 네이버에서 상세 주소를 확인하세요. ':p.approx?'지도 핀은 대략적인 위치예요. ':'')+'운영 시간과 요금, 입장 조건은 출발 전에 시설에 확인해 주세요.'))}
    ${visitGuide(p)}
    <section class="block" id="photos"><h2>사진 갤러리</h2>${album(p)}</section>
    ${section('연계 코스',linkedTrip(p,near,trips))}
    ${chabakExtras.filter(q=>q.chabak.related===p.id).map(extraPoint).join('')}
    ${near.length===0?link(p.type==='sauna'?'/camping/':'/sauna/',nearbyTerm(p)+' 찾기','button'):section(nearbyTerm(p),cards(near.map(([q])=>card(q,area(q)+' · '+dist(p,q),tripUrl(q),nearbyThumb(q))))+info('지도 핀 사이의 직선거리예요. 도로를 따라 이동하는 거리는 네이버 길찾기에서 확인하세요.'))}
    ${section('참고 자료',sources(p))}`;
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
  if(guideTags(p).length) obj.keywords=guideTags(p);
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
  const m = localPhoto(shot)?shot:{file:'assets/ongi.svg',caption:'온기맵',credit:'ONGI'};
  const img = absolute(photoUrl(m));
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
${searchable && !preview?'<meta name="robots" content="max-image-preview:large">':'<meta name="robots" content="noindex,follow">'}
<link rel="canonical" href="${e(canonical)}">
<link rel="icon" href="/assets/ongi.svg">
<link rel="stylesheet" href="/pages.css?v=gallery5">
<link rel="alternate" type="application/rss+xml" title="차박 성지와 추천코스" href="/rss.xml">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="온기맵">
<meta property="og:title" content="${e(fullTitle)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${e(canonical)}">
<meta property="og:image" content="${e(img)}">
<meta property="og:image:alt" content="${e(m.caption)} · ${e(m.credit)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${e(img)}">
<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script>
<script src="/pages.js?v=gallery5" defer></script>
${ad?adScript+'<script defer src="/sponsor.js?v=guide2"></script>':''}
</head>
<body>
${ad?adTemplate:''}
<header><div class="wrap"><a href="/" class="logo" aria-label="온기맵 처음으로"><img src="/assets/ongi.svg" width="40" height="40" alt="">온기<span>ONGI</span></a>
<nav aria-label="주 메뉴">${nav(group)}</nav></div></header>
<main class="wrap"><div class="tools"><nav aria-label="현재 위치">${crumbs.slice(0,-1).map(([label,u])=>u==='/' && data['@type']!=='CollectionPage'
    ? `<a href="/" id="home-back">${icon('left',16)}홈으로</a>` : link(u,label)).join(icon('right',12))}${icon('right',12)}<span>${e(crumbs.at(-1)[0])}</span></nav>
<button id="share" hidden>${icon('link',16)}공유</button></div>
${body}
</main>
<footer>${link('/about.html','온기맵 소개')}${link('/about.html#operator','사업자 정보')}${link('/terms.html#copyright','© 2026 ONGI')}</footer>
</body></html>\n`;
  assert(!/undefined|NaN|href=""|고독한사우너/.test(html),url+' invalid content');
  write(url.slice(1)+'index.html',html);
}
for(const p of [...candidates,...routes]) {
  const group=guideGroup(p);
  const features=p.title?'':guideTags(p).slice(0,3).join(' · ');
  const desc=p.title?get(p.a).name+'에서 '+(p.secondName||get(p.b).name)+'까지. '+p.desc:
    area(p)+' '+p.name+' · '+(features?features+'. ':'')+(areaOnly(p)?'지역별 연계 코스와 '+nearbyTerm(p)+' 찾기. ':'시설 정보와 방문 꿀팁, '+nearbyTerm(p)+' 연계 코스를 확인하세요. ')+(p.desc||p.address)+(p.price?' 참고 요금 '+p.price:'');
  page({url:guideLink(p),group,title:area(p)+' '+name(p)+' · '+(p.title?kind(p):(p.chabak?.kind||kind(p))+' 정보와 '+nearbyTerm(p)),subtitle:name(p),description:desc,
    data:schema(p),shot:hero(p),body:p.title?renderCourse(p):renderPlace(p),searchable:inSearch(p),showAd:!!p.desc?.trim()});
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
    return `<li${extra?' id="'+p.id+'"':''} data-region="${e(region)}" data-words="${e(more.join(' '))}">${card(p,sub,guideLink(p))}</li>`;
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
