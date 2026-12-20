// FF2 Rewrite core/weapons.sp, FindWeaponSection and FindClassSection.
// Each lookup picks one section. A matched but empty section still wins.
export const classes = 'Scout Soldier Pyro Demoman Heavy Engineer Medic Sniper Spy'.split(' ');
const sectionNames = [...classes.map(c => c.toLowerCase()), 'other'];
const own = (o,k) => Object.hasOwn(o,k);
const block = x => !!x && typeof x === 'object';

function keyValues(source) {
  const re = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|[{}]|[^\s{}"]+/gy;
  let pos = 0;
  function fail(msg) {throw Error('CFG line '+source.slice(0,pos).split('\n').length+' — '+msg)}
  function token() {
    while(pos < source.length) {
      re.lastIndex=pos;
      const m=re.exec(source);
      if(!m) fail('Unclosed quote');
      pos=re.lastIndex;
      if(/^\s|^\/\/|^\/\*/.test(m[0])) continue;
      return m[0];
    }
  }
  const decode = t => t.startsWith('"') ? t.slice(1,-1).replace(/\\(["\\])/g,'$1') : t;
  function parse(depth) {
    if(depth>32) fail('Nesting too deep');
    const o=Object.create(null);
    while(true) {
      const t=token();
      if(t===undefined) {if(depth) fail('Missing closing brace'); return o}
      if(t==='}') {if(!depth) fail('Unexpected closing brace'); return o}
      if(t==='{') fail('Expected a key');
      const key=decode(t), v=token();
      if(v===undefined || v==='}') fail('Missing value for '+key);
      if(own(o,key)) fail('Duplicate key '+key);
      o[key]=v==='{' ? parse(depth+1) : decode(v);
    }
  }
  return parse(0);
}

export function parseRules(text) {
  const root=keyValues(text), indexes=new Map(), names=new Map(), all=[];
  for(const section of ['Indexes','Classnames']) {
    if(own(root,section) && !block(root[section])) throw Error('Invalid '+section+' section');
    for(const [key,cfg] of Object.entries(root[section] || {})) {
      if(!block(cfg)) throw Error('Expected a section for '+key);
      const rule={section,key,cfg};
      all.push(rule);
      if(section==='Classnames') names.set(key,rule);
      else for(const s of key.trim().split(/\s+/)) {
        if(!/^\d+$/.test(s) || !Number.isSafeInteger(+s)) throw Error('Invalid index '+s);
        if(indexes.has(+s)) throw Error('Ambiguous item index '+s);
        indexes.set(+s,rule);
      }
    }
  }
  if(!all.length) throw Error('Expected Indexes or Classnames with weapon rules');
  return {indexes,names,all,other:Object.keys(root).filter(k=>!['Indexes','Classnames'].includes(k))};
}

export function fields(cfg) {
  const out=[];
  const add=(group,key,value)=>out.push({group,key,value:String(value)});
  for(const k of ['strip','clip','ammo']) if(own(cfg,k)) add('Setting',k,cfg[k]);
  const a=cfg.attributes;
  if(typeof a==='string') {
    const pairs=a.split(';').map(x=>x.trim());
    if(pairs.at(-1)==='') pairs.pop();
    for(let i=0;i<pairs.length;i+=2) add('TF2','#'+pairs[i],pairs[i+1]??'Missing value');
  }
  if(block(a)) for(const [k,v] of Object.entries(a)) {
    if(!block(v)) add('TF2',k,v);
    else if(k!=='custom') add('Raw',k,JSON.stringify(v));
  }
  // With an attributes section FF2 moves its cursor inside it before reading custom.
  const custom=(block(a)?a:cfg).custom;
  if(block(custom)) for(const [k,v] of Object.entries(custom))
    add('FF2',k,block(v)?v.value??JSON.stringify(v):v);
  for(const [k,v] of Object.entries(cfg)) {
    if(!['attributes','custom','strip','clip','ammo',...sectionNames].includes(k))
      add('Raw',k,block(v)?JSON.stringify(v):v);
  }
  return out;
}

export function resolve(rules,id,classname,playerClass) {
  const rule=rules.indexes.get(id) ?? rules.names.get(classname);
  if(!rule) return null;
  const name=playerClass.toLowerCase();
  const sub=block(rule.cfg[name])?name:block(rule.cfg.other)?'other':'';
  return {rule,sub,rows:fields(sub?rule.cfg[sub]:rule.cfg)};
}

export function cardsFor(rules,catalog,filter='all') {
  const cards=[];
  for(const w of catalog) {
    if(filter==='Multi-class' && w.classes.length<2) continue;
    const groups=new Map();
    for(const c of w.classes) {
      if(filter!=='all' && filter!=='Multi-class' && c!==filter) continue;
      const m={...w,...w.byClass?.[c]};
      for(const id of m.defindexes) {
        const match=resolve(rules,id,m.classname,c);
        const key=JSON.stringify([c,m.classname,match?.rule.section,match?.rule.key,match?.sub]);
        if(!groups.has(key)) groups.set(key,{label:c,slot:m.slot,classname:m.classname,ids:[],...match});
        groups.get(key).ids.push(id);
      }
    }
    if(groups.size) cards.push({...w,variants:[...groups.values()]});
  }
  return cards;
}

export function ruleCards(rules,catalog) {
  return rules.all.map(rule=>{
    const names=catalog.filter(w=>w.classes.some(c=>{
      const m={...w,...w.byClass?.[c]};
      return rule.section==='Indexes'?m.defindexes.some(id=>rules.indexes.get(id)===rule):m.classname===rule.key;
    })).map(w=>w.name);
    const variants=[];
    const base=fields(rule.cfg);
    if(base.length) variants.push({label:'Base section',rule,rows:base});
    for(const sub of sectionNames) if(block(rule.cfg[sub]))
      variants.push({label:sub[0].toUpperCase()+sub.slice(1),rule,sub,rows:fields(rule.cfg[sub])});
    if(!variants.length) variants.push({label:'Empty section',rule,rows:[]});
    return {name:rule.section==='Classnames'?rule.key:names.join(' / ')||'Item #'+rule.key,
      classes:[rule.section],variants,raw:rule.cfg};
  });
}
