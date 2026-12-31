{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const main=$('main'),map=$('#map'),still=matchMedia('(prefers-reduced-motion:reduce)');
const cols=['red','blue','green','brown'];
let lines=[],cars=[],stops=[],raf=0,drawn='',view=$('#top'),pending=[];
const far={}; // the furthest each page has been scrolled

// Box of an element, measured from the top left of <main>
const box=e=>{const m=main.getBoundingClientRect(),r=e.getBoundingClientRect();
  return{l:r.left-m.left,r:r.right-m.left,t:r.top-m.top,b:r.bottom-m.top,x:(r.left+r.right)/2-m.left,y:(r.top+r.bottom)/2-m.top}};

// Move a line sideways to x, centred on y, using only 45 degree bends within height h
const go=(p,x,y,h)=>{const x1=p.at(-1)[0],d=x-x1,a=Math.abs(d),s=Math.sign(d);if(a<1)return;if(a>h&&a<h+70)h=a;
  const k=Math.min(a,h)/2;p.push([x1,y-k]);if(a>h)p.push([x1+s*k,y],[x-s*k,y]);p.push([x,y+k])};

// Polyline with rounded corners
const curve=(p,R)=>{let d=`M${p[0]}`;for(let i=1;i<p.length-1;i++){const[a,b,c]=[p[i-1],p[i],p[i+1]];
  const u=Math.hypot(b[0]-a[0],b[1]-a[1]),v=Math.hypot(c[0]-b[0],c[1]-b[1]);if(u<1||v<1)continue;
  const r=Math.min(R,u/2,v/2);d+=`L${b[0]+(a[0]-b[0])*r/u} ${b[1]+(a[1]-b[1])*r/u}Q${b} ${b[0]+(c[0]-b[0])*r/v} ${b[1]+(c[1]-b[1])*r/v}`}
  return d+`L${p.at(-1)}`};

// Experience pages run on the blue line, certificates and awards on the red one
function trip(small,wide,c4,g3){
  const w=box(view.querySelector('.in')),west=small?18:w.l+34,R=small?wide-16:w.r-12,h=[...view.querySelectorAll('h2')].map(box);
  const main=[[west,0],[west,h.at(-1).y]],brown=[[R,0]];
  end(brown,small,c4,g3);
  return{ls:[[3,brown],[view.id.endsWith('skills')?1:0,main]],st:h.map(b=>[west,b.y])}}

// Every project page: the green line starts at the picture and passes each heading
function project(small,wide,c4,g3){
  const $=q=>view.querySelector(q),$$=q=>[...view.querySelectorAll(q)];
  const w=box($('.cs')),west=small?18:w.l+34,R=small?wide-16:w.r-12,ph=box($('.ph')),sw=box($('.swing')),h=$$('.cs h3,.cs h2.n,.cs h2.f').map(box);
  const green=[[small?west:ph.x,0]],brown=[[R,0]];
  go(green,west,sw.t+(sw.b-sw.t)*.5,small?40:90);green.push([west,h.at(-1).y]);
  end(brown,small,c4,g3);
  // Each row of usability tasks is a branch off the green line
  const m={};$$('.tests i').map(box).forEach(b=>{const k=Math.round(b.y);if(!(m[k]?.x>b.x))m[k]=b});const rows=Object.values(m);
  return{ls:[[3,brown],[2,green],...rows.map(b=>[2,[[west,b.y],[b.x,b.y]],1])],st:[...h,...rows].map(b=>[west,b.y])}}

// Each page returns its lines and its stations
const plans={top(small,wide,c4,g3){
  const s=$$('.go i').map(box),me=box($('.me')),txt=box($('.about .txt')),ab=box($('.about'));
  const g1=box($('#g1')),g2=box($('#g2')),pro=box($('.pro'));
  const [c2,c3]=['.pro .code','.exp .code'].map(q=>box($(q)));
  const jobs=$$('.job').map(j=>({h:box(j.querySelector('h3'))})),pj=$$('.pro .pj h3').map(box);
  const T=s[0].y,H=me.t-T,gap=g1.b-g1.t;
  // Lanes that the lines run in
  const half=innerWidth<=1180?45:65,spine=small?18:txt.l-half,west=small?18:c3.x;
  const R=small?wide-16:ab.r-12,R2=R-(small?20:36);
  const p=s.map(b=>[[b.x,b.y]]);
  const[red,green,blue,brown]=p;
  go(red,me.x,T+H*(small?.8:.4),H*(small?.3:.5));red.push([me.x,me.t+6]);
  go(green,R2,T+H*(small?.62:.44),H*.3);go(green,c2.x,g1.t+gap*(small?.42:.6),small?40:70);green.push([c2.x,c2.y]);
  go(blue,spine,T+H*(small?.42:.73),H*(small?.3:.5));if(!small)go(blue,west,g1.t+gap*.32,70);go(blue,c3.x,g2.t+gap*.5,small?40:90);blue.push([c3.x,c3.y]);
  go(brown,R,T+H*(small?.3:.22),H*.28);
  end(brown,small,c4,g3);

  const st=[];pj.forEach(b=>st.push([west,b.y],[R,b.y]));
  jobs.forEach(j=>st.push([R,j.h.y]));
  return{ls:[[0,red],[2,green],[3,brown],[1,blue]],st}},

work(small,wide,c4,g3){
  const w=box($('.wk')),west=small?18:w.l+34,R=small?wide-16:w.r-12,h=$$('.wk .pj:not([hidden]) h3').map(box);
  const green=[[west,0]],brown=[[R,0]];
  if(!h.length)h.push(box($('#none p')));green.push([west,h.at(-1).y]);
  end(brown,small,c4,g3);
  return{ls:[[3,brown],[2,green]],st:h.map(b=>[west,b.y])}},

// The red line runs through the page; each row of skills is a branch off it
'about-me'(small,wide,c4,g3){
  const w=box($('.ab')),west=small?18:w.l+34,R=small?wide-16:w.r-12,me=box($('.hi .me')),sw=box(view.querySelector('.swing')),h=$$('.ab h2').map(box);
  const red=[[small?west:me.x,0]],brown=[[R,0]],rows=[];
  go(red,west,sw.t+(sw.b-sw.t)*.5,90);red.push([west,h.at(-1).y]);
  end(brown,small,c4,g3);
  $$('.line').forEach(e=>{const m={};[...e.querySelectorAll('i')].map(box).forEach(b=>m[Math.round(b.y)]=b);rows.push(...Object.values(m))});
  return{ls:[[3,brown],[0,red],...rows.map(b=>[0,[[west,b.y],[b.x,b.y]],1])],st:[...rows.map(b=>[west,b.y]),...h.slice(1).map(b=>[west,b.y])]}},
cakra:project,gestura:project,lunasin:project,'digital-gap':project,churn:project,grow:project,'bali-mas':project,bos:project,
'soft-skills':trip,'hard-skills':trip,certificates:trip,awards:trip};

// Height at which a strip's line comes back: through its second row, or just under a single one
const rejoin=(S,small)=>S.at(-1).y-S[0].y>20?S.at(-1).y:S[0].y+(small?70:118);

// Every orange line finishes at the contact band
const end=(p,small,c4,g3)=>{go(p,c4.x,g3.t+(g3.b-g3.t)*(small?.5:.45),small?40:70);p.push([c4.x,c4.t])};

function draw(){
  view.getAnimations({subtree:true}).forEach(a=>a.finish()); // measure parts where they come to rest
  const small=innerWidth<1000,W=small?11:innerWidth<1700?18:22,wide=main.clientWidth;
  // On Home, everything on the first screen is coloured from the start
  if(view.id==='top')far.top=Math.max(far.top||0,innerHeight-main.getBoundingClientRect().top-scrollY);
  const{ls,st}=plans[view.id](small,wide,box($('.end .code')),box($('#g3')));
  map.innerHTML=ls.map(([i,p,bare])=>{const d=curve(p,small?20:38),c=`var(--${cols[i]})`;
    return`<g class="ln" data-i="${i}">${bare?'':`<path d="${d}" style="stroke:var(--bg)" stroke-width="${W+(small?7:12)}"/>`}<path d="${d}" style="stroke:color-mix(in srgb,${c} 26%,var(--bg))" stroke-width="${W}"/><path class="run" d="${d}" style="stroke:${c}" stroke-width="${W}"/></g>`}).join('')
    +`<g id="train">${[0,1,2].map(i=>`<g><rect x="-22" y="-12" width="44" height="24" rx="${i?4:9}" style="fill:#fff;stroke:#14181f;stroke-width:3"/><rect x="-20.500" y="-4" width="41" height="8" style="fill:var(--red)"/><rect x="-13" y="-9" width="5" height="18" rx="1" style="fill:#14181f"/><rect x="-2.500" y="-9" width="5" height="18" rx="1" style="fill:#14181f"/><rect x="8" y="-9" width="5" height="18" rx="1" style="fill:#14181f"/></g>`).join('')}</g>`
    +st.map(([x,y])=>`<circle class="stop${y<=far[view.id]||still.matches?' on':''}" cx="${x}" cy="${y}" r="${small?9:W*.78}" style="fill:var(--bg);stroke:var(--ink);stroke-width:${small?4:6}"/>`).join('');
  const old=lines;
  lines=$$('#map .ln').map((g,n)=>{const e=g.querySelector('.run'),len=e.getTotalLength(),ys=[],xs=[];
    for(let l=0;l<=len;l+=10){const q=e.getPointAtLength(l);ys.push(q.y);xs.push(q.x)}
    const l={e,len,ys,xs,i:+g.dataset.i},k=old[n]&&len/old[n].len;
    l.cur=k?old[n].cur*k:far[view.id]?reach(l,far[view.id]):0;l.at=k?old[n].at*k:0;return l});
  stops=$$('#map .stop:not(.on)');
  cars=[...$('#train').children];cars.scale=small?.62:1;
  drawn=main.clientWidth+'x'+main.clientHeight;
  city(small,wide,W);
  tick();
}

// The town behind the map: streets, parks and ponds. The lines get a clear lane
// through it, and parks keep away from text.
const dice=n=>()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function city(small,wide,W){
  const k=small?.62:1,H=box($('.end')).t+30,m=W/2+(small?9:19),pad=small?9:20;
  const rail={},row=y=>Math.floor(y/60);
  lines.forEach(l=>l.xs.forEach((x,i)=>(rail[row(l.ys[i])]||=[]).push([x,l.ys[i]])));
  const top=main.getBoundingClientRect(),keep=[];
  view.querySelectorAll('h1,h2,h3,h4,p,li,dt,dd,time,figcaption,.fig,.tag,.code,.me,.go a,.strip a,img,.btn,input,button').forEach(e=>{
    const g=document.createRange();g.selectNodeContents(e);
    const q=(/^(IMG|INPUT|BUTTON|A)$/.test(e.tagName)||e.matches('.btn,.code,.me')?e:g).getBoundingClientRect();
    if(q.width)keep.push([q.left-top.left,q.top-top.top,q.right-top.left,q.bottom-top.top])});
  const onRail=(b,m)=>{for(let i=row(b[1]-m);i<=row(b[3]+m);i++)if(rail[i]?.some(([x,y])=>x>b[0]-m&&x<b[2]+m&&y>b[1]-m&&y<b[3]+m))return true;return false};
  const onText=(b,p)=>keep.some(t=>t[0]<b[2]+p&&t[2]>b[0]-p&&t[1]<b[3]+p&&t[3]>b[1]-p);
  let parks='',ponds='',streets='',paths='',courts='';
  const n=v=>v.toFixed(1);

  const colR=dice(41);let x=-30;
  for(let i=0;x<wide+20;i++){
    const X=x+(130+colR()*120)*k,rowR=dice(977+i*131);let y=-40-rowR()*90*k;
    streets+=`M${n(X)} -10V${n(H)}`;
    for(let j=0;y<H;j++){
      const Y=y+(110+rowR()*130)*k,R=dice(i*7919+j*104729+7),g=11*k,b=[x+g,y+g,X-g,Y-g],kind=R();
      if(R()<.72)streets+=`M${n(x)} ${n(Y)}H${n(X)}`;
      else if(!onText([x,Y,X,Y],4))paths+=`M${n(x)} ${n(Y)}H${n(X)}`;
      const w=b[2]-b[0],h=b[3]-b[1];
      if(kind<.13&&!onText(b,pad)){
        const e=12*k;parks+=`M${n(b[0]+e)} ${n(b[1])}h${n(w-2*e)}q${e} 0 ${e} ${e}v${n(h-2*e)}q0 ${e} ${-e} ${e}h${n(2*e-w)}q${-e} 0 ${-e} ${-e}v${n(2*e-h)}q0 ${-e} ${e} ${-e}Z`;
        if(!onRail(b,m)){
          if(R()<.7)ponds+=`<circle cx="${n(b[0]+w*(.3+R()*.4))}" cy="${n(b[1]+h*(.3+R()*.4))}" r="${n(Math.min(w,h)*.17)}"/>`;
          else courts+=`M${n(b[0]+w*.12)} ${n(b[1]+h*.14)}h${n(w*.76)}v${n(h*.72)}h${n(-w*.76)}ZM${n(b[0]+w*.5)} ${n(b[1]+h*.14)}v${n(h*.72)}`}
      }
      y=Y}
    x=X}
  const lane=lines.map(l=>`<path d="${l.e.getAttribute('d')}"/>`).join('');
  $('#city').innerHTML=`<g fill="none" stroke="#fff">
    <path d="${streets}" stroke-width="${10*k}"/></g><path d="${parks}" fill="#d9ebcf"/><g fill="#b5dbea">${ponds}</g><path d="${courts}" fill="none" stroke="#c6dfba" stroke-width="1.5"/>
    <path d="${paths}" fill="none" stroke="#d8d1c2" stroke-width="1.5" stroke-dasharray="5 4"/>
    <g fill="none" stroke="#fff" stroke-width="${2*m-(small?4:8)}" stroke-linejoin="round">${lane}</g>`;
}

// How far along a line the page has been scrolled
const reach=(l,y)=>{let a=0,b=l.ys.length;while(a<b){const m=a+b>>1;l.ys[m]<=y?a=m+1:b=m}return Math.min(l.len,a*10)};
const ease=(l,k,to)=>{const d=to-l[k];if(Math.abs(d)>1&&!still.matches){l[k]+=d*.075;return true}l[k]=to;return false};
function tick(){
  raf=0;let busy=false;reveal();
  const y=innerHeight*.8-main.getBoundingClientRect().top,top=far[view.id]=Math.max(far[view.id]||0,y);
  // Lines stay coloured as far as the page has been read; only the train goes back and forth
  for(const l of lines){
    busy=ease(l,'cur',still.matches?l.len:reach(l,top))||busy;
    l.e.style.strokeDasharray=`${l.cur} ${l.len+50}`;
    if(l.i===3){busy=ease(l,'at',reach(l,y))||busy;
      cars.forEach((c,n)=>{const at=Math.max(1,l.at-(26+n*49)*cars.scale),a=l.e.getPointAtLength(at-1),b=l.e.getPointAtLength(at+1);
      c.setAttribute('transform',`translate(${b.x} ${b.y}) rotate(${Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI}) scale(${cars.scale})`);c.style.opacity=at>2?1:0})}}
  stops=stops.filter(c=>c.cy.baseVal.value>top||c.classList.add('on'));
  if(busy)raf=requestAnimationFrame(tick);
}
// Bring in the parts that have come into view; parts jumped over just appear
function reveal(){
  if(!pending.length)return;
  const H=innerHeight,end=scrollY+H>=document.documentElement.scrollHeight-4,at=pending.map(e=>e.offsetParent&&e.getBoundingClientRect());let n=0;
  pending=pending.filter((e,i)=>{const b=at[i];if(!b||b.top>H*(end?1:.88))return true;
    e.classList.remove('wait');if(b.bottom>0){e.style.setProperty('--d',Math.min(n++*.07,.5)+'s');e.classList.add('show')}return false});
}
document.addEventListener('animationend',e=>{if(e.target.classList.contains('show')){e.target.classList.remove('show');e.target.style.removeProperty('--d')}});
const wake=()=>{raf||=requestAnimationFrame(tick)};
addEventListener('scroll',wake,{passive:true});

// Search and category filter on the projects page
const q=$('#q'),rows=$$('.wk .pj'),btns=$$('.cats button');let cat='';
btns.forEach(b=>b.querySelector('span').textContent=rows.filter(a=>!b.dataset.c||a.dataset.cat===b.dataset.c).length);
// Each project also answers to its year, read from the heading above it
rows.forEach(a=>{let h=a;while(h.tagName!=='H2')h=h.previousElementSibling;a.head=h;a.words=(a.innerText||a.textContent).toLowerCase()+' '+a.dataset.cat.toLowerCase().replace('/','')+' '+h.textContent});
function sift(){
  const w=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean),hit=a=>(!cat||a.dataset.cat===cat)&&w.every(t=>a.words.includes(t));
  rows.forEach(a=>a.hidden=!hit(a));const left=rows.filter(a=>!a.hidden);
  $$('.wk>h2').forEach(h=>h.hidden=!left.some(a=>a.head===h));
  $$('.strip a').forEach(l=>l.classList.toggle('off',document.getElementById(l.hash.slice(1)).hidden));
  btns.forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===cat));
  const t=q.value.trim(),none=$('#none');none.hidden=left.length>0;
  none.querySelector('p').textContent=t?`No projects match “${t}”${cat?` in ${cat}`:''}.`:`No projects in ${cat} yet.`;
  $('#said').textContent=left.length===1?'1 project':`${left.length} projects`;
  if(view.id==='work')draw();
}
q.addEventListener('input',sift);
btns.forEach(b=>b.addEventListener('click',()=>{cat=b.dataset.c;sift()}));
$('#reset').addEventListener('click',()=>{q.value='';cat='';sift();q.focus()});

