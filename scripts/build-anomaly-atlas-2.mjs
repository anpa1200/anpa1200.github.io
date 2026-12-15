// Stage the standalone companion with the Atlas, before metadata, Pagefind and sidebar generation.
import { readFileSync, writeFileSync, mkdirSync, existsSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
const base=resolve(import.meta.dirname,'../content/anomaly-atlas-2');
const read=name=>readFileSync(resolve(base,name),'utf8');
const data=name=>JSON.parse(brotliDecompressSync(readFileSync(resolve(base,name+'.json.br'))));
export function stageAtlas2(site){
 const catalog=data('catalog');
 const figures=Object.assign({},...['N','F','M','T'].map(data));
 const ids=new Set(catalog.items.map(r=>r.id));
 assert.equal(ids.size,220);assert.equal(catalog.items.length,220);
 assert.equal(Object.keys(figures).length,203);
 const root=site&&resolve(site,'anomaly-atlas-2');
 const put=(name,s)=>{if(root) writeFileSync(resolve(root,name),s)};
 if(root){
  mkdirSync(resolve(root,'figures'),{recursive:true});
  cpSync(resolve(base,'art'),resolve(root,'art'),{recursive:true});
 }
 for(const item of catalog.items){
  const {id}=item;
  assert.match(id,/^[AMFNT]\d{2,3}$/);
  if(item.path){assert.match(item.path,/^art\/AA2-A\d\d\.(svg|webp)$/);assert.ok(existsSync(resolve(base,item.path)));continue}
  const [svg,html,mini]=figures[id];
  const name='figures/AA2-'+id;
  assert.match(svg,/<svg\b/);
  put(name+'.svg',svg);
  if(mini)put(name+'-mini.svg',mini);
  const css=html.match(/<head>[\s\S]*?<style>([\s\S]*?)<\/style>/)[1].replaceAll(':root',':host').replace(/\bbody\b/g,'.sheet');
  const body=html.match(/<body[^>]*>([\s\S]*?)<\/body>/)[1];
  const code=body.match(/<script>([\s\S]*?)<\/script>/)?.[1]||'';
  const view=body.replace(/<script>[\s\S]*?<\/script>/g,'').replaceAll('href="AA2-T','href="figures/AA2-T');
  assert.doesNotMatch(view,/<script\b| on\w+\s*=/i);
  new Script('(function(document){\n'+code+'\n})',{filename:id});
  // Local, authored controllers run in a shadow tree. No eval or executable inline markup.
  put(name+'.mjs','export const template='+JSON.stringify('<style>'+css+read('reader.css')+'</style><div class="sheet" data-name="AA2-'+id+'">'+view+'</div>')+';\nexport function start(document){\n'+code+'\n}\n');
 }
 const teasers=catalog.items.map(({title,id})=>'<li><a href="?figure='+id+'">'+id+' · '+title.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</a></li>').join('\n');
 put('index.html',read('index.template').replace('<!--figure-index-->',teasers));
 put('atlas.js',read('atlas.js'));
 put('atlas.css',read('atlas.css'));
 put('catalog.json',JSON.stringify(catalog));
 if(!root)return;
 const marker='<!-- atlas-2-link -->';
 // Outside Docusaurus's hydration root. Other hubs use the existing research section.
 for(const path of ['anomaly-detection-atlas/index.html','guides.html','projects.html']){
  const p=resolve(site,path);if(!existsSync(p))continue;
  const html=readFileSync(p,'utf8');
  if(html.includes(marker))continue;
  const link='<a href="/anomaly-atlas-2/">Anomaly Atlas 2 · Explore 220 visual examples</a>';
  const next=path.startsWith('anomaly-detection')?
   html.replace(/<\/body>/i,marker+'<aside class="ttp-ecosystem-links" aria-label="Anomaly Atlas 2"><h2>Anomaly Atlas 2</h2><p>'+link+' covering anomaly detection, statistics and evidence quality.</p></aside></body>'):
   html.replace('<h2>Anomaly Detection Atlas</h2>',match=>match+marker+'<p>'+link+'</p>');
  assert.ok(next.includes(marker),'Atlas 2 cross-link failed for '+path);
  writeFileSync(p,next);
 }
}
