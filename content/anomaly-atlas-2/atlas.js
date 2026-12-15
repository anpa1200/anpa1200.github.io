// Only enhancements depend on JavaScript. The manuscript, links and charts are HTML.
const $ = id => document.getElementById(id);
const modal = $('modal'), stage = $('stage'), book = $('reading');
const search = $('aa-search'), format = $('aa-type'), results = $('matches');
const list=Array.from(document.querySelectorAll('[data-note]'),el=>el.dataset.note);
const mounted=new Map();
let current, live=false, generation=0, byId={};
const asset = item => item.path || 'figures/AA2-'+item.id+'.svg';
const narrow=matchMedia('(max-width: 930px)');
$('drawer').parentElement.classList.add('enhanced');
const closeDrawer=()=>{
  $('browse').setAttribute('aria-expanded','false');
  $('drawer').classList.remove('expanded');
};
$('browse').onclick=()=>{
  const open=$('drawer').classList.toggle('expanded');
  $('browse').setAttribute('aria-expanded',String(open));
};
$('drawer').onclick=e=>{if(e.target.closest('a'))closeDrawer()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open&&$('drawer').classList.contains('expanded')){closeDrawer();$('browse').focus()}
});
const anchors=Array.from($('toc').querySelectorAll('a'));
let scheduled=false, last;
function track(){
  scheduled=false;
  const a=anchors.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<150).pop()||anchors[0];
  if(a===last)return;
  last?.removeAttribute('aria-current');a.setAttribute('aria-current','location');last=a;
  if(!narrow.matches&&!$('toc').hidden){
    const r=a.getBoundingClientRect(), d=$('drawer').getBoundingClientRect();
    if(r.top<d.top||r.bottom>d.bottom)$('drawer').scrollTop+=r.top-d.top-d.height*.45;
  }
}
window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(track)}},{passive:true});
track();
// Backward-compatible figure URLs now open the printed explanation in context.
const requested=new URL(location.href).searchParams.get('figure');
if(list.includes(requested)&&!location.hash){
  const url=new URL(location.href);url.searchParams.delete('figure');url.hash=requested;
  history.replaceState(null,'',url);$(requested).scrollIntoView();
}
function setupIndex(items){
  const headings=Array.from(book.querySelectorAll('h2[id],h3[id],h4[id],h5[id]')).filter(h=>!h.closest('#figure-index'));
  const sections=headings.map(h=>{
    const title=h.innerText.replace(/\s+/g,' ');
    const lines=[title];
    for(let next=h.nextElementSibling;next&&!next.matches('h2,h3,h4,h5,[data-note]');next=next.nextElementSibling) lines.push(next.textContent);
    return {id:h.id,title,words:lines.join(' ').toLowerCase()};
  });
  const rows=list.map(id=>{
    const item=items[id];
    return {id,title:item.title,kind:item.kind,words:[id,item.title,item.group,item.scope,item.caption,item.text,$(id).textContent].join(' ').toLowerCase()};
  });
  function filter(){
    const q=search.value.trim().toLowerCase(), words=q.split(/\s+/);
    const active=!!(q||format.value);
    results.hidden=!active;$('toc').hidden=active;
    if(!active){track();return}
    const possible=format.value?rows.filter(r=>r.kind===format.value):rows.concat(sections);
    const rank=r=>r.id.toLowerCase()===q?0:r.title.toLowerCase().includes(q)?1:2;
    const exact=rows.find(row=>row.id.toLowerCase()===q);
    const found=possible.filter(r=>exact?r===exact:words.every(w=>r.words.includes(w))).sort((a,b)=>rank(a)-rank(b));
    $('count').textContent=found.length?found.length+(found.length===1?' match':' matches'):'No results. Try a different term or format.';
    const ul=results.querySelector('ul');ul.replaceChildren();
    for(const item of found){
      const li=document.createElement('li'), a=document.createElement('a');
      a.href='#'+item.id;a.textContent=(item.kind?item.id+' · ':'')+item.title;
      li.append(a);ul.append(li);
    }
  }
  search.oninput=format.onchange=filter;
  search.onkeydown=e=>{if(e.key==='Enter'&&!results.hidden)results.querySelector('a')?.click()};
  $('reset').onclick=()=>{search.value='';format.value='';filter();search.focus()};
  document.querySelector('.find').hidden=false;
}
async function reader(item){
 if(mounted.has(item.id))return mounted.get(item.id);
 const {template,start}=await import('./figures/AA2-'+item.id+'.mjs');
 if(mounted.has(item.id))return mounted.get(item.id);
 const host=document.createElement('div');host.className='reader';
 const root=host.attachShadow({mode:'open'});root.innerHTML=template;
 const body=root.querySelector('.sheet');
 root.querySelector('form')?.addEventListener('submit',e=>e.preventDefault());
 start({body,createElement:document.createElement.bind(document),
   querySelector:root.querySelector.bind(root),querySelectorAll:root.querySelectorAll.bind(root),
   getElementById:root.getElementById.bind(root)});
 const note=document.createElement('p');note.className='mobile-guide';
 note.textContent=item.caption+' Swipe the chart sideways for detail.';
 body.prepend(note);
 for(const svg of root.querySelectorAll('svg')){
   if(!svg.closest('#plate,#visual,#graph,figure')){
    const wrap=document.createElement('div');wrap.className='aa-plot';svg.before(wrap);wrap.append(svg);
   }
 }
 for(const a of root.querySelectorAll('a[href^="http"]')){a.target='_blank';a.rel='noopener'}
 // Keep controls and worksheet inputs in memory until this browser tab is closed.
 mounted.set(item.id,host);
 return host;
}
async function show(){
 const token=++generation,r=current;
 $('focus-content').scrollTop=0;
 stage.className='stage'+(live?'':' still');
 stage.scrollTop=0;stage.scrollLeft=0;
 $('toggle').hidden=!!r.path;$('toggle').textContent=live?'Static view':r.kind==='Interactive'?'Interact':'Details';
 $('zoom').hidden=live;$('zoom').textContent='Zoom';
 if(live){
  stage.textContent='Loading figure…';
  try{
   const view=await reader(r);
   if(token===generation)stage.replaceChildren(view);
   return;
  }catch(error){
   if(token!==generation)return;
   console.error('Figure failed',r.id,error);
   live=false;show();
   const el=document.createElement('p');el.className='error';el.textContent='Interactive view unavailable. Showing the original figure.';stage.prepend(el);return;
  }
 }
 const img=new Image();img.alt=r.title;img.src=asset(r);
 const cap=document.createElement('p');cap.className='caption';cap.textContent=r.caption;
 stage.replaceChildren(img,cap);
}
function openItem(item, interactive=false){
 if(!item)return;
 current=item;
 const n=list.indexOf(item.id);
 $('kind').textContent=item.id+' / '+item.group;$('heading').textContent=item.title;
 $('index').textContent=(n+1)+' / '+list.length;$('scope').textContent=item.scope;
 $('read-here').href='#'+item.id;
 $('ref').href=item.reference;$('ref').textContent=/\.(png|jpe?g|svg)$/i.test(item.reference)?'Original figure ↗':'Reference ↗';
 const pair=item.path?byId[item.topic]:Object.values(byId).find(t=>t.path&&t.topic===item.id);
 $('pair').hidden=!pair;
 if(pair){$('pair').textContent=pair.id+' · '+(pair.path?'Artwork':'Diagram');$('pair').onclick=()=>openItem(pair)}
 const src=asset(item);
 $('save').textContent=src.endsWith('.svg')?(item.id==='F45'?'Blank SVG':'Save SVG'):'Save image';
 $('save').href=src;$('save').download=src.split('/').pop();
 $('mini').hidden=!item.id.startsWith('T');if(!$('mini').hidden){$('mini').href=src.replace('.svg','-mini.svg');$('mini').download='AA2-'+item.id+'-mini.svg'}
 $('prev').disabled=n===0;$('next').disabled=n===list.length-1;
 $('explanation').replaceChildren(...Array.from($(item.id).querySelectorAll('p'),p=>p.cloneNode(true)));
 live=!item.path&&interactive;
 if(!modal.open)modal.showModal();
 show();
}
async function init(){
 const res=await fetch('catalog.json?v=2');if(!res.ok)throw Error('Library unavailable');
 const catalog=await res.json();byId=Object.fromEntries(catalog.items.map(r=>[r.id,r]));
 setupIndex(byId);
 for(const button of document.querySelectorAll('[data-try]'))button.hidden=false;
 document.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const b=e.target.closest('[data-open],[data-try]');
  if(!b)return;
  const item=byId[b.dataset.open||b.dataset.try];if(!item)return;
  e.preventDefault();openItem(item,!!b.dataset.try);
 });
 $('prev').onclick=()=>openItem(byId[list[list.indexOf(current.id)-1]]);
 $('next').onclick=()=>openItem(byId[list[list.indexOf(current.id)+1]]);
 $('toggle').onclick=()=>{live=!live;show()};
 $('zoom').onclick=()=>{$('zoom').textContent=stage.classList.toggle('zoom')?'Fit':'Zoom'};
 $('close').onclick=()=>modal.close();
 $('read-here').onclick=()=>modal.close();
 modal.onclose=()=>{generation++;stage.replaceChildren()};
 modal.onkeydown=e=>{if(stage.contains(e.target))return;if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click()};
}
init().catch(error=>console.error('The static illustrated edition is available. Interactive controls could not load.',error));
