'use strict';
// Keep the source link, but display only facility information in the description.
const natureSpa=places.find(p=>p.id==='n257');
if(natureSpa) natureSpa.desc='실내탕과 노천탕, 찜질방을 갖추고 있어요. 방문 후기에서는 노천탕이 좋은 평가를 받았어요.';
// Shared by the map and the static generator. A place can belong to multiple collections.
const guideThemes = [
 ['sauna','open-air','노천탕', /노천탕|야외 온천|노천 온천|노천욕|노천 냉탕/],
 ['sauna','views','전망 좋은 사우나', /오션뷰|해변 전망|바다 전망|바다를 (보|바라)|[산숲강] ?전망|산뷰|호수 전망|도시전망|한강이 보/],
 ['sauna','natural-springs','천연온천', /천연\s*(?:탄산|유황)?온천|자연\s*용출|천연\s*온천수/],
 ['sauna','kiln','불한증막', /불한증막|장작.{0,8}한증막|전통 한증막/],
 ['sauna','charcoal','숯가마', /숯가마|숯굴/],
 ['sauna','around-the-clock','24시간', p=>/^24시간/.test(p.hours)],
 ['sauna','finnish','핀란드식', /핀란드|로울리|뢰일리/],
 ['sauna','private','프라이빗', /프라이빗|개인실|1인 (?:전용|사우나)|독립된|독채/],
 ['sauna','cold-bath','냉탕', /냉탕|아이스 ?배스/],
 ['sauna','family','가족 찜질방', (p,t)=>/찜질/.test(t)&&/가족룸|가족방|키즈|어린이|놀이방|가족 찜질/.test(t)],
 ['sauna','value','1만원 이하', p=>['e17','s6','s13','s14','s16','w10','je05','je07','je10','je12','js04','jw05'].includes(p.id)&&/(?:^|\s)(?:[1-9],000|10,000)원/.test(p.price)],
 ['sauna','retro','레트로 목욕탕', /레트로|오래된 동네|옛날 목욕|옛 목욕|옛 정취|옛날식/],
 ['sauna','premium','프리미엄', /프리미엄|고급 사우나|럭셔리/],
 ['sauna','forest','숲속 사우나', /숲속|숲 속|숲 전망|산림욕|편백숲/],
 ['sauna','sea','바다 전망', /바다 전망|바다를 (보|바라)|오션 ?뷰|해변 전망/],
 ['sauna','hotel','호텔·리조트', /호텔|리조트|소노벨|소노캄|아난티|롯데호텔|그랜드 하얏트/],
 ['sauna','hot-spring','온천', /온천|탄산수/],
 ['sauna','jjimjilbang','찜질방', /찜질|한증막|숯가마|불가마/],
 ['sauna','digital-detox','디지털 디톡스',(p,t)=>!!p.detox||/휴대폰 보관|휴대폰 사용 금지/.test(t)],
 ['camp','car-camping','차박 성지', p=>!!p.chabak],
 ['camp','free','무료 캠핑',p=>!!(p.freeCamp?.source&&p.freeCamp?.note&&p.freeCamp?.checked)],
 ['camp','auto','오토캠핑', (p,t)=>!!p.auto||/오토캠핑|자동차야영/.test(t)],
 ['camp','forest','숲속 캠핑', /숲|산자락|휴양림|편백나무|송림/],
 ['camp','sea','바다', /해변|바닷|해수욕장|오션뷰|바다|해안/],
 ['camp','lake','호수', /호수|호반|저수지|청풍호|충주호|소양호/],
 ['camp','valley','계곡', /계곡/],
 ['camp','pets','반려동물 동반', p=>/(반려견|반려동물|애견|애완견)[^;,.]{0,16}가능/.test(p.auto?.limits||'')&&!/(반려견|반려동물|애견|애완견)[^;,.]{0,10}(금지|불가)/.test(p.auto?.limits||'')],
 ['camp','glamping','글램핑', /글램핑/],
 ['camp','caravan','카라반', /카라반|캐러밴/]
].map(([type,slug,label,criterion])=>({
 type,slug,label,url:'/'+(type==='camp'?'camping':'sauna')+'/theme/'+slug+'/',
 accepts(p){
  if(p.type!==type||p.inactive||p.courseOnly)return false;
  const t=[p.name,...p.tags,p.desc,p.auto?.scene,p.spa?.facilities,p.spa?.kind].join(' ');
  return typeof criterion==='function'?criterion(p,t):criterion.test(t);
 }
}));
const guideTags=p=>p.tags.filter(t=>!t.includes('고독한사우너'));
const guideGroup=p=>p.title?'course':p.type==='sauna'?'sauna':'camping';
const guideLink=p=>'/'+guideGroup(p)+'/'+p.id+'/';
const themedPlaces=new Map([...places,...chabakExtras].map(p=>[p.id,guideThemes.filter(t=>t.accepts(p))]));
const themeLabels=p=>(themedPlaces.get(p.id)||[]).map(t=>t.label);
const tripUrl=p=>p.courseOnly?guideLink(routes.find(r=>r.a===p.id))+'#day-1':
  p.chabak?.related?'/camping/'+p.chabak.related+'/#'+p.id:
  chabakExtras.includes(p)?'/camping/theme/car-camping/#'+p.id:guideLink(p);
const mapLink=id=>'/?show='+encodeURIComponent(id==='spa200'?'place-spa200':id);
// Avoid directing drivers to a city centroid in older location-only records.
const areaOnly=p=>p.type==='sauna' && p.approx && !/\d/.test(p.address);
const nearbyCandidate=p=>!p.inactive&&!areaOnly(p)&&
  (!p.chabak||p.auto||p.freeCamp||!['해변','주차장','강변','유원지'].includes(p.chabak.kind))&&
  !/투숙객 전용|회원만 이용|숙박 전용|운영이 중단/.test([p.name,...p.tags,p.desc].join(' '));
