"""home.py — 產生入口首頁（由 build.py 呼叫）。

首頁依「我現在要做什麼」分成七扇門；每一頁只放一扇門，分配規則在 door()。
- 門的名稱與順序：DO　・　預設釘在「常用」的頁面：PIN（使用者按 ☆ 後以自己裝置的設定為主）
- 影片清單：data.json 的 videos（k 是影片集頁面的代號，g 是分組）
"""
import json

REC=['探索島老師頁面','徽章總覽','讀本紀錄','老師統計頁','回答牆','教師監看台','課堂紀錄牆']
def door(c,i):
    t=i['t']
    if t.startswith('挑戰拾光'):return ('cls' if '電視' in t else 'rec' if '老師頁' in t else 'pre' if '投稿' in t else 'stu'),'挑戰拾光'
    if any(r in t for r in REC):return 'rec',c['name']
    if t=='IsRight 的教室':return 'cls','每天上課'
    if t in('上課檢核表','點名表產生器','出隊報到'):return 'cls','點名與檢核'
    if '投影頁' in t:return 'cls','優心手札（投影頁）'
    if '簡報' in t:return 'cls','金門等時線（簡報）'
    if '數說分明' in t:return 'cls','學生上台報告'
    if t in('立體觀察台','轉向推理台','方塊摺學（總頁）','虛擬風洞模擬系統'):return 'cls','操作示範'
    if t=='課程手冊' or 'upload' in i.get('u',''):return 'pre','課程文件'
    if c['id']=='tools':
        if '充電' in t:return 'life','其他'
        if t in('題目變形工坊','考卷轉 Word'):return 'pre','出題與考卷'
        if t in('IsRight 工具箱（總目錄）','所有內容心智圖','工作樹'):return 'pre','總目錄'
        return 'pre','行政'
    if c['id'] in('life','invest','music'):return 'life',c['name']
    G={'math':'數學互動操作','contest':'競賽培訓（TRML）','kinmen':'金門等時線','escape':'密室逃脫','affect':'優心手札','origami':'方塊摺學'}
    return 'stu',G.get(c['id'],c['name'])

DO=[['cls','上課','站在大屏前要開的','board'],['stu','給學生','複製連結就能丟出去','send'],['rec','看紀錄','誰交了、誰卡住了','eye'],['pre','備課與行政','出題、文件、工具','tools'],['vid','影片','數學影片集','tv'],['life','生活','運動、投資、吉他','bike'],['box','倉庫','試作版和原始碼','boxx']]
PIN=['IsRight 的教室','挑戰拾光','挑戰拾光・電視頁','工作樹','一線數光（入口地圖）','優心手札（學生入口）','IsRight Huang 數學影片集']

DOODLES_HOME = {
  'tv': '<path d="M7 9 C22 7 40 8 53 9 C54 18 53 27 53 34 C38 36 20 35 7 34 C6 26 6 17 7 9 Z"/><path d="M25 15 L25 28 L37 21.5 Z"/><path d="M20 42 L41 41.5"/><path d="M30 35 L30 41"/>',
  'board': '<path d="M6 7 C22 5 40 6 54 7 L53 32 C37 34 20 33 7 32 Z"/><path d="M14 25 L23 14 L31 22 L44 12"/><path d="M20 33 L14 45 M40 33 L46 45"/>',
  'send': '<path d="M6 22 L54 6 L40 43 L28 29 Z"/><path d="M54 6 L28 29 L27 42 L33 35"/>',
  'eye': '<path d="M5 25 C15 10 45 9 55 25 C45 40 15 41 5 25 Z"/><circle cx="30" cy="25" r="7.5"/><circle cx="30" cy="25" r="1.5"/>',
  'boxx': '<path d="M8 17 L30 24 L53 16 L52 38 L30 46 L9 38 Z"/><path d="M30 24 L30 46"/><path d="M8 17 L17 7 L38 12 L30 24"/><path d="M53 16 L38 12"/>',
}

