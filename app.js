'use strict';
const $=s=>document.querySelector(s);
const phoneLayout=matchMedia('(max-width: 800px)');
const mobile=()=>phoneLayout.matches;
const elPane=$('#pane'),content=$('#pane-content'),dialog=$('#dialog'),search=$('#search'),listBtn=$('#listbtn');
const discovery=content.innerHTML;
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
// Keep the separate stops searchable and bookmarkable without inflating
// the ordinary campground list or reusing an existing campground's pin.
const catalog=[...places,...chabakExtras];
const chabakPlaces=catalog.filter(p=>p.chabak);
const chabakGroups=[
 {key:'all',label:'전체',link:'chabak',accept:()=>true},
 {key:'main',label:'기본 목록',link:'chabak-main',accept:p=>!chabakExtras.includes(p)},
 {key:'extra',label:'별도 지점',link:'chabak-extra',accept:p=>chabakExtras.includes(p)}
];
const selectedCarGroup=()=>chabakGroups.find(g=>g.key===state.carGroup)||chabakGroups[0];
const rows=new Map([...catalog,...courseStops,...routes].map(p=>[p.id,p]));
const get=id=>rows.get(id);
const typeWord={sauna:'사우나',camp:'캠핑장',all:'전체'};
const regions=['전국','서울','경기','인천','강원','충북','충남','대전','세종','전북','전남','광주','경북','경남','대구','울산','부산','제주'];
const bathLists=[
 {key:'domestic',link:'baths',label:'전국'},
 {key:'capital',link:'seoul-bundang',label:'서울·분당'}
].map(list=>({...list,theme:list.label+' '+places.filter(p=>p.bathLists?.includes(list.key)).length+'곳'}));
const bathList=theme=>bathLists.find(list=>list.theme===theme);
const themes=['모든 테마',...bathLists.map(list=>list.theme),saunaReviews,'찜질방 50선',campReviews,
 ...guideThemes.filter(t=>catalog.some(p=>t.accepts(p))).map(t=>t.label)];
