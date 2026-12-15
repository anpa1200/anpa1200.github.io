// The illustrated edition is a complete, server-rendered article. A reader can
// follow the book, its evidence links, and every static figure without JS.
import assert from 'node:assert/strict';
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paragraph = str => '<p>'+escape(str)+'</p>';
const num = i => String(i).padStart(2,'0');
const markers = (...ids) => ids.map(id=>'<!--'+id+'-->').join('\n');
const range = (p,n) => Array.from({length:n},(_,i)=>p+num(i+1));

export function illustratedEdition(read,catalog,figures){
  const chapters = name => read('book/'+name+'.fragment');
  const notes = {...JSON.parse(read('book/notes.json')), ...JSON.parse(read('book/examples.json'))};
  const byId = Object.fromEntries(catalog.items.map(r=>[r.id,r]));
  const order = [];
  const captions = {A17:'Following a transfer across records', A01:'One signal among many'};
  const title = item => escape(captions[item.id] || item.title.replace(' • ',' · '));
  function dimensions(item){
    if (item.path) return item.id==='A01'?[1774,887]:item.id==='A17'?[1734,907]:[4,3];
    const [,w,h]=figures[item.id][0].match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    return [w,h];
  }
  function lesson(id){
    const item=byId[id], text=notes[id];
    assert.ok(item && text?.length && !order.includes(id),'Missing or duplicate illustration '+id);
    assert.ok(text.join(' ').split(/\s+/).length >= 38,'Insufficient text for '+id);
    order.push(id);
    const src=item.path || 'figures/AA2-'+id+'.svg';
    const [w,h]=dimensions(item);
    const isArt=!!item.path, mini=id.startsWith('T'), isLab=id.startsWith('M');
    const name=title(item), interactive=item.kind==='Interactive';
    const picture='<a href="'+src+'" data-open="'+id+'" class="print" aria-label="Enlarge '+name+'">'+
      '<img src="'+src+'" alt="'+(isArt?escape(item.caption):name)+'" width="'+w+'" height="'+h+'" loading="'+(id==='A01'?'eager':'lazy')+'" decoding="async"></a>';
    const tools=(interactive?'<button type="button" class="try" data-try="'+id+'" hidden>Try the example</button>':'')+
      '<a href="'+src+'" data-open="'+id+'">Enlarge</a><a href="'+src+'" download>Download</a>'+
      (mini?'<a href="'+src.replace('.svg','-mini.svg')+'" download>Small SVG</a>':'');
    const fig='<figure>'+picture+'<figcaption><span>'+id+' &nbsp;·&nbsp; '+escape(item.scope)+'</span><span class="actions" data-pagefind-ignore>'+tools+'</span></figcaption></figure>';
    const head='<div class="lesson-label"><a href="#'+id+'" aria-label="Link to '+id+'">'+id+'</a> '+name+'</div>';
    const body=text.map(paragraph);
    if (id==='A01') return '<header class="cover" id="A01" data-note="A01"><div class="cover-inner"><div class="cover-text"><div class="overline">Detection engineering &nbsp; / &nbsp; Illustrated edition</div><h1>Anomaly Atlas <em>2</em></h1>'+body.join('')+'<div class="byline">Andrey Pautov <span>·</span> December 2026</div></div><figure>'+picture+'<figcaption><a href="#A01">A01</a> · One signal among many</figcaption></figure></div></header>';
    if (isArt) return '<section class="lesson artwork" data-note="'+id+'" id="'+id+'"><div>'+head+body.join('')+'</div>'+fig+'</section>';
    if (mini) return '<section class="lesson miniature" data-note="'+id+'" id="'+id+'"><div>'+head+body.join('')+'</div>'+fig+'</section>';
    return '<section class="lesson" id="'+id+'" data-note="'+id+'">'+
      (isLab?'<h3><a href="#'+id+'">'+id+'</a> '+name+'</h3>':head)+
      body.slice(0,-1).join('')+fig+body.at(-1)+'</section>';
  }
  // Preserve the original research's chapter, case and evidence anchors.
  const insertions = {
    F01:['N01','N02'], F05:['N05'], F10:['N09'], F14:['N04'], F21:['N11'],
    F23:['N03'], F36:['N06','N07'], F44:['N08'], F53:['N16','N17'],
    F55:['N12','N13','N14','N15']
  };
  const main=chapters('foundations')+chapters('research');
  const lab='<h2 id="methods">Statistics lab</h2><p>A score depends on which observations you use as a reference. Start with the same daily count in the first two experiments. Change one historical day and compare the effect on the mean, the median and the review decision. Later examples examine trends, neighborhoods and changes in the mix of events.</p>'+
    markers('N10',...range('M',12));
  const cases='<h2 id="worked">Three worked investigations</h2><p>These examples preserve the results reported in the September 2026 study. A test can pass when a query returns no rows if that is the documented expectation. The distinction matters when evaluating what a detector can actually find.</p>'+markers('N18')+chapters('worked');
  // Guide readers to the relevant passages while preserving uninterrupted prose.
  const paths=[
    ['Investigate an observation', ['N04','N09','F14','F21']],
    ['Build a baseline', ['N08','M03','F44','F36']],
    ['Evaluate a detector', ['F54','N12','F55','N14']]
  ];
  const routes='<nav class="paths" data-pagefind-ignore aria-label="Guided reading"><strong>Guided reading</strong>'+paths.map(([name,ids])=>
    '<div><b>'+name+'</b><div>'+ids.map(id=>'<a href="#'+id+'">'+title(byId[id])+'</a>').join(' &nbsp;→&nbsp; ')+'</div></div>').join('')+'</nav>';
  function subindex(html,pattern,name){
    const links=Array.from(html.matchAll(pattern),m=>'<a href="#'+m[1]+'">'+m[2]+'</a>');
    return '<nav class="jump" aria-label="'+name+'" data-pagefind-ignore>'+links.join('')+'</nav>';
  }
  const families=subindex(main, /<h3 id="(anomaly-[^"]+)">2[.]\d+ ([^<]+)<\/h3>/g, 'Family index');
  const concepts=chapters('concepts');
  const subjects=subindex(concepts, /<h3 id="(topic-[^"]+-anomalies)">([^<]+)<\/h3>/g, 'Statistical concepts');
  let body=main
    .replace(/(<h3 id="anomaly-[^"]+">2\.(\d+) [^<]*<\/h3>)/g,(h,_,i)=>Number(i)<=15?h+markers('A'+num(Number(i)+1)):h)
    .replace(/<!--(F\d+)-->/g,(m,id)=>m+markers(...(insertions[id]||[])))
    .replace('<h2 id="9-implementation-guidance">',()=>lab+'<h2 id="9-implementation-guidance">')
    .replace('<h2 id="10-conclusion">',()=>cases+'<h2 id="10-conclusion">')
    .replace('<h2 id="11-references">', markers('A17')+'<h2 id="11-references">');
  body=body.replace('<!--N01-->',()=>routes+'<!--N01-->')
    .replace('<h3 id="anomaly-volumetric">',()=>families+'<h3 id="anomaly-volumetric">');
  body+='<h2 id="taxonomy">Statistical anomaly taxonomy</h2>'+concepts.replace('<h3 ',()=>subjects+'<h3 ');
  const cover=lesson('A01');
  body=body.replace(/<!--([ANFMT]\d+)-->/g,(_,id)=>lesson(id));
  assert.equal(order.length,220);
  assert.deepEqual(new Set(Object.keys(notes)),new Set(order));
  assert.equal((body.match(/language-kusto/g)||[]).length,8);
  assert.doesNotMatch(body,/<script\b| on\w+\s*=|javascript:|<!--[A-Z]\d/ig);
  const titles=['Foundations','Anomaly families','Mapping to ATT&CK','Campaigns','Telemetry','Identity evidence','Visibility limits','Detection logic','Statistics lab','Validation','Worked investigations','Conclusion','Research references','Statistical taxonomy'];
  let n=0;
  const menu=[['start','Introduction','00']];
  body=body.replace(/<h2 id="([^"]+)">([^<]+)<\/h2>/g,(heading,id,label)=>{
    const number=id.match(/^(\d+)-/)?.[1];
    const key=number?num(number):({methods:'LAB',worked:'EX',taxonomy:'A'})[id];
    menu.push([id,titles[n++],key]);
    const marker=number?'Chapter '+num(number):id==='taxonomy'?'Reference · 118 concepts':id==='worked'?'Casebook':'Methods · 12 experiments';
    return '<h2 id="'+id+'" data-chapter><small>'+marker+'</small>'+label+'</h2>';
  });
  assert.equal(n,titles.length);
  const toc=menu.map(([id,label,key])=>'<a href="#'+id+'"><span>'+key+'</span>'+escape(label)+'</a>').join('\n');
  const links=order.map(id=>'<li><a href="#'+id+'"><span>'+id+'</span>'+title(byId[id])+'</a></li>').join('\n');
  const page=read('index.template').replace('<!--contents-->',()=>toc).replace('<!--index-->',()=>links)
    .replace('<!--cover-->',()=>cover).replace('<!--article-->',()=>body);
  const ids=Array.from(page.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,'Duplicate reading anchor '+ids.filter((id,n)=>ids.indexOf(id)!==n).join(', '));
  for(const [,target] of page.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(target),'Missing reading anchor '+target);
  return page;
}
