import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const generator = fileURLToPath(new URL('../scripts/integrate-log-sources.mjs', import.meta.url));
const archiveRoute = 'articles/read/2026/threat-hunting-from-intelligence-to-validated-defense/index.html';
const guidesRoute = 'guides.html';
const marker = '<!-- log-sources:start -->';

test('archive crosslinks stay in the article with one versioned loader; standalone pages retain their anchor', () => {
 const dir = mkdtempSync(join(tmpdir(), 'log-placement-'));
 try {
  mkdirSync(join(dir,'data'));
  const ids = ['sysmon-1','windows-security-4769','linux-audit-syscall','aws-cloudtrail','okta-system-log',
               'windows-security-4624','linux-sshd','zeek-connection'];
  writeFileSync(join(dir,'data/log-sources.json'), JSON.stringify({sources:ids.map(id => ({id,title:id}))}));
  const archive = join(dir, archiveRoute);
  mkdirSync(dirname(archive), {recursive:true});
  writeFileSync(archive,'<html><body><main><div class="reading"><article><h1>Hunt</h1></article></div>' +
    marker + '<section>old</section><!-- log-sources:end --></main>' +
    '<script src="/assets/log-source-crosslinks.js" defer></script></body></html>');
  writeFileSync(join(dir,guidesRoute), '<html><body><main><h1>Guides</h1><!-- anomaly-atlas:start -->' +
    '<section>Atlas</section><!-- anomaly-atlas:end --></main></body></html>');
  const build = () => {
   const proc = spawnSync(process.execPath,[generator,'--site',dir],{cwd:dir,encoding:'utf8'});
   assert.equal(proc.status,0,proc.stderr);
   return readFileSync(archive,'utf8');
  };
  const page = build();
  assert.match(page, /<article><h1>Hunt<\/h1><!-- log-sources:start --><section .*?<\/section><!-- log-sources:end --><\/article>/);
  assert.equal(page.split(marker).length,2);
  assert.equal((page.match(/\/assets\/log-source-crosslinks\.js/g)||[]).length,1);
  assert.match(page,/\/assets\/log-source-crosslinks\.js\?v=article-column-1/);
  assert.equal(build(),page);
  const other = readFileSync(join(dir,guidesRoute),'utf8');
  assert.match(other, /<!-- log-sources:end --><!-- anomaly-atlas:start -->/);
  assert.doesNotMatch(other,/log-source-crosslinks\.js/);
 } finally { rmSync(dir,{recursive:true,force:true}); }
});
