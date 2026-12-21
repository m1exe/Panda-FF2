import { classes, parseRules, cardsFor, ruleCards } from './parser/ff2.mjs';
import { describe } from './parser/stats.mjs';

const problems=[];
async function getData(file,fallback){
  try{
    const response=await fetch('./data/'+file,{cache:'no-store'});
    if(!response.ok)throw Error(String(response.status));
    return file.endsWith('.cfg')?await response.text():await response.json();
  } catch(e) {problems.push(file);return fallback}
}
const [defaultConfig,catalog,bossRoster,commands,changelog,maps,mapImages]=await Promise.all([
 getData('weapon_rewrite.cfg',''),getData('weapons.json',[]),getData('bosses.json',{}),
 getData('commands.json',[]),getData('changelog.json',[]),getData('maps.json',[]),getData('map-images.json',{})
]);
const D={classes,cmd:commands,items:[],
 bosses:['solo','duos'].flatMap(k=>(bossRoster[k]||[]).filter(n=>typeof n==='string').map(n=>({name:n.replace(' (DUO)',''),type:k==='solo'?'Solo':'Duo'}))),
 maps:maps.map((name,i)=>({name,i:i+1,image:mapImages[name]})),
};
let source=null,allRules=[],configError='';
// Keep calculation inputs separate from the values shown to players.
function playerStat(row){
 const stat=describe(row);
 if(stat.note.startsWith('Raw ') || stat.note==='Server plugin value'){
   const label=row.key==='mod sentry killed revenge'?'Revenge crits on sentry destruction':
     row.key==='backstab damage'?'Backstab damage':
     row.key.replaceAll('_',' ').replace(/^./,ch=>ch.toUpperCase());
   return {label,value:'',kind:'',note:''};
 }
 if(stat.value.startsWith('×')){
   const delta=Number(((Number(row.value)-1)*100).toFixed(3));
   if(Number.isFinite(delta)){
     stat.value=(delta>0?'+':'')+delta+'%';
     stat.note='';
   }
 }
 if(stat.note.includes('×'))stat.note='';
 return stat;
}
function applyConfig(text){
 const rules=parseRules(text);
 const next=cardsFor(rules,catalog).flatMap(w=>w.variants.map(v=>({
    id:v.ids[0],name:w.name,ids:v.ids,cls:v.label,slot:v.slot,pic:w.image,classname:v.classname,
    stats:(v.rows||[]).map(r=>({...playerStat(r),key:r.key,raw:r.value}))
 })));
 allRules=ruleCards(rules,catalog);source=rules;D.items=next;configError='';
}
try{applyConfig(defaultConfig)}catch(e){configError=e.message}