CSS = '''body{overflow-x:clip}.wrap{padding-top:20px}.cards{grid-template-columns:repeat(auto-fill,minmax(min(46%,185px),1fr));gap:14px}
.pins{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(46%,200px),1fr));gap:10px}
.pins a{text-decoration:none;border:2px solid var(--ink);border-radius:var(--wob2);padding:10px 12px;background:var(--hl);font-weight:700;line-height:1.35;min-height:48px;display:flex;align-items:center}
h1{font-size:clamp(32px,8vw,42px)}ul.items li{flex-wrap:nowrap;align-items:flex-start}ul.items li>div{flex:1}ul.items .d{display:block;line-height:1.45}.tag{margin-left:6px;white-space:nowrap}
.cp,.star{flex:none;min-height:44px;min-width:44px;background:none;border:0;font:inherit;font-size:14px;color:var(--pencil);cursor:pointer;margin:0}.star{font-size:22px}.star[aria-pressed=true]{color:var(--marker)}
.back{font:inherit;font-size:16px;background:none;border:0;color:var(--pencil);padding:10px 0;cursor:pointer;text-decoration:underline dotted}
:focus-visible{outline:3px solid var(--marker);outline-offset:2px}

.topics{line-height:2.1;margin:0}.topics a{white-space:nowrap}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}'''

JS = r'''{const R=__R__,DO=__DO__,DZ=__DZ__,P0=__P__;
const $=i=>document.getElementById(i),e=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let pins=P0;try{pins=JSON.parse(localStorage.getItem('isright-pins'))||P0;if(!localStorage.getItem('isright-pins-ch')){['挑戰拾光','挑戰拾光・電視頁'].forEach(t=>{if(!pins.includes(t))pins=[...pins,t]});if(localStorage.getItem('isright-pins'))localStorage.setItem('isright-pins',JSON.stringify(pins));localStorage.setItem('isright-pins-ch','1')}}catch(x){}
const li=r=>`<li><div><a href="${e(r.u)}" target="_blank" rel="noopener">${e(r.t)}</a>${r.stu?'<span class="tag">可給學生</span>':''}${r.off?'<span class="tag c">未開放</span>':''}${r.me?'<span class="tag c">只有我能開</span>':''}${r.d?`<span class="d">${e(r.d)}</span>`:''}</div><button class="cp" data-u="${e(r.u)}">複製</button><button class="star" data-t="${e(r.t)}" aria-label="釘到首頁" aria-pressed="${pins.includes(r.t)}">${pins.includes(r.t)?'★':'☆'}</button></li>`;
const cnt=k=>R.filter(r=>r.door===k&&!r.h).reduce((s,r)=>s+(r.n||1),0);
function home(){const p=pins.map(t=>R.find(r=>r.t===t)).filter(Boolean);
return `<section class="shelf"><h2>常用</h2><div class="pins">${p.map(r=>`<a href="${e(r.u)}" target="_blank" rel="noopener">${e(r.t.replace(/（.*）|^IsRight Huang /g,''))}</a>`).join('')||'<p class="note">點任何一頁旁邊的 ☆，就會釘到這裡。</p>'}</div></section><section class="shelf"><h2>現在要做什麼？</h2><div class="cards">${DO.map(d=>`<a class="card${d[0]==='box'?' dashed':''}" href="#${d[0]}"><svg viewBox="0 0 60 48" aria-hidden="true">${DZ[d[3]]}</svg><span class="n">${d[1]}</span><span class="c">${d[2]}・${cnt(d[0])} 個</span></a>`).join('')}</div></section>${TOPICS}`}
function room(k){const d=DO.find(x=>x[0]===k),xs=R.filter(r=>r.door===k&&!r.h),g=[...new Set(xs.map(r=>r.g))];
return `<button class="back">← 回入口</button><h1>${d[1]}</h1><p class="note">${d[2]}</p>`+g.map((n,i)=>{const z=xs.filter(r=>r.g===n);return `<details class="sem"${i===0||g.length<4?' open':''}><summary>${e(n)}<span class="d">　${z.length} 個</span></summary><ul class="items">${z.map(li).join('')}</ul></details>`}).join('')}
function draw(){const t=$('q').value.trim().toLowerCase(),k=location.hash.slice(1);
if(t){const h=R.filter(r=>(r.t+r.d+r.g+(r.door==='stu'||r.stu?'給學生':'')).toLowerCase().includes(t));$('m').innerHTML=h.length?'<ul class="items">'+h.map(r=>li({...r,d:DO.find(d=>d[0]===r.door)[1]+'　›　'+r.g})).join('')+'</ul>':'<p class="note">什麼都沒有。也許它還在你的腦袋裡，還沒做出來。</p>'}
else $('m').innerHTML=DO.some(d=>d[0]===k)?room(k):home()}
$('q').addEventListener('input',draw);addEventListener('hashchange',()=>{$('q').value='';draw();scrollTo(0,0)});
document.addEventListener('click',ev=>{const s=ev.target.closest('.star'),c=ev.target.closest('.cp');if(ev.target.closest('.back'))location.hash='';
if(s){const t=s.dataset.t;pins=pins.includes(t)?pins.filter(x=>x!==t):[...pins,t];try{localStorage.setItem('isright-pins',JSON.stringify(pins))}catch(x){}const on=pins.includes(t);s.textContent=on?'★':'☆';s.setAttribute('aria-pressed',on)}
if(c)navigator.clipboard.writeText(c.dataset.u).then(()=>{c.textContent='好了';setTimeout(()=>c.textContent='複製',1200)}).catch(()=>{c.textContent='失敗'})});draw()}'''


