'use strict';

// Each photo belongs to one facility. External galleries never supply image bytes.
function pictureTag(p,decorative=false){
 const m=photos[p.id];
 return `<img src="${esc(m.file)}" width="${m.width}" height="${m.height}" alt="${decorative?'':esc(m.caption)}" loading="lazy" decoding="async">`;
}
function rowThumb(p){
 const m=photos[p.id], badge=`<span class="kind ${p.type}">${icon(p.type,22)}</span>`;
 if(!m?.file)return badge;
 return `<span class="row-photo ${m.license==='공공누리 제3유형'?'uncut':''}">${pictureTag(p,true)}${badge}</span>`;
}
function galleryLinks(p){
 const m=photos[p.id]||{};
 const search='https://search.naver.com/search.naver?where=image&query='+encodeURIComponent(p.region+' '+p.city+' '+p.name);
 const primary=m.naver?sourceLink(m.naver,'네이버 플레이스 사진'):sourceLink(search,'네이버 사진 검색');
 return `<div class="gallery-links">${primary}${m.gallery?sourceLink(m.gallery,m.galleryLabel):''}</div>`;
}
function creditLine(m){
 const link=(url,text)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(text)}</a>`;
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
 const singleUncut=!pair&&photos[stops[0].id].license==='공공누리 제3유형';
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
const saunaReviews='사우나 후기 200곳',campReviews='오토캠핑 후기 200곳';
function collectionBar(data){
 if(bathList(state.theme))return bathListBar(data);
 if(state.theme===saunaReviews)return `<div class="collection-bar"><span>${icon('sauna',18)}${state.area} · 후기와 이용 팁</span><button data-action="all-saunas">전체 사우나 ${icon('right',14)}</button></div>`;
 if(state.category==='sauna'&&!state.q&&state.theme==='모든 테마'&&state.area==='전국'&&state.view!=='new')return `<button class="collection-bar enter" data-action="spa200"><span>${icon('sauna',18)} ${saunaReviews}</span>살펴보기 ${icon('right',14)}</button>`;
 const paused=data.filter(p=>p.inactive).length;
 const note=paused?`<span class="collection-note">휴장·휴업·운영 종료 ${paused}곳은 목록에만 표시해요.</span>`:'';
 if(state.theme===campReviews)return `<div class="collection-bar"><span>${icon('camp',18)}${state.area} · 후기와 이용 팁</span><button data-action="all-camps">전체 캠핑장 ${icon('right',14)}</button>${note}</div>`;
 if(state.category==='camp'&&!state.q&&state.theme==='모든 테마'&&state.area==='전국')return `<button class="collection-bar enter" data-action="auto200"><span>${icon('camp',18)} ${campReviews}</span>살펴보기 ${icon('right',14)}</button>`;
 return '';
}