const $=q=>document.querySelector(q), page=$('#page'), modal=$('#modal');
const paths={
 steam:'M2 14l6 3a4 4 0 1 0 4-5l2-3a5 5 0 1 0-1-4L7 13l-5-2M16 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17l3 1',
 news:'M5 4h16v15a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V8h3v10M9 8h8M9 12h8M9 16h4',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 link:'M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
 swap:'M3 7h17l-5-5M21 17H4l5 5',close:'M5 5l14 14M19 5L5 19',down:'M5 9l7 7 7-7',
 class:'M2 14h20l-1-3a9 9 0 0 0-18 0zM5 14v4l3 3h7l3-3v-4M7 10l1-2',
 ammo:'M3 19V8l2-5 2 5v11zm7 0V8l2-5 2 5v11zm7 0V8l2-5 2 5v11zM3 22h18',
 plus:'M12 5v14M5 12h14',health:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
 time:'M21 12a9 9 0 1 1-3-7M21 3v5h-5M12 7v5l3 2',
 star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 1v6M12 17v6M1 12h6M17 12h6',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
 boss:'M5 15C-1 11 3 2 12 2s13 9 7 13v4h-3v3H8v-3H5ZM7 11l3 1M17 11l-3 1M11 17h2',
 cmd:'M4 5l7 7-7 7M12 19h8',copy:'M9 9h12v13H9ZM5 15H3V2h12v3',
 bag:'M3 8h18v13H3ZM8 8V4h8v4M3 13h18M10 13v2h4v-2',gun:'M2 6h19v5h-9l-2 4H7l-1 4H2l3-9H2ZM7 15l1-4h5',
 list:'M4 6h16M4 12h16M4 18h16',check:'M4 13l5 5L20 6'
};
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const norm=s=>String(s).normalize('NFKD').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9!+%]+/g,' ').trim();
const slug=s=>norm(s).replaceAll(' ','-').replaceAll('!','');
const btn=(a,ic,t,style='')=>`<button class="btn ${style}" data-action="${a}" aria-label="${esc(t)}">${icon(ic)}<span>${esc(t)}</span></button>`;
const share=()=>btn('share','link','Copy link');
const head=(title,extra='')=>`<div class="section-head"><h2>${esc(title)}</h2><div class="row">${extra}${share()}</div></div>`;
const opt=(name,values,value,ic)=>`<label class="select">${icon(ic)}<select aria-label="${name}" data-select="${name}">${values.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select>${icon('down')}</label>`;
const clsOpt=c=>opt('Class',D.classes,c,'class');
const clsItems=c=>D.items.filter(w=>w.cls===c);
const slots=c=>['Primary','Secondary','Melee','Watch'].filter(s=>clsItems(c).some(w=>w.slot===s));
const pool=(c,s)=>clsItems(c).filter(w=>w.slot===s||s==='All slots');
const item=(c,id)=>clsItems(c).find(w=>String(w.id)===String(id));
const validClass=c=>D.classes.includes(c)?c:'Soldier';
const art=(w,cl='pic')=>w.pic?`<img class="${cl}" src="${esc(w.pic)}" alt="" ${cl==='thumb'?'loading="lazy"':''}>`:`<span class="${cl} fallback">${icon(w.slot==='Melee'?'bolt':'ammo')}</span>`;
const routeW=w=>'#weapon/'+w.cls+'/'+w.id;
const empty=msg=>'<div class="blank">'+esc(msg)+'</div>';
const val=s=>s?`<div class="${s.kind}">${esc(s.value||'Not shown')}</div>`:'<div class="empty" aria-label="No override">—</div>';
const metric=k=>/ammo|clip|pellet/i.test(k)?'ammo':/health|heal/i.test(k)?'health':/time|interval|duration|recharge/i.test(k)?'time':/crit|glow/i.test(k)?'star':/knock|speed|movement/i.test(k)?'bolt':'target';
const compareURL=(c,a,b,diff=false,all=false)=>'#compare/'+c+'/'+a.id+'/'+b.id+(diff?'/diff':'/full')+(all?'/all':'');
const remembered={};let state={},flash;
function toast(msg){clearTimeout(flash);$('#toast').textContent=msg;flash=setTimeout(()=>$('#toast').textContent='',2500)}
async function copy(text,msg){
 try{await navigator.clipboard.writeText(text);toast(msg)}
 catch{modal.innerHTML='<div class="spread"><h2 id="modalTitle">Copy manually</h2>'+btn('close','close','Close')+'</div><input class="textinput" id="manual" readonly>';if(!modal.open)modal.showModal();$('#manual').value=text;$('#manual').select()}
}
function go(hash){if(modal.open)modal.close();if(location.hash===hash)render();else location.hash=hash}
function hero(w,i){
 return `<button class="weapon-choice ${i?'blu':''}" data-action="pick-${i}" aria-label="Change ${i?'second':'first'} weapon, ${esc(w.name)}"><span class="corner">${i?'B':'A'}</span>${art(w)}<span class="name"><span class="display">${esc(w.name)}</span>${icon('down')}</span></button>`
}
function compare([cl,aid,bid,diff,all]){
 const c=validClass(cl), start=c==='Soldier'?item(c,127):pool(c,slots(c)[0])[0];
 const a=item(c,aid)||start, slot=all==='all'||pool(c,a.slot).length<2?'All slots':a.slot;
 const picks=pool(c,slot).filter(w=>w!==a);
 const b=picks.find(w=>String(w.id)===bid)||(a.id===127?picks.find(w=>w.id===228):null)||picks[0];
 state={c,a,b,slot,diff:diff==='diff'};
 const repeated=new Set([a,b].flatMap(w=>w.stats.filter((s,i)=>w.stats.findIndex(t=>t.label===s.label)!==i).map(s=>s.label)));
 const label=s=>repeated.has(s.label)?s.key.replaceAll('_',' ').replace(/^./,ch=>ch.toUpperCase()):s.label;
 const tags=[...new Set([...a.stats,...b.stats].map(label))];
 const lines=tags.map(k=>{
   const l=a.stats.find(s=>label(s)===k),r=b.stats.find(s=>label(s)===k);
   if(state.diff&&l?.value===r?.value&&l?.raw===r?.raw)return '';
   return `<div class="stat">${val(l)}<div class="metric">${icon(metric(k))}${esc(k)}</div>${val(r)}</div>`
 }).join('');
 const href=compareURL(c,a,b,state.diff,slot==='All slots');remembered.compare=href;
 history.replaceState(null,'',href);
 page.innerHTML=head('Compare weapons')+
 `<div class="tools">${clsOpt(c)}${opt('Slot',['All slots',...slots(c).filter(s=>pool(c,s).length>=2)],slot,'ammo')}<div class="right">${btn('swap','swap','Swap weapons','subtle swap')}</div></div>
 <div class="arena">${hero(a,0)}${hero(b,1)}<span class="vs">VS</span></div>
 <div class="subhead"><h2>FF2 modifiers</h2><label class="switch"><input type="checkbox" id="diff" ${state.diff?'checked':''}>Differences only</label></div>
 <div class="stats"><div class="stat hd"><div><a href="${routeW(a)}">${esc(a.name)}</a></div><div class="metric">Attribute</div><div><a href="${routeW(b)}">${esc(b.name)}</a></div></div>
 ${lines||empty(state.diff?'No differing FF2 modifiers.':'Neither weapon has an FF2 override for this class.')}</div>
 <p class="note">${icon('info')} A dash means no FF2 override. Stock stats and loadout effects are excluded.</p>
 <div class="subhead"><h2>Try a loadout</h2></div><div class="row">${[a,b].map(w=>btn('equip-'+w.id,'bag','Use '+w.name)).join('')}</div>`;
}
const basic={Soldier:[228,129,6],Scout:[45,23,0],Pyro:[40,351,38],Demoman:[308,131,327],Heavy:[424,159,331],Engineer:[141,528,142],Medic:[305,998,8],Sniper:[526,58,3],Spy:[61,356,60]};
const kitURL=(c,ws)=>'#loadout/'+c+'/'+ws.map(w=>w.id).join('/');
function kit(c,ids=[]){return slots(c).map((s,i)=>pool(c,s).find(w=>String(w.id)===String(ids[i]))||item(c,basic[c][i])||pool(c,s)[0])}
function equip(w){
 const prev=(remembered.loadout||'').split('/');
 let ws=kit(w.cls,prev[1]===w.cls?prev.slice(2):[]);
 ws[slots(w.cls).indexOf(w.slot)]=w;go(kitURL(w.cls,ws))
}
function aggregate(ws){
 const disables=new Set(),alerts=[];
 for(const w of ws)for(const s of w.stats){
   if(['primary weapon disabled','secondary weapon disabled'].includes(s.key)&&s.raw!=='0'){
     const slot=s.key.startsWith('primary')?'Primary':'Secondary';
     disables.add(slot);alerts.push(w.name+' disables the '+slot.toLowerCase()+' weapon.');
   }
 }
 const sums=new Map();
 for(const w of ws){
   if(disables.has(w.slot)||w.stats.some(s=>s.key==='provide on active'&&s.raw!=='0'))continue;
   for(const s of w.stats){
     const key=s.label;
     const add=['Max health','Health regeneration'].includes(key);
     if(!add&&!['Primary reserve ammo','Secondary reserve ammo','Movement speed','Jump height','Healing from packs','Healing from Medics','Patient overheal','Healing received'].includes(key)) continue;
     if([...disables].some(t=>key===t+' reserve ammo'))continue;
     const n=Number(s.raw);if(!Number.isFinite(n))continue;
     const x=sums.get(key)||{label:key,from:[],total:add?0:1,add};
     x.total=add?x.total+n:x.total*n;x.from.push(w.name);sums.set(key,x);
   }
 }
 const totals=Array.from(sums.values(),x=>{
   const delta=Number((x.add?x.total:(x.total-1)*100).toFixed(3));
   return {label:x.label,value:(delta>0?'+':'')+delta+(x.add?(x.label==='Max health'?' HP':' HP/s'):'%'),kind:delta>0?'positive':delta<0?'negative':'',note:x.from.join(' · ')};
 });
 return {totals,disables,alerts}
}
function statList(stats){
 return stats.map(s=>`<div class="line"><div>${esc(s.label)}${s.note?'<small>'+esc(s.note)+'</small>':''}</div><b class="${s.kind}">${esc(s.value)}</b></div>`).join('')
}
function loadout([cl,...ids]){
 const c=validClass(cl),ws=kit(c,ids);state={c,ws};
 remembered.loadout=kitURL(c,ws);history.replaceState(null,'',remembered.loadout);
 const {totals,disables,alerts}=aggregate(ws);
 page.innerHTML=head('Loadout builder')+`<div class="tools">${clsOpt(c)}<div class="right">${btn('reset','time','Reset','subtle')}</div></div>
 <div class="columns"><div>${ws.map((w,i)=>`<button class="choose" data-action="kit-${i}"><span class="art ${i===1?'blu':''}">${art(w)}</span><span><small>${w.slot}${disables.has(w.slot)?' · Disabled':''}</small><strong>${esc(w.name)}</strong></span>${icon('down')}</button>`).join('')}</div>
 <div><div class="subhead"><h2>Combined modifiers</h2></div>${alerts.map(x=>'<p class="alert">'+esc(x)+'</p>').join('')}
 <div class="panel">${statList(totals)||empty('No compatible passive modifiers to combine.')}</div>
 <p class="note">Estimates from compatible FF2 modifiers. Health bonuses add and multipliers stack. Disabled slots, active-only effects and stock stats are excluded.</p></div></div>
 <div class="subhead"><h2>Weapon effects</h2></div><div class="grid effects">${ws.map(w=>`<section class="panel"><div class="line"><a href="${routeW(w)}"><h3>${esc(w.name)}</h3></a></div>${disables.has(w.slot)?empty('Disabled by this loadout'):statList(w.stats)||empty('No class override')}</section>`).join('')}</div>`
}
const navigation={home:'Home',weapons:'Weapons',compare:'Compare',loadout:'Loadouts',bosses:'Bosses',maps:'Maps',commands:'Commands',rules:'Rules',changelog:'Changelog'};
const tidy=s=>s.replace(/^(arena|vsh)_/,'').replaceAll('_',' ').replace(/\b[a-z]/g,c=>c.toUpperCase());
// Boss names are searchable, but only the roster is a destination.
const bossMatches=D.bosses.map(({name,type})=>({
 type:'Boss',title:name,desc:type+' list',icon:'boss',
 href:'#bosses/'+new URLSearchParams({q:name}),key:norm(name+' '+type+' boss')
}));
let records=[];function refreshRecords(){records=[
 ...D.items.map(w=>({type:'Weapon',title:w.name,desc:w.cls+' · '+w.slot,href:routeW(w),icon:'gun',w,more:w.classname+' '+w.ids.join(' ')+' '+w.stats.map(s=>s.label+' '+s.key).join(' ')})),
 ...D.maps.map(m=>({type:'Map',title:tidy(m.name),desc:m.name,href:'#map/'+m.name,icon:'map',m})),
 ...D.cmd.map(cmd=>({type:'Command',title:cmd.command,desc:cmd.title,href:'#command/'+slug(cmd.command),icon:'cmd',cmd,more:cmd.description}))
];
for(const r of records)r.key=norm([r.title,r.desc,r.more].join(' '));
}
refreshRecords();
const sections={weapons:'Weapon',maps:'Map',commands:'Command'};
function matches(r,q){return norm(q).split(' ').every(k=>r.key.includes(k))}
function detail(r){
 const w=r.w;
 let info='';
 if(w){
   const others=pool(w.cls,w.slot).filter(x=>x!==w),target=others[0]||clsItems(w.cls).find(x=>x!==w);
   info=`<div class="columns"><div><div class="art big">${art(w)}</div>
   <div class="row"><a class="btn" href="${compareURL(w.cls,w,target,false,!others.length)}">${icon('swap')} Compare</a>${btn('equip-'+w.id,'bag','Use in loadout')}</div></div>
   <div><div class="subhead"><h2>FF2 modifiers</h2><small>${w.ids.map(n=>'#'+n).join(' · ')}</small></div><div class="panel">${statList(w.stats)||empty('No FF2 changes for this class.')}</div></div></div>`
 }else if(r.cmd){
   info=`<section class="panel pad"><h2>${esc(r.desc)}</h2><p>${esc(r.cmd.description)}</p>${btn('command','copy','Copy command')}</section>`
 }else{
   info=''
 }
 state={r,c:w?.cls};page.innerHTML='<div class="eyebrow">'+esc(w?r.desc:r.type)+'</div>'+head(r.title)+info
}
let searchResults=[],highlight=0;
function showPicker(kind,index){
 let options=[],title='Search wiki',placeholder='Search weapons, bosses, maps or commands…';
 if(kind==='search')options=[...records,...bossMatches];
 else{
  const cmp=kind==='pick',current=cmp?[state.a,state.b][index]:state.ws[index];
  title=cmp?'Choose weapon '+(index?'B':'A'):'Choose '+current.slot.toLowerCase();
  placeholder='Search '+state.c+' weapons…';
  options=records.filter(r=>r.w&&r.w.cls===state.c&&(cmp?(state.slot==='All slots'||r.w.slot===state.slot)&&r.w!==[state.b,state.a][index]:r.w.slot===current.slot)).map(r=>({...r,selected:current===r.w}));
 }
 modal.innerHTML=`<div class="spread"><h2 id="modalTitle">${title}</h2>${btn('close','close','Close','subtle')}</div><input id="query" type="search" aria-label="${title}" autocomplete="off" class="textinput" placeholder="${placeholder}"><div id="results"></div>`;
 const input=$('#query'), out=$('#results');
 function update(){
   let q=norm(input.value);
   const score=r=>norm(r.title)===q?0:norm(r.title).startsWith(q)?1:norm(r.title).includes(q)?2:3;
   searchResults=options.filter(r=>matches(r,q)).sort((a,b)=>score(a)-score(b));
   if(kind==='search'&&!q)searchResults=['#weapon/Soldier/228','#map/vsh_citypeak_v1_panda','#command/ff2boss'].map(h=>options.find(r=>r.href===h)).filter(Boolean);
   highlight=0;
   out.innerHTML=(!q&&kind==='search'?'<small>Suggested pages</small>':'')+(searchResults.map((r,i)=>`<button class="result ${!i?'focus':''}" data-index="${i}">${r.w?art(r.w,'thumb'):icon(r.icon)}<span><strong>${esc(r.title)}</strong><small>${esc(r.desc)}</small></span><span class="type">${r.selected?icon('check'):kind==='search'?r.type:'#'+r.w.id}</span></button>`).join('')||empty('No matches found.'));
   out.scrollTop=0
 }
 function choose(i){
   const r=searchResults[i];if(!r)return;
   if(kind==='search')go(r.href);
   else if(kind==='kit')equip(r.w);
   else go(compareURL(state.c,index?state.a:r.w,index?r.w:state.b,state.diff,state.slot==='All slots'))
 }
 out.onclick=e=>{const el=e.target.closest('[data-index]');if(el)choose(Number(el.dataset.index))};
 input.oninput=update;
 input.onkeydown=e=>{
  if(!searchResults.length)return;
  if(e.key==='Enter'){e.preventDefault();choose(highlight)}
  else if(['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault();const n=searchResults.length;
    highlight=(highlight+(e.key==='ArrowDown'?1:-1)+n)%n;
    out.querySelector('.focus')?.classList.remove('focus');let active=out.querySelector('[data-index="'+highlight+'"]');active.classList.add('focus');active.scrollIntoView({block:'nearest'});
  }
 };
 update();modal.showModal();input.focus()
}
let view='';
const weapons=catalog,bosses={solo:bossRoster.solo||[],duos:bossRoster.duos||[]};
const el=id=>document.querySelector('#'+id);
const search=el('weapon-search'), filter=el('weapon-class-filter'), mode=el('ff-mode'),slotFilter=el('weapon-slot');
const list=el('weapon-list');
function rowHtml(r){
  const d=playerStat(r);
  return `<div class="player-attribute-row attribute-${d.kind}">
    <span class="player-attribute-label">${escapeHtml(d.label)}</span>
    <strong class="player-attribute-value">${escapeHtml(d.value)}</strong>
    ${d.note?'<small class="player-attribute-note">'+escapeHtml(d.note)+'</small>':''}
    </div>`;
}
function variantHtml(v){
  const rows=v.rows||[], title=[v.label,v.slot].filter(Boolean).join(' · ');
  return `<section class="weapon-rule ${v.rule?.section==='Classnames'?'classname-rule':''}">
    <div class="weapon-rule-head"><div><strong>${escapeHtml(title)}</strong></div></div>
    ${rows.length?`<div class="player-attribute-list">${rows.map(rowHtml).join('')}</div>`:'<p class="weapon-no-change">No FF2 changes for this class.</p>'}
    ${v.ids?.length?'<a class="record-link variant-link" href="#weapon/'+esc(v.label)+'/'+v.ids[0]+'">Weapon details →</a>':''}
  </section>`;
}
function renderWeapons(){
  if(!source){list.textContent='Weapon rules unavailable.';return}
  const raw=mode.value==='rules';
  filter.disabled=slotFilter.disabled=raw;
  const query=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let cards=raw?ruleCards(source,weapons):cardsFor(source,weapons,filter.value);
  if(!raw&&slotFilter.value!=='All slots')cards=cards.map(w=>({...w,variants:w.variants.filter(v=>v.slot===slotFilter.value)})).filter(w=>w.variants.length);
  const items=cards.map(w=>{
    const ids=[...new Set(w.variants.flatMap(v=>v.ids||[]))];
    const title=w.variants.length===1 && !raw?[w.variants[0].label,w.variants[0].slot].join(' · '):w.classes.join(' / ');
    const terms=[w.name,title,...ids.map(x=>'#'+x),...w.variants.flatMap(v=>[v.label,v.slot,v.classname,
      ...(v.rows||[]).flatMap(r=>[r.key,...Object.values(playerStat(r))])])].join(' ').toLowerCase();
    if(!query.every(q=>terms.includes(q))) return '';
    const n=w.variants.reduce((total,v)=>total+(v.rows?.length||0),0);
    const summary=!raw && w.variants.length===1 && !search.value.trim()
      ? (w.variants[0].rows||[]).filter(r=>r.group!=='Setting' && playerStat(r).value).slice(0,2).map(rowHtml).join(''):'';
    const picture=w.image?`<img class="item-img" loading="lazy" src="${escapeHtml(w.image)}" alt="" onerror="this.hidden=true">`:'';
    return `<article class="item-card weapon-card">${picture}
    <div class="weapon-card-head"><h3>${raw?esc(w.name):'<a class="record-link" href="#weapon/'+esc(w.variants[0].label)+'/'+w.variants[0].ids[0]+'">'+esc(w.name)+'</a>'}</h3>
    <span class="weapon-count-badge">${n} ${n===1?'entry':'entries'}</span></div>
    <p>${escapeHtml(title)}</p>
    <div class="weapon-badges">${ids.map(id=>'<span class="tag">#'+escapeHtml(id)+'</span>').join('')}</div>
    <details class="weapon-details" ${query.length?'open':''}><summary>${raw?'Inspect rule':'Show FF2 changes'}</summary>
    <div class="weapon-details-body">${w.variants.map(variantHtml).join('')}</div>
    </details>${summary?'<div class="player-attribute-list ff-summary">'+summary+'</div>':''}</article>`;
  }).filter(Boolean);
  el('weapon-result-count').textContent=items.length;
  el('ff-unit').textContent=(raw?'rule':'weapon')+(items.length===1?'':'s')+' shown';
  list.innerHTML=items.join('')||'<div class="empty-state">No matches. Try another name, attribute or item index.</div>';
}
function renderBossNameList(names, targetSelector){
  const target = document.querySelector(targetSelector);
  if(!target) return;

  target.innerHTML = names.map(name => `
    <div class="boss-name-item">${escapeHtml(name)}</div>
  `).join("") || `<div class="empty-state">No bosses found.</div>`;
}

function renderBosses(query = ""){
  const q = query.toLowerCase().trim();

  const soloList = bosses.solo
    .filter(name => String(name).toLowerCase().includes(q))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

  const duoList = bosses.duos
    .filter(name => String(name).toLowerCase().includes(q))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

  renderBossNameList(soloList, "#solo-boss-list");
  renderBossNameList(duoList, "#duo-boss-list");

  const soloCount = document.querySelector("#solo-boss-count");
  const duoCount = document.querySelector("#duo-boss-count");

  if(soloCount) soloCount.textContent = soloList.length;
  if(duoCount) duoCount.textContent = duoList.length;
}

let mapSearchQuery = "";
let mapViewerIndex = -1;
let mapViewerAnimating = false;

function renderMaps(query = mapSearchQuery){
  mapSearchQuery = query;

  const q = query.toLowerCase().trim();

  const list = maps
    .map((map, cycleIndex) => ({ map, cycleIndex }))
    .filter(({ map }) => String(map).toLowerCase().includes(q));

  const count = document.querySelector("#map-result-count");
  if(count) count.textContent = list.length;

  const target = document.querySelector("#map-list");
  if(!target) return;

  target.innerHTML = list.map(({ map, cycleIndex }) => `
    <article class="map-entry">
      <button
        class="map-name-item map-toggle"
        type="button"
        data-map-open="${cycleIndex}"
        aria-haspopup="dialog"
        aria-label="Open preview for ${escapeAttr(map)}"
      >
        <span class="map-number">${cycleIndex + 1}</span>
        <code>${escapeHtml(map)}</code>
        <span class="map-view-label">View</span>
        <span class="map-toggle-indicator" aria-hidden="true">↗</span>
      </button>
    </article>
  `).join("") || `<div class="empty-state">No maps found.</div>`;
}

function ensureMapViewer(){
  let viewer = document.querySelector("#map-viewer");
  if(viewer) return viewer;

  viewer = document.createElement("div");
  viewer.id = "map-viewer";
  viewer.className = "map-viewer";
  viewer.hidden = true;
  viewer.setAttribute("aria-hidden", "true");

  viewer.innerHTML = `
    <div class="map-viewer-backdrop" data-map-viewer-close></div>

    <div
      class="map-viewer-shell"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-viewer-title"
    >
      <header class="map-viewer-header">
        <div class="map-viewer-heading">
          <span id="map-viewer-counter" class="map-viewer-counter"></span>
          <code id="map-viewer-title" class="map-viewer-title"></code>
        </div>

        <button
          class="map-viewer-close"
          type="button"
          data-map-viewer-close
          aria-label="Close map preview"
        >×</button>
      </header>

      <button
        class="map-viewer-nav map-viewer-prev"
        type="button"
        data-map-viewer-prev
        aria-label="Previous map"
      >
        <span class="map-viewer-arrow" aria-hidden="true">‹</span>
        <span class="map-viewer-nav-label">Previous</span>
      </button>

      <div class="map-viewer-stage">
        <div id="map-viewer-slide" class="map-viewer-slide">
          <img
            id="map-viewer-image"
            class="map-viewer-image"
            alt=""
            decoding="async"
          >
          <div id="map-viewer-fallback" class="map-viewer-fallback" hidden></div>
        </div>
      </div>

      <button
        class="map-viewer-nav map-viewer-next"
        type="button"
        data-map-viewer-next
        aria-label="Next map"
      >
        <span class="map-viewer-nav-label">Next</span>
        <span class="map-viewer-arrow" aria-hidden="true">›</span>
      </button>

      <div class="map-viewer-hint">
        <button type="button" class="inline-copy" data-action="share">Copy link</button>
        <button type="button" class="inline-copy" data-action="mapname">Copy map name</button>
        <span>Esc Close</span>
      </div>
    </div>
  `;

  document.body.appendChild(viewer);

  viewer.querySelectorAll("[data-map-viewer-close]").forEach(button => {
    button.addEventListener("click", closeMapViewer);
  });

  viewer.querySelector("[data-map-viewer-prev]").addEventListener("click", () => {
    changeMapViewer(-1);
  });

  viewer.querySelector("[data-map-viewer-next]").addEventListener("click", () => {
    changeMapViewer(1);
  });

  return viewer;
}

function openMapViewer(index){
  if(!maps.length) return;

  mapViewerIndex = Math.max(0, Math.min(Number(index) || 0, maps.length - 1));

  const viewer = ensureMapViewer();
  viewer.hidden = false;
  viewer.setAttribute("aria-hidden", "false");
  document.body.classList.add("map-viewer-open");

  setMapViewerContent(mapViewerIndex, 0);

  requestAnimationFrame(() => {
    if(view!=='map')return;
    viewer.classList.add("map-viewer-visible");
    viewer.querySelector(".map-viewer-close")?.focus({ preventScroll: true });
  });
}

function closeMapViewer(){
  if(view==='map'){
    const button=$('[data-map-open="'+mapViewerIndex+'"]');
    go(remembered.maps||'#maps');
    if(button)requestAnimationFrame(()=>{if(view==='maps')$('[data-map-open="'+mapViewerIndex+'"]')?.focus({preventScroll:true})});
    return;
  }
  dismissMap();
}
function dismissMap(){
  const viewer = document.querySelector("#map-viewer");
  if(!viewer || viewer.hidden) return;

  viewer.classList.remove("map-viewer-visible");
  document.body.classList.remove("map-viewer-open");
  mapViewerAnimating = false;
  clearTimeout(slideTimer);
  const slide=viewer.querySelector("#map-viewer-slide");
  slide.className="map-viewer-slide";

  window.setTimeout(() => {
    if(!viewer.classList.contains("map-viewer-visible")){
      viewer.hidden = true;
      viewer.setAttribute("aria-hidden", "true");
    }
  }, 180);
}

function changeMapViewer(direction){
  if(mapViewerAnimating || !maps.length) return;

  const nextIndex = (mapViewerIndex + direction + maps.length) % maps.length;
  setMapViewerContent(nextIndex, direction);
}

function setMapViewerContent(index, direction = 0){
  const viewer = ensureMapViewer();
  const slide = viewer.querySelector("#map-viewer-slide");

  if(direction === 0){
    mapViewerIndex = index;
    updateMapViewerMedia(index);
    return;
  }

  mapViewerAnimating = true;

  slide.classList.remove(
    "map-slide-out-left",
    "map-slide-out-right",
    "map-slide-in-left",
    "map-slide-in-right"
  );

  slide.classList.add(direction > 0 ? "map-slide-out-left" : "map-slide-out-right");

  slideTimer=window.setTimeout(() => {
    mapViewerIndex = index;
    updateMapViewerMedia(index);

    slide.classList.remove("map-slide-out-left", "map-slide-out-right");
    slide.classList.add(direction > 0 ? "map-slide-in-right" : "map-slide-in-left");

    // Force the incoming transform to apply before animating back to center.
    void slide.offsetWidth;

    requestAnimationFrame(() => {
      slide.classList.remove("map-slide-in-left", "map-slide-in-right");

      window.setTimeout(() => {
        mapViewerAnimating = false;
      }, 190);
    });
  }, 150);
}

function updateMapViewerMedia(index){
  const viewer = ensureMapViewer();
  const map = maps[index];
  const imageUrl = String(mapImages[map] || "").trim();

  const title = viewer.querySelector("#map-viewer-title");
  const counter = viewer.querySelector("#map-viewer-counter");
  const image = viewer.querySelector("#map-viewer-image");
  const fallback = viewer.querySelector("#map-viewer-fallback");

  if(view==='map'){
    state.r=records.find(r=>r.m?.name===map);
    history.replaceState(null,'','#map/'+map);
    document.title=map+' · Panda FF2';
  }
  title.textContent = map;
  counter.textContent = `${index + 1} / ${maps.length}`;

  image.onload = null;
  image.onerror = null;
  image.removeAttribute("src");
  image.alt = `Preview of ${map}`;
  image.hidden = true;
  fallback.hidden = true;
  fallback.textContent = "";

  if(imageUrl){
    image.onload = () => {
      image.hidden = false;
      fallback.hidden = true;
    };

    image.onerror = () => {
      image.hidden = true;
      fallback.textContent = "Image could not be loaded.";
      fallback.hidden = false;
    };

    image.src = imageUrl;

    // Cached images may already be complete before the load handler fires.
    if(image.complete && image.naturalWidth > 0){
      image.hidden = false;
      fallback.hidden = true;
    }
  }else{
    fallback.textContent = "No image available for this map yet.";
    fallback.hidden = false;
  }

  preloadMapViewerNeighbours(index);
}

function preloadMapViewerNeighbours(index){
  if(maps.length < 2) return;

  const indexes = [
    (index - 1 + maps.length) % maps.length,
    (index + 1) % maps.length
  ];

  indexes.forEach(i => {
    const url = String(mapImages[maps[i]] || "").trim();
    if(!url) return;

    const preload = new Image();
    preload.src = url;
  });
}

function renderCommands(query = ""){
  const q = query.toLowerCase().trim();
  const list = commands.filter(c =>
    `${c.command || ""} ${c.title || ""} ${c.description || ""} ${c.category || ""}`
      .toLowerCase()
      .includes(q)
  );

  document.querySelector("#command-list").innerHTML = list.map(c => `
    <article class="command-card">
      <a class="record-link" href="#command/${slug(c.command)}"><code>${escapeHtml(c.command)}</code></a>
      <div>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.description)}</p>
      </div>
      <span class="command-meta">${escapeHtml(c.category)} <button class="inline-copy" data-copy-command="${esc(c.command)}">Copy</button></span>
    </article>
  `).join("") || `<div class="empty-state">No matching commands found.</div>`;
}

let activeChangeFilter = "all";
let activeActionFilter = "all";
let changelogSearchQuery = "";

function normalizeChangeCategory(value){
  const key = String(value || "").trim().toLowerCase();
  if(key === "bosses") return "boss";
  if(key === "weapons") return "weapon";
  if(key === "map") return "maps";
  return key || "other";
}

function inferLegacyChangeAction(entry){
  const text = `${entry?.title || ""} ${entry?.summary || ""}`.toLowerCase();

  if(/\bre-?added\b|\badded\b|\bintroduced\b/.test(text)) return "added";
  if(/\bremoved\b|\bremoval\b/.test(text)) return "removed";
  if(/\bfixed\b|\bfix\b/.test(text)) return "fixed";
  if(String(entry?.status || "").toLowerCase() === "reference") return "reference";
  return "changed";
}

function normalizeChangelogData(data){
  const list = Array.isArray(data) ? data : [];

  return list.map((entry, index) => {
    if(Array.isArray(entry?.changes)){
      return {
        date: String(entry.date || ""),
        title: String(entry.title || `Update ${index + 1}`),
        status: String(entry.status || ""),
        source: String(entry.source || ""),
        changes: entry.changes.map(change => ({
          type: normalizeChangeCategory(change?.type),
          action: String(change?.action || "changed").toLowerCase(),
          title: String(change?.title || "Change"),
          description: String(change?.description || change?.summary || "")
        }))
      };
    }

    return {
      date: String(entry?.date || ""),
      title: String(entry?.title || `Update ${index + 1}`),
      status: String(entry?.status || ""),
      source: String(entry?.source || ""),
      changes: [{
        type: normalizeChangeCategory(entry?.type),
        action: inferLegacyChangeAction(entry),
        title: String(entry?.title || "Change"),
        description: String(entry?.summary || "")
      }]
    };
  }).sort((a, b) => new Date(`${b.date}T00:00:00`) - new Date(`${a.date}T00:00:00`));
}

const changelogUpdates = normalizeChangelogData(changelog);

function changeActionMeta(action){
  const normalized = String(action || "changed").toLowerCase();

  const meta = {
    added:     { symbol: "+", label: "Added" },
    changed:   { symbol: "~", label: "Changed" },
    fixed:     { symbol: "✓", label: "Fixed" },
    removed:   { symbol: "−", label: "Removed" },
    reference: { symbol: "i", label: "Reference" }
  };

  return meta[normalized] || { symbol: "•", label: prettyChangeLabel(normalized) };
}

function prettyChangeLabel(value){
  const text = String(value || "other").replace(/[_-]+/g, " ");
  return text.replace(/\b\w/g, char => char.toUpperCase());
}

function categoryDisplayName(type){
  const names = {
    weapon: "Weapons",
    boss: "Bosses",
    gameplay: "Gameplay",
    maps: "Maps",
    other: "Other"
  };
  return names[normalizeChangeCategory(type)] || prettyChangeLabel(type);
}

function isHttpUrl(value){
  return /^https?:\/\//i.test(String(value || "").trim());
}

function filterChangelogUpdates(){
  const q = changelogSearchQuery.toLowerCase().trim();

  return changelogUpdates.map(update => {
    const updateSearchText = `
      ${update.date}
      ${update.title}
      ${update.status}
      ${update.source}
    `.toLowerCase();

    const updateMatchesQuery = q && updateSearchText.includes(q);

    const changes = update.changes.filter(change => {
      const categoryMatches =
        activeChangeFilter === "all" ||
        normalizeChangeCategory(change.type) === activeChangeFilter;

      const actionMatches =
        activeActionFilter === "all" ||
        String(change.action || "").toLowerCase() === activeActionFilter;

      if(!categoryMatches || !actionMatches) return false;
      if(!q || updateMatchesQuery) return true;

      const changeSearchText = `
        ${change.type}
        ${categoryDisplayName(change.type)}
        ${change.action}
        ${change.title}
        ${change.description}
      `.toLowerCase();

      return changeSearchText.includes(q);
    });

    return { ...update, changes };
  }).filter(update => update.changes.length);
}

function renderLatestChangelogUpdate(){
  const target = document.querySelector("#changelog-latest");
  if(!target) return;

  const latest = changelogUpdates[0];

  if(!latest){
    target.innerHTML = "";
    return;
  }

  const categoryCounts = latest.changes.reduce((counts, change) => {
    const type = normalizeChangeCategory(change.type);
    counts[type] = (counts[type] || 0) + 1;
    return counts;
  }, {});

  const categoryBadges = Object.entries(categoryCounts).map(([type, count]) => `
    <span class="latest-change-stat" data-type="${escapeAttr(type)}">
      <strong>${escapeHtml(count)}</strong>
      ${escapeHtml(categoryDisplayName(type))}
    </span>
  `).join("");

  target.innerHTML = `
    <article class="latest-change-card">
      <div class="latest-change-main">
        <div class="latest-change-topline">
          <span class="latest-change-label">Latest update</span>
          ${latest.status ? `<span class="latest-change-status">${escapeHtml(latest.status)}</span>` : ""}
        </div>

        <time datetime="${escapeAttr(latest.date)}">${escapeHtml(formatDate(latest.date))}</time>
        <h3>${escapeHtml(latest.title)}</h3>

        <div class="latest-change-stats">
          <span class="latest-change-stat total">
            <strong>${latest.changes.length}</strong>
            ${latest.changes.length === 1 ? "Change" : "Changes"}
          </span>
          ${categoryBadges}
        </div>
      </div>

      <button class="latest-change-jump" type="button" data-changelog-jump>
        View update
      </button>
    </article>
  `;
}

function renderChangelog(){
  const list = filterChangelogUpdates();
  const target = document.querySelector("#changelog-list");
  if(!target) return;

  renderLatestChangelogUpdate();
  $('#changelog-latest').hidden=!!changelogSearchQuery||activeChangeFilter!=='all'||activeActionFilter!=='all';

  const totalChanges = list.reduce((sum, update) => sum + update.changes.length, 0);
  const changeCounter = document.querySelector("#changelog-result-count");
  const updateCounter = document.querySelector("#changelog-update-count");

  if(changeCounter) changeCounter.textContent = totalChanges;
  if(updateCounter) updateCounter.textContent = list.length;

  const filtering =
    changelogSearchQuery.trim() ||
    activeChangeFilter !== "all" ||
    activeActionFilter !== "all";

  target.innerHTML = list.map((update, updateIndex) => {
    const groups = update.changes.reduce((result, change) => {
      const type = normalizeChangeCategory(change.type);
      if(!result[type]) result[type] = [];
      result[type].push(change);
      return result;
    }, {});

    const categoryOrder = ["weapon", "boss", "gameplay", "maps", "other"];
    const orderedTypes = [
      ...categoryOrder.filter(type => groups[type]?.length),
      ...Object.keys(groups).filter(type => !categoryOrder.includes(type))
    ];

    const sourceHtml = update.source
      ? isHttpUrl(update.source)
        ? `<a class="change-update-source" href="${escapeAttr(update.source)}" target="_blank" rel="noreferrer">View source</a>`
        : `<span class="change-update-source-note">Source: ${escapeHtml(update.source)}</span>`
      : "";

    const shouldOpen = filtering || updateIndex === 0;

    return `
      <article class="change-update">
        <button class="change-update-summary" aria-controls="patch-${updateIndex}" aria-expanded="${!!shouldOpen}">
          <span class="change-update-date">
            <span>${escapeHtml(formatDate(update.date))}</span>
            ${update.status ? `<small>${escapeHtml(update.status)}</small>` : ""}
          </span>

          <span class="change-update-heading">
            <strong>${escapeHtml(update.title)}</strong>
            <span>
              ${update.changes.length}
              ${update.changes.length === 1 ? "change" : "changes"}
            </span>
          </span>

          <span class="change-update-chevron" aria-hidden="true">⌄</span>
        </button>

        <div class="change-update-body" id="patch-${updateIndex}" ${shouldOpen?"":"hidden"}>
          ${orderedTypes.map(type => `
            <section class="change-category-group" data-type="${escapeAttr(type)}">
              <div class="change-category-title">
                <span>${escapeHtml(categoryDisplayName(type))}</span>
                <small>${groups[type].length}</small>
              </div>

              <div class="change-entry-list">
                ${groups[type].map(change => {
                  const action = changeActionMeta(change.action);
                  return `
                    <article class="change-entry" data-action="${escapeAttr(change.action)}">
                      <span class="change-action-symbol" aria-hidden="true">${escapeHtml(action.symbol)}</span>

                      <div class="change-entry-copy">
                        <div class="change-entry-title-row">
                          <span class="change-action-label">${escapeHtml(action.label)}</span>
                          <strong>${escapeHtml(change.title)}</strong>
                        </div>
                        ${change.description ? `<p>${escapeHtml(change.description)}</p>` : ""}
                      </div>
                    </article>
                  `;
                }).join("")}
              </div>
            </section>
          `).join("")}

          ${sourceHtml ? `<div class="change-update-footer">${sourceHtml}</div>` : ""}
        </div>
      </article>
    `;
  }).join("") || `
    <div class="empty-state">
      No changelog entries match the current search and filters.
    </div>
  `;
  const buttons=[...target.querySelectorAll('.change-update-summary')];
  const expand=$('#expandUpdates');
  expand.hidden=!buttons.length;
  const sync=()=>expand.textContent=buttons.some(b=>b.ariaExpanded==='false')?'Expand all':'Collapse all';
  const open=(b,value)=>{b.setAttribute('aria-expanded',String(value));b.nextElementSibling.hidden=!value};
  for(const b of buttons)b.onclick=()=>{open(b,b.ariaExpanded!=='true');sync()};
  expand.onclick=()=>{const show=buttons.some(b=>b.ariaExpanded==='false');buttons.forEach(b=>open(b,show));sync()};
  sync();
}

function formatDate(value){
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(date);
}

function escapeHtml(value){
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    "\"":"&quot;",
    "'":"&#39;"
  }[c]));
}