def rows(D):
    R=[]
    def add(t,u,dr,g,d='',**k):R.append(dict(t=t,u=u,door=dr,g=g,d=d,**{a:b for a,b in k.items() if b}))
    for s in D['shelves']:
        for c in s['cats']:
            for i in c['items']:
                if 'h' in i:continue
                if i.get('page'):
                    kids=[x for x in i['items'] if 'h' not in x];rec=[x for x in kids if '紀錄（老師）' in x['t']]
                    for x in rec:add(x['t'],x['u'],'rec',c['name'],x.get('d',''))
                    n=len(kids)-len(rec);add(i['t'],'c/%s.html'%i['page'],'stu',c['name'],'%s（裡面 %d 頁）'%(i.get('d',''),n),n=n)
                    for x in kids:   # 不列出來，但搜尋找得到
                        if x not in rec:add(x['t'],x['u'],'stu',i['t'],x.get('d',''),h=1,off=x.get('off'))
                    continue
                a,g=door(c,i);add(i['t'],i['u'],a,g,i.get('d',''),stu=i.get('stu') and a!='stu',off=i.get('off'),me=int('claude.ai' in i['u']))
    v=D['videos'];add('IsRight Huang 數學影片集',v['u'],'vid','從這裡開始','全部影片在一頁，點縮圖就播放',me=1)
    for x in v['items']:add(x['t'],x.get('u',v['u'])+'#'+x['k'],'vid',x['g'],x.get('d',''),me=1)
    for x in D['drafts']:
        adm=x['cat']=='資優行政與科展'
        add(x['t'],x['u'],'pre' if adm else 'box',x['cat'] if adm else '試作：'+x['cat'],x.get('d',''),me=int('claude.ai' in x['u']))
    for r in D['repos']:
        if r.get('site'):add(r['t'],r['site'],'box','GitHub 專案',r['name'])
    order=['從這裡開始','挑戰拾光','每天上課','點名與檢核','總目錄','主題影片','尋找下一副眼鏡']
    R.sort(key=lambda r:order.index(r['g']) if r['g'] in order else 9)
    return R

def body(D,doodles,me,esc):
    R=rows(D);dz={**doodles,**DOODLES_HOME}
    miss=[p for p in PIN if not any(r['t']==p for r in R)]
    if miss:print('提醒：常用清單裡找不到',miss)
    js=lambda x:json.dumps(x,ensure_ascii=False).replace('</','<\\/')
    links='　'.join('<a href="c/%s.html">%s</a>'%(c['id'],esc(c['name'])) for s in D['shelves'] for c in s['cats'])
    topics='<section class="shelf"><h2>依主題看</h2><p class="topics">'+links+'　<a href="c/draft.html">未完成</a>　<a href="c/repos.html">GitHub 專案</a></p></section>'
    s=JS
    for k,v in (('__R__',js(R)),('__DO__',js(DO)),('__DZ__',js({d[3]:dz[d[3]] for d in DO})),('__P__',js(PIN)),('${TOPICS}',topics)):s=s.replace(k,v)
    return ('<style>'+CSS+'</style><header>'+me+'<div><h1>IsRight 的入口</h1><p class="sub">先想：我現在要做什麼？</p></div></header>'
            '<input id="q" type="search" placeholder="找東西……" autocomplete="off" aria-label="搜尋全部"><main id="m"></main>'
            '<footer>點 ☆ 可以把頁面釘到「常用」，只記在這台裝置。虛線框＝還沒完成的。</footer><script>'+s+'</script>'),len(R)
