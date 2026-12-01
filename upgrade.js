// Additive upgrade: existing database schema and authentication remain unchanged.
const originalRender=render, originalTiles=tiles, originalEdit=edit;
Object.assign(cats,{stage:'戏剧记录',fav:'心动记录',life:'生活记录',words:'文字记录'});
for(const k of Object.keys(pages))delete pages[k];Object.assign(pages,{home:'首页',film:'影视',gallery:'图片',journal:'文字',mine:'我的'});
const watched=()=>items.filter(i=>!i.deleted&&i.category==='film'&&i.details?.status==='watched'&&!i.details?.module);
const moduleRows=k=>items.filter(i=>!i.deleted&&i.details?.module===k);
async function saveRow(data,id){check(await(id?db.from('items').update(data).eq('id',id):db.from('items').insert(data)));await load()}
function privateRow(title,module,details={},extra={}){return {title,category:'words',visibility:'private',tags:[],note:'',details:{module,...details},...extra}}
function watchlist(){let m=dialog('Watchlist · 待看清单');let rows=moduleRows('watchlist').sort((a,b)=>Number(!!a.details.done)-Number(!!b.details.done));let planned=items.filter(i=>!i.deleted&&i.category==='film'&&i.details?.status==='planned');for(let i of [...rows,...planned]){let r=el('div',null,'watchrow'),b=btn(i.details.done?'✓':'○',async()=>{await saveRow({details:{...i.details,done:!i.details.done}},i.id);watchlist()});b.className='circle';let t=el('span',i.title);if(i.details.done)t.style.textDecoration='line-through';r.append(b,t,btn('删除',async()=>{if(confirm('移入回收站？')){await saveRow({deleted:true},i.id);watchlist()}}));m.append(r)}let input=field(m,'添加剧名（每行一部）','','textarea');m.append(btn('添加',async()=>{let names=input.value.split('\n').map(x=>x.trim()).filter(Boolean);if(names.length){check(await db.from('items').insert(names.map(n=>privateRow(n,'watchlist',{done:false}))));await load();watchlist()}}),btn('随机选一部',()=>{let a=[...rows,...planned].filter(i=>!i.details.done);result.textContent=a.length?a[Math.floor(Math.random()*a.length)].title:'待看清单已经清空啦'}));let result=el('h2');m.append(result)}
function wrapped(){let m=dialog('My Film Wrapped'),scope=field(m,'范围','top','text',{top:'评分 TOP 10',all:'全部已看',custom:'自选'}),style=field(m,'风格','cream','text',{cream:'复古杂志',black:'黑白电影',pink:'柔和手账'}),start=field(m,'起始日期（可空）','','date'),end=field(m,'结束日期（可空）','','date');let a=watched(),choices=el('div'),checks=[];m.append(el('p','默认选择全部已看作品，可取消任何作品。私人评价不会显示，导出不改变网站权限。','muted'),choices);for(let i of a){let l=el('label'),cb=el('input');cb.type='checkbox';cb.style.width='auto';cb.checked=true;l.append(cb,document.createTextNode(' '+i.title+(i.visibility==='public'?'':' 🔒')));choices.append(l);checks.push([i,cb])}let preview=el('canvas');preview.style.width='100%';let out=el('div');m.append(btn('预览',draw),out);function draw(){let rows=checks.filter(([i,c])=>c.checked&&(!start.value||i.event_date&&i.event_date>=start.value)&&(!end.value||i.event_date&&i.event_date<=end.value)).map(x=>x[0]);let valid=i=>i.details.rating!=null&&i.details.rating!==''&&Number.isFinite(Number(i.details.rating))&&Number(i.details.rating)>=0&&Number(i.details.rating)<=5;rows.sort((a,b)=>(valid(b)?Number(b.details.rating):-1)-(valid(a)?Number(a.details.rating):-1)||a.title.localeCompare(b.title,'zh'));let rated=rows.filter(valid),avg=rated.length?(rated.reduce((s,i)=>s+Number(i.details.rating),0)/rated.length).toFixed(2):'—';if(scope.value==='top')rows=rated.slice(0,10);let total=rows.length;avg=rows.filter(valid).length?(rows.filter(valid).reduce((s,i)=>s+Number(i.details.rating),0)/rows.filter(valid).length).toFixed(2):'—';if(!total){alert('没有符合条件的作品，请选择作品或调整日期');return;}let tags={};for(let i of rows)for(let t of i.details.reasons||i.tags||[])tags[t]=(tags[t]||0)+1;let top=Object.keys(tags).sort((a,b)=>tags[b]-tags[a]).slice(0,4);let colors={cream:['#f2ebdf','#302b25','#99704c'],black:['#222222','#ffffff','#cccccc'],pink:['#f2e0e5','#50363f','#996878']}[style.value];let ctx=preview.getContext('2d');preview.width=1080;ctx.font='34px sans-serif';let lines=rows.map((i,n)=>{let text=`${String(n+1).padStart(2,'0')}  ${i.title}  ·  ${i.details.rating??'—'}${i.details.tier?'  /  '+i.details.tier:''}`;let chunks=[''];for(let ch of text){if(ctx.measureText(chunks.at(-1)+ch).width>920)chunks.push('');chunks[chunks.length-1]+=ch}return chunks});preview.height=420+lines.reduce((s,l)=>s+l.length*52+22,0)+180;ctx.fillStyle=colors[0];ctx.fillRect(0,0,1080,preview.height);function txt(t,x,y,size,color=colors[1],font='sans-serif'){ctx.font=`${size}px ${font}`;ctx.fillStyle=color;ctx.fillText(t,x,y)}txt('M Y  M U S E U M',80,85,28,colors[2]);txt(scope.value==='top'?'My Top 10.':'My Film Wrapped.',80,180,70,colors[1],'Georgia');txt(`${total} 部已选作品  /  平均评分 ${avg}`,80,250,36);txt(`${start.value||'不限起始'} — ${end.value||'不限结束'}`,80,305,26,colors[2]);let y=400;for(let l of lines){for(let t of l){txt(t,80,y,34);y+=52}y+=22}txt(top.length?'偏爱：'+top.join(' / ').slice(0,35):'每个故事都值得被记住。',80,y+45,28,colors[2]);txt('EVERY STORY LEAVES A TRACE.',80,y+105,24,colors[2]);clear(out);out.append(preview,btn('保存 PNG',()=>{if(checks.some(([i,c])=>c.checked&&i.visibility!=='public')&&!confirm('图片包含你主动选择的私人作品，确认保存？'))return;preview.toBlob(blob=>{let a=el('a');a.href=URL.createObjectURL(blob);a.download='my-film-wrapped.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)})}))}}
function gallery(){let c=$('content');clear(c);let rows=moduleRows('gallery');if(owner)$('tools').append(btn('批量上传',()=>{let m=dialog('图片收藏'),f=field(m,'选择图片','','file');f.multiple=true;f.accept='image/*';let cat=field(m,'分类','其他');m.append(btn('上传',async()=>{for(let file of f.files){let path=await upload(file);check(await db.from('items').insert(privateRow(file.name,'gallery',{group:cat.value},{image_path:path})))}m.close();await load()}))}));let g=el('div',null,'masonry');for(let i of rows){let n=el('article');picture(n,i.image_path);n.onclick=()=>detail(i);g.append(n)}c.append(g)}
function ledger(){let m=dialog('心动账本'),rows=moduleRows('ledger');let total=rows.reduce((s,i)=>s+Number(i.details.amount||0),0);m.append(el('h2','¥ '+total.toFixed(2)),...rows.map(i=>el('p',`${i.event_date||'日期未知'} · ${i.title} · ¥${i.details.amount}`)));let t=field(m,'名称'),a=field(m,'金额','','number'),d=field(m,'购买日期','','date'),cat=field(m,'分类','周边'),n=field(m,'备注','','textarea');m.append(btn('保存',async()=>{if(!t.value.trim()||!a.value||Number(a.value)<0)throw Error('请填写名称和有效金额');await saveRow(privateRow(t.value,'ledger',{amount:Number(a.value),group:cat.value},{event_date:d.value||null,note:n.value}));ledger()}))}
render=function(){originalRender();let c=$('content'),t=$('tools');clear(t);if(page==='home'){clear(c);let rows=moduleRows('gallery').slice(0,7),g=el('div',null,'collage');for(let i of rows){let n=el('article');picture(n,i.image_path);n.onclick=()=>detail(i);g.append(n)}c.append(g);if(!rows.length)c.append(el('p','从图片收藏开始你的博物馆。','muted'));return}if(page==='film'){if(owner)t.append(btn('＋ 影视',()=>edit({category:'film'})),btn('待看清单',watchlist),btn('生成分享图',wrapped));return}if(page==='gallery'){gallery();return}if(page==='journal'){clear(c);if(owner)t.append(btn('＋ 文字',()=>edit({category:'words'})));tiles(c,items.filter(i=>!i.deleted&&i.category!=='film'&&!i.details?.module));return}if(page==='mine'){clear(c);if(owner)c.append(btn('心动账本',ledger),btn('导入 JSON',importDialog),btn('导出备份',backup),btn('批量补图',posterImport),btn('回收站',()=>{page='trash';render()}),btn('历史展览',()=>{page='exhibitions';render()}));else c.append(btn('登录',login));return}if(owner)t.append(btn('返回我的',()=>{page='mine';render()}))};
tiles=function(c,a){originalTiles(c,a.filter(i=>!i.details?.module||page==='trash'))};

const oldEdit=edit;
const visible=()=>items.filter(i=>!i.deleted&&(owner||i.visibility==='public')&&(owner||i.details?.module!=='ledger'));
const films=()=>visible().filter(i=>i.category==='film'&&!i.details?.module);
const photos=()=>visible().filter(i=>i.details?.module==='gallery');
let filmFilter='',journalFilter='',photoFilter='';
function heading(c,en,cn,action){let h=el('div',null,'pagehead'),d=el('div');d.append(el('small',cn,'eyebrow'),el('h1',en));h.append(d);if(action){action.classList.add('primary');h.append(action)}c.append(h)}
function empty(c,text,action){let d=el('div',null,'empty');d.append(el('p',text,'muted'));if(action)d.append(action);c.append(d)}
function chips(c,options,current,fn){let d=el('div',null,'chips');for(let [k,v] of options){let b=btn(v,()=>fn(k));if(k===current)b.classList.add('active');d.append(b)}c.append(d)}
function row(c,i,journal=false){let r=el('article',null,journal?'journalrow':'filmrow');if(i.image_path&&!journal)picture(r,i.image_path);let d=el('div',null,'grow');d.append(el('h3',i.title),el('small',[journal?cats[i.category]:states[i.details?.status]||'已收藏',i.event_date,owner&&i.visibility==='private'?'私密':null,i.details?.tier].filter(Boolean).join(' · ')));if(i.note)d.append(el('div',i.note,'excerpt'));r.append(d);if(!journal&&i.details?.rating!=null)r.append(el('span',String(i.details.rating),'score'));r.onclick=()=>detail(i);c.append(r)}
function filmEdit(i={}){let m=dialog(i.id?'编辑影视':'新增影视'),t=field(m,'剧名',i.title),s=field(m,'观看状态',i.details?.status||'watched','text',states),d=field(m,'看完日期',i.event_date,'date'),r=field(m,'评分（允许特殊超满分）',i.details?.rating,'number'),tier=field(m,'评价等级',i.details?.tier),mood=field(m,'心情',i.details?.mood||'','text',{'':'未选择','😍':'😍 上头','🥹':'🥹 感动','😭':'😭 虐哭','🥰':'🥰 甜蜜','😐':'😐 一般','😤':'😤 失望'}),tags=field(m,'喜爱原因 / 标签（逗号分隔）',(i.details?.reasons||i.tags||[]).join('，')),n=field(m,'观后感',i.note,'textarea'),v=field(m,'可见范围',i.visibility||'private','text',{private:'仅自己',public:'公开'}),f=field(m,'海报（可选）','','file');r.step=.1;r.min=0;f.accept='image/*';m.append(btn('保存',async()=>{if(!t.value.trim())throw Error('请填写剧名');if(r.value!==''&&(!Number.isFinite(Number(r.value))||Number(r.value)<0))throw Error('评分无效');if(v.value==='public'&&!confirm('确认公开本条记录及观后感？'))return;let reasons=tags.value.split(/[,，]/).map(x=>x.trim()).filter(Boolean);await saveRow({title:t.value.trim(),category:'film',event_date:d.value||null,note:n.value,visibility:v.value,tags:reasons,details:{...i.details,status:s.value,rating:r.value===''?null:Number(r.value),tier:tier.value,mood:mood.value,reasons},image_path:f.files[0]?await upload(f.files[0]):i.image_path||null},i.id);m.close()}))}
function galleryEdit(i={}){let m=dialog(i.id?'编辑照片':'收藏照片'),f=field(m,'选择图片','','file');f.multiple=!i.id;f.accept='image/*';let t=field(m,'标题（选填）',i.id?i.title:''),g=field(m,'分类（可自定义）',i.details?.group||'其他'),d=field(m,'日期',i.event_date||new Date().toLocaleDateString('en-CA'),'date'),n=field(m,'备注',i.note,'textarea'),v=field(m,'可见范围',i.visibility||'private','text',{private:'仅自己',public:'公开'});m.append(btn('保存',async()=>{if(v.value==='public'&&!confirm('确认公开照片及备注？'))return;let fs=[...f.files];if(!i.id&&!fs.length)throw Error('请选择图片');for(let file of fs.length?fs:[null]){let data={title:t.value.trim()||i.title||file.name,category:'words',event_date:d.value||null,note:n.value,visibility:v.value,tags:i.tags||[],details:{...i.details,module:'gallery',group:g.value},image_path:file?await upload(file):i.image_path};check(await(i.id?db.from('items').update(data).eq('id',i.id):db.from('items').insert(data)))}m.close();await load()}))}
edit=function(i={}){if(i.details?.module==='gallery')return galleryEdit(i);if(i.category==='film')return filmEdit(i);return oldEdit(i)};
function report(){let m=dialog('观影报告'),period=field(m,'统计周期','all','text',{all:'全部',month:'本月',year:'今年',custom:'自定义'}),start=field(m,'开始日期','','date'),end=field(m,'结束日期','','date'),out=el('div');m.append(out);function draw(){clear(out);let now=new Date(),y=String(now.getFullYear()),mo=y+'-'+String(now.getMonth()+1).padStart(2,'0');let a=watched().filter(i=>period.value==='all'||(period.value==='year'?i.event_date?.startsWith(y):period.value==='month'?i.event_date?.startsWith(mo):i.event_date&&(!start.value||i.event_date>=start.value)&&(!end.value||i.event_date<=end.value)));let rated=a.filter(i=>i.details.rating!=null&&i.details.rating!==''&&Number(i.details.rating)>=0&&Number(i.details.rating)<=5);let st=el('div',null,'stats');for(let [v,l] of [[a.length,'已看'],[rated.length?(rated.reduce((s,i)=>s+Number(i.details.rating),0)/rated.length).toFixed(2):'—','平均分'],[rated.length,'有效评分']]){let x=el('div',null,'stat');x.append(el('strong',v),el('small',l));st.append(x)}out.append(st,el('h3','评分排行'));for(let i of rated.sort((a,b)=>b.details.rating-a.details.rating).slice(0,5))row(out,i);out.append(btn('生成分享图',wrapped))}for(let x of [period,start,end])x.onchange=draw;draw()}
function palette(g){
 const im=g.querySelector('img'); if(!im)return;
 const root=document.documentElement;
 function apply(){if(page!=='home'||!g.isConnected||!im.naturalWidth)return;
 try{const cv=document.createElement('canvas');cv.width=cv.height=40;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,40,40);const a=x.getImageData(0,0,40,40).data;let r=[0,0,0],n=0;for(let j=0;j<a.length;j+=4){if(a[j+3]<128)continue;let w=1+(Math.max(a[j],a[j+1],a[j+2])-Math.min(a[j],a[j+1],a[j+2]))/100;for(let k=0;k<3;k++)r[k]+=a[j+k]*w;n+=w;}if(!n)return;r=r.map(v=>v/n);root.style.setProperty('--paper',`rgb(${r.map(v=>Math.round(255*.76+v*.24)).join(',')})`);root.style.setProperty('--accent',`rgb(${r.map(v=>Math.round(v*.43+12)).join(',')})`);root.style.setProperty('--line',`rgb(${r.map(v=>Math.round(255*.62+v*.38)).join(',')})`);}catch(e){console.warn('首页取色失败，使用默认配色',e);}}
 if(im.complete)apply();else im.addEventListener('load',apply,{once:true});
}

render=function(){let c=$('content'),t=$('tools');clear(c);clear(t);clear($('account'));$('account').append(owner?btn('退出',async()=>{check(await db.auth.signOut());page='home';await load()}):btn('登录',login));clear($('nav'));for(let [k,v] of Object.entries(pages)){let b=btn(v,()=>{page=k;render()});b.dataset.symbol={home:'⌂',film:'▷',gallery:'▧',journal:'≡',mine:'○'}[k];if(page===k)b.classList.add('active');$('nav').append(b)}for(let k of ['--paper','--accent','--line'])document.documentElement.style.removeProperty(k);if(page==='home'){heading(c,'Collected moments.','生活的收藏片段',owner?btn('＋ 照片',()=>galleryEdit()):null);let a=photos().filter(i=>i.image_path).sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))).slice(0,7);if(!a.length)return empty(c,'还没有照片。把喜欢的瞬间放进这里。',owner?btn('收藏第一张照片',()=>galleryEdit()):null);let g=el('div',null,'collage');for(let i of a){let x=el('article');picture(x,i.image_path);x.onclick=()=>detail(i);g.append(x)}c.append(g,btn('查看全部照片',()=>{page='gallery';render()}));if(g.firstChild.querySelector('img'))palette(g.firstChild);else{let ob=new MutationObserver(()=>{if(g.firstChild.querySelector('img')){ob.disconnect();palette(g.firstChild)}});ob.observe(g.firstChild,{childList:true,subtree:true});setTimeout(()=>ob.disconnect(),30000);}return}if(page==='film'){heading(c,'Film notes.','影视档案',owner?btn('＋ 记录',()=>filmEdit()):null);if(owner){t.append(btn('待看清单',watchlist),btn('观影报告',report),btn('生成观影总结图',wrapped))}chips(c,[['','全部'],['watched','已看'],['watching','在看'],['planned','待看'],['dropped','弃剧']],filmFilter,k=>{filmFilter=k;render()});let search=el('input');search.placeholder='搜索剧名';c.append(search);let list=el('div');c.append(list);function draw(){clear(list);let a=films().filter(i=>(!filmFilter||i.details?.status===filmFilter)&&i.title.toLowerCase().includes(search.value.toLowerCase()));for(let i of a)row(list,i);if(!a.length)empty(list,'暂无记录')}search.oninput=draw;draw();return}if(page==='gallery'){heading(c,'Gallery.','图片收藏',owner?btn('＋ 上传',()=>galleryEdit()):null);let a=photos();chips(c,[['','全部'],...[...new Set(a.map(i=>i.details.group||'其他'))].map(x=>[x,x])],photoFilter,k=>{photoFilter=k;render()});let g=el('div',null,'masonry');for(let i of a.filter(i=>!photoFilter||i.details.group===photoFilter)){let x=el('article');picture(x,i.image_path);x.onclick=()=>detail(i);g.append(x)}c.append(g);if(!g.children.length)empty(c,'这里还没有照片');return}if(page==='journal'){heading(c,'Dear diary.','文字收藏',owner?btn('＋ 写一篇',()=>oldEdit({category:'words'})):null);chips(c,[['','全部'],['words','私人随笔'],['fav','心动记录'],['stage','戏剧记录'],['life','生活记录']],journalFilter,k=>{journalFilter=k;render()});let a=visible().filter(i=>i.category!=='film'&&!i.details?.module&&(!journalFilter||i.category===journalFilter));for(let i of a)row(c,i,true);if(!a.length)empty(c,'留给未来的文字。');return}if(page==='mine'){heading(c,'My space.','个人空间');if(!owner)return empty(c,'登录后管理你的私人收藏。',btn('登录',login));for(let [title,sub,fn] of [['心动账本','记录为喜欢付出的每一笔',ledger],['导入资料','JSON 馆藏资料',importDialog],['导出备份','保存现有数据',backup],['批量补图','为影视补充海报',posterImport],['回收站','恢复已删除的馆藏',()=>{page='trash';render()}],['历史展览','保留旧版展览',()=>{page='exhibitions';render()}]]){let r=el('div',null,'settingrow'),d=el('div',null,'grow');d.append(el('h3',title),el('small',sub));r.append(d,el('span','›'));r.onclick=fn;c.append(r)}return}heading(c,page==='trash'?'Recently deleted.':'Exhibitions.','历史收藏',btn('返回',()=>{page='mine';render()}));if(page==='trash'&&owner)for(let i of items.filter(i=>i.deleted))row(c,i,true);if(page==='exhibitions')for(let s of shows){let b=btn(s.title,()=>showDetail(s));c.append(b)}};
// Merge personal import without replacing existing nonempty values.
importDialog=function(){if(!owner)return;let m=dialog('增量导入私人资料'),f=field(m,'选择 JSON','','file');f.accept='.json';m.append(btn('预览并导入',async()=>{if(!f.files.length)throw Error('请选择文件');let data=JSON.parse(await f.files[0].text()),rows=data.items;if(!Array.isArray(rows))throw Error('格式错误');let inserts=[],updates=[],skipped=0;const aliases={'解开跆拳道的诅咒':'解除跆拳道的诅咒','大都市的爱情法':'大都市爱情法','以你的指尖触碰我的温度':'指尖的温度','致我的星星（1.2）':'致我的星星','弱小英雄1.2':'弱小英雄'};const norm=t=>String(aliases[t]||t).replace(/[\s（）()、.，,]/g,'');const missing=v=>v==null||v==='';for(let r of rows){if(typeof r.title!=='string'||!r.title.trim()||!cats[r.category])throw Error('无效记录');let matches=items.filter(i=>norm(i.title)===norm(r.title)&&(i.category===r.category&&i.details?.module===r.details?.module||r.details?.module==='watchlist'&&i.category==='film'));if(matches.length>1||matches.some(i=>i.deleted||i.visibility!=='private')){skipped++;continue}let i=matches[0];if(!i){inserts.push({...r,visibility:'private'});continue}let patch={},d={...i.details};if(r.details?.module==='watchlist'&&i.category==='film'){skipped++;continue}for(let [k,v] of Object.entries(r.details||{}))if(missing(d[k])&&!missing(v))d[k]=v;if(JSON.stringify(d)!==JSON.stringify(i.details))patch.details=d;if(missing(i.note)&&r.note)patch.note=r.note;else if(r.note&&i.note!==r.note&&!i.note.includes(r.note)){patch.note=i.note+'\n\n【历史观影原文】\n'+r.note}if(!i.event_date&&r.event_date)patch.event_date=r.event_date;if(Object.keys(patch).length)updates.push({id:i.id,patch});else skipped++}if(!confirm(`新增 ${inserts.length} 条，补充 ${updates.length} 条，跳过 ${skipped} 条。继续？`))return;if(inserts.length)check(await db.from('items').insert(inserts));for(let u of updates)check(await db.from('items').update(u.patch).eq('id',u.id).eq('visibility','private'));m.close();await load();alert('导入完成') }))};

document.head.append(Object.assign(document.createElement('style'),{textContent:'body,#nav,header,dialog{transition:background-color .45s ease,color .45s ease,border-color .45s ease}'}));

// MY MUSEUM 2.2 performance patch: no schema changes.
let museumHomeEagerUsed=false;
const museumSignedUrlCache=new Map();
let museumImageObserver=null;
photo=async function(path){
 if(!path)return null;
 if(/^https:\/\//i.test(path))return path;
 const now=Date.now();
 const cached=museumSignedUrlCache.get(path);
 if(cached&&cached.expires>now){museumSignedUrlCache.delete(path);museumSignedUrlCache.set(path,cached);return cached.promise;}
 if(cached)museumSignedUrlCache.delete(path);
 const promise=db.storage.from('museum').createSignedUrl(path,3600)
  .then(r=>{if(r.error){museumSignedUrlCache.delete(path);return null;}return r.data.signedUrl;})
  .catch(()=>{museumSignedUrlCache.delete(path);return null;});
 museumSignedUrlCache.set(path,{expires:now+55*60*1000,promise});
 while(museumSignedUrlCache.size>250)museumSignedUrlCache.delete(museumSignedUrlCache.keys().next().value);
 return promise;
};
picture=function(parent,path,cls){
 if(!path)return;
 const im=el('img');im.alt='馆藏图片';im.decoding='async';im.loading='lazy';
 if(cls)im.className=cls;
 const eager=cls==='detailimg'||(page==='home'&&!museumHomeEagerUsed);
 if(eager){museumHomeEagerUsed=true;im.loading='eager';im.fetchPriority='high';}
 parent.append(im);
 const loadImage=()=>photo(path).then(url=>{
  if(!url||!im.isConnected)return;
  im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';
  im.onerror=()=>{im.onerror=null;im.removeAttribute('crossorigin');im.src=url;};
  im.src=url;
 }).catch(()=>{});
 if(eager||!('IntersectionObserver' in window))loadImage();
 else{
  if(!museumImageObserver) museumImageObserver=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){museumImageObserver.unobserve(entry.target);entry.target._museumLoad?.();}
  },{rootMargin:'140px 0px',threshold:0.01});
  im._museumLoad=loadImage;museumImageObserver.observe(im);
 }
};
const museumRenderBeforePerf=render;
render=function(){museumImageObserver?.disconnect();museumHomeEagerUsed=false;museumRenderBeforePerf();};
// Read the independent Supabase resources in parallel instead of serial network round-trips.
load=async function(){
 const session=check(await db.auth.getSession(),'登录状态').session;
 const [ownerResult,itemResult,showResult,linkResult]=await Promise.all([
  session?db.rpc('is_museum_owner'):Promise.resolve({data:false,error:null}),
  db.from('items').select('*').order('created_at',{ascending:false}),
  db.from('exhibitions').select('*').order('created_at',{ascending:false}),
  db.from('exhibition_items').select('*').order('position')
 ]);
 owner=!!session&&!!check(ownerResult,'馆长权限');
 items=check(itemResult,'馆藏接口 items')||[];
 shows=check(showResult,'展览接口 exhibitions')||[];
 links=check(linkResult,'展览关联接口')||[];
 render();
};
// Save one changed row locally; avoid re-fetching the entire museum after each edit.
saveRow=async function(data,id){
 if(!owner)throw Error('请先登录');
 const query=id?db.from('items').update(data).eq('id',id):db.from('items').insert(data);
 const result=check(await query.select('*').single(),'保存馆藏');
 if(id)items=items.map(item=>item.id===id?result:item);
 else items=[result,...items];
 render();
 return result;
};

init().catch(err);

// MY MUSEUM 2.2.1 hotfix: borderless home collage, persistent photo pinning,
// and complete Heart Ledger edit/delete actions. No database schema changes.
const museumDetailBeforePin = detail;
const museumRenderBeforePin = render;

function museumPhotoRowsForHome(){
  const rows = photos().filter(i => i.image_path);
  const stamp = i => String(i.created_at || i.event_date || '');
  return rows.sort((a,b) => {
    const ah = !!a.details?.homeHero, bh = !!b.details?.homeHero;
    if (ah !== bh) return ah ? -1 : 1;
    const ap = !!a.details?.pinned, bp = !!b.details?.pinned;
    if (ap !== bp) return ap ? -1 : 1;
    return stamp(b).localeCompare(stamp(a));
  }).slice(0,7);
}

async function museumSetPhotoFlags(photoItem, patch, makeHero=false){
  if (!owner) throw Error('请先登录后管理照片');
  if (!photoItem || photoItem.details?.module !== 'gallery') throw Error('找不到这张照片');
  if (makeHero) {
    const currentHero = photos().find(p => p.details?.homeHero && p.id !== photoItem.id);
    if (currentHero) {
      const cleared = {...currentHero.details, homeHero:false};
      check(await db.from('items').update({details:cleared}).eq('id',currentHero.id),'取消旧首页主图');
      items = items.map(x => x.id===currentHero.id ? {...x,details:cleared} : x);
    }
  }
  const nextDetails = {...photoItem.details, ...patch};
  check(await db.from('items').update({details:nextDetails}).eq('id',photoItem.id),'保存照片置顶设置');
  items = items.map(x => x.id===photoItem.id ? {...x,details:nextDetails} : x);
  render();
  const updated = items.find(x => x.id===photoItem.id);
  if (updated) detail(updated);
}

detail = function(i){
  museumDetailBeforePin(i);
  if (!owner || i?.details?.module !== 'gallery' || i.deleted) return;
  const m = $('modal');
  m.append(
    btn(i.details?.pinned ? '取消置顶' : '照片置顶', async () => {
      await museumSetPhotoFlags(i, {pinned:!i.details?.pinned, homeHero:i.details?.homeHero ? false : !!i.details?.homeHero});
    }),
    btn(i.details?.homeHero ? '当前为首页主图' : '设为首页主图', async () => {
      if (i.details?.homeHero) return;
      await museumSetPhotoFlags(i, {pinned:true, homeHero:true}, true);
    })
  );
  if (i.details?.pinned || i.details?.homeHero) {
    m.append(btn('取消首页主图/置顶', async () => {
      await museumSetPhotoFlags(i, {pinned:false, homeHero:false});
    }));
  }
};

// Rebuild only the homepage collage after the existing renderer has run.
// The existing photo layout and adaptive-light theme are retained; photo frames are removed.
render = function(){
  museumRenderBeforePin();
  if (page !== 'home') return;
  const c = $('content');
  const oldGrid = c.querySelector('.collage');
  if (!oldGrid) return;
  const rows = museumPhotoRowsForHome();
  const g = el('div', null, 'collage borderless-collage');
  for (const item of rows) {
    const card = el('article');
    if (item.details?.homeHero) card.classList.add('home-hero-photo');
    if (item.details?.pinned) card.classList.add('pinned-photo');
    picture(card, item.image_path);
    card.onclick = () => detail(item);
    g.append(card);
  }
  oldGrid.replaceWith(g);
  if (g.firstElementChild) palette(g);
};

// Replace the earlier display-only ledger with editable and removable entries.
ledger = function(){
  if (!owner) return;
  const m = dialog('心动账本');
  const rows = moduleRows('ledger').sort((a,b) => String(b.event_date||b.created_at||'').localeCompare(String(a.event_date||a.created_at||'')));
  const total = rows.reduce((sum,i) => sum + (Number(i.details?.amount)||0), 0);
  m.append(el('h2', '累计 ¥' + total.toFixed(2)));
  const list = el('div', null, 'ledger-list');
  if (!rows.length) list.append(el('p','还没有消费记录。','muted'));
  for (const item of rows) {
    const entry = el('section', null, 'ledger-entry');
    const info = el('div', null, 'grow');
    info.append(el('h3',item.title),el('small',[item.event_date||'日期未知',item.details?.group||'其他'].join(' · ')));
    if (item.note) info.append(el('p',item.note,'muted'));
    const amount = el('strong','¥'+(Number(item.details?.amount)||0).toFixed(2),'ledger-amount');
    const actions = el('div',null,'ledger-actions');
    actions.append(
      btn('编辑',()=>museumEditLedger(item)),
      btn('删除',async()=>{
        if (!confirm(`确定删除「${item.title}」这笔消费吗？删除后可在回收站恢复。`)) return;
        check(await db.from('items').update({deleted:true}).eq('id',item.id),'删除消费记录');
        items = items.map(x=>x.id===item.id?{...x,deleted:true}:x);
        ledger();
      })
    );
    entry.append(info,amount,actions);
    list.append(entry);
  }
  m.append(list,btn('＋ 添加消费',()=>museumEditLedger(null)));
};

function museumEditLedger(item){
  const m = dialog(item ? '编辑消费记录' : '新增消费记录');
  const title = field(m,'消费名称',item?.title||'');
  const amount = field(m,'金额（元）',item?.details?.amount??'','number');
  amount.min = '0'; amount.step = '0.01';
  const date = field(m,'实际购买日期',item?.event_date||'','date');
  const group = field(m,'消费分类',item?.details?.group||'周边');
  const related = field(m,'关联作品 / 演员（选填）',item?.details?.related||'');
  const note = field(m,'备注',item?.note||'','textarea');
  m.append(btn('保存',async()=>{
    const value = Number(amount.value);
    if (!title.value.trim()) throw Error('请填写消费名称');
    if (amount.value==='' || !Number.isFinite(value) || value<0) throw Error('请输入有效金额');
    const details = {...(item?.details||{}),module:'ledger',amount:value,group:group.value.trim()||'其他',related:related.value.trim()};
    const data = {
      title:title.value.trim(), category:'words', visibility:item?.visibility||'private',
      event_date:date.value||null, note:note.value, tags:item?.tags||[], details
    };
    const saved = check(await (item
      ? db.from('items').update(data).eq('id',item.id).select('*').single()
      : db.from('items').insert(data).select('*').single()),'保存消费记录');
    if (item) items = items.map(x=>x.id===item.id?saved:x);
    else items = [saved,...items];
    ledger();
  }));
}

// MY MUSEUM 2.2.3: reliable homepage image mounting.
// The previous renderer created image elements inside detached cards. A signed
// URL could resolve before the card entered the document; picture() then
// discarded it because img.isConnected was false. Render cards first, attach
// the collage, and only then start image loading.
const museumRenderBeforeImageFix = render;
const museumPictureBeforeImageFix = picture;
render = function(){
  if (page !== 'home') {
    museumRenderBeforeImageFix();
    return;
  }

  // Reuse the existing renderer for navigation/account state, but suppress its
  // temporary homepage image nodes. The real collage is mounted below.
  const savedPicture = picture;
  picture = function(){};
  try { museumRenderBeforeImageFix(); }
  finally { picture = savedPicture; }

  const c = $('content');
  clear(c);
  heading(c, 'Collected moments.', '生活的收藏片段', owner ? btn('＋ 照片', () => galleryEdit()) : null);

  const rows = museumPhotoRowsForHome();
  if (!rows.length) {
    empty(c, '还没有照片。把喜欢的瞬间放进这里。', owner ? btn('收藏第一张照片', () => galleryEdit()) : null);
    return;
  }

  const g = el('div', null, 'collage borderless-collage');
  const cards = rows.map(item => {
    const card = el('article');
    if (item.details?.homeHero) card.classList.add('home-hero-photo');
    if (item.details?.pinned) card.classList.add('pinned-photo');
    card.onclick = () => detail(item);
    g.append(card);
    return { card, item };
  });

  // Critical: mount all cards before picture() starts resolving signed URLs.
  c.append(g, btn('查看全部照片', () => { page = 'gallery'; render(); }));
  museumHomeEagerUsed = false;
  for (const {card, item} of cards) museumPictureBeforeImageFix(card, item.image_path);
  palette(g);
};