// Any picture opens full screen; arrows move through the pictures on the same page
const full=$('#full');let shown=0;
const pics=()=>[...view.querySelectorAll('img')].filter(i=>i.offsetParent);
function show(n){
  const all=pics(),i=all[shown=(n+all.length)%all.length],g=full.querySelector('img'),w=+i.getAttribute('width'),h=+i.getAttribute('height');
  g.src=i.getAttribute('src');g.alt=i.alt;g.width=w;g.height=h;
  g.style.setProperty('--w',`min(${Math.round(w*1.35)}px, calc((100vh - var(--room,112px)) * ${(w/h).toFixed(3)}))`);
  $('#prev').hidden=$('#next').hidden=all.length<2;
}
const view1=i=>{show(pics().indexOf(i));full.showModal();document.documentElement.style.overflow='hidden'};
$$('main img').forEach(i=>{i.tabIndex=0;i.setAttribute('role','button');
  i.addEventListener('click',()=>view1(i));
  i.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();view1(i)}})});
$('#prev').addEventListener('click',()=>show(shown-1));$('#next').addEventListener('click',()=>show(shown+1));
full.addEventListener('click',e=>{if(!e.target.closest('#prev,#next'))full.close()});
full.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(shown-1);if(e.key==='ArrowRight')show(shown+1)});
full.addEventListener('close',()=>{document.documentElement.style.overflow=''});

