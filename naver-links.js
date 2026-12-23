'use strict';
// Coordinates in the desktop directions URL are Web Mercator metres.
// Leave the POI ID empty when opening a coordinate instead of a NAVER listing.
function naverXY(p){
 const rad=Math.PI/180, R=6378137;
 return [R*p.lng*rad,R*Math.log(Math.tan(Math.PI/4+p.lat*rad/2))].map(n=>n.toFixed(6)).join(',');
}
const pointLink=p=>naverXY(p)+','+encodeURIComponent(p.name)+',,SIMPLE_POI';
const placeQuery=p=>encodeURIComponent(p.region+' '+p.name);
const naverPlaceLink=p=>'https://map.naver.com/p/search/'+placeQuery(p);
const appSearch=p=>'nmap://search?query='+placeQuery(p)+'&appname='+encodeURIComponent(location.origin);
const naverDrive=(from,to)=>'https://map.naver.com/p/directions/'+(from?pointLink(from):'-')+'/'+pointLink(to)+'/-/car';
function appDrive(from,to){
 const args=[];
 const push=(k,v)=>args.push(k+'='+encodeURIComponent(v));
 for(const [prefix,p] of [['s',from],['d',to]]){
   if(!p)continue;
   push(prefix+'lat',p.lat);push(prefix+'lng',p.lng);push(prefix+'name',p.name);
 }
 push('appname',location.origin);
 return 'nmap://route/car?'+args.join('&');
}
// Android Chrome can hand a missing app back to the corresponding HTTPS page.
function mobileLink(scheme,web,android){
 if(!android)return scheme;
 return scheme.replace(/^nmap:/,'intent:')+'#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap;S.browser_fallback_url='+encodeURIComponent(web)+';end';
}
function naverActions(from,to){
 const target=window.self===window.top?'_self':'_blank';
 const android=/Android/i.test(navigator.userAgent);
 const options=[{key:'drive',name:from?'경로':'길찾기',label:from?'네이버 지도에서 경로 보기':'네이버 길찾기',web:naverDrive(from,to),scheme:appDrive(from,to)}];
 if(!from)options.push({key:'search',name:'장소 검색',label:'네이버 장소 검색',web:naverPlaceLink(to),scheme:appSearch(to)});
 const links=options.map(o=>`<a class="${o.key==='drive'?'primary':'secondary'}" data-naver="${o.key}" href="${esc(o.web)}" target="${target}" rel="noopener noreferrer">${o.key==='drive'?icon('route',19):''}${o.label}</a>`).join('');
 const apps=options.map(o=>`<a href="${esc(mobileLink(o.scheme,o.web,android))}" aria-label="네이버 지도 앱에서 ${o.name}">${o.name}</a>`).join('');
 const copy=options.map(o=>`<button type="button" data-copy-web="${o.key}">${icon('copy',15)}${o.name} 링크 복사</button>`).join('');
 return `<div class="naver-actions">
   <div class="actions">${links}</div>
   ${from?'':'<p class="departure">길찾기를 열고 출발지를 입력해 주세요.</p>'}
   <div class="open-mobile">${icon('map',16)}네이버 지도 앱 ${apps}</div>
   <details class="link-help">
    <summary>네이버 지도가 열리지 않나요? ${icon('down',15)}</summary>
    <div class="link-tools">
      <p>링크를 복사해 크롬이나 사파리 주소창에 붙여 넣으세요.</p>
      <div class="copy-links">${copy}</div>
      <label hidden>아래 링크를 직접 복사해 주세요.<input type="text" readonly aria-label="네이버 지도 링크"></label>
    </div>
   </details>
 </div>`;
}
async function copyMapLink(button){
 const group=button.closest('.naver-actions');
 const link=group.querySelector('[data-naver="'+button.dataset.copyWeb+'"]');
 const field=group.querySelector('input');
 field.parentElement.hidden=true;
 try{
   await navigator.clipboard.writeText(link.href);
   toast('네이버 지도 링크를 복사했어요.');
 }catch{
   field.value=link.href;
   field.parentElement.hidden=false;
   field.focus();
   field.select();
 }
}
