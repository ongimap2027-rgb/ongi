'use strict';
// Only a source explicitly describing free overnight camping qualifies.
// A free car park, beach admission or a day-use picnic does not.
const freeCampNotice='한국관광공사가 무료 야영을 안내한 곳이에요. 당일 개방 구역과 취사·주차·차박 가능 여부는 별개이므로 관리기관 공지와 현장 표지를 확인하세요.';
const campEvidence=(source,note)=>({source,note,checked:'2026-12-27'});
const freeCampUpdates={
 car028:campEvidence(
  'https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=eb6d9b4c-7277-42c7-b11b-04b25971efe0',
  '수주팔봉 캠핑장으로 안내된 팔봉교 아래 개방 구간만 해당해요. 달천 다른 구간과 출렁다리 주차장은 제외해요. 출발 전에 충주시에 개방 여부를 확인하세요.'
 )
};
for(const p of places)if(freeCampUpdates[p.id])p.freeCamp=freeCampUpdates[p.id];
const freeCampAdditions=[
 {
  id:'fc-namnoil',name:'남노일강변유원지',region:'강원',city:'홍천군',address:'강원특별자치도 홍천군 남면 남노일리 고주암교 일대',
  lat:37.6779861,lng:127.7607217,tags:['홍천강','강변','자갈밭'],
  desc:'고주암교를 사이에 두고 강변 바닥이 모래와 자갈로 달라져요. 짐을 내리기 전에 개방된 쪽의 바닥 상태부터 살펴보세요.',
  coordSource:'https://chs.clubrichtour.co.kr/bbs/board.php?bo_table=datagokr_Kor&wr_id=35617',
  reviews:[{label:'네이버 블로그',href:'https://m.blog.naver.com/spzhxhvldk/223197939673'}],
  freeCamp:campEvidence('https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=aa2edefa-4fb9-4c29-be8e-16d9fdc57f22',
   '무료 야영 안내는 남노일리 유원지에 한정돼요. 강변 통제 안내와 화장실 개방 여부를 확인하고 차량은 지정된 곳에 세우세요.')
 },
 {
  id:'fc-gaeya',name:'개야강변 야영장',aliases:['개야리유원지'],region:'강원',city:'홍천군',address:'강원특별자치도 홍천군 서면 개야리 강변 일대',
  lat:37.68982,lng:127.62475,tags:['홍천강','산책로','강변'],
  desc:'낮은 산에 둘러싸인 홍천강 가장자리에 있어요. 강변 산책을 마친 뒤 개야리 마을 쪽으로 걷는 일정을 함께 잡아 보세요.',
  coordSource:'https://camiut.com/p/free-개야리유원지/',
  reviews:[{label:'네이버 블로그',href:'https://m.blog.naver.com/rianse/224275212247'}],
  freeCamp:campEvidence('https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=b48f271a-d6bd-4e4a-8318-8ce75e16a290',
   '개야리 강변의 야영 구역을 찾아가세요. 핀은 유원지 대표 위치예요. 화장실과 급수 시설, 화기 사용 규정을 먼저 확인하세요.')
 },
 {
  id:'fc-danyang',name:'단양생태체육공원',region:'충북',city:'단양군',address:'충북 단양군 단양읍 별곡리 92 일대',
  lat:36.99190,lng:128.36355,tags:['남한강','자전거길','도심 인근'],
  desc:'단양읍 시내에서 장을 보고 남한강을 따라 자전거를 타기 좋은 동선이에요. 공원에 간이화장실과 개수대가 안내돼 있어요.',
  coordSource:'https://camiut.com/p/free-단양생태체육공원/',
  reviews:[{label:'단양 캠핑 소개',href:'https://yelmblog.tistory.com/entry/단양-캠핑장-오토캠핑-노지-차박지'}],
  freeCamp:campEvidence('https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=ee470ac2-2ee8-48e6-a254-3a913fb08a5e',
   '공원 안에서 야영을 허용한 곳만 이용하세요. 운동장·주차장과 구분하고 행사나 하천 통제 여부를 단양군에 확인하세요.')
 },
 {
  id:'fc-sinchon',name:'신촌숲',aliases:['고령 신촌유원지'],region:'경북',city:'고령군',address:'경북 고령군 쌍림면 신촌길 39-5 일대',
  lat:35.674168,lng:128.185549,tags:['숲속','안림천','텐트 야영'],
  desc:'안림천과 나란히 이어지는 숲길에 산책로와 전망 데크가 있어요. 주차한 뒤 텐트와 짐을 옮겨야 하므로 장비를 가볍게 준비하세요.',
  coordSource:'https://jpn.clubrichtour.co.kr/bbs/board.php?bo_table=datagokr_Kor&wr_id=6287',
  reviews:[{label:'네이버 블로그',href:'https://m.blog.naver.com/happycloud24/223559848787'}],
  freeCamp:campEvidence('https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=7cca0eec-a2fa-4f58-80b4-a071f4d7733e',
   '텐트 야영을 위한 곳이에요. 차박·카라반·장박은 불가해요. 화장실과 개수대가 있으며 취사 규정은 현장에서 확인하세요.')
 }
];
for(const p of freeCampAdditions){
 places.push({...p,type:'camp',approx:true,price:'야영료 무료 · 관광공사 안내 기준',hours:'',source:p.freeCamp.source});
}
