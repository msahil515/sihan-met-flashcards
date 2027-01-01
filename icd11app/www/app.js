/* ICD-11 offline reader. All clinical text comes from cddr.json and mms.json, which are
   copies of WHO's own files; this file only draws, links and searches it. */
(function(){
'use strict';
var $=function(s){return document.querySelector(s)}, main=$('#main'), M,C,code={}, kids=[], roots=[], idx=null;
var LS={get:function(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var esc=function(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')};
var tmp=document.createElement('textarea');
var plain=function(h){tmp.innerHTML=(h||'').replace(/<[^>]+>/g,'');return tmp.value};
var CODE=/(^|[^A-Za-z0-9.])((?:[0-9A-HJ-NP-X][A-HJ-NP-Z][0-9][0-9A-HJ-NP-Z])(?:\.[0-9A-Z]{1,3})?)(?![A-Za-z0-9])/g;
/* links are added on top of WHO's words: a code that exists in the table, and "p. 123" in the CDDR */
function codes(h,self){return h.replace(CODE,function(m,a,c){return code[c]===undefined||c===self?m:a+'<a href="'+to(c)+'">'+c+'</a>'})}
function linkify(h,cddr){
  return h.split(/(<[^>]+>)/).map(function(s){
    if(s[0]==='<')return s;
    if(cddr)s=s.replace(/\b(pp?\.\s?)(\d{1,3})\b/g,function(m,a,n){return C.pages[n]?a+'<a href="#/p/'+n+'">'+n+'</a>':m});
    return s.split(/(<a .*?<\/a>)/).map(function(x){return x[0]==='<'?x:codes(x)}).join('');
  }).join('');
}
function to(c){var l=C.link[c];return l?'#/d/'+l[0]+(l[1]<0?'':'/'+l[1]):'#/m/'+code[c]}
function cddrFor(i){ // the CDDR section for a table entry, or for its nearest parent
  for(var first=true;i>=0&&M[i][2]===2;i=M[i][3],first=false){var l=C.link[M[i][0]];if(l)return{l:l,own:first,i:i}}
  return null;
}
function item(href,c,t,sub,cls){return '<a href="'+href+'">'+(c?'<code>'+esc(c)+'</code>':'')+'<span'+(cls?' class="'+cls+'"':'')+'>'+t+(sub?'<small>'+sub+'</small>':'')+'</span></a>'}
function mItem(i,sub){var e=M[i];return item('#/m/'+i,e[0],esc(e[1]),sub||(e[5]&&e[2]===1?esc(e[5]):''),e[2]===1?'hd':'')}
function badge(c,good){return ' <a class="bad" href="#/misprints">WHO misprint. Code table: '+esc(good)+'</a>'}

/* ---------- views ---------- */
var V={};
V.home=function(){
  var last=LS.get('icd-last'),h='<h1>Mental, behavioural and neurodevelopmental disorders</h1><p class="note">WHO clinical descriptions and diagnostic requirements (CDDR), full text</p>'+
   '<a class="srch" href="#/find"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg>Name, code or symptom</a>'+
   '<a class="btn" href="icd-map/index.html"><span><small>All 24 groups, with a drawing for each disorder</small>Picture maps</span></a>';
  if(last)h+='<a class="btn" href="'+last.h+'"><span><small>Continue reading</small>'+esc(last.t)+'</span></a>';
  var S=C.secs,sec=function(a,b){for(var o='',i=a;i<=b;i++)o+=item(S[i].d.length>1?'#/s/'+i:'#/d/'+S[i].d[0],'',S[i].t);return o};
  h+='<p class="lab">Disorders</p><div class="list">'+sec(4,26)+'</div>'+
   '<p class="lab">Also in ICD-11</p><div class="list">'+roots.filter(function(i){return M[i][5]==='07'||M[i][5]==='17'}).map(function(i){return mItem(i)}).join('')+'</div>'+
   '<p class="lab">Symptoms, relationships and life factors</p><div class="list">'+sec(27,29)+'</div>'+
   '<p class="lab">Using the manual</p><div class="list">'+sec(1,3)+sec(30,31)+sec(0,0)+'</div>'+
   '<p class="lab">This app</p><div class="list">'+item('#/misprints','','WHO misprints')+item('#/about','','Sources and licence')+'</div>';
  return{t:'ICD-11',tab:'home',h:h};
};
V.s=function(n){
  var s=C.secs[n],h='<h1>'+s.t+'</h1><div class="list">'+s.d.map(function(d,j){d=C.docs[d];
    return item('#/d/'+s.d[j],d.c||'',j?d.t:(d.k==='h1'?'Overview: '+d.t:d.t),'',d.c?'':'hd')}).join('')+'</div>';
  return{t:plain(s.t),tab:'home',h:h};
};
function cell(ps,cddr){var o='',ul=false;ps.forEach(function(p){var l=p[0]==='l';if(l&&!ul)o+='<ul>';if(!l&&ul)o+='</ul>';ul=l;
  var t=linkify(p[1],cddr);o+=l?'<li>'+t+'</li>':'<p>'+(p[0]==='b'?'<b>'+t+'</b>':p[0]==='i'?'<i>'+t+'</i>':t)+'</p>'});return o+(ul?'</ul>':'')}
function table(R){
  var n=R[0].length,max=0;R.forEach(function(r){r.slice(1).forEach(function(c){c.forEach(function(p){max=Math.max(max,p[1].length)})})});
  var stack=n>2&&max>100,head=R[0].map(function(c){return c.map(function(p){return plain(p[1])}).join(' ')});
  return '<div class="tw '+(stack?'stack':n>2?'wide':'')+'"><table>'+R.map(function(r,i){return '<tr>'+r.map(function(c,j){
    return '<td'+(stack&&i&&j&&c.length?' data-h="'+esc(head[j])+'"':'')+'>'+cell(c,true)+'</td>'}).join('')+'</tr>'}).join('')+'</table></div>';
}
V.d=function(n,anchor){
  n=+n;var d=C.docs[n],s=C.secs[d.s],o='',ul=false,box=false,pg=d.p,jump=[];
  var close=function(){if(ul){o+='</ul>';ul=false}};
  d.b.forEach(function(b,i){
    if(b.k!=='li')close();
    if(box&&!b.x){close();o+='</div>';box=false}
    if(b.p!==pg){close();pg=b.p;o+='<span class="pg" id="p'+pg+'">p. '+pg+'</span>'}
    if(b.x&&!box){close();o+='<div class="box">';box=true}
    var t=linkify(b.t||'',true),c=b.c?'<span class="code">'+esc(b.c)+'</span>':'',id=' id="b'+i+'"',bad=b.bad?badge(b.c,b.bad):'';
    switch(b.k){
      case'h4':o+='<h2'+id+'>'+t+'</h2>';jump.push([i,b.t]);break;
      case'hd':case'h3':o+='<h3'+id+'>'+c+t+bad+'</h3>';if(b.k==='hd'||d.b.length>25&&b.c)jump.push([i,(b.c?b.c+' ':'')+b.t]);break;
      case'h5':o+='<h4'+id+'>'+t+'</h4>';break;
      case'pl':case'c':
        var inner=c+'<span>'+(b.t||'')+'</span>',real=(b.bad||b.c||'').split(/\s*\/\s*/)[0],cls='row'+(b.k==='pl'?' pl':'');
        o+=(code[real]!==undefined?'<a class="'+cls+'"'+id+' href="'+to(real)+'">'+inner+'</a>':'<div class="'+cls+'"'+id+'>'+inner+'</div>')+(bad?'<p>'+bad+'</p>':'');break;
      case'li':if(!ul){o+='<ul>';ul=true}o+='<li'+id+' class="l'+(b.l||1)+'">'+t+'</li>';break;
      case'cap':o+='<p class="cap"'+id+'>'+t+'</p>';break;
      case'tb':o+='<div'+id+'>'+table(b.r)+'</div>';break;
      case'fn':case'tn':case'tl':o+='<p class="fn"'+id+'>'+t+'</p>';break;
      default:o+='<p'+id+'>'+t+'</p>';
    }
  });
  close();if(box)o+='</div>';
  var real=(d.bad||d.c||'').split(/\s*\/\s*/)[0],h='<p class="crumb">'+(s.d.length>1?'<a href="#/s/'+d.s+'">'+s.t+'</a> · ':'')+(d.p>0?'p. '+d.p:'p. xv')+'</p>'+
    '<h1>'+(d.c?'<span class="code">'+esc(d.c)+'</span><br>':'')+d.t+'</h1>'+(d.bad?'<p>'+badge(d.c,d.bad)+'</p>':'');
  if(jump.length>1)h+='<div class="jump">'+jump.map(function(j){return '<a href="#/d/'+n+'/'+j[0]+'" data-j="b'+j[0]+'">'+j[1]+'</a>'}).join('')+'</div>';
  h+='<div class="who">'+o+'</div>';
  if(code[real]!==undefined)h+='<a class="btn" href="#/m/'+code[real]+'"><span>'+esc(real)+' in the ICD-11 code table<small>Description, inclusions, exclusions</small></span></a>';
  h+=pn(C.docs[n-1]&&['#/d/'+(n-1),C.docs[n-1].t],C.docs[n+1]&&['#/d/'+(n+1),C.docs[n+1].t]);
  return{t:(d.c?d.c+' ':'')+plain(d.t),tab:'home',h:h,mark:'d/'+d.p+'/'+(d.c||'')+'/'+plain(d.t),last:true,anchor:anchor!==undefined?'b'+anchor:null};
};
function pn(a,b){return '<div class="pn">'+(a?'<a href="'+a[0]+'"><small>Previous</small>'+a[1]+'</a>':'<span></span>')+(b?'<a href="'+b[0]+'"><small>Next</small>'+b[1]+'</a>':'')+'</div>'}
V.p=function(n){var l=C.pages[n];return V.d(l[0],l[1]<0?undefined:l[1])};
V.all=function(){
  return{t:'All ICD-11',tab:'all',h:'<h1>ICD-11 for Mortality and Morbidity Statistics</h1><p class="note">All 28 chapters, version 2026-01</p><div class="list">'+
    roots.map(function(i){return item('#/m/'+i,M[i][5],esc(M[i][1]))}).join('')+'</div>'};
};
var LAB={inc:'Inclusions',exc:'Exclusions',cod:'Coded Elsewhere',note:'Coding Note'};
V.m=function(n){
  n=+n;var e=M[n],up=[],o='',ul=false;
  for(var i=e[3];i>=0;i=M[i][3])up.unshift('<a href="#/m/'+i+'">'+esc(M[i][0]||M[i][1])+'</a>');
  e[4].forEach(function(b){
    if(b[0]==='l'){if(!ul){o+='<ul>';ul=true}o+='<li>'+codes(esc(b[1]),e[0])+'</li>';return}
    if(ul){o+='</ul>';ul=false}
    if(b[0]==='h')o+='<h4>'+esc(b[1])+'</h4>';
    else if(b[0]==='tb')o+='<div class="tw"><table>'+b[1].map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c.map(function(p){return '<p>'+codes(esc(p),e[0])+'</p>'}).join('')+'</td>'}).join('')+'</tr>'}).join('')+'</table></div>';
    else if(LAB[b[0]])o+='<h4>'+LAB[b[0]]+'</h4><ul>'+b[1].map(function(x){return '<li>'+codes(esc(x),e[0])+'</li>'}).join('')+'</ul>';
    else o+='<p>'+codes(esc(b[1]),e[0])+'</p>';
  });
  if(ul)o+='</ul>';
  var h='<p class="crumb"><a href="#/all">All ICD-11</a>'+(up.length?' › '+up.join(' › '):'')+'</p><h1>'+(e[0]?'<span class="code">'+esc(e[0])+'</span><br>':'')+esc(e[1])+'</h1>'+(e[2]===1&&e[5]?'<p class="note">'+esc(e[5])+'</p>':'');
  var f=cddrFor(n);
  if(f)h+='<a class="btn" href="#/d/'+f.l[0]+(f.l[1]<0?'':'/'+f.l[1])+'"><span>Diagnostic requirements (CDDR)<small>'+(f.own?'':esc(M[f.i][0])+' ')+C.docs[f.l[0]].t+'</small></span></a>';
  h+='<div class="who">'+(o||(kids[n]?'':'<p class="note">WHO gives no description for this entry.</p>'))+'</div>';
  if(kids[n])h+='<div class="list" style="margin-top:18px">'+kids[n].map(function(i){return mItem(i)}).join('')+'</div>';
  h+=pn(n>0&&['#/m/'+(n-1),(M[n-1][0]?M[n-1][0]+' ':'')+esc(M[n-1][1])],M[n+1]&&['#/m/'+(n+1),(M[n+1][0]?M[n+1][0]+' ':'')+esc(M[n+1][1])]);
  return{t:(e[0]?e[0]+' ':'')+e[1],tab:'all',h:h,mark:'m/'+e[0]+'/'+e[1]};
};

/* ---------- search ---------- */
var fold=function(t){return t.normalize('NFD').replace(/[\u0300-\u036f\u200b]/g,'').replace(/[\u2010-\u2015]/g,'-').replace(/[\u2018\u2019]/g,"'").toLowerCase()};
/* WHO spells -ise in the code table and -ize in the CDDR; match either way */
var spell=function(t){return t.replace(/is(e|ed|es|ing|ation|ations)\b/g,'iz$1').replace(/amphet/g,'amfet')};
function build(){
  if(idx)return;idx=[];
  C.docs.forEach(function(d,n){if(C.secs[d.s].p===753||C.secs[d.s].p===811||d.p<1)return;
    var list=C.secs[d.s].p===35;
    if(!list)idx.push({w:0,h:'#/d/'+n,c:d.c||'',t:plain(d.t),x:'',s:plain(C.secs[d.s].t)});
    if(!list)d.b.forEach(function(b,i){
      if(b.k==='h3'&&b.c)idx.push({w:0,h:'#/d/'+n+'/'+i,c:b.c,t:plain(b.t),x:'',s:plain(d.t)});
      else if(b.k==='tb')b.r.forEach(function(r){idx.push({w:1,h:'#/d/'+n+'/'+i,c:d.c||'',t:plain(d.t),x:r.map(function(c){return c.map(function(p){return plain(p[1])}).join(' ')}).join(' '),s:''})});
      else if(b.t&&b.k!=='pl'&&b.k!=='c')idx.push({w:1,h:'#/d/'+n+'/'+i,c:d.c||'',t:plain(d.t),x:plain(b.t),s:''});
    });
  });
  M.forEach(function(e,n){
    var x=e[4].map(function(b){return b[0]==='tb'?'':Array.isArray(b[1])?b[1].join(' | '):b[1]}).join(' ');
    idx.push({w:2,h:'#/m/'+n,c:e[0],t:e[1],x:x,s:''});
  });
  idx.forEach(function(r){r.ft=spell(fold(r.t));r.fx=r.x?spell(fold(r.x)):'';r.fc=r.c.toLowerCase()});
}
function find(q,scope){
  build();q=spell(fold(q.trim()));if(q.length<2)return[];
  var w=q.split(/\s+/),out=[];
  for(var i=0;i<idx.length;i++){var r=idx[i];if(scope===1&&r.w===2||scope===2&&r.w!==2)continue;
    var sc=0;
    if(r.w!==1&&r.fc===q)sc=100;
    else if(r.w!==1&&/\d/.test(q)&&q.length>1&&r.fc.indexOf(q)===0)sc=80-r.fc.length;
    else if(r.w!==1&&r.ft===q)sc=95;
    else if(r.w!==1&&r.ft.indexOf(q)===0)sc=70-Math.min(20,r.ft.length/6);
    else if(r.w!==1&&w.every(function(k){return r.ft.indexOf(k)>=0}))sc=50-Math.min(20,r.ft.length/8);
    else if(r.fx&&r.fx.indexOf(q)>=0)sc=20;
    else if(r.fx&&w.every(function(k){return r.fx.indexOf(k)>=0}))sc=10;
    if(sc)out.push([sc-r.w*.5+(r.c?1:0),i]);
  }
  out.sort(function(a,b){return b[0]-a[0]||a[1]-b[1]});return out;
}
function snip(r,q){
  var w=spell(fold(q.trim())).split(/\s+/),f=r.fx,p=f.indexOf(spell(fold(q.trim())));if(p<0)p=f.indexOf(w[0]);
  if(p<0)return'';var a=Math.max(0,p-50);if(a)a=r.x.indexOf(' ',a)+1;var b=Math.min(r.x.length,p+110);
  return (a?'… ':'')+hi(r.x.slice(a,b),q)+(b<r.x.length?' …':'');
}
function hi(t,q){
  var s=esc(t),w=q.trim().split(/\s+/).filter(function(k){return k.length>1}).map(function(k){return esc(k).replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/i[sz](?=e|i|a)/gi,'i[sz]').replace(/'/g,"['’]")});
  return w.length?s.replace(new RegExp('('+w.join('|')+')(?![^&]{0,5};)','gi'),'<mark>$1</mark>'):s;
}
var Q={q:'',s:0,n:60};
V.find=function(){
  return{t:'Search',tab:'find',h:'<label class="srch"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg><input id="q" type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Name, code or symptom" value="'+esc(Q.q)+'"><button id="clr" aria-label="Clear"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></button></label>'+
    '<div class="seg">'+['Everything','Mental health text','All ICD-11 codes'].map(function(t,i){return '<button data-s="'+i+'" class="'+(Q.s===i?'on':'')+'">'+t+'</button>'}).join('')+'</div><div id="res"></div>',
  after:function(){
    var q=$('#q'),t;results();
    q.oninput=function(){clearTimeout(t);t=setTimeout(function(){Q.q=q.value;Q.n=60;results()},160)};
    q.onkeydown=function(e){if(e.key==='Enter')q.blur()};
    $('#clr').onclick=function(e){e.preventDefault();Q.q=q.value='';results();q.focus()};
    main.querySelectorAll('.seg button').forEach(function(b){b.onclick=function(){Q.s=+b.dataset.s;Q.n=60;main.querySelectorAll('.seg button').forEach(function(x){x.classList.toggle('on',x===b)});results()}});
    if(!Q.q)q.focus();
  }};
};
function results(){
  var el=$('#res');if(!el)return;
  if(Q.q.trim().length<2){el.innerHTML='<p class="note">Try 6A20, panic, or a symptom such as derealization.</p>';return}
  var r=find(Q.q,Q.s);
  if(!r.length){el.innerHTML='<p class="note">Nothing in ICD-11 matches “'+esc(Q.q)+'”. Try fewer words.</p>';return}
  el.innerHTML='<p class="note">'+r.length.toLocaleString('en-US')+(r.length===1?' result':' results')+'</p><div class="list">'+r.slice(0,Q.n).map(function(x){var e=idx[x[1]];
    return item(e.h,e.c,hi(e.t,Q.q),x[0]<30?snip(e,Q.q):(e.w===2?'ICD-11 code table':'CDDR, '+esc(e.s)))}).join('')+'</div>'+(r.length>Q.n?'<button class="btn" id="more"><span>Show more</span></button>':'');
  if($('#more'))$('#more').onclick=function(){Q.n+=100;results()};
}

/* ---------- saved, misprints, about ---------- */
V.saved=function(){
  var s=LS.get('icd-saved',[]);
  return{t:'Saved',tab:'saved',h:'<h1>Saved</h1>'+(s.length?'<div class="list">'+s.map(function(x){return item(x.h,'',esc(x.t),x.k[0]==='d'?'CDDR':'ICD-11 code table')}).join('')+'</div>':'<p class="note">Nothing saved yet. Open any page and tap the bookmark at the top.</p>')};
};
V.misprints=function(){return{t:'WHO misprints',tab:'home',h:MIS,after:null}};
V.about=function(){return{t:'Sources and licence',tab:'home',h:ABOUT}};
var MIS='',ABOUT='';

/* ---------- shell ---------- */
var pos={},cur=null,depth=0;
function route(){
  if(cur!==null)pos[cur.k]=scrollY;
  var st=history.state;
  if(!st||st.d===undefined){depth=cur?depth+1:0;st={d:depth,k:Date.now()+'-'+Math.random()};history.replaceState(st,'')}else depth=st.d;
  var p=location.hash.replace(/^#\/?/,'').split('/'),v=(V[p[0]]||V.home).apply(null,p.slice(1));
  cur={k:st.k};document.title=v.t;$('#ttl').textContent=v.t;$('#back').hidden=depth===0;
  main.innerHTML=v.h;
  document.querySelectorAll('#tabs a').forEach(function(a){a.classList.toggle('on',a.dataset.t===v.tab)});
  if(v.last)LS.set('icd-last',{h:location.hash,t:v.t});
  var m=$('#mark');m.hidden=!v.mark;
  if(v.mark){var has=function(){return LS.get('icd-saved',[]).some(function(x){return x.k===v.mark})};m.classList.toggle('on',has());
    m.onclick=function(){var s=LS.get('icd-saved',[]);s=has()?s.filter(function(x){return x.k!==v.mark}):[{k:v.mark,h:location.hash.replace(/^(#\/d\/\d+)\/.*/,'$1'),t:v.t}].concat(s);LS.set('icd-saved',s);m.classList.toggle('on',has())}}
  if(v.after)v.after();
  var a=v.anchor&&document.getElementById(v.anchor);
  if(pos[st.k]!==undefined)scrollTo(0,pos[st.k]);else if(a)scrollTo(0,a.getBoundingClientRect().top+scrollY-72);else scrollTo(0,0);
}
main.addEventListener('click',function(e){
  var j=e.target.closest('[data-j]');if(!j)return;e.preventDefault();
  var a=document.getElementById(j.dataset.j);scrollTo({top:a.getBoundingClientRect().top+scrollY-66,behavior:'smooth'});
});
$('#back').onclick=function(){history.back()};
window.nlBack=function(){if(!$('#sheet').hidden){$('#sheet').hidden=true;return true}if(depth>0){history.back();return true}return false};
var SIZES=[16,18,21,24,28];
$('#view').onclick=function(){
  var sh=$('#sheet'),draw=function(){var z=+(localStorage.getItem('icd-size')||18),d=document.documentElement.dataset.theme;
    sh.innerHTML='<div><b>Text size</b><div class="sz">'+SIZES.map(function(s,i){return '<button data-z="'+s+'" class="'+(s===z?'on':'')+'" style="font-size:'+(14+i*3)+'px" aria-label="Size '+(i+1)+'">A</button>'}).join('')+'</div><b>Theme</b><div class="sz">'+['light','dark'].map(function(t){return '<button data-th="'+t+'" class="'+(t===d?'on':'')+'">'+(t==='light'?'Light':'Dark')+'</button>'}).join('')+'</div></div>'};
  draw();sh.hidden=false;
  sh.onclick=function(e){var b=e.target.closest('button');if(e.target===sh){sh.hidden=true;return}if(!b)return;
    if(b.dataset.z){localStorage.setItem('icd-size',b.dataset.z);document.documentElement.style.setProperty('--fs',b.dataset.z+'px')}
    if(b.dataset.th){localStorage.setItem('icd-theme',b.dataset.th);theme(b.dataset.th)}draw()};
};
function theme(t){document.documentElement.dataset.theme=t;if(window.Native)Native.theme(t==='dark')}
history.scrollRestoration='manual';
Promise.all(['cddr.json','mms.json'].map(function(f){return fetch(f).then(function(r){return r.json()})}).concat(['misprints.html','about.html'].map(function(f){return fetch(f).then(function(r){return r.text()})}))).then(function(r){
  C=r[0];M=r[1];MIS=r[2];ABOUT=r[3];
  M.forEach(function(e,i){if(e[0])code[e[0]]=i;if(e[3]<0)roots.push(i);else(kids[e[3]]=kids[e[3]]||[]).push(i)});
  theme(document.documentElement.dataset.theme);
  addEventListener('popstate',route);route();
  window.ICD={M:M,C:C,find:find,idx:function(){build();return idx}};
  setTimeout(build,400);
});
})();