function themeType(label){
 if(bathList(label)||label===saunaReviews||label==='찜질방 50선')return 'sauna';
 if(label===campReviews)return 'camp';
 return guideThemes.find(t=>t.label===label)?.type;
}
function inTheme(p,label){
 if(label==='모든 테마')return true;
 const list=bathList(label);
 if(list)return p.bathLists?.includes(list.key);
 if(label===saunaReviews)return !!p.spa;
 if(label===campReviews)return !!p.auto;
 if(label==='찜질방 50선')return p.collection==='jjim50';
 return themeLabels(p).includes(label);
}
const topic=p=>[p.name,...guideTags(p),p.desc].join(' ');
const compact=q=>q.toLowerCase().replace(/[\s·&()\-]/g,'').replace(/찝질/g,'찜질');
const fullRegion={충북:'충청북도',충남:'충청남도',전북:'전라북도 전북특별자치도',전남:'전라남도',경북:'경상북도',경남:'경상남도',강원:'강원도 강원특별자치도',경기:'경기도',제주:'제주도 제주특별자치도'};
const reviewCategory=theme=>theme==='무료 캠핑'?'camp':(bathList(theme)||theme===saunaReviews)?'sauna':[campReviews,chabakTheme].includes(theme)?'camp':null;
function matches(p,q){
 const d=p.auto;
 if(['무료캠핑','무료캠핑장','무료야영장'].includes(compact(q)))return !!p.freeCamp;
 if(['차박',compact(chabakTheme),compact(chabakTheme)+chabakPlaces.length+'곳'].includes(compact(q)))return !!p.chabak;
 const camping=d?[campReviews,'오토캠핑 '+campReviewCount,'오토캠핑 200',d.name,d.area,d.registryName,d.address,d.mapAddress,d.who,d.scene,d.facilities,d.summary].join(' '):'';
 const b=p.spa;
 const bathing=b?[saunaReviews,'사우나 200','찜질방 200',b.name,b.area,b.city,b.registryName,b.address,b.who,b.kind,b.facilities,b.nights,b.summary].join(' '):'';
 const text=compact([...themeLabels(p),...(p.aliases||[]),...(p.areaNames||[]),bathing,p.chabak?[chabakTheme,p.chabak.kind,p.city.replace(/[군시구]$/,''),p.name].join(' '):'',p.region,fullRegion[p.region]||'',p.city,p.address,p.name,camping,typeWord[p.type],p.type==='camp'?'야영장 캠핑':'사우나',...guideTags(p),p.desc,p.collection==='jjim50'?'찜질방 50선':'',p.detox?'디지털 디톡스 휴대폰 보관':'' ,newSpot(p)?'신상 신규':''].join(' '));
 return q.trim().split(/\s+/).every(word=>{
   if(word==='사우나')return p.type==='sauna';
   if(['캠핑장','야영장','캠핑'].includes(word))return p.type==='camp';
   return text.includes(compact(word))
 });
}
const regionOrder=p=>regions.includes(p.region)?regions.indexOf(p.region):regions.length;
const areaText=p=>p.region===p.city||p.city==='지점 미확인'?p.region:p.region+' '+p.city;
const newSpot=p=>p.type==='sauna'&&p.opened>='2025'&&!!p.openSource;
const sourceLink=(url,label)=>`<a class="source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('link',15)}${esc(label)}</a>`;
const dist=(a,b)=>km(a,b)<.05?'같은 단지':'직선 '+kmText(km(a,b));
const tripLength=r=>km(get(r.a),get(r.b));
const courseGroups=[
 {key:'all',label:'전체',list:routes},
 {key:'winter',label:'겨울 차박',list:routes.filter(r=>r.winter)},
 {key:'newcourses',label:'새 코스',list:routes.filter(r=>r.recent)},
 {key:'shortcourses',label:'직선 5km 이내',list:routes.filter(r=>tripLength(r)<=5).sort((p,q)=>tripLength(p)-tripLength(q))}
];
for(const g of courseGroups)g.stops=new Set(g.list.flatMap(tripStops));
const currentGroup=()=>courseGroups.find(g=>g.key===state.courseView);
let saved=new Set(),stored=true;
try{saved=new Set(JSON.parse(localStorage.getItem('ongi-favorites-v1')||'[]').filter(id=>get(id)))}catch{stored=false}
let toastTimer;
function toast(message){
 const box=$('#toast');box.textContent=message;box.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('on'),2800);
}
let state={view:'home',category:'all',area:'전국',theme:'모든 테마',q:'',focus:null,offset:0,courseView:'all'};
let stack=[],draft={},searchTimer;
const atlas=createNaverMap(id=>openItem(id),toast);
// Only category clicks opt into distance sorting. Never put coordinates in the
// URL, bookmarks or navigation history. A pending fix can serve both categories.
let proximity={status:'idle'};
const nearbyList=()=>state.nearby&&!state.focus&&(state.view==='list'||state.view==='new');
const positionMessages={
 pending:'내 위치를 확인하고 있어요.',
 denied:'가까운 순으로 보려면 위치 권한을 허용해 주세요.',
 unavailable:'현재 위치를 확인할 수 없어요.',
 timeout:'위치 확인이 지연되고 있어요.',
 unsupported:'이 브라우저에서는 위치를 확인할 수 없어요.'
};
function requestPosition({center=false,fresh=false}={}){
 if(center)toast(positionMessages.pending);
 if(proximity.status==='pending'){
   if(center)proximity.center=true;
   return;
 }
 const request=proximity={status:'pending',center};
 function finish(status,point){
   if(proximity!==request)return;
   proximity={status,point};
   // The user may have changed category, opened details, or raised the sheet.
   if(nearbyList())render('keep',true);
   if(request.center){
     if(point)atlas.control('locate',point);
     else toast(positionMessages[status]);
   }
 }
 try{
   if(!navigator.geolocation)return finish('unsupported');
   navigator.geolocation.getCurrentPosition(({coords})=>{
     const {latitude:lat,longitude:lng}=coords;
     if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return finish('unavailable');
     finish('ready',{lat,lng});
   },err=>finish(err.code===1?'denied':err.code===3?'timeout':'unavailable'),
   {enableHighAccuracy:true,timeout:9000,maximumAge:fresh?0:30000});
 }catch{finish('unavailable')}
}
const distanceText=d=>d<.05?'50m 이내':kmText(d);
function nearbyHeader(distance){
 const {status}=proximity;
 const ready=Number.isFinite(distance);
 const message=ready?'내 위치에서 가까운 순':status==='ready'?'현재 이용 가능한 장소가 없어요.':positionMessages[status];
 const retry=status==='pending'||status==='unsupported'||(status==='ready'&&!ready)?'':`<button data-action="refresh-location">${icon('refresh',15)}${ready?'위치 갱신':'다시 시도'}</button>`;
 return `<div class="nearby${ready?' ready':''}">
   <div class="nearby-status"><span role="status">${icon('locate',16)}${message}</span>${retry}</div></div>`;
}
function currentRows(){
 const data=matchingPlaces();
 if(state.theme===chabakTheme)return data.filter(selectedCarGroup().accept);
 if(state.courseView==='all')return data;
 const ids=currentGroup().stops;
 return data.filter(p=>ids.has(p.id));
}
function matchingPlaces(){
 const includeExtra=state.view==='saved'||(state.q&&!['캠핑','캠핑장','야영장'].includes(state.q.trim()));
 const viewingTrips=state.courseView!=='all';
 const entries=state.theme===chabakTheme?chabakPlaces:includeExtra||viewingTrips?[...catalog,...courseStops]:places;
 return entries.filter(p=>(state.category==='all'||p.type===state.category)&&(state.area==='전국'||p.region===state.area)&&inTheme(p,state.theme)&&(!state.q||matches(p,state.q))&&(state.view!=='new'||newSpot(p))&&(state.view!=='saved'||saved.has(p.id)||routes.some(r=>saved.has(r.id)&&tripStops(r).includes(p.id))));
}
function saveButton(id,style=''){
 let mark=saved.has(id);return `<button class="save ${style}${mark?' marked':''}" aria-label="${esc(get(id).title||get(id).name)} ${mark?'저장 취소':'저장'}" aria-pressed="${mark}" data-save="${id}">${icon('bookmark',20)}</button>`;
}
window.addEventListener('pageshow',event=>{
 if(!event.persisted||!stored)return;
 try{
   const next=new Set(JSON.parse(localStorage.getItem('ongi-favorites-v1')||'[]').filter(id=>get(id)));
   if(next.size===saved.size&&[...next].every(id=>saved.has(id)))return;
   saved=next;
   render('keep',true);
 }catch{}
});
function save(id){
 if(saved.has(id))saved.delete(id);else saved.add(id);
 try{localStorage.setItem('ongi-favorites-v1',JSON.stringify([...saved]));stored=true}catch{stored=false}
 for (const n of document.querySelectorAll(`[data-save="${id}"]`)){
   n.classList.toggle('marked',saved.has(id));n.setAttribute('aria-pressed',saved.has(id));n.setAttribute('aria-label',(get(id).title||get(id).name)+(saved.has(id)?' 저장 취소':' 저장'));
 }
 toast((saved.has(id)?'저장함에 추가했어요.':'저장함에서 삭제했어요.')+(stored?'':' 브라우저를 닫으면 변경 내용이 사라져요.'));
 if(state.view==='saved'&&!state.focus)render('keep',true);
}
const shortNames={c28:'도덕산캠핑장',jc01:'북수원온천',e19:'양양한스오토캠핑장',s0:'맥퀸즈 클럽 사우나',c17:'산정호수 온천사우나',e7:'해브나인 스파',w1:'오레브 핫스프링',w19:'서귀포자연휴양림',c32:'용인자연휴양림',s31:'상주은모래비치 캠핑장',e27:'미래지 오토캠핑장',c15:'율암온천 숯가마',s6:'등억알프스온천',s15:'소노캄 경주 스파',c25:'강동그린웨이',e10:'어반오아시스'};
Object.assign(shortNames,{
 e30:'안면도마린캠핑장',e13:'아일랜드 리솜',ac7132:'금성산성캠핑장',spa118:'담양온천',
 ac100620:'영도 마리노',spa142:'태종대온천',ac2851:'창원휴양림',ac320:'광교호수공원',
 ac2717:'제주돌하르방',spa076:'유성온천불가마',ac7541:'전월산캠핑장',spa083:'엠원업 스파',
 s13:'거제해수보양온천',ac722:'대관령솔내음',spa063:'대관령 솔가마',s10:'스파밸리',
 ac100790:'카멜리아힐즈',w13:'쏠비치 진도',w29:'광주시민의 숲',s4:'허심청',
 spa174:'양남해수온천랜드',s35:'자전거공원 캠핑장',a2:'화천숲속야영장',w18:'관음사지구 야영장',
 ac100764:'산우물쉼터',e12:'스파 도고',spa064:'척산온천휴양촌'
});
function routeCard(r){
  const a=get(r.a), b=get(r.b);
  return `<article class="course-card">
    <button class="course-hit" data-open="${r.id}">
      ${photo(r)}
      <span class="course-title">${esc(r.title)}</span>
      <span class="stops">${icon(a.type,18)}<span>${esc(shortNames[a.id]||a.name)}</span><span class="toward">${icon('right',13)}</span>${icon(b.type,18)}<span>${esc(r.secondName||shortNames[b.id]||b.name)}</span></span>
    </button>${saveButton(r.id,'float')}
  </article>`
}
function locationRow(p,distance=''){
 return `<article class="place-row">
    <button class="place-open" data-open="${p.id}">
      ${rowThumb(p)}
      <span class="row-info"><span class="row-kicker">${esc(areaText(p))}${chabakBadge(p)}${p.inactive?` <em class="inactive-label">${esc(p.inactive.label)}</em>`:''}${distance?' · '+distance:''}${newSpot(p)?`<em>${p.opened} ${p.renew||'개장'}</em>`:''}</span>
      <strong>${esc(p.name)}</strong><span class="row-tag">${esc(guideTags(p).slice(0,3).join(' · '))}</span></span>
    </button>${saveButton(p.id)}
 </article>`
}
function empty(msg,savedView=false){
 return `<div class="empty">${icon(savedView?'bookmark':'search',34)}<h3>${msg}</h3><p>${savedView?'코스나 장소에서 책갈피를 눌러<br>다음에 갈 곳을 모아보세요.':'다른 지역이나 검색어를 선택해 보세요.'}</p><button class="secondary" data-action="home">${savedView?'추천 코스 둘러보기':'전체 지도 보기'}</button></div>`;
}
function title(label,sign,actions='',extra=''){
 return `<div class="panel-head"><div class="heading"><h2>${icon(sign,24)}${label}${extra}</h2>${actions}</div></div>`;
}
function scrollBody(html){return `<div class="scroller" id="scrollbody">${html}</div>`}
function displayCourses(data){
 const ids=new Set((state.courseView==='all'?data:matchingPlaces()).map(p=>p.id));
 const groups=courseGroups.map(g=>({...g,list:g.list.filter(r=>ids.has(r.a)||ids.has(r.b))}));
 const valid=groups.find(g=>g.key===state.courseView).list;
 const at=valid.length?state.offset%valid.length:0;
 const list=valid.slice(at).concat(valid.slice(0,at));
 let head=title('추천 코스','route',list.length>1?`<button class="shuffle" data-action="shuffle">${icon('refresh',16)}다른 코스</button>`:'');
 if(!list.length){
   if(!data.length)return head+scrollBody(empty('조건에 맞는 장소가 없어요.'));
   return head+scrollBody(`<p class="subtle info-copy">이 조건으로 묶인 코스가 아직 없어요. 장소를 선택하면 가까운 사우나나 캠핑장을 확인할 수 있어요.</p>`+data.map(p=>locationRow(p)).join(''))
 }
 const tabs=`<div class="course-tabs" role="group" aria-label="추천 코스 모아보기">${groups.map(g=>
   `<button data-courses="${g.key}" aria-pressed="${g.key===state.courseView}" ${g.list.length?'':'disabled'}>${g.label} <b>${g.list.length}</b></button>`
 ).join('')}</div>`;
 const note=state.courseView==='winter'?'<p class="winter-note">'+winterNote+'</p>':'';
 return head+scrollBody(tabs+note+guideBar('course')+collectionBar(data)+(state.courseView==='all'?discovery:'')+list.map(r=>routeCard(r)).join('')+`<p class="end-note">사진을 누르면 코스와 사진 출처를 볼 수 있어요.</p>`);
}
function showCourses(key){
 if(!courseGroups.some(g=>g.key===key))return;
 state.courseView=key;state.offset=0;state.view='home';
 render(state.area==='전국'?'keep':'group');expand(true);
}
function guideBar(category){
 const section=category==='camp'?'camping':category;
 const group=guideThemes.find(t=>t.type===category&&t.label===state.theme);
 const url=category==='course'&&state.courseView==='winter'?'/course/theme/winter/':group?.url||'/'+section+'/';
 return `<a class="guide-bar" href="${esc(url)}">${icon('list',17)}${esc(group?.label||typeWord[category]||'추천 코스')} 한눈에 보기 ${icon('right',15)}</a>`;
}
function displayList(data){
 if (state.view==='saved'){
   const items=[...saved].reverse().map(get), ps=items.filter(p=>p.type&&data.includes(p)),rs=items.filter(r=>r.title&&data.some(p=>r.a===p.id||r.b===p.id));
   return title('저장함','bookmark','',`<b>${ps.length+rs.length}</b>`)+scrollBody(!saved.size?empty('아직 저장한 곳이 없어요.',true):ps.length+rs.length===0?empty('이 조건에 맞는 저장 항목이 없어요.'):`<p class="subtle saved-note">이 브라우저에 저장된 장소와 코스예요.</p>${rs.map(r=>routeCard(r)).join('')}${ps.length?'<h3 class="subhead">저장한 장소</h3>':''}${ps.map(p=>locationRow(p)).join('')}`)
 }
 const isNew=state.view==='new';
 const headline=state.theme===chabakTheme?chabakTheme:bathList(state.theme)?'사우나 모음':isNew?'신상 사우나':state.q?'검색 결과':state.courseView!=='all'?currentGroup().label+' 장소':state.theme===saunaReviews?'사우나 후기':state.theme===campReviews?'오토캠핑 후기':state.theme==='찜질방 50선'?'추가된 찜질방':state.category==='all'?'장소 목록':typeWord[state.category];
 const distances=new Map();
 if(nearbyList()&&proximity.point){
   for(const p of data)if(!p.inactive)distances.set(p,km(proximity.point,p));
   data.sort((a,b)=>(distances.get(a)??Infinity)-(distances.get(b)??Infinity));
 }
 else if(isNew)data.sort((a,b)=>b.opened.localeCompare(a.opened));
 else if(state.q)data.sort((a,b)=>Number(compact(b.name).includes(compact(state.q)))-Number(compact(a.name).includes(compact(state.q))));
 else if(state.theme===saunaReviews)data.sort((a,b)=>a.spa.no-b.spa.no);
 else if(state.theme===campReviews)data.sort((a,b)=>a.auto.no-b.auto.no);
 else data.sort((a,b)=>Number(!!a.inactive)-Number(!!b.inactive)||regionOrder(a)-regionOrder(b)||a.city.localeCompare(b.city,'ko')||a.name.localeCompare(b.name,'ko'));
 const nearby=nearbyList()&&data.length?nearbyHeader(distances.get(data[0])):'';
 return title(headline,state.theme===chabakTheme?'car':isNew?'sparkle':state.q?'search':'list',`<button class="shuffle" data-action="filters">${icon('sliders',16)}필터</button>`,`<b>${data.length}곳</b>`)+nearby+scrollBody(
    collectionBar(data)+(!isNew&&!state.q&&state.category!=='all'?guideBar(state.category):'')+(isNew?'<p class="subtle intro">2025~2026년에 문을 열거나 새로 단장한 곳이에요. 지역과 테마로 좁혀 보세요.</p>':'')+
    (data.length?data.map(p=>locationRow(p,distances.has(p)?'직선 '+distanceText(distances.get(p)):'')).join(''):empty('일치하는 장소가 없어요.')));
}
function bar(id){
 const page=tripUrl(get(id));
 return `<div class="detail-bar"><button data-action="back" class="back">${icon('left',18)}홈으로</button><div><a class="guide-button" href="${esc(page)}">상세 페이지 ${icon('right',14)}</a>${saveButton(id)}<button class="close" aria-label="상세 닫기" data-action="dismiss">${icon('x',20)}</button></div></div>`
}
function tripOptions(r){
 const other=(r.alternatives||[]).map(id=>`<button class="secondary" data-open="${id}">다른 사우나 · ${esc(get(id).name)} ${icon('right',14)}</button>`);
 if(r.overnight)other.push(`<button class="secondary" data-open="${r.overnight}">숙박 시설 · ${esc(get(r.overnight).name)} ${icon('right',14)}</button>`);
 for(const name of r.coast||[])other.push(sourceLink(naverPlaceLink({region:r.area,name}),name+' 위치'));
 return other.length?`<div class="trip-options">${other.join('')}</div>`:'';
}
function courseDetail(r){
 const a=get(r.a),b=get(r.b);
 const samePin=eq(a,b);
 return bar(r.id)+scrollBody(`<div class="detail route-detail">${photo(r,true)}
    <h2>${esc(r.title)}</h2>
    <div class="distance">${icon('route',17)}${dist(a,b)} <span>·</span> ${r.visit?'산책 후 사우나':r.winter?'겨울 캠핑 후 사우나':'캠핑 후 사우나'} · 1박 2일</div>
    <p class="description">${esc(r.desc)}</p>
    ${r.visit?'<p class="winter-note">첫날은 방문 지점이에요. 숙박 장소는 따로 정해 주세요.</p>':''}
    <section class="itinerary" aria-label="방문 순서">
    ${[a,b].map((p,i)=>`<button class="step" data-open="${p.id}">
      <span class="kind ${p.type}">${icon(p.type,23)}</span>
      <span><small>${i?'둘째 날 · 사우나':r.visit?'첫째 날 · 산책':'첫째 날 · 캠핑장 1박'}</small><strong>${esc(i&&r.secondName||p.name)}</strong><span class="step-address">${esc(p.address)}</span></span>
      ${icon('right',18)}
    </button>`).join('')}
    </section>
    ${tripOptions(r)}
    ${r.guide?`<div class="trip-guide">${sourceLink(...r.guide)}</div>`:''}
    ${samePin?`<p class="on-site">두 곳이 같은 단지에 있어요. 네이버 길찾기는 첫날 도착할 캠핑장까지 안내해요.</p>`:''}
    ${samePin?naverActions(null,a):naverActions(a,b)}
    ${coursePhotos(a,b)}
    <p class="end-note">${a.approx||b.approx?'대략적인 위치가 포함된 코스예요. 지도에서 시설 주소를 확인한 뒤 출발하세요. ':''}${samePin?'단지 안에서의 이동은 현장 안내를 따라 주세요.':'거리와 점선은 두 지점을 직선으로 이은 값이에요. 실제 경로와 소요 시간은 지도 앱에서 확인하세요.'} 방문 전에 운영일과 예약 조건을 확인해 주세요.</p>
 </div>`)
}
function detailRow(ic,label,value,addon=''){
 return `<div class="fact">${icon(ic,18)}<div><small>${label}</small><span>${esc(value)}</span></div>${addon}</div>`;
}
function placeDetail(p){
 const near=p.inactive||areaOnly(p)?[]:places.filter(o=>nearbyCandidate(o)&&o.type!==p.type).map(o=>({p:o,d:km(p,o)})).sort((a,b)=>a.d-b.d).slice(0,3);
 const course=routes.find(r=>tripStops(r).includes(p.id));
 const otherStop=chabakExtras.find(x=>x.chabak.related===p.id);
 return bar(p.id)+scrollBody(`<div class="detail place-detail">
  <div class="where ${p.type}">${icon(p.chabak?'car':p.type,20)}${p.courseOnly?'코스 방문지':p.chabak?chabakTheme:typeWord[p.type]}<span>·</span>${esc(areaText(p))}</div>
  <h2>${esc(p.name)}</h2>
  ${p.inactive?`<section class="inactive-note"><strong>${esc(p.inactive.label)}</strong><p>${esc(p.inactive.note)}</p>${p.inactive.source?sourceLink(p.inactive.source,'운영 상태 확인'):''}</section>`:''}
  <div class="tags">${p.opened?`<em>${esc(p.opened)} ${p.renew||'개장'}</em>`:''}${guideTags(p).map(t=>`<span>${esc(t)}</span>`).join('')}</div>
  ${placePhoto(p)}
  ${p.chabak?carReview(p):reviewIntro(p)}
  ${p.freeCamp?`<p class="winter-note">무료 캠핑 · ${esc(p.freeCamp.note)} ${sourceLink(p.freeCamp.source,'무료 이용 안내')}</p>`:''}
  ${p.reviews?reviewLinks({links:p.reviews}):''}
  ${otherStop?pairedPlace(p,otherStop,false):''}
  <section class="facts">
  ${detailRow('pin','주소',p.address,`<button class="copyaddr" aria-label="주소 복사" data-action="copy">${icon('copy',18)}</button>`)}
  ${p.courseOnly||p.inactive||!p.price&&!p.hours?'':`${p.price?detailRow('price','참고 요금',p.price):''}
  ${p.hours?detailRow('clock',p.type==='camp'?'입실·퇴실':'운영 시간',p.hours):''}`}
  </section>
  <div class="links">
  ${p.officialUrl?sourceLink(p.officialUrl,'공식 홈페이지'):''}
  ${p.placeUrl?sourceLink(p.placeUrl,'네이버 플레이스'):''}
  ${(p.visitSources||[]).filter(([url])=>url!==p.source&&url!==p.auto?.reference).map(([url,label])=>sourceLink(url,label)).join('')}
  ${!p.inactive&&p.source&&p.source!==p.officialUrl?sourceLink(p.source,p.chabak&&!p.auto?'장소 정보':'시설 정보 출처'):''}
  ${p.coordSource?sourceLink(p.coordSource,'위치 출처'):''}
  ${p.spa?.geoSource?sourceLink(p.spa.geoSource,'위치 출처'):''}
  ${p.auto?.reference&&p.auto.reference!==p.inactive?.source?sourceLink(p.auto.reference,'고캠핑 정보'):''}
  ${p.priceSource?sourceLink(p.priceSource,'이용 요금 출처'):''}
  ${p.openSource&&p.openSource!==p.source?sourceLink(p.openSource,(p.renew||'개장')+' 소식'):''}
  </div>
  ${p.spa?.positionNote?`<p class="end-note">${esc(p.spa.positionNote)}</p>`:''}
  ${p.auto?.positionNote?`<p class="end-note">${esc(p.auto.positionNote)}</p>`:''}
  ${p.inactive?'':areaOnly(p)?sourceLink(naverPlaceLink(p),'지역만 표시된 곳이에요. 네이버에서 상세 주소 확인'):`${naverActions(null,p)}
  <p class="end-note">${p.approx?'대략적인 위치예요. 출발 전 주소를 대조해 주세요. ':''}${p.chabak?'후기는 방문 당시의 기록이에요. 출발 전에 운영 공지를 확인하세요.':'요금과 운영 시간은 변동될 수 있어요. 방문 전 이용 조건과 예약 여부를 확인해 주세요.'}</p>`}
  ${p.spa?saunaNotes(p):campNotes(p)}
  ${course?`<h3 class="subhead">이곳을 담은 추천 코스</h3>${routeCard(course)}`:''}
  ${!near.length?'':`<h3 class="subhead">가까운 ${p.type==='sauna'?'캠핑장':'사우나'}</h3>
  ${near.map(o=>locationRow(o.p,dist(p,o.p))).join('')}`}
  </div>`);
}
function isOpen(){return elPane.classList.contains('expanded')}
function expand(value){
 if(!state.focus)syncRootSheet(value);
 elPane.classList.toggle('expanded',Boolean(value));$('#grab').setAttribute('aria-expanded',String(Boolean(value)));
 $('#grab').setAttribute('aria-label',value?'아래 창 접기':'아래 창 펼치기');
 if(!value&&mobile())$('#scrollbody')?.scrollTo({top:0});
}
function headerState(data){
 for(let b of document.querySelectorAll('[data-type]'))b.setAttribute('aria-pressed',String(b.dataset.type===state.category));
 const navId=state.view==='saved'?'saved':state.view==='new'?'new':'map';
 for(let b of document.querySelectorAll('nav button')){
    if(b.id==='nav-'+navId)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 }
 const filterActive=state.area!=='전국'||state.theme!=='모든 테마';
 $('#more').classList.toggle('applied',filterActive);
 $('#more .filter-word').textContent=filterActive?(state.area!=='전국'?state.area:state.theme):'필터';
 $('#clear').hidden=!search.value;
 const canList=state.view==='home'&&!state.focus;
 listBtn.innerHTML=canList?`${icon('list',19)} 목록 보기 <span>${data.length}</span>`:state.focus?`${icon('left',17)} 돌아가기`:`${icon('route',19)} 추천 코스`;
}
// Keep the detail URL so Back also works when the browser discards this page.
// Keep the old review collection link and give the facility its own URL.
const detailKey=id=>id==='spa200'?'place-spa200':id;
const pageTitle=document.title, pageDescription=$('meta[name="description"]');
const initialDescription=pageDescription?.content;
const collectionTitles={
 'baths':'전국 사우나 모음','seoul-bundang':'서울·분당 사우나 모음',
 'spa200':saunaReviews,'auto200':campReviews,'jjim50':'찜질방 50선',
 'chabak':'차박 성지','chabak-main':'차박 성지 기본 목록','chabak-extra':'차박 성지 별도 지점',
 'winter':'겨울 차박과 사우나 코스','sauna':'전국 사우나','camping':'전국 캠핑장','newcourses':'새 추천 코스','shortcourses':'직선 5km 이내 추천 코스'
};
const collectionDescriptions={
 'baths':'전국의 사우나와 목욕 시설을 지역별로 살펴보고 위치와 이용 정보를 확인하세요.',
 'seoul-bundang':'서울과 분당의 사우나를 지도에서 찾아보고 시설별 특징과 가는 길을 비교하세요.',
 'spa200':'전국 사우나 200곳의 방문 후기를 모았습니다. 목욕탕과 찜질방의 특징을 읽고 가고 싶은 곳을 지도에서 찾아보세요.',
 'auto200':'오토캠핑장 방문 후기를 읽고 사이트 종류와 편의시설을 비교해 보세요. 지역별 위치와 길찾기도 확인할 수 있습니다.',
 'jjim50':'전국 찜질방 50곳을 지도에서 살펴보고 이용 시간과 시설별 특징을 확인하세요.',
 'chabak':'차박 성지 테마에서 전국의 캠핑장과 여행 지점을 살펴보세요. 방문 전 이용 조건을 확인하세요.',
 'chabak-main':'차박 성지 기본 목록에서 지역별 캠핑장과 명소의 위치, 방문 후기와 이용 팁을 살펴보세요.',
 'chabak-extra':'같은 관광지 안에서도 차박 위치가 다른 별도 지점을 지도에서 확인하고 방문 후기를 살펴보세요.',
 'winter':winterNote,
 'newcourses':'온기맵에 새로 추가된 1박 2일 여행 코스입니다. 캠핑장과 다음 날 들를 사우나를 함께 찾아보세요.',
 'shortcourses':'캠핑장과 사우나 사이의 직선거리가 5km 이내인 여행 코스를 모았습니다. 출발 전에 실제 이동 경로를 확인하세요.'
};
function syncTitle(key){
 const item=get(state.focus);
 const themed=guideThemes.find(t=>t.type+'-'+t.slug===key);
 const canonical=$('link[rel="canonical"]');
 if(canonical)canonical.href=new URL(item?tripUrl(item):themed?themed.url:key==='winter'?'/course/theme/winter/':key==='chabak'?'/camping/theme/car-camping/':key==='sauna'||key==='camping'?'/'+key+'/':'/','https://ongimap.com').href;
 const label=item?.title?item.area+' · '+item.title:item?.name?item.name+' · '+item.region+' '+item.city:themed?.label||collectionTitles[key];
 document.title=label?label+' | 온기맵':pageTitle;
 const description=item?.desc||collectionDescriptions[key]||initialDescription;
 if(pageDescription)pageDescription.content=description;
 // Keep the active view link distinct from the home page without sharing tracking parameters.
 const shareUrl=new URL('https://ongimap.com/');
 if(key)shareUrl.searchParams.set('show',key);
 for(const [selector,value] of [
   ['meta[property="og:url"]',shareUrl.href],
   ['meta[property="og:title"]',document.title],
   ['meta[property="og:description"]',description],
   ['meta[name="twitter:title"]',document.title],
   ['meta[name="twitter:description"]',description]
 ]){
   const tag=$(selector);
   if(tag)tag.content=value;
 }
}
const themeKey=label=>{
 const t=guideThemes.find(t=>t.label===label);
 return t?t.type+'-'+t.slug:'';
};
let lastDetail='';
function detailURL(key){
 const url=new URL(location.href);
 if(key)url.searchParams.set('show',key);
 else url.searchParams.delete('show');
 return url;
}
function syncDetailURL(){
 const categoryKey=state.view==='list'&&!state.q&&state.area==='전국'&&state.category!=='all'?(state.category==='camp'?'camping':'sauna'):'';
 const next=detailKey(state.focus)||(state.courseView!=='all'?state.courseView:bathList(state.theme)?.link||(state.theme==='찜질방 50선'?'jjim50':state.theme===saunaReviews?'spa200':state.theme===chabakTheme?selectedCarGroup().link:state.theme===campReviews?'auto200':themeKey(state.theme)))||categoryKey;
 if(next===lastDetail)return;
 lastDetail=next;
 syncTitle(next);
 try{
   const url=detailURL(next);
   if(url.href!==location.href)history.replaceState(history.state,'',url);
 }catch{} // Some embedded views disallow history changes.
}
function render(kind='keep',keepScroll=false){
 syncDetailURL();
 let data=currentRows();const selected=get(state.focus);
 const detail=Boolean(selected);
 let y=keepScroll?$('#scrollbody')?.scrollTop:0;
 content.innerHTML=detail?(selected.title?courseDetail(selected):placeDetail(selected)):state.view==='home'?displayCourses(data):displayList(data);
 if(y)$('#scrollbody').scrollTop=y;
 headerState(data);
 let focus=detail?(selected.title?[get(selected.a),get(selected.b)]:[selected]):[];
 // Keep unlocated or inactive records in the list only.
 atlas.set(data.filter(p=>!p.inactive),{focus:focus.filter(p=>!p.inactive),connection:selected?.title?selected:null,kind:selected?.inactive?'keep':kind});
}
function clean(){
 clearTimeout(searchTimer);
 state={view:'home',area:'전국',theme:'모든 테마',category:'all',offset:0,q:'',focus:null,courseView:'all'};
 stack=[];search.value='';
}
function home(expanded=false){clean();render('home');expand(expanded)}
function showChabak(group=chabakGroups[0]){
 const nearby=nearbyList()&&state.category==='camp';
 clean();
 Object.assign(state,{view:'list',category:'camp',theme:chabakTheme,carGroup:group.key,nearby});
 render('home');expand(true);
}
function showBathList(list){
 clean();state.category='sauna';state.view='list';state.theme=list.theme;
 render('home');expand(true);
}
function paneSnapshot(){
 return {state:{...state},where:atlas.snapshot(),scroll:$('#scrollbody')?.scrollTop||0,
   outerScroll:content.scrollTop||0,expanded:isOpen()};
}
function restorePane(last){
 clearTimeout(searchTimer);
 state={...last.state};search.value=state.q;render('keep');atlas.restore(last.where);
 expand(last.expanded);
 content.scrollTop=last.outerScroll;
 $('#scrollbody').scrollTop=last.scroll;
}
// Android Back travels through browser history. Only store a step number there:
// search text, scroll positions and the map center stay in this document.
let restoringSheet=Number.isInteger(history.state?.ongiStep);
let sheetStep=restoringSheet?history.state.ongiStep:0,resettingSheet=false;
const sheetViews=[];
function rememberSheet(view){
 sheetViews[sheetStep]={view,stack:stack.slice()};
}
function pushSheet(view){
 if((!mobile()&&!sheetStep)||restoringSheet||resettingSheet||!history.pushState)return;
 try{
   history.replaceState({...history.state,ongiStep:sheetStep},'',detailURL(lastDetail));
   history.pushState({...history.state,ongiStep:sheetStep+1},'',location.href);
   rememberSheet(view);
   sheetViews.length=++sheetStep;
   if(sheetStep>50)delete sheetViews[sheetStep-51];
 }catch{} // Keep the in-page controls working in restricted webviews.
}
function syncRootSheet(expanded){
 if(restoringSheet||resettingSheet)return;
 if(!sheetStep&&expanded){
   pushSheet({...paneSnapshot(),expanded:false,scroll:0,outerScroll:0});
 }else if(sheetStep>Number(expanded)){
   // A category change, a new search or dragging down can replace a whole
   // detail chain. Reuse the root entries instead of leaving stale Back steps.
   resettingSheet=true;
   history.go(Number(expanded)-sheetStep);
 }
}
window.addEventListener('popstate',e=>{
 const target=e.state?.ongiStep;
 if(!Number.isInteger(target)||target===sheetStep)return;
 const entry=sheetViews[target];
 rememberSheet(paneSnapshot());
 sheetStep=target;
 if(resettingSheet){
   resettingSheet=false;
   lastDetail=null;syncDetailURL();
   return;
 }
 restoringSheet=true;
 try{
   if(entry){
     lastDetail=null;
     stack=entry.stack.slice();
     restorePane(entry.view);
   }else{
     // A reload discarded the in-memory snapshots. Reopen the URL without
     // pushing another copy of it onto the browser's Back stack.
     clean();lastDetail='';syncTitle('');render('home');openSharedView();
     if(!state.focus)expand(sheetStep>0);
   }
 }finally{restoringSheet=false}
});
function openItem(id){
 if(state.focus===id){expand(true);return}
 if(!get(id))return;
 const previous=paneSnapshot();
 pushSheet(previous);
 stack.push(previous);
 if(stack.length>25)stack.shift();
 state.focus=id;
 const object=get(id);
 if(object.title||state.category!=='all'&&object.type!==state.category)state.category='all';
 render('focus');expand(true);
}
function back(all=false){
 if(sheetStep&&!resettingSheet){
   history.go(-Math.min(sheetStep,all?stack.length:1));return;
 }
 const last=all?stack.shift():stack.pop();if(all)stack=[];
 if(!last)return home();
 restorePane(last);
}
function changeType(category){
 clearTimeout(searchTimer);stack=[];
 const keepNew=state.view==='new'&&!state.focus&&category==='sauna';
 if(category==='camp'&&state.theme===chabakTheme)state.theme='모든 테마';
 state.category=category; state.focus=null;state.offset=0;state.courseView='all';
 if(category==='all'&&themeType(state.theme))state.theme='모든 테마';
 if(category!=='all'&&themeType(state.theme)&&themeType(state.theme)!==category)state.theme='모든 테마';
 const unfiltered=state.area==='전국'&&state.theme==='모든 테마'&&!state.q;
 state.view=category==='all'&&unfiltered?'home':'list';
 if(keepNew)state.view='new';
 state.nearby=category!=='all';
 if(state.nearby)requestPosition();
 const kind=state.area!=='전국'||state.q?'group':(atlas.snapshot().home?'home':'keep');
 render(kind);expand(false);
}
function doSearch(submit=false){
 clearTimeout(searchTimer);
 const q=search.value.trim();
 const collection=reviewCategory(state.theme);
 if(!q&&!collection){home();return}
 stack=[];state={view:'list',q,category:collection||'all',theme:collection?state.theme:'모든 테마',area:collection?state.area:'전국',focus:null,offset:0,courseView:'all'};
 render('group');expand(true);
 if(submit){search.blur();if(currentRows().length===1)openItem(currentRows()[0].id)}
}
function modalTop(text){
 return `<div class="dialog-top"><h2 id="dialog-title">${text}</h2><button class="close" data-action="close-dialog" aria-label="닫기">${icon('x',21)}</button></div>`
}
function showFilters(){
 draft={area:state.area,theme:state.theme};
 const group=(k,opts)=>opts.map(v=>`<button data-filter="${k}" data-value="${v}" aria-pressed="${draft[k]===v}">${v}</button>`).join('');
 dialog.innerHTML=modalTop('지역과 테마')+`<div class="dialog-body">
    <h3>지역</h3><div class="area-options">${group('area',regions)}</div>
    <h3>테마</h3><div class="theme-options">${group('theme',themes.filter(t=>state.category==='all'||!themeType(t)||themeType(t)===state.category))}</div>
    <p class="detox-note" id="spa-note" hidden>사우나·찜질방 200곳의 이용 후기와 시설, 수면·심야 이용 정보를 모았어요.</p>
    <p class="detox-note" id="camp-note" hidden>전국 오토캠핑장 ${campReviewCount}곳의 이용 후기와 편의시설, 방문 전 주의점을 모았어요.</p>
    <p class="detox-note" id="chabak-note" hidden>차박 여행 후기와 야영장 정보를 모았어요. 주차장과 해변의 표시는 야영 허가를 뜻하지 않아요.</p>
    <p class="detox-note" id="set-note" hidden>북수원온천을 포함해 전국에서 고른 찜질방 50곳이에요.</p>
    <p class="detox-note" id="detox-note" hidden>시설에서 사우나 안 휴대폰 반입이나 사용을 금지한다고 안내하는 곳만 보여 드려요.</p></div><div class="dialog-buttons"><button class="secondary" data-action="reset-filter">${icon('refresh',16)} 초기화</button><button class="primary" data-action="apply" id="apply"></button></div>`;
 updateOptions();dialog.showModal()
}
function updateOptions(){
 for(let b of dialog.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.value===draft[b.dataset.filter]));
 $('#spa-note').hidden=draft.theme!==saunaReviews;
 $('#camp-note').hidden=draft.theme!==campReviews;
 $('#chabak-note').hidden=draft.theme!==chabakTheme;
 $('#set-note').hidden=draft.theme!=='찜질방 50선';
 $('#detox-note').hidden=draft.theme!=='디지털 디톡스';
 const before=state;state={...state,...draft};const count=matchingPlaces().length;state=before;
 $('#apply').textContent=count?count+'곳 보기':'일치하는 장소 없음';$('#apply').disabled=!count;
}
function info(showMapStatus=false){
 const mapIntro=showMapStatus?`<span id="map-status" aria-live="polite">${atlas.status()}</span>`:'현재 네이버 지도를 사용 중이에요.';
 const n=places.filter(p=>p.type==='sauna').length;
 dialog.innerHTML=modalTop('온기맵 이용 안내')+`<div class="dialog-body info">
    <div class="info-links">${$('#help-links').innerHTML}</div>
    <p class="guide-lead">모닥불과 사우나의 온기\n온기맵은 전국 17개 시도의 사우나·찜질방과 목욕·스파 시설 ${n}곳, 캠핑장 ${places.length-n}곳을 모았어요.</p>
    <h3>지도 읽는 법</h3>
    <div class="legend">
      <span><span class="kind sauna">${icon('sauna',20)}</span>사우나·찜질방</span>
      <span><span class="kind camp">${icon('camp',20)}</span>캠핑장</span>
      <span><span class="kind car">${icon('car',20)}</span>${chabakTheme}</span>
    </div>
    <p>장소가 모여 있으면 대표 핀만 보여요. 지도를 확대하거나 장소 목록에서 각 시설을 확인하세요.</p>
    <h3>장소와 코스 선정 기준</h3><p>2026년 12월 24일 기준으로 시설 홈페이지, 한국관광공사 고캠핑, 관광 정보와 언론 보도를 참고했어요. 신상 사우나는 2025~2026년 개장·재개장·리뉴얼 정보가 있는 곳이에요. </p>
    <p>추천 코스 ${routes.length}개는 첫날 캠핑이나 산책을 즐기고 다음 날 사우나에 들르는 1박 2일 일정이에요. ${winterNote}</p>
    <h3>사우나 모음</h3><p>사우나와 목욕탕, 세신샵, 헤드스파를 지역별로 정리했어요. 두 목록에 같은 시설이 포함될 수 있어요.</p>
    <h3>${saunaReviews}</h3><p>전국 17개 시도 사우나와 찜질방의 시설 특징과 방문 후기를 모았어요.</p>
    <h3>${campReviews}</h3><p>전국 캠핑장 ${campReviewCount}곳의 후기와 시설 정보를 모았어요.</p>
    <h3>${chabakTheme} ${chabakPlaces.length}곳</h3><p>기본 캠핑장 목록에 포함된 ${chabakPlaces.length-chabakExtras.length}곳과 별도 지점 ${chabakExtras.length}곳의 후기를 모았어요. 핀은 대표 위치일 수 있어요. 공영주차장에서는 야영과 취사가 금지돼요.</p>
    <h3>시설 사진</h3><p>한국관광공사와 지자체의 사진을 사용하며, 시설 홈페이지와 네이버 플레이스, 방문 후기 등의 사진은 외부 미리보기로 보여 드려요. 주차장과 해변 야영지에는 주변 경관 사진도 있어요. 장소 상세에서 사진 설명과 출처를 확인할 수 있어요. </p>
    <h3>내 위치에서 가까운 순</h3><p>사우나나 캠핑장을 누르고 위치 권한을 허용하면 현재 위치에서 직선거리가 가까운 순으로 정렬해요.</p>
    <h3>저장과 위치 정보</h3><p>책갈피는 이 브라우저에만 보관해요. 거리 계산은 브라우저에서 하고 위치 이력을 저장하지 않아요. </p>
    <h3>지도와 길찾기</h3><p>${mapIntro} 장소 검색과 길찾기는 네이버 지도로 연결돼요. </p>
    <h3>지도 자료</h3><p>네이버 지도 © NAVER Corp. 코스의 점선은 두 장소를 잇는 직선입니다. 실제 자동차 경로는 코스 상세에서 확인하세요.</p>
    </div>`;
 dialog.showModal();
}
async function copyAddress(){
 let p=get(state.focus);if(!p?.address)return;
 try{await navigator.clipboard.writeText(p.address);toast('주소를 복사했어요.')}
 catch{let range=document.createRange();range.selectNodeContents($('.fact div span'));window.getSelection().removeAllRanges();window.getSelection().addRange(range);toast('선택된 주소를 복사해 주세요.')}
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a[data-naver]');
 if(link){
   // In an embedded viewer a new tab may be denied without any browser message.
   if(link.target==='_blank')link.closest('.naver-actions').querySelector('.link-help').open=true;
   return;
 }
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.copyWeb)return copyMapLink(b);
 if(d.picture)return photoDialog(get(d.picture));
 if(d.courses){
   showCourses(d.courses);
   if(e.detail===0)$(`[data-courses="${d.courses}"]`)?.focus({preventScroll:true});
   return;
 }
 if(d.list){
   const list=bathLists.find(item=>item.link===d.list);
   if(list)showBathList(list);
   return;
 }
 if(d.carGroup&&state.theme===chabakTheme){
   const group=chabakGroups.find(g=>g.key===d.carGroup);
   if(!group)return;
   state.carGroup=group.key;
   render('group');
   if(e.detail===0)$(`[data-car-group="${d.carGroup}"]`)?.focus({preventScroll:true});
   return;
 }
 if(d.type)return changeType(d.type);
 if(d.open)return openItem(d.open);
 if(d.save)return save(d.save);
 if(d.filter){draft[d.filter]=d.value;updateOptions();return}
 switch(d.action){
  case 'home':home();break;
  case 'clear':search.value='';doSearch();break;
  case 'new':case 'saved':
   clean();state.view=d.action;if(d.action==='new')state.category='sauna';render('home');expand(true);break;
  case 'list':
   if(state.focus)return back();
   if(state.view!=='home'){
     if(bathList(state.theme)||state.theme===chabakTheme)return home(true);
     if(state.view==='list'&&!state.q&&routes.some(r=>currentRows().some(p=>p.id===r.a||p.id===r.b))){
        state.view='home';render();expand(true);return;
     }
     return home(true);
   }
   state.view='list';render();expand(true);break;
  case 'shuffle':state.offset+=1;render();expand(true);break;
  case 'dismiss':back(true);break;
  case 'back':back();break;
  case 'info':info();break;
  case 'business':$('#business').showModal();break;
  case 'close-dialog':dialog.close();break;
  case 'filters':showFilters();break;
  case 'spa200':case 'all-saunas':
   clean();state.category='sauna';state.view='list';
   if(d.action==='spa200')state.theme=saunaReviews;
   render('home');expand(true);break;
  case 'chabak':showChabak();break;
  case 'auto200':case 'free-camping':case 'all-camps':
   clean();state.category='camp';state.view='list';
   if(d.action==='auto200')state.theme=campReviews;
   if(d.action==='free-camping')state.theme='무료 캠핑';
   render('home');expand(true);break;
  case 'reset-filter':draft={area:'전국',theme:'모든 테마'};updateOptions();break;
  case 'apply':
   dialog.close();stack=[];Object.assign(state,draft,{focus:null,offset:0,courseView:'all',carGroup:'all'});
   if(themeType(state.theme)&&state.category==='all'&&state.view!=='saved')state.category=themeType(state.theme);
   if(state.view==='new'&&reviewCategory(state.theme))state.view='list';
   if(state.view==='home'&&(state.theme!=='모든 테마'||state.area!=='전국'))state.view='list';
   render(state.area!=='전국'||state.q?'group':'home');expand(false);break;
  case 'copy':copyAddress();break;
  case 'refresh-location':requestPosition({fresh:true});render('keep');break;
  case 'locate':requestPosition({center:true,fresh:true});break;
  case 'plus':case 'minus':case 'fit':atlas.control(d.action);break;
  case 'expand':expand(!isOpen());break;
 }
});
for(const modal of [dialog,$('#business')])modal.addEventListener('click',e=>{
 const box=modal.getBoundingClientRect();if(e.target===modal&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))modal.close();
});
search.addEventListener('input',e=>{
 $('#clear').hidden=!search.value;clearTimeout(searchTimer);
 if(!e.isComposing)searchTimer=setTimeout(()=>doSearch(false),260);
});
search.addEventListener('compositionend',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>doSearch(false),260)});
$('#searchbar').addEventListener('submit',e=>{e.preventDefault();doSearch(true)});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||dialog.open||$('#business').open)return;
 if(state.focus)back();else if(isOpen()&&mobile())expand(false);else home();
});
// Keep the recovery controls in view even near the bottom of a phone screen.
elPane.addEventListener('toggle',e=>{
 if(e.target.matches('details.link-help[open]'))e.target.scrollIntoView({block:'nearest'});
},true);
let dragY=null,dragged=false;
elPane.addEventListener('pointerdown',e=>{
 dragged=false;
 if(!mobile()||e.target.closest('a')||!e.target.closest('#grab,.panel-head,.detail-bar'))return;
 dragY=e.clientY;
 // Capture the drag even if the pointer leaves the narrow handle.
 e.target.closest('button,.panel-head,.detail-bar')?.setPointerCapture?.(e.pointerId);
});
elPane.addEventListener('pointermove',e=>{
 if(dragY==null||Math.abs(e.clientY-dragY)<15)return;
 dragged=true;expand(e.clientY<dragY);dragY=null;
});
elPane.addEventListener('click',e=>{
 if(dragged){e.preventDefault();e.stopPropagation();dragged=false;return}
 if(!e.target.closest('button,a')&&e.target.closest('.panel-head,.detail-bar'))expand(!isOpen());
},true);
window.addEventListener('pointerup',()=>{dragY=null});
window.addEventListener('pointercancel',()=>{dragY=null;dragged=false});
elPane.addEventListener('touchstart',evt=>{
 if(mobile()&&!isOpen())dragY=evt.touches[0].clientY;
},{passive:true});
elPane.addEventListener('touchmove',evt=>{
 if(mobile()&&!isOpen()&&dragY!=null&&dragY-evt.touches[0].clientY>16){dragY=null;expand(true)}
},{passive:true});
render('home');expand(false);

