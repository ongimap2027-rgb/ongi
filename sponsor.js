'use strict';
// Only the map page owns this slot. Changing courses never requests another ad.
(()=>{
 const template=document.getElementById('header-banner');
 if(!template||location.protocol!=='https:'||window.innerWidth<320)return;
 const banner=template.content.firstElementChild;
 const ad=banner.querySelector('ins.adsbygoogle');
 const {adClient,adSlot}=ad.dataset;
 if(!/^ca-pub-\d{16}$/.test(adClient)||!/^\d+$/.test(adSlot))return;

 // Reuse the asynchronous verification snippet in <head>, even if it loaded first.
 const script=document.head.querySelector('script[src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+adClient+'"]');
 if(!script)return;
 const showBanner=()=>{
   if(!template.isConnected||window.innerWidth<320)return;
   template.replaceWith(banner);
   if(!ad.offsetWidth){banner.remove();return}
   try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}
   catch{banner.remove()}
 };
 if(window.adsbygoogle?.push)showBanner();
 else script.addEventListener('load',showBanner,{once:true});
})();
