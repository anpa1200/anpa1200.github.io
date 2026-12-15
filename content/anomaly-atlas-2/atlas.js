// No cross-origin frames or dynamic code evaluation. Only bundled, same-origin figures run.
const $ = id => document.getElementById(id);
const grid = $('aa-grid'), modal = $('modal'), stage = $('stage');
const search = $('aa-search'), format = $('aa-type');
const paths = {
  Analyst: ['N04','N09','F14','F21'],
  Engineer: ['N08','M03','F44','F36'],
  Research: ['F54','N12','F55','N14']
};
const notes = {
  Analyst: 'Compare an unfamiliar application with prior activity, verify the role change and decide which events belong together.',
  Engineer: 'Check completeness before calculating a baseline. Distinguish repeated records from distinct events and verify delivery.',
  Research: 'Check the evaluation split and count the positives lost to a stricter rule. The last figure starts a separate review-budget exercise.'
};
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const asset = item => item.path || 'figures/AA2-'+item.id+'.svg';
const mounted=new Map();
let current, list=[], active='Highlights', live=false, generation=0, catalog, byId;
const findGroup = group => {
  if(group==='All') return catalog.items;
  if(group==='Highlights') return catalog.first.map(id=>byId[id]);
  if(paths[group]) return paths[group].map(id=>byId[id]);
  return catalog.items.filter(r=>r.group===group);
};
function display(){
 const terms=search.value.trim().toLowerCase().split(/\s+/);
 const groups=['Highlights','All',...catalog.groups];
 $('categories').innerHTML=groups.map((name,i)=>'<button data-index="'+i+'" aria-pressed="'+(name===active)+'">'+esc(name)+'<small>'+findGroup(name).length+'</small></button>').join('');
 $('categories').onclick=e=>{const b=e.target.closest('button');if(b)choose(groups[b.dataset.index])};
 list=findGroup(active).filter(r=>(!format.value||r.kind===format.value)&&terms.every(s=>r.haystack.includes(s)));
 $('count').textContent=list.length+' / '+catalog.items.length;
 $('hint').textContent=notes[active]||'Select a figure to inspect the evidence, try the controls or save a copy. Search by ID, method or observation.';
 grid.innerHTML=list.map(r=>'<button class="card" data-id="'+r.id+'"><span class="canvas '+(r.path?'picture':'')+'"><img src="'+asset(r)+'" loading="lazy" decoding="async" alt=""></span><span class="body"><span class="flex"><span class="number">'+r.id+'</span><span class="kind">'+r.kind+'</span><span class="go" aria-hidden="true">↗</span></span><strong>'+esc(r.title)+'</strong></span></button>').join('')||'<p>No results in this collection. Select All to widen the search.</p>';
}
function choose(group,clear=false){
 active=group;
 if(clear){format.value='';search.value=''}
 display();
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
function urlFor(id){
 const url=new URL(location.href);
 if(id)url.searchParams.set('figure',id);else url.searchParams.delete('figure');
 history.replaceState(null,'',url);
}
function openItem(item){
 if(!item)return;
 if(!list.includes(item))choose('All',true);
 current=item;
 const n=list.indexOf(item);
 $('kind').textContent=item.id+' / '+item.group;$('heading').textContent=item.title;
 $('index').textContent=(n+1)+' / '+list.length;$('scope').textContent=item.scope;
 $('ref').href=item.reference;$('ref').textContent=/\.(png|jpe?g|svg)$/i.test(item.reference)?'Original figure ↗':'Reference ↗';
 const pair=item.path?byId[item.topic]:catalog.items.find(t=>t.path&&t.topic===item.id);
 $('pair').hidden=!pair;
 if(pair){$('pair').textContent=pair.id+' · '+(pair.path?'Artwork':'Diagram');$('pair').onclick=()=>openItem(pair)}
 const src=asset(item);
 $('save').textContent=src.endsWith('.svg')?(item.id==='F45'?'Blank SVG':'Save SVG'):'Save image';
 $('save').href=src;$('save').download=src.split('/').pop();
 $('mini').hidden=!item.id.startsWith('T');if(!$('mini').hidden){$('mini').href=src.replace('.svg','-mini.svg');$('mini').download='AA2-'+item.id+'-mini.svg'}
 $('prev').disabled=n===0;$('next').disabled=n===list.length-1;
 live=!item.path&&(item.kind==='Interactive'||matchMedia('(max-width:920px)').matches);
 show();urlFor(item.id);
 if(!modal.open)modal.showModal();
}
async function init(){
 const res=await fetch('catalog.json');if(!res.ok)throw Error('Library unavailable');
 catalog=await res.json();byId=Object.fromEntries(catalog.items.map(r=>[r.id,r]));
 for(const r of catalog.items)r.haystack=[r.id,r.title,r.group,r.scope,r.caption,r.topic,r.text].join(' ').toLowerCase();
 for(const b of document.querySelectorAll('[data-route]'))b.onclick=()=>{choose(b.dataset.route,true);openItem(list[0])};
 grid.onclick=e=>{const b=e.target.closest('[data-id]');if(b)openItem(byId[b.dataset.id])};
 $('prev').onclick=()=>openItem(list[list.indexOf(current)-1]);$('next').onclick=()=>openItem(list[list.indexOf(current)+1]);
 $('toggle').onclick=()=>{live=!live;show()};
 $('zoom').onclick=()=>{$('zoom').textContent=stage.classList.toggle('zoom')?'Fit':'Zoom'};
 $('close').onclick=()=>modal.close();
 modal.onclose=()=>{generation++;stage.replaceChildren();urlFor(null)};
 modal.onkeydown=e=>{if(stage.contains(e.target))return;if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click()};
 search.oninput=format.onchange=()=>{if(active==='Highlights')active='All';display()};
 $('reset').onclick=()=>choose('Highlights',true);
 display();
 const id=new URL(location.href).searchParams.get('figure');
 if(Object.hasOwn(byId,id))openItem(byId[id]);
}
init().catch(error=>{console.error(error);$('hint').textContent='The gallery could not load. Reload this page or open the original research below.'});