// Shared links open a specific collection, course, facility or map status without changing saved items.
function openSharedView(){
 const params=new URLSearchParams(location.search);
 const target=params.get('show');
 if(!target)return;
 if(target==='camping'||target==='sauna'){
   state.view='list';state.category=target==='camping'?'camp':'sauna';
   render('home');expand(true);return;
 }
 const themed=guideThemes.find(t=>target===t.type+'-'+t.slug);
 if(themed){
   if(themed.label===chabakTheme)return showChabak();
   state.view='list';state.category=themed.type;state.theme=themed.label;
   render('home');expand(true);return;
 }
 if(target===detailKey('spa200')&&get('spa200'))return openItem('spa200');
 // Older collection links use a count or an event title. Real place IDs take priority.
 const list=bathLists.find(item=>item.link===target)
   ||(!get(target)&&/^[a-z]+102$/.test(target)?bathLists[0]:['anniversary','seoul56'].includes(target)?bathLists[1]:null);
 if(list)return showBathList(list);
 const carGroup=chabakGroups.find(g=>g.link===target);
 if(carGroup)return showChabak(carGroup);
 if(courseGroups.some(g=>g.key===target&&g.key!=='all')){
   showCourses(target);
 }else if(target==='spa200'||target==='jjim200'||target==='sauna200'){
   state.view='list';state.theme=saunaReviews;state.category='sauna';render('home');expand(true);
 }else if(target==='auto200'){
   state.view='list';state.theme=campReviews;state.category='camp';render('home');expand(true);
 }else if(target==='jjim50'){
   state.view='list';state.theme='찜질방 50선';render('home');expand(true);
 }else if(target==='naver'){
   info(true);
   $('#map-status')?.closest('p')?.previousElementSibling?.scrollIntoView({block:'start'});
 }else if(get(target)){
   if(chabakExtras.includes(get(target)))showChabak();
   openItem(target);
 }
}
openSharedView();
if(restoringSheet&&!state.focus)expand(sheetStep>0);
restoringSheet=false;
