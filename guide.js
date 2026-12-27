'use strict';

// Only the selected preview for each facility is loaded. Keep the source
// link available if a provider stops serving its thumbnail.
document.addEventListener('error',event=>{
 const img=event.target;
 if(!img.matches?.('img[data-place-photo]'))return;
 const m=photos[img.dataset.placePhoto];
 if(m?.fallback && !img.dataset.retried){
   img.dataset.retried='1';
   img.src=m.fallback;
   return;
 }
 const row=img.closest('.row-photo');
 if(row){
   row.replaceWith(row.querySelector('.kind'));
   return;
 }
 const shot=img.closest('.trip-image');
 if(shot){img.remove();return}
 const host=img.closest('button[data-picture]')||img;
 const note=document.createElement('p');
 note.className='subtle';
 note.textContent='사진을 불러올 수 없어요. 아래 출처에서 확인해 주세요.';
 host.replaceWith(note);
},true);

function pictureTag(p,decorative=false){
 const m=photos[p.id];
 return `<img data-place-photo="${esc(p.id)}" referrerpolicy="no-referrer" src="${esc(m.file)}" width="${m.width}" height="${m.height}" alt="${decorative?'':esc(m.caption)}" loading="lazy" decoding="async">`;
}
function rowThumb(p){
 const m=photos[p.id], badge=`<span class="kind ${p.type}">${icon(p.chabak?'car':p.type,22)}</span>`;
 if(!m?.file)return badge;
 return `<span class="row-photo ${m.license?.includes('3유형')?'uncut':''}">${pictureTag(p,true)}${badge}</span>`;
}
function galleryLinks(p){
 const m=photos[p.id]||{};
 const search='https://search.naver.com/search.naver?where=image&query='+encodeURIComponent(p.region+' '+p.city+' '+p.name);
 const primary=m.naver?sourceLink(m.naver,'네이버 플레이스 사진'):sourceLink(search,'네이버 사진 검색');
 return `<div class="gallery-links">${primary}${m.gallery?sourceLink(m.gallery,m.galleryLabel):''}</div>`;
}
function creditLine(m){
 const link=(url,text)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(text)}</a>`;
 if(m.external)return `<figcaption>${esc(m.caption)}<br>${link(m.record,m.credit+'에서 사진 보기')}</figcaption>`;
 return `<figcaption>${esc(m.caption)}<br>${link(m.record||m.source,m.credit)} · ${link(m.licenseUrl,m.license)}${m.record?' · '+link(m.source,'원본'):''}</figcaption>`;
}
function placePhoto(p){
 const m=photos[p.id];
 if(!m?.file)return galleryLinks(p);
 return `<figure class="place-photo">
   <button data-picture="${p.id}" aria-label="${esc(m.caption)} 크게 보기">${pictureTag(p)}<span>${icon('fit',17)}</span></button>
   ${creditLine(m)}</figure>${galleryLinks(p)}`;
}
function photoDialog(p){
 const m=photos[p.id];if(!m?.file)return;
 dialog.innerHTML=modalTop(esc(p.name))+`<div class="dialog-body"><figure class="enlarged">${pictureTag(p)}${creditLine(m)}</figure>${galleryLinks(p)}</div>`;
 dialog.showModal();
}
function photo(r,interactive=false){
 const stops=[get(r.a),get(r.b)].filter(p=>photos[p.id]?.file);
 const tag=interactive?'button':'span';
 const distance=dist(get(r.a),get(r.b)).replace('약 ','');
 const label=`<span class="place-label">${icon('pin',14)}${esc(r.area)}${interactive?'':`<span class="leg-length">${esc(distance)}</span>`}</span>`;
 if(!stops.length)return `<span class="journey">${label}<span>${icon('camp',28)}${icon('right',16)}${icon('sauna',28)}</span></span>`;
 const pair=stops.length===2;
 const singleUncut=!pair&&photos[stops[0].id].license?.includes('3유형');
 const ratio=stops.reduce((x,p)=>x+photos[p.id].width/photos[p.id].height,0);
 return `<span class="landscape ${pair?'duo':singleUncut?'uncut':'solo'}" style="--ratio:${ratio}">
   ${stops.map(p=>{
     const m=photos[p.id];
     return `<${tag} class="trip-image" style="flex:${m.width/m.height}" ${interactive?'data-picture="'+p.id+'" aria-label="'+esc(m.caption)+' 크게 보기"':''}>
        ${pictureTag(p)}<span class="shot-label">${icon(p.type,14)}${esc(shortNames[p.id]||p.name)}</span>
     </${tag}>`;
   }).join('')}${label}
 </span>`;
}
function coursePhotos(a,b){
 return `<details class="photo-sources"><summary>사진과 출처 보기</summary>${[a,b].map(p=>{
   const m=photos[p.id];
   return `<div><strong>${esc(p.name)}</strong>${m?.file?'<figure>'+creditLine(m)+'</figure>':''}${galleryLinks(p)}</div>`;
 }).join('')}</details>`;
}
function campNotes(p){
 const d=p.auto;if(!d)return '';
 const facts=[
   ['경관',d.scene],['추천 대상',d.who],[d.campNo?'고캠핑 운영 계절':'운영 계절',d.season],['주요 시설',d.facilities],
   ['카라반·트레일러·반려동물',d.limits],['방문 전 참고',d.notes],
   ['고캠핑 등록명',d.nameNote?d.registryName:''],['고캠핑 주소',d.mapAddress],['후기 속 주소',d.reviewAddress]
 ].filter(([,v])=>v);
 return `<section class="camp-notes">
    <h3>${p.inactive?'이전 시설 정보':'캠핑장 이용 팁'}</h3>
    ${p.chabak?`<p>${esc(d.summary||p.desc)}</p>`:''}
    <dl>${facts.map(([label,v])=>`<div><dt>${label}</dt><dd>${esc(v.replace(/\s*[;/]\s*/g,' · '))}</dd></div>`).join('')}</dl>
    <p class="end-note">${p.inactive?'이전 이용자들의 후기예요. 현재 이용 조건과 다를 수 있어요.':'후기와 시설 안내를 바탕으로 정리했어요. 반려동물 동반과 차량 진입 조건은 예약 전에 확인해 주세요.'}</p>
    <h4>후기와 참고 자료</h4>
    ${reviewLinks(d)}
 </section>`;
}
function reviewLinks(d){
 return `<div class="review-links">${d.links.map((l,i)=>sourceLink(l.href,l.label+(d.links.filter(t=>t.label===l.label).length>1?' '+(d.links.slice(0,i+1).filter(t=>t.label===l.label).length):''))).join('')}</div>`;
}
function saunaNotes(p){
 const d=p.spa;
 const fields=[['유형',d.kind],['추천 대상',d.who],['주요 시설',d.facilities],['수면·심야 이용',d.nights],['방문 전 참고',d.notes]];
 return `<section class="camp-notes spa-notes"><h3>사우나 이용 팁</h3>
  <dl>${fields.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value.replaceAll(';',' ·'))}</dd></div>`).join('')}</dl>
  <p class="end-note">이용 후기를 바탕으로 정리했어요. 심야 입장과 수면실 이용 여부, 추가 요금은 방문 전에 시설에 확인해 주세요.</p>
  <h4>후기와 참고 자료</h4>${reviewLinks(d)}
 </section>`;
}
function reviewIntro(p){
 const d=p.spa||p.auto;
 if(!d)return `<p class="description">${esc(p.desc)}</p>`;
 return `${d.summary?`<p class="description">${esc(p.desc)}</p>`:''}<div class="camp-summary"><strong>${p.inactive?'과거 ':''}후기 요약</strong><p>${esc(d.summary||p.desc)}</p></div>`;
}
function bathListBar(data){
 return `<section class="baths-head">
   <div class="baths-tabs" role="group" aria-label="지역별 사우나 모음">${bathLists.map(list=>
     `<button data-list="${list.link}" aria-pressed="${state.theme===list.theme}">${list.theme}</button>`
   ).join('')}</div>
   <p>사우나와 목욕탕, 세신샵을 지역별로 모았어요.</p>
   <div><span>지도 ${data.length}곳</span><button data-action="all-saunas">전체 사우나 보기</button></div>
 </section>`;
}
const campReviewCount=places.filter(p=>p.auto).length;
const saunaReviews='사우나 후기 200곳',campReviews=`오토캠핑 후기 ${campReviewCount}곳`,chabakTheme='차박 성지';
function chabakBadge(p){
 if(!p.chabak)return '';
 const text=p.chabak.kind==='주차장'?'주차 전용':chabakExtras.includes(p)?'별도 지점':state.theme===chabakTheme?p.chabak.kind:chabakTheme;
 return `<em class="car-label">${esc(text)}</em>`;
}
function carCollectionBar(){
 const available=matchingPlaces();
 const active=selectedCarGroup();
 const tabs=chabakGroups.map(g=>{
   const count=available.filter(g.accept).length;
   return `<button data-car-group="${g.key}" aria-pressed="${active===g}" ${count?'':'disabled'}>${g.label} <b>${count}</b></button>`;
 }).join('');
 const paused=available.filter(p=>active.accept(p)&&p.inactive).length;
 const msg=active.key==='extra'?'기본 캠핑장 목록과 별도로 표시하는 지점이에요. 장소마다 이용 가능한 구역을 확인해 주세요.':active.key==='main'?'캠핑장 목록에서 차박 후기를 볼 수 있는 장소예요.':'후기는 방문 당시의 기록이에요. 차박 가능 여부는 현장에서 확인해 주세요.';
 return `<section class="car-head">
  <div class="car-tabs" role="group" aria-label="차박 성지 구분">${tabs}</div>
  <p>${msg}${paused?' 휴장·운영 종료 등 '+paused+'곳은 목록에만 표시해요.':''}</p>
  <button class="all-camps" data-action="all-camps">${icon('camp',16)} 전체 캠핑장 보기</button>
 </section>`;
}
function carReview(p){
 const c=p.chabak;
 const pair=c.related?get(c.related):null;
 const note=c.kind==='주차장'?'주차 전용':p.inactive?'이전 이용 안내':c.kind==='강변'||c.kind==='해변'?'현장 확인':'방문 전 확인';
 const rule=c.kind==='주차장'?['https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1025436671','주차장 이용 규정']:
   c.kind==='해변'?['https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033791201','해수욕장 이용 규정']:null;
 return `<section class="car-review" aria-label="차박 후기와 이용 팁">
   <div class="camp-summary">
    <strong>${icon('car',18)} 차박 후기 요약</strong>
    <p>${esc(c.summary||p.desc)}</p>
    ${reviewLinks(c)}
   </div>
   <div class="car-tip"><strong>${esc(note)}</strong> ${esc(c.tip)}
   ${c.guide?sourceLink(c.guide,'차박 허용 구역'):rule?sourceLink(...rule):''}</div>
   ${pair?pairedPlace(p,pair,!!c.related):''}
 </section>`;
}
function pairedPlace(origin,pair,showCamp){
 return `<button type="button" class="car-pair" data-open="${pair.id}">
   ${icon(showCamp?'camp':'car',21)}
   <span><small>${showCamp?'같은 여행지의 캠핑장':'같은 여행지의 별도 차박 지점'} · ${esc(dist(origin,pair))}</small>
   <strong>${esc(pair.name)}${pair.inactive?' · '+esc(pair.inactive.label):''}</strong></span>
   ${icon('right',17)}</button>`;
}
function collectionBar(data){
 if(state.theme===chabakTheme)return carCollectionBar();
 if(state.theme==='무료 캠핑')return '<p class="winter-note">'+freeCampNotice+'</p>';
 if(bathList(state.theme))return bathListBar(data);
 if(state.theme===saunaReviews)return `<div class="collection-bar"><span>${icon('sauna',18)}${state.area} · 후기와 이용 팁</span><button data-action="all-saunas">전체 사우나 ${icon('right',14)}</button></div>`;
 if(state.category==='sauna'&&!state.q&&state.theme==='모든 테마'&&state.area==='전국'&&state.view!=='new')return `<button class="collection-bar enter" data-action="spa200"><span>${icon('sauna',18)} ${saunaReviews}</span>살펴보기 ${icon('right',14)}</button>`;
 const paused=data.filter(p=>p.inactive).length;
 const note=paused?`<span class="collection-note">휴장·휴업·운영 종료 ${paused}곳은 목록에만 표시해요.</span>`:'';
 if(state.theme===campReviews)return `<div class="collection-bar"><span>${icon('camp',18)}${state.area} · 후기와 이용 팁</span><button data-action="all-camps">전체 캠핑장 ${icon('right',14)}</button>${note}</div>`;
 if(state.category==='camp'&&!state.q&&state.theme==='모든 테마'&&state.area==='전국')return `<div class="camp-collections">
   <button class="collection-bar enter" data-action="chabak"><span>${icon('car',19)} ${chabakTheme} ${chabakPlaces.length}곳</span>살펴보기 ${icon('right',14)}</button>
   <button class="collection-bar enter" data-action="free-camping"><span>${icon('camp',18)} 무료 캠핑 ${places.filter(p=>p.freeCamp).length}곳</span>살펴보기 ${icon('right',14)}</button>
   <button class="collection-bar enter" data-action="auto200"><span>${icon('camp',18)} ${campReviews}</span>살펴보기 ${icon('right',14)}</button>
  </div>`;
 return '';
}