function escapeAttr(value){
  return escapeHtml(value);
}


function mountChanges(args){
 const page=$('#changelog');
 const params=new URLSearchParams(args.join('/'));
 const input=$('#changelog-search');
 input.value=changelogSearchQuery=params.get('q')||'';
 const choices=(attr,value)=>{
   const buttons=[...page.querySelectorAll('['+attr+']')];
   return buttons.some(el=>el.getAttribute(attr)===value)?value:'all'
 };
 activeChangeFilter=choices('data-change-filter',params.get('type'));
 activeActionFilter=choices('data-action-filter',params.get('action'));
 const update=()=>{
   const p=new URLSearchParams();
   if(changelogSearchQuery)p.set('q',changelogSearchQuery);
   if(activeChangeFilter!=='all')p.set('type',activeChangeFilter);
   if(activeActionFilter!=='all')p.set('action',activeActionFilter);
   history.replaceState(null,'','#changelog'+(p.size?'/'+p.toString():''));
   page.querySelectorAll('.filter-btn').forEach(el=>{
     const selected=el.dataset.changeFilter===activeChangeFilter||el.dataset.actionFilter===activeActionFilter;
     el.classList.toggle('active',selected);el.setAttribute('aria-pressed',String(selected))
   });
   renderChangelog()
 };
 input.oninput=()=>{changelogSearchQuery=input.value;update()};
 page.querySelectorAll('.filter-btn').forEach(el=>el.onclick=()=>{
  if(el.dataset.changeFilter)activeChangeFilter=el.dataset.changeFilter;
  if(el.dataset.actionFilter)activeActionFilter=el.dataset.actionFilter;
  update()
 });
 $('#changelog-latest').onclick=e=>{
   if(!e.target.closest('[data-changelog-jump]'))return;
   input.value=changelogSearchQuery='';activeChangeFilter=activeActionFilter='all';update();
   $('#changelog-list').scrollIntoView({behavior:'smooth',block:'start'})
 };
 update()
}
let slideTimer;
const sectionFields={bosses:'boss-search',maps:'map-search',commands:'command-search'};
const sectionRenderers={bosses:renderBosses,maps:renderMaps,commands:renderCommands};
function setSectionHash(name,params){
 const hash='#'+name+(params.size?'/'+params.toString():'');
 history.replaceState(null,'',hash);
 remembered[name==='weapon-rules'?'weapons':name]=hash;
}
function updateWeapons(){
 const params=new URLSearchParams();
 if(search.value)params.set('q',search.value);
 if(mode.value!=='rules'){
   if(filter.value!=='all')params.set('class',filter.value);
   if(slotFilter.value!=='All slots')params.set('slot',slotFilter.value);
 }
 view=mode.value==='rules'?'weapon-rules':'weapons';
 setSectionHash(view,params);
 renderWeapons();
}
function mountWeapons(params){
 mode.value=view==='weapon-rules'?'rules':'weapons';
 search.value=params.get('q')||'';
 filter.value=params.get('class')||'all';
 if(!filter.value)filter.value='all';
 slotFilter.value=params.get('slot')||'All slots';
 if(!slotFilter.value)slotFilter.value='All slots';
 updateWeapons();
}
search.oninput=mode.onchange=filter.onchange=slotFilter.onchange=updateWeapons;
for(const [name,id] of Object.entries(sectionFields)){
 const input=el(id);
 input.oninput=()=>{
   const p=new URLSearchParams();
   if(input.value)p.set('q',input.value);
   setSectionHash(name,p);
   sectionRenderers[name](input.value);
 };
}
$('#map-list').onclick=e=>{
 const b=e.target.closest('[data-map-open]');
 if(b)go('#map/'+maps[Number(b.dataset.mapOpen)]);
};
const latest=changelogUpdates[0];
if(latest)$('#latest-patch').textContent=formatDate(latest.date)+' · '+latest.title;
document.querySelectorAll('.section-head h2').forEach(h=>{
 h.insertAdjacentHTML('beforeend','<button class="share-small" aria-label="Copy link" title="Copy link" data-action="share">'+icon('link')+'</button>');
});
function render(){
 if(modal.open)modal.close();
 const previousView=view;
 if(view==='map')dismissMap();
 state={};
 // Old bookmarks now open the matching name in the list.
 if(location.hash.startsWith('#boss/')){
   const match=bossMatches.find(b=>slug(b.title)===location.hash.slice(6));
   history.replaceState(null,'',match?.href||'#bosses');
 }
 const [name,...args]=location.hash.slice(1).split('/');
 const params=new URLSearchParams(args.join('/'));
 const rec=records.find(r=>r.href===location.hash);
 view=name||'home';
 if(!rec&&!Object.hasOwn(navigation,view)&&view!=='weapon-rules')view='home';
 const active=rec?Object.keys(sections).find(k=>sections[k]===rec.type):view==='weapon-rules'?'weapons':view;
 const target=rec?.m?'maps':(rec||view==='compare'||view==='loadout')?'page':active;
 document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===target));
 document.querySelectorAll('[data-view]').forEach(b=>{
   const selected=b.dataset.view===active;
   b.classList.toggle('active',selected);
   if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 if(rec?.m){
   state={r:rec};
   renderMaps(el('map-search').value);
   openMapViewer(rec.m.i-1);
 }else if(rec)detail(rec);
 else if(view==='changelog')mountChanges(args);
 else if(active==='weapons')mountWeapons(params);
 else if(['loadout','compare'].includes(view)&&D.items.length===0)page.innerHTML=head('Weapons unavailable')+empty('Check the weapon catalog and weapon rules.');
 else if(view==='compare')compare(args);
 else if(view==='loadout')loadout(args);
 else if(Object.hasOwn(sectionFields,view)){
   const input=el(sectionFields[view]);
   input.value=params.get('q')||'';
   input.oninput();
 }
 let notice='';
 if(problems.length||configError)notice+='<div class="alert">Data unavailable · '+esc(problems.join(', ')||configError)+'</div>';
 $('#notice').innerHTML=notice;
 document.title=(rec?.title||navigation[active]||'Weapons')+' · Panda FF2';
 if(!(previousView==='maps'&&view==='map')&&!(previousView==='map'&&view==='maps'))window.scrollTo(0,0);
}
document.addEventListener('change',e=>{
 const k=e.target.dataset.select,v=e.target.value;
 if(k==='Class')go('#'+view+'/'+v);
 if(k==='Slot'){
   const picks=pool(state.c,v),a=picks.includes(state.a)?state.a:picks[0],b=picks.includes(state.b)&&state.b!==a?state.b:picks.find(t=>t!==a);
   go(compareURL(state.c,a,b,state.diff,v==='All slots'))
 }
 if(e.target.id==='diff'){
   const y=scrollY;history.replaceState(null,'',compareURL(state.c,state.a,state.b,e.target.checked,state.slot==='All slots'));render();window.scrollTo(0,y);$('#diff').focus({preventScroll:true})
 }
});
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-view],[data-view-link]');
 if(link){const id=link.dataset.view||link.dataset.viewLink;return go(id==='bosses'?'#bosses':remembered[id]||'#'+id)}
 const cmd=e.target.closest('[data-copy-command]');if(cmd)return copy(cmd.dataset.copyCommand,'Command copied');
 const act=e.target.closest('[data-action]')?.dataset.action;
 if(!act)return;
 const [k,i]=act.split('-');
 switch(k){
 case 'search':case 'pick':case 'kit':showPicker(k,Number(i));break;
 case 'address':copy('193.38.251.81:27015','Server address copied');break;
 case 'share':copy(location.origin+location.pathname+location.hash,'Page link copied');break;
 case 'close':modal.close();break;
 case 'command':copy(state.r.title,'Command copied');break;
 case 'mapname':copy(state.r.m.name,'Map name copied');break;
 case 'equip':equip(item(state.c,i));break;
 case 'swap':go(compareURL(state.c,state.b,state.a,state.diff,state.slot==='All slots'));break;
 case 'reset':go('#loadout/'+state.c);break;
 }
});
document.addEventListener('keydown',e=>{
 if(modal.open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(state.r?.m){
  if(e.key==='Escape')return go(remembered.maps||'#maps');
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();return changeMapViewer(e.key==='ArrowRight'?1:-1)}
 }
 if(view==='map')return;
 if(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){e.preventDefault();showPicker('search')}
});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
$('#searchOpen').insertAdjacentHTML('afterbegin',icon('search'));



window.addEventListener('hashchange',render);render();
