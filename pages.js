'use strict';
const byId = id=>document.getElementById(id);
const homeBack=byId('home-back');
if(homeBack && document.referrer && new URL(document.referrer).origin===location.origin) {
  homeBack.addEventListener('click',event=>{
    if(event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if(window.navigation?.canGoBack ?? (history.length>1)) {
      event.preventDefault();
      history.back();
    }
  });
}
const share = byId('share');
share.hidden = false;
share.addEventListener('click',async () => {
  const url = location.origin + location.pathname;
  try {
    if(navigator.share) return await navigator.share({title:document.title,url});
    await navigator.clipboard.writeText(url);
    share.textContent='복사 완료';
    setTimeout(()=>{share.textContent='공유'},2000);
  } catch(err) {
    if(err.name!=='AbortError') window.prompt('주소를 복사하세요.',url);
  }
});
const directory = byId('directory');
if(directory) {
  const area=byId('area'), find=byId('find'), count=byId('count');
  const unit=count.textContent.slice(-1);
  const compact = text=>text.toLowerCase().replace(/[\s·()_-]/g,'');
  const items = [...directory.children].map(li=>[li,compact(li.textContent+' '+li.dataset.words)]);
  function filter() {
    const query=compact(find.value);
    let n=0;
    for(const [li,words] of items) {
      li.hidden=!!((area.value && area.value!==li.dataset.region) || !words.includes(query));
      if(!li.hidden) n++;
    }
    count.textContent=n?n+unit:'검색 결과가 없어요. 지역이나 검색어를 바꿔 보세요.';
  }
  area.addEventListener('change',filter);
  find.addEventListener('input',filter);
  window.addEventListener('pageshow',filter);
}
for(const img of document.querySelectorAll('figure img, .near-thumb img')) {
  const fallback=()=>{
    if(img.dataset.fallback) {
      const src=img.dataset.fallback;
      delete img.dataset.fallback;
      img.src=src;
    } else {
      const thumb=img.closest('.near-thumb');
      if(thumb) {
        thumb.replaceWith(thumb.querySelector('.badge'));
        return;
      }
      const frame=img.closest('.frame');
      const place=frame.closest('.place');
      if(place) {
        place.classList.remove('with-photo');
        frame.closest('figure').remove();
        return;
      }
      frame.classList.add('missing');
      frame.textContent='사진은 아래 출처에서 확인하세요.';
    }
  };
  img.addEventListener('error',fallback);
  if(img.complete && !img.naturalWidth) fallback();
}

const favorite=byId('favorite');
if(favorite) {
  const key='ongi-favorites-v1', id=favorite.dataset.id;
  function updateFavorite(toggle=false) {
    try {
      const saved=new Set(JSON.parse(localStorage.getItem(key)||'[]'));
      if(toggle) {
        if(saved.has(id)) saved.delete(id);
        else saved.add(id);
        localStorage.setItem(key,JSON.stringify([...saved]));
      }
      favorite.setAttribute('aria-pressed',String(saved.has(id)));
      favorite.querySelector('span').textContent=saved.has(id)?'저장됨':'저장';
      favorite.hidden=false;
    } catch {
      favorite.hidden=true;
      if(toggle) window.alert('브라우저에서 저장할 수 없어요.');
    }
  }
  favorite.addEventListener('click',()=>updateFavorite(true));
  window.addEventListener('pageshow',()=>updateFavorite());
  window.addEventListener('storage',()=>updateFavorite());
}
const copyAddress=byId('copy-address');
if(copyAddress) {
  copyAddress.hidden=false;
  copyAddress.addEventListener('click',async()=>{
    const address=copyAddress.previousElementSibling.textContent;
    const label=copyAddress.querySelector('span');
    try {
      await navigator.clipboard.writeText(address);
      label.textContent='복사됨';
      setTimeout(()=>{label.textContent='복사'},1800);
    } catch {
      window.prompt('주소를 복사하세요.',address);
    }
  });
}
const pictures=[...document.querySelectorAll('.place .frame img, .shot .frame img')];
if(pictures.length) {
  const viewer=document.createElement('dialog');
  viewer.className='viewer';
  viewer.setAttribute('aria-label','사진 갤러리');
  viewer.innerHTML=`<div class="viewer-bar"><button aria-label="이전 사진">‹ 이전</button>
    <span aria-live="polite"></span><button aria-label="다음 사진">다음 ›</button><button>닫기</button></div>
    <figure></figure>`;
  document.body.append(viewer);
  const [prev,next,closeButton]=viewer.querySelectorAll('button');
  const caption=viewer.querySelector('span');
  const slide=viewer.querySelector('figure');
  let current;
  const available=()=>[...new Map(pictures.filter(img=>img.isConnected).map(img=>[img.src,img])).values()];
  function show(img) {
    const all=available();
    current=all.find(item=>item.src===img.src)||all[0];
    if(!current) return viewer.close();
    const copy=current.cloneNode();
    copy.loading='eager';
    copy.addEventListener('error',()=>{
      if(copy.dataset.fallback){
        const src=copy.dataset.fallback;
        delete copy.dataset.fallback;
        copy.src=src;
      } else copy.replaceWith('사진을 불러올 수 없어요.');
    });
    const label=document.querySelector('h1').textContent;
    caption.textContent=(all.indexOf(current)+1)+' / '+all.length+' · '+label;
    prev.hidden=next.hidden=all.length<2;
    slide.replaceChildren(copy,current.closest('figure').querySelector('figcaption').cloneNode(true));
  }
  function move(delta) {
    const all=available();
    if(!all.length) return viewer.close();
    show(all[(all.indexOf(current)+delta+all.length)%all.length]);
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  closeButton.onclick=()=>viewer.close();
  viewer.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft') move(-1);
    if(event.key==='ArrowRight') move(1);
  });
  viewer.addEventListener('click',event=>{
    if(event.target===viewer || event.target.tagName==='IMG') viewer.close();
  });
  for(const picture of pictures) {
    const zoom=document.createElement('button');
    zoom.className='zoom';
    zoom.setAttribute('aria-label',picture.alt+' 사진 크게 보기');
    zoom.textContent='크게 보기';
    picture.parentElement.append(zoom);
    zoom.addEventListener('click',()=>{
      show(picture);
      viewer.showModal();
    });
  }
}
