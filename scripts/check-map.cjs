// Exercise the actual navigation and template functions with an in-memory map and DOM.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
function load(width, query, savedIds = []) {
  const nodes = new Map();
  const document = {
    addEventListener() {}, querySelectorAll() {return []},
    querySelector(selector) {
      if(!nodes.has(selector)) {
        const classes = new Set();
        nodes.set(selector,{
          addEventListener(){}, setAttribute(){}, querySelectorAll(){return []},
          value:'', innerHTML:'', scrollTo(){}, scrollTop:0,
          classList:{toggle(k,b){if(b) classes.add(k);else classes.delete(k)},contains:k=>classes.has(k),add(){},remove(){}}
        });
      }
      return nodes.get(selector);
    }
  };
  const map={set(places,{focus}){this.focus=focus;this.places=places},snapshot(){return {}},restore(){}};
  const location=new URL('https://ongimap.com/'+query);
  let stored = JSON.stringify(savedIds);
  const window={innerWidth:width,addEventListener(){}};
  const context=vm.createContext({URL, URLSearchParams,location,window,document,
    history:{replaceState(a,b,url){location.href=url.href}},
    matchMedia:()=>({matches:width<801}), navigator:{userAgent:width<801?'Android':'desktop'},
    localStorage:{getItem:()=>stored,setItem:(k,v)=>{stored=v}},
    createNaverMap:()=>map,assert,map,setTimeout(){},clearTimeout(){}});
  for(const [,src] of html.matchAll(/<script defer src="([^"?]+)\?/g)){
    if(['naver-map.js','contact.js','sponsor.js'].includes(src))continue;
    vm.runInContext(fs.readFileSync(path.join(root,src),'utf8'),context,{filename:src});
  }
  return code=>vm.runInContext(code,context);
}
for(const width of [390,1440]){
  const run=load(width,'?show=winter',['rjc01-c28','not-real']);
  run(`
    assert.equal(state.courseView,'winter');
    assert.equal(saved.size,1);
    assert.equal(currentGroup().list.length,12);
    assert.equal(routes.filter(r=>!r.winter).length,60);
    assert.equal(new Set(routes.map(r=>r.id)).size,routes.length);
    assert.equal(new Set(rows.keys()).size,catalog.length+courseStops.length+routes.length);
    assert.equal(content.innerHTML.split('class="course-card"').length-1,12);
    for (const r of routes) {
      const a=get(r.a), b=get(r.b);
      assert.equal(a.type,'camp');
      assert.equal(b.type,'sauna');
      assert.ok(tripStops(r).every(id=>get(id)));
      assert.ok(Number.isFinite(km(a,b)));
      if (r.winter) {
        assert.ok(km(a,b)<60);
        assert.ok(map.places.includes(a)&&map.places.includes(b));
      }
      openItem(r.id);
      assert.equal(state.focus,r.id);
      assert.equal(map.focus[0],a);
      assert.equal(map.focus[1],b);
      assert.equal(location.searchParams.get('show'),r.id);
      assert.ok(content.innerHTML.includes('data-naver="drive"'));
      assert.equal(content.innerHTML.includes('캠핑장 1박'),!r.visit);
      assert.ok(!content.innerHTML.includes('undefined'),r.id);
      for(const id of tripStops(r)){
        openItem(id);
        assert.equal(state.focus,id);
        assert.ok(content.innerHTML.includes(esc(get(id).name)));
        assert.ok(!content.innerHTML.includes('href=""'),id);
        back();
        assert.equal(state.focus,r.id);
      }
      if(r.winter)save(r.id);
      back();
      assert.equal(location.searchParams.get('show'),'winter');
    }
    assert.equal(saved.size,13);
    clean();state.view='saved';render();
    assert.equal(content.innerHTML.split('class="course-card"').length-1,13);
    home();
    assert.equal(currentRows().length,places.length);
    assert.equal(content.innerHTML.split('class="course-card"').length-1,routes.length);
    showChabak();assert.ok(currentRows().every(p=>p.chabak));
    changeType('camp');assert.ok(currentRows().every(p=>p.type==='camp'));
    changeType('sauna');assert.ok(currentRows().every(p=>p.type==='sauna'));
  `);
  const camps=load(width,'?show=camping');
  camps(`
    assert.equal(state.category,'camp');
    assert.equal(currentRows().length,places.filter(p=>p.type==='camp').length);
    assert.ok(content.innerHTML.includes('data-action="free-camping"'));
    assert.equal(currentRows().filter(p=>matches(p,'무료 캠핑')).length,5);
    assert.ok(!inTheme(get('fc-sinchon'),'차박 성지'));
    assert.ok(inTheme(get('fc-sinchon'),'무료 캠핑'));
    for(const t of guideThemes){
      const rows=catalog.filter(p=>inTheme(p,t.label));
      assert.ok(rows.length>0 && rows.every(p=>p.type===t.type),t.label);
    }
    for(const p of catalog) {
      assert.equal(!!p.freeCamp,inTheme(p,'무료 캠핑'),p.name);
      assert.ok(!guideTags(p).join(' ').includes('고독한사우너'));
      assert.ok(!tripUrl(p).includes('undefined'));
      if(p.freeCamp) assert.ok(p.freeCamp.source.startsWith('https://korean.visitkorea.or.kr/'));
    }
  `);
  const free=load(width,'?show=camp-free');
  assert.equal(free("currentRows().length"),5);
  assert.equal(free("state.category"),'camp');
  assert.ok(free("content.innerHTML.includes('/camping/theme/free/')"));
  assert.equal(load(width,'?show=sauna-open-air')("currentRows().every(p=>p.type==='sauna')"),true);
  const savedLink=load(width,'?show=rspa047-car032',['rspa047-car032']);
  assert.equal(savedLink("saved.has(state.focus) && state.focus"),'rspa047-car032');
  assert.equal(load(width,'?show=place-spa200')('state.focus'),'spa200');
  assert.equal(load(width,'?show=spa200')('state.theme===saunaReviews'),true);
  console.log('Navigation checks passed at width',width);
}
