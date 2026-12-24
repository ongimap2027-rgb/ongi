'use strict';

// The SDK is requested by index.html. The map stays in the same visible element
// for the lifetime of this page. Filters and deep links can arrive before it.
function createNaverMap(select,notify){
 const host=document.getElementById('naver-map'), box=host.parentElement;
 const script=document.getElementById('naver-sdk');
 const notice=document.getElementById('map-notice'),title=document.getElementById('map-notice-title');
 const explanation=document.getElementById('map-explanation'),retry=document.getElementById('map-retry');
 const controls=document.querySelector('.controls');
 const minus=controls.querySelector('[data-action="minus"]'),plus=controls.querySelector('[data-action="plus"]');
 const errors={
   sdk:['네이버 지도 스크립트를 불러오지 못했어요','네트워크 연결과 콘텐츠 차단 설정을 확인해 주세요.'],
   auth:['네이버 지도 인증을 완료하지 못했어요','다시 시도해 주세요. 오류가 계속되면 네이버 클라우드의 Dynamic Map 설정과 등록 주소를 확인하세요. 현재 주소는 '+location.origin+' 입니다.'],
   boot:['네이버 지도를 시작하지 못했어요','다시 시도해 주세요. 장소 목록과 추천 코스는 계속 볼 수 있어요.'],
   slow:['네이버 지도 응답이 늦어지고 있어요','기다리거나 다시 시도해 주세요.'],
   blocked:['브라우저가 네이버 지도 연결을 막았어요','브라우저의 사이트 설정이나 네트워크에서 지도 연결을 허용해야 해요.']
 };
 let state='loading',problem='',map=null,N=null,frame=0,initialized=false;
 let data=[],focus=[],route=null,kind='home',lines=[],hereMarker;
 const markers=new Map();
 const fit=items=>viewForPlaces(items,box.clientWidth,box.clientHeight,!!route);
 let view=fit([]);
 const latLng=p=>new N.LatLng(p.lat,p.lng);
 const status=()=>errors[state]?.[0]|| (state==='ready'?'현재 네이버 지도를 사용 중이에요.'+problem:'네이버 지도를 불러오는 중이에요.');
 function show(next){
   if(state==='auth'||state==='blocked')return;
   state=next;
   const error=errors[state];
   if(error||state==='ready')clearTimeout(timer);
   host.setAttribute('aria-busy',String(state==='loading'));
   notice.hidden=state==='ready';
   controls.hidden=state!=='ready';
   title.textContent=status();
   explanation.textContent=error?.[1]||'';
   retry.hidden=explanation.hidden=!error;
   notice.classList.toggle('error',!!error);
   const output=document.getElementById('map-status');
   if(output)output.textContent=status();
 }
 const timer=setTimeout(()=>show('slow'),16000);
 retry.addEventListener('click',()=>location.reload());
 window.navermap_authFailure=()=>show('auth');
 document.addEventListener('securitypolicyviolation',e=>{
   if(e.disposition==='enforce'&&/^https:\/\/[^/]*\.(naver\.com|pstatic\.net)(\/|$)/.test(e.blockedURI)
      &&/^(script-src|worker-src|connect-src|img-src)/.test(e.effectiveDirective)&&state!=='ready')show('blocked');
 });
 function drawRoute(){
   for(const l of lines)l.setMap(null);
   lines=[];
   if(!route||focus.length!==2)return;
   const path=focus.map(latLng);
   lines.push(new N.Polyline({map,path,strokeColor:'#fff',strokeWeight:7,clickable:false}));
   lines.push(new N.Polyline({map,path,strokeColor:'#814625',strokeWeight:4,strokeStyle:'shortdash',clickable:false}));
 }
 function overlayError(err){
   console.warn('온기맵 지도 표시 오류',err.name,err.message);
   if(!problem){
     problem=' 일부 장소를 표시하지 못했어요.';
     notify('일부 장소를 지도에 표시하지 못했어요. 목록에서 확인할 수 있어요.');
     if(state==='ready')show('ready');
   }
 }
 function redraw(){
   if(!map||!initialized||state==='auth'||state==='blocked')return;
   const z=map.getZoom(),size={x:box.clientWidth,y:box.clientHeight};
   const projection=map.getProjection();
   if(!projection||!size.x||!size.y)return;
   const ll=p=>projection.fromCoordToOffset(latLng(p));
   const shown=visiblePins({selected:focus,rows:data,route,ll,z,size,sm:size.x<620});
   const required=new Set();
   for(const {p,offset,on} of shown){
     const key=p.id+'-'+offset+'-'+on;
     required.add(key);
     if(markers.has(key))continue;
     const label=esc(p.name);
     const content='<button type="button" class="poi naver-poi" data-open="'+p.id+'" aria-label="'+label+' · '+(p.chabak?'차박 성지':p.type==='camp'?'캠핑장':'사우나')+'">'+pinTemplate(p.chabak?'car':p.type,on)+'<span class="map-tip'+(on?' selected':'')+'">'+label+'</span></button>';
     const marker=new N.Marker({position:latLng(p),map,title:p.name,zIndex:on?100:2,
       icon:{content,size:new N.Size(40,46),anchor:new N.Point(20+offset,45)}});
     const listener=N.Event.addListener(marker,'click',()=>select(p.id));
     markers.set(key,{marker,listener});
   }
   for(const [key,{marker,listener}] of markers){
     if(required.has(key))continue;
     N.Event.removeListener(listener);marker.setMap(null);markers.delete(key);
   }
   minus.disabled=z<=6;plus.disabled=z>=19;
 }
 function refresh(){
   if(frame||!initialized)return;
   frame=requestAnimationFrame(()=>{
     frame=0;
     try{redraw()}catch(e){overlayError(e)}
   });
 }
 function move(){
   if(!initialized)return;
   map.updateBy(latLng(view.center),view.zoom);
   refresh();
 }
 function remember(){
   if(!initialized)return;
   const c=map.getCenter();
   view={center:{lat:c.lat(),lng:c.lng()},zoom:map.getZoom(),home:view.home};
   refresh();
 }
 function ready(){
   if(!map||initialized||state==='auth'||state==='blocked')return;
   initialized=true;
   show('ready');
   try{move();drawRoute();refresh()}catch(e){overlayError(e)}
 }
 function resized(){
   if(!box.clientWidth||!box.clientHeight)return;
   if(!map){if(window.naver?.maps?.Map)mount();return}
   if(!initialized||state!=='ready')return;
   const size=map.getSize();
   if(size.width===box.clientWidth&&size.height===box.clientHeight)return;
   map.setSize(new N.Size(box.clientWidth,box.clientHeight));
   if(view.home)view=fit([]);
   else if(kind==='focus'||kind==='group')view=fit(kind==='focus'?focus:data);
   move();
 }
 function mount(){
   if(map||state==='auth'||state==='blocked')return;
   if(!box.clientWidth||!box.clientHeight)return;
   N=window.naver?.maps;
   if(!N?.Map){show('sdk');return}
   try{
     map=new N.Map('naver-map',{center:latLng(view.center),zoom:view.zoom,
       minZoom:6,maxZoom:19,zoomControl:false,mapTypeControl:false,scaleControl:true,keyboardShortcuts:true});
     // These events can arrive in a different order on cached and uncached loads.
     for(const event of ['init','tilesloaded','idle'])N.Event.once(map,event,ready);
     N.Event.addListener(map,'idle',remember);
     N.Event.addListener(map,'dragstart',manual);
     N.Event.addListener(map,'tilesloaded',refresh);
   }catch(err){
     console.error('네이버 지도 초기화 오류',err.name,err.message);
     show('boot');
   }
 }
 function manual(){view.home=false;kind='keep'}
 function locate(here){
   if(here.lat<32||here.lat>39.4||here.lng<124||here.lng>132)return notify('현재 대한민국 지역의 장소만 안내해요.');
   manual();view={center:here,zoom:13,home:false};move();
   hereMarker?.setMap(null);
   hereMarker=new N.Marker({position:latLng(here),map,clickable:false,icon:{content:'<span class="blue-dot"></span>',anchor:new N.Point(10,10)}});
   notify('현재 위치를 파란 점으로 표시했어요.');
 }
 for(const type of ['wheel','touchstart','keydown','dblclick'])host.addEventListener(type,manual,{passive:true});
 if(window.naver?.maps?.Map)mount();
 else{
   script.addEventListener('load',mount,{once:true});
   script.addEventListener('error',()=>show('sdk'),{once:true});
   // An async script might have finished (or failed) before the app scripts ran.
   window.addEventListener('load',()=>{if(!map)mount()},{once:true});
 }
 if(typeof ResizeObserver==='function')new ResizeObserver(resized).observe(box);
 else window.addEventListener('resize',resized);
 return {
   status,
   set(rows,options={}){
     data=rows;focus=options.focus||[];route=options.connection||null;
     const next=options.kind||'keep';
     if(next!=='keep'){
       kind=next;
       view=fit(next==='focus'?focus:next==='group'?rows:[]);
     }
     if(!initialized||state!=='ready')return;
     try{if(next!=='keep')move();drawRoute();refresh()}catch(e){overlayError(e)}
   },
   control(action,point){
     if(!initialized||state!=='ready')return;
     if(action==='locate'&&point)return locate(point);
     if(action==='fit'){kind='home';view=fit([]);move();return}
     if(action==='plus'||action==='minus'){
       remember();manual();
       view.zoom=Math.min(19,Math.max(6,view.zoom+(action==='plus'?1:-1)));
       move();
     }
   },
   snapshot(){return {center:{...view.center},zoom:view.zoom,home:view.home}},
   restore(last){
     if(!last)return;
     kind=last.home?'home':'keep';
     view=last.home?fit([]):{...last};move();
   }
 };
}
