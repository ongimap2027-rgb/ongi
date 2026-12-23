'use strict';
// Place lists, driving links and distances remain usable while the SDK loads.
const toRad=Math.PI/180;
function km(a,b){
 const hav=Math.sin((b.lat-a.lat)*toRad/2)**2+Math.cos(a.lat*toRad)*Math.cos(b.lat*toRad)*Math.sin((b.lng-a.lng)*toRad/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,hav)));
}
const kmText=d=>d<.05?'같은 단지':d<1?'약 '+Math.round(d*100)*10+'m':'약 '+d.toFixed(1)+'km';
const eq=(p,q)=>Math.abs(p.lat-q.lat)<.00005&&Math.abs(p.lng-q.lng)<.00005;
const pixelsBetween=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ranked='e0 c0 jc01 c38 e22 a2 e24 c14 s36 b3 b6 c34 e14 e28 e17 s15 s11 w21 s9 s19 w14 s30 w24 w1 w16 s34 s33 w11 e23 s23 c36 e8 e19 e32 w27 s13 c30 e27 c18 w9 s22 c13 s17 e21 e20 w22 w12 s29 e25 w0 w18'.split(' ');
const priorities=new Map(ranked.map((k,i)=>[k,i]));
const pinTemplate=(type,active=false)=>`<span class="pin-body ${type}${active?' active':''}">${icon(type,22)}</span>`;
function visiblePins({selected,rows,route,ll,z,size,sm}){
   const dots=[],overview=z<8.45;
   const grid=sm&&overview?53:z<7?46:z<7.75?60:z<8.45?62:z<10?52:46;
   const shown=route?selected:[...selected,...rows.filter(p=>!selected.includes(p)).sort((a,b)=>(priorities.get(a.id)??500)-(priorities.get(b.id)??500))];
   const twins=selected.length===2&&pixelsBetween(ll(selected[0]),ll(selected[1]))<44;
   for(const p of shown){
     const a=ll(p),on=selected.includes(p);
     if(a.x < -32 ||a.x>size.x+32||a.y< -10||a.y>size.y+52)continue;
     let offset=0;
     if(twins&&on)offset=selected[0]===p?22:-22;
     if(!on){
       // Reserve the right-hand map controls on small screens.
       if(sm&&a.x>size.x-68 && a.y>size.y-(window.innerHeight<=570?130:225) && a.y<size.y+8)continue;
       if(z>=13&&dots.some(q=>eq(p,q.p))){ offset=p.type==='camp'?-31:31 }
       else if(dots.some(q=>pixelsBetween(a,q.a)<(q.on?grid+17:grid)))continue;
     }
     dots.push({a,p,on,offset});
   }
   return dots;
}

// Web Mercator coordinates give us a view before NAVER Maps finishes loading.
function viewForPlaces(items,width,height,route=false){
 const home=!items.length;
 const points=home?[{lat:33.05,lng:125.05},{lat:38.71,lng:130.18}]:items;
 const ys=points.map(p=>Math.asinh(Math.tan(p.lat*toRad)));
 const xs=points.map(p=>p.lng*toRad);
 const north=Math.max(...ys),south=Math.min(...ys),west=Math.min(...xs),east=Math.max(...xs);
 const small=width<600;
 const top=Math.min(height*.27,home?75:small?125:152),bottom=Math.min(height*.23,home?56:88);
 const w=Math.max(70,width-(home?20:small?110:190)),h=Math.max(80,height-top-bottom);
 const scale=Math.min(w/Math.max(.0000001,east-west),h/Math.max(.0000001,north-south));
 const z=Math.floor(Math.log2(2*Math.PI*scale/256));
 const zoom=Math.min(home?9:points.length===1?15:route?16:13,Math.max(6,z));
 const midY=(north+south)/2+(top-bottom)*Math.PI/(256*2**zoom);
 return {center:{lat:Math.atan(Math.sinh(midY))/toRad,lng:(west+east)/2/toRad},zoom,home};
}
