'use strict';
const svgPaths = {
 car:'<path d="m4.3 10 1.9-5a2 2 0 0 1 1.9-1.3h7.8a2 2 0 0 1 1.9 1.3l1.9 5M3 8H1.7M21 8h1.3M3.5 17.5v1.8a1 1 0 0 0 1 1h1.4a1 1 0 0 0 1-1v-1.5m10.2 0v1.5a1 1 0 0 0 1 1h1.4a1 1 0 0 0 1-1v-1.8"/><rect x="2.5" y="10" width="19" height="7.6" rx="2.4"/><path d="M6 13.7h1.7m8.6 0H18"/>',
 external:'<path d="M13 4h7v7m-1.2-5.8L10 14m8 0v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
 search:'<circle cx="10.6" cy="10.6" r="7.2"/><path d="m16 16 5 5"/>',
 grid:'<g stroke="none" fill="currentColor"><rect x="2.4" y="2.4" width="8.3" height="8.3" rx="2.1"/><rect x="13.3" y="2.4" width="8.3" height="8.3" rx="2.1"/><rect x="2.4" y="13.3" width="8.3" height="8.3" rx="2.1"/><rect x="13.3" y="13.3" width="8.3" height="8.3" rx="2.1"/></g>',
 sauna:'<path d="M6.7 13.5c2.7-3.4-3.1-4.8-.1-8.6m5.3 8.2c3.2-3.6-3.6-6 .1-10.4m5.4 10.8c2.8-3.5-3.1-5-.1-8.6M3.9 12.4C2.6 13 2 14 2 15.1c0 6.9 20 6.9 20 0 0-1.1-.6-2.1-1.9-2.7M6.5 16.5c2.4 1.5 8.6 1.5 11 0" stroke-width="1.85"/>',
 camp:'<path d="m9.7 3.1 11.1 17.4H3.2L14.3 3.1M1.5 20.5h21M8 20.5l4-7.2 4 7.2" stroke-width="2.05"/>',
 map:'<path d="m2.5 5 6.2-2.2L15.3 5l6.2-2.2V19l-6.2 2.2L8.7 19l-6.2 2.2zM8.7 2.8V19m6.6-14v16.2"/>',
 sparkle:'<path d="m10 3.4 2.4 6.4 6.1 2.2-6.1 2.4-2.4 6.2-2.3-6.2L1.5 12l6.2-2.2L10 3.4ZM19 2v5m-2.5-2.5h5M19.7 16v4m-2-2h4"/>',
 bookmark:'<path d="M5.1 4.7c0-1.2.9-2.2 2.1-2.2h9.6c1.2 0 2.1 1 2.1 2.2v16.6L12 17l-6.9 4.3Z"/>',
 help:'<circle cx="12" cy="12" r="9.4"/><path d="M9.2 8.8a2.9 2.9 0 0 1 3-2.7c1.8 0 3 1 3 2.5 0 2.7-3.1 2.6-3.1 5M12.1 17h.01"/>',
 pin:'<path d="M20 10c0 5.3-8 12-8 12S4 15.3 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.65"/>',
 route:'<circle cx="5.2" cy="17.9" r="3"/><path d="M8.2 18h10a3.4 3.4 0 1 0 0-6.8H6.1a3.4 3.4 0 1 1 0-6.8h5.2"/><path d="M21.8 5.7c0 2.8-3.7 6-3.7 6s-3.8-3.2-3.8-6a3.75 3.75 0 1 1 7.5 0Z" fill="currentColor"/><circle cx="18.05" cy="5.6" r="1.35" stroke="none" fill="white"/>',
 sliders:'<path d="M4 6.8h6M15 6.8h5M4 17.2h3m5 0h8"/><circle cx="12.5" cy="6.8" r="2.5"/><circle cx="9.5" cy="17.2" r="2.5"/>',
 list:'<path d="M8 5.5h13M8 12h13M8 18.5h13M3 5.5h.1M3 12h.1M3 18.5h.1" stroke-width="2.3"/>',
 fit:'<path d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4"/>',
 locate:'<circle cx="12" cy="12" r="7.4"/><path d="M12 1.5v3m0 15v3M1.5 12h3m15 0h3"/><circle cx="12" cy="12" r="2.5" stroke="none" fill="currentColor"/>',
 minus:'<path d="M4.5 12h15"/>',plus:'<path d="M4.5 12h15M12 4.5v15"/>',x:'<path d="m5 5 14 14M19 5 5 19"/>',
 right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',
 check:'<path d="m4 12 5 5L20 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 price:'<path d="M2 10h20M4 5l3.8 14L12 6l4.2 13L20 5"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2.5"/><path d="M15.5 5V4c0-.6-.8-1.4-1.5-1.4H5c-1 0-2 .8-2 2V14c0 1 .9 2 2 2"/>',
 refresh:'<path d="M20.6 10A8.7 8.7 0 0 0 5 6.4L3 9m0 0V3m0 6h6m-5.6 5a8.7 8.7 0 0 0 15.5 3.6L21 15m0 0v6m0-6h-6"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.6.5l3-3a5 5 0 0 0-7.1-7l-1.6 1.6M14 11a5 5 0 0 0-7.6-.5l-3 3a5 5 0 0 0 7.1 7l1.6-1.6"/>',
};
function icon(name,sz=20){return `<svg class="ico ico-${name}" width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${svgPaths[name]}</svg>`}
for (const n of document.querySelectorAll('[data-icon]')) n.innerHTML=icon(n.dataset.icon);
