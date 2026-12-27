'use strict';
const byId = id=>document.getElementById(id);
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
for(const img of document.querySelectorAll('figure img')) {
  const fallback=()=>{
    if(img.dataset.fallback) {
      const src=img.dataset.fallback;
      delete img.dataset.fallback;
      img.src=src;
    } else {
      const frame=img.closest('.frame');
      frame.classList.add('missing');
      frame.textContent='사진은 아래 출처에서 확인하세요.';
    }
  };
  img.addEventListener('error',fallback);
  if(img.complete && !img.naturalWidth) fallback();
}
