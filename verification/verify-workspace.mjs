/** 工作区门禁：预设方案所有档位合法 + 标签上限存在 + 分类映射完整。 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE=dirname(fileURLToPath(import.meta.url)); const PKG=resolve(HERE,'..');
const CL=join(PKG,'lib','client');
const read=f=>readFileSync(join(CL,f),'utf8');
const files=readdirSync(CL).filter(f=>f.endsWith('.js'));
const consts=read('00-constants.js');
const def=consts.slice(consts.indexOf('const DEFAULTS'), consts.indexOf('};',consts.indexOf('const DEFAULTS')));
const defaults={}; for(const m of def.matchAll(/^\s{2}(\w+):\s*'([^']*)'/gm)) defaults[m[1]]=m[2];
// 收集所有合法档位
const legal={};
for(const f of files){ const t=read(f);
  for(const m of t.matchAll(/seg\('(\w+)',\s*\[([\s\S]*?)\]\)/g)){
    legal[m[1]]=new Set([...(legal[m[1]]||new Set(['normal'])), ...[...m[2].matchAll(/value:\s*'([^']*)'/g)].map(x=>x[1])]); }
  for(const m of t.matchAll(/value:\s*value\.(\w+),[\s\S]{0,400}?options:\s*\[([\s\S]*?)\]\)/g)){
    legal[m[1]]=new Set([...(legal[m[1]]||new Set(['normal'])), ...[...m[2].matchAll(/value:\s*'([^']*)'/g)].map(x=>x[1])]); }
}
const ws=read('40-workspace.js');
const blocks=[...ws.matchAll(/(\w+):\s*\{ name: '([^']+)'[\s\S]*?patch: \{([\s\S]*?)\}\s*\}/g)];
let failures=0; const check=(n,ok,d)=>{console.log((ok?'PASS  ':'FAIL  ')+n+(d?'  ['+d+']':''));if(!ok)failures++;};
check('五套预设齐全', blocks.length===5, 'found='+blocks.length);
let bad=[];
for(const b of blocks){ const pname=b[2]; const pairs=[...b[3].matchAll(/(\w+):\s*'([^']*)'/g)];
  for(const m of pairs){ const k=m[1],v=m[2];
    if(!(k in defaults)){bad.push(pname+'.'+k+'@key');continue;}
    const L=legal[k]; if(L&&!L.has(v)&&v!==defaults[k]){bad.push(pname+'.'+k+'='+v);} } }
check('预设档位全合法', bad.length===0, bad.join(','));
// A3：从所有 client 模块抽取真实 group-title，确保每个都能归入某类（否则子标签下会被隐藏）
const allGroups=new Set();
for(const f of files){ const t=read(f); for(const m of t.matchAll(/dcui-group-title' \}, '([^']+)'/g)) allGroups.add(m[1]); }
const catBlock=ws.slice(ws.indexOf('const TAB_CATEGORIES'), ws.indexOf('const DEFAULT_TABS'));
const matchWords=[...catBlock.matchAll(/'([^']+)'/g)].map(m=>m[1]).filter(x=>!['style','layout','fun','tools','name','match'].includes(x));
const uncategorized=[...allGroups].filter(g=>!matchWords.some(w=>g.includes(w)));
check('全部分组可归类', uncategorized.length===0, uncategorized.join(','));
check('TAG 上限存在', ws.includes('MAX_TABS = 8'));
check('分类映射四类', (ws.match(/match:\s*\[/g)||[]).length>=4);
const ui=read('41-workspace-ui.js');
const searchSrc=read('26-search.js');
check('旧标签数据迁移', ui.includes('saved.filter(k => k in TAB_CATEGORIES)') && ui.includes('DEFAULT_TABS.slice()'));
check('方案微调检测', ui.includes('activeScheme') && ui.includes('setTuned(drift)') && ui.includes('已微调'));
check('工作区标题不参与过滤', ui.includes("title.closest('.dcui-ws')"));
check('工作区不写外层display', !ui.includes('node.style.display = (active !==') && ui.includes('const applyFilter = () => {}'));
check('工作区搜索不写display', !ui.includes("querySelectorAll('[data-ws-cat]')) node.style.display"));
check('预设自动跟进默认', ws.includes('for (const key of Object.keys(DEFAULTS))'));
// A3 固化：快速跳转联动，目标分组被分类隐藏时自动切 tab 再滚动（6.6.0）
const nav=read('36-nav.js');
check('跳转广播事件', nav.includes("dcui:jump-to") && nav.includes('new CustomEvent'));
check('工作区响应跳转切分类', ui.includes("'dcui:jump-to'") && ui.includes('switchTab(targetCat)'));
check('工作区标题跳回主标签', ui.includes("title === '预设风格方案'") && ui.includes("switchTab('main')"));
// 6.7.0 健壮性：搜索态让位 / 脏标签 id / flash 定时器
check('搜索让位给选项卡控制器', searchSrc.includes('if (!q) return;'));
check('脏标签id过滤', ui.includes('saved.filter(k => k in TAB_CATEGORIES)'));
check('flash定时器可清理', ui.includes('flashTimer.current') && ui.includes('clearTimeout(flashTimer.current)'));
// 6.8.0 跳转栏随分类聚焦
check('分类切换广播事件', ui.includes("'dcui:tab-changed'") && ui.includes('switchTab = t =>'));
const nav2=read('36-nav.js');
check('跳转栏监听分类', nav2.includes("'dcui:tab-changed'") && nav2.includes('setScope'));
check('跳转栏全部分组入口', nav2.includes("'__all'") && nav2.includes("setScope('all')") && nav2.includes('g.cat === scope'));
console.log('');
if(failures){console.log('RESULT: FAIL ('+failures+')');process.exitCode=1;}else console.log('RESULT: PASS — 工作区预设与标签配置正确');