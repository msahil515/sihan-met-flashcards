const {chromium}=require(process.env.HOME+'/node_modules/playwright-core');const fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium'});
const p=await b.newPage({viewport:{width:393,height:851},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));
await p.goto('http://127.0.0.1:8791/');await p.waitForFunction('window.ICD');
const go=async h=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(180)};
const shot=async n=>p.screenshot({path:'/tmp/icdt/'+n+'.png'});
await shot('home');
const f=await p.evaluate(()=>{const C=ICD.C;return {dep:C.link['6A70'],pd:C.link['6D10'],a00:C.docs.findIndex(d=>d.c==='6A00'),bi:C.link['6A61.8'],tbl:C.link['6C40.3'],m:ICD.M.findIndex(e=>e[0]==='6A20'),sl:ICD.M.findIndex(e=>e[0]==='7A00'),vis:ICD.M.findIndex(e=>e[0]==='9D90')}});
console.log(JSON.stringify(f));
await go('#/s/9');await shot('sec');
await go('#/d/'+f.dep[0]);await shot('dep');
await go('#/d/'+f.bi.join('/'));await shot('bip');
await go('#/p/101');await shot('tbl');await go('#/p/451');await shot('mat');await go('#/p/760');await shot('cw');await go('#/p/38');await shot('list');
await go('#/m/'+f.m);await shot('m');await go('#/m/'+f.vis);await p.evaluate(()=>scrollTo(0,900));await shot('vis');await go('#/all');await shot('all');
await go('#/find');await p.fill('#q','derealization');await p.waitForTimeout(900);await shot('find');
const tm=await p.evaluate(()=>['6a20','panic attack','hallucinations voices','diabetes','6B4','persistent delusions','fear of losing control','suicid'].map(q=>{const t=performance.now(),r=ICD.find(q,0);return [q,r.length,Math.round(performance.now()-t),r.slice(0,3).map(x=>{const e=ICD.idx()[x[1]];return e.c+' '+e.t+(e.w==2?' [M]':'')})]}));
console.log(tm.map(x=>JSON.stringify(x)).join('\n'));
await go('#/misprints');await shot('mis');await go('#/about');await shot('about');
// every page renders, every internal link resolves, words on screen = WHO words
const r=await p.evaluate(async()=>{const C=ICD.C,M=ICD.M,bad=[];const ta=document.createElement('textarea');
 const pl=h=>{ta.innerHTML=(h||'').replace(/<[^>]+>/g,'');return ta.value};const sq=s=>s.replace(/\s+/g,'');const main=document.querySelector('#main');
 const nav=h=>new Promise(r=>{addEventListener('popstate',()=>r(),{once:true});location.hash=h});let links=0,over=[];
 const chk=h=>{main.querySelectorAll('a[href]').forEach(a=>{links++;const m=a.getAttribute('href').match(/^#\/(d|m|p|s)\/(\d+)(?:\/(-?\d+))?$/);if(m){const n=+m[2];const ok=m[1]=='d'?C.docs[n]&&(m[3]===undefined||C.docs[n].b[+m[3]]):m[1]=='m'?M[n]:m[1]=='p'?C.pages[n]:C.secs[n];if(!ok)bad.push([h,a.getAttribute('href')])}else if(!/^#\/(all|misprints|about|find)?$/.test(a.getAttribute('href')))bad.push([h,a.getAttribute('href')])});
  if(document.documentElement.scrollWidth>innerWidth+1)over.push([h,document.documentElement.scrollWidth])};
 for(let n=0;n<C.docs.length;n++){await nav('#/d/'+n);chk('d'+n);const w=main.querySelector('.who').cloneNode(true);w.querySelectorAll('.pg,.bad').forEach(x=>x.remove());
  const src=C.docs[n].b.map(b=>b.k==='tb'?b.r.map(r=>r.map(c=>c.map(q=>pl(q[1])).join('')).join('')).join(''):(b.c||'')+pl(b.t)).join('');if(sq(w.textContent)!==sq(src))bad.push(['text',n,C.docs[n].t])}
 const L={inc:'Inclusions',exc:'Exclusions',cod:'Coded Elsewhere',note:'Coding Note'};
 for(let n=0;n<M.length;n+=(M[n][4].length?1:9)){if(!M[n][4].length&&n%9)continue;await nav('#/m/'+n);if(n%7==0)chk('m'+n);const w=main.querySelector('.who').cloneNode(true);w.querySelectorAll('.note').forEach(x=>x.remove());
  const src=M[n][4].map(b=>b[0]==='tb'?b[1].map(r=>r.map(c=>c.join('')).join('')).join(''):L[b[0]]?L[b[0]]+b[1].join(''):b[1]).join('');if(sq(w.textContent)!==sq(src))bad.push(['mtext',n])}
 return {bad:bad.slice(0,20),nb:bad.length,links,over:over.slice(0,15),no:over.length}});
console.log(JSON.stringify(r));console.log('errs',errs.slice(0,5));await b.close()})()