// Menu button on tablets and phones
const burger=$('#burger'),menu=$('#menu');
const fold=open=>{menu.classList.toggle('open',open);burger.setAttribute('aria-expanded',open);burger.setAttribute('aria-label',open?'Close menu':'Menu')};
burger.addEventListener('click',()=>fold(!menu.classList.contains('open')));
document.addEventListener('click',e=>{if(!e.target.closest('#burger')&&(e.target.closest('.nav a')||!e.target.closest('.nav')))fold(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')){fold(false);burger.focus()}});
matchMedia('(min-width:1000px)').addEventListener('change',()=>fold(false));

// Pages live in one document; the hash picks which one shows
const names={top:'Arie Wardhana',work:'Projects - Arie Wardhana',cakra:'Cakra - Arie Wardhana',gestura:'Gestura - Arie Wardhana',lunasin:'Lunas.in - Arie Wardhana','digital-gap':'Digital Education Gap - Arie Wardhana',churn:'Bank Churn Analysis - Arie Wardhana',grow:'GROW - Arie Wardhana','bali-mas':'Bali Mas Store System - Arie Wardhana',bos:'BOS 2025 Homepage - Arie Wardhana','about-me':'About Me - Arie Wardhana','soft-skills':'Soft Skills - Arie Wardhana','hard-skills':'Hard Skills - Arie Wardhana',certificates:'Certificates - Arie Wardhana',awards:'Awards - Arie Wardhana'};
function route(){
  const to=document.getElementById(location.hash.slice(1)||'top'),v=to?.closest('.view')||view,moved=v!==view;let jump=moved;
  if(moved){view=v;lines=[];$$('.view').forEach(e=>e.hidden=e!==v);document.title=names[v.id];
    $$('.nav [data-v]').forEach(a=>a.dataset.v===({cakra:'work',gestura:'work',lunasin:'work','digital-gap':'work',churn:'work',grow:'work','bali-mas':'work',bos:'work','soft-skills':'about-me','hard-skills':'about-me',certificates:'about-me',awards:'about-me'}[v.id]||v.id)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))}
  if(to?.hidden&&to!==v){q.value='';cat='';sift();jump=true}
  const how=moved||still.matches?'instant':'smooth';
  if(!to||to===v)scrollTo({top:0,behavior:how});else if(jump)to.scrollIntoView({behavior:how});
  if(moved)draw();
}
addEventListener('hashchange',route);
// A link to the page already in the address bar still scrolls back up
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href')===location.hash)route()});
if(location.hash.length>1)route();
if(!still.matches){
  const ride='.pj>img,.cp article>img,.cp .pics',pop='.me,.head>.code',parts=ride+','+pop+',.head>h2,.about h2,.about .txt p,.job,.pj>div,.top>.btn,.top>h2,.big,.lead,.wk>h2,.xp>.btn,.cp>.btn,.find,.hi>div,.ab>h2,.line>h3,.strip li,.two article,.certs figure,.ck>*,.cs>h2,.cs .pic,.st,.fin,.shots img,.next,.xp article>time,.xp article>h2,.sum,.gal img,.did>div,.cp article>div,.end li,.end .row .btn';
  // Whatever is already on screen when the site opens stays put
  pending=$$(parts).filter(e=>!e.parentElement.closest(parts)&&!e.closest('.hero')&&!(e.offsetParent&&e.getBoundingClientRect().top<innerHeight));
  pending.forEach(e=>{e.classList.add('wait');if(e.matches(ride))e.classList.add('ride');if(e.matches(pop))e.classList.add('pop')});
}
const watch=new ResizeObserver(()=>{if(drawn!==main.clientWidth+'x'+main.clientHeight)draw()});watch.observe(main);
document.fonts?.ready.then(draw);

// Pointing at a destination picks out its line
$$('.go a').forEach((a,n)=>{const i=[0,2,1,3][n];
  const on=()=>{map.dataset.on=i;$$('#map .ln').forEach(g=>g.classList.toggle('on',g.dataset.i==i))},off=()=>delete map.dataset.on;
  a.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&on());a.addEventListener('pointerleave',off);
  a.addEventListener('focus',()=>a.matches(':focus-visible')&&on());a.addEventListener('blur',off)});
}
