// Display the configured modifier, never a calculated final loadout stat.
// Keys in different namespaces must not silently acquire each other's units.
const numericIds = {1:'damage penalty',2:'damage bonus',3:'clip size penalty',4:'clip size bonus',5:'fire rate penalty',6:'fire rate bonus',26:'max health additive bonus',48:'health regen',220:'restore health on kill'};
const multipliers = new Map();
function group(direction,table){
  for(const [label,keys] of Object.entries(table))
    for(const k of keys.split('|')) multipliers.set(k,{label,direction});
}
group(1,{
 'Damage':'damage bonus|damage penalty',
 'Damage vs players':'dmg penalty vs players',
 'Damage vs burning targets':'damage bonus vs burning',
 'Bullet damage vs sentry target':'damage bonus bullet vs sentry target',
 'Damage while disguised':'damage bonus while disguised',
 'Headshot damage':'headshot damage increase',
 'Afterburn damage':'weapon burn dmg increased',
 'Afterburn duration':'afterburn duration penalty|weapon burn time increased',
 'Shield impact damage':'charge impact damage increased',
 'Shield recharge rate':'charge recharge rate increased',
 'Shield turning control':'mult charge turn control',
 'Primary reserve ammo':'maxammo primary increased|maxammo primary reduced',
 'Secondary reserve ammo':'maxammo secondary increased|maxammo secondary reduced|hidden secondary max ammo penalty',
 'Grenade reserve':'maxammo grenades1 increased',
 'Clip capacity':'clip size bonus|clip size penalty',
 'Pellets per shot':'bullets per shot bonus',
 'Projectile speed':'projectile speed increased',
 'Blast radius':'blast radius decreased|blast radius increased',
 'Melee reach':'melee range multiplier',
 'Flame lifetime':'flame life penalty',
 'Movement speed':'move speed bonus|move speed penalty|major move speed bonus',
 'Movement while aiming':'aiming movespeed increased',
 'Jump height':'major increased jump height|increased jump height',
 'Blast jump air control':'mod air control blast jump',
 'Healing from packs':'health from packs decreased',
 'Healing received':'healing received penalty',
 'Healing from Medics':'reduced healing from medics|health from healers reduced',
 'Patient overheal':'patient overheal penalty',
 'Overheal amount':'overheal bonus|overheal penalty',
 'Lunchbox healing':'lunchbox healing decreased',
 'ÜberCharge build rate':'ubercharge rate bonus',
 'Healer’s ÜberCharge build rate':'ubercharge rate bonus for healer',
 'Buff duration':'increase buff duration',
 'Cloak regeneration':'cloak regen rate decreased|cloak regen rate increased|mult cloak meter regen rate',
 'Sniper charge rate':'srifle charge rate decreased|srifle charge rate increased',
 'Metal from pickups':'metal pickup decreased'
});
group(-1,{
 'Damage taken':'dmg taken increased',
 'Melee damage taken':'dmg from melee increased',
 'Ranged damage taken':'dmg from ranged reduced',
 'Bullet damage taken':'dmg taken from bullets reduced',
 'Fire damage taken':'dmg taken from fire reduced',
 'Fire damage taken while active':'dmg taken from fire reduced on active',
 'Rocket jump self-damage':'rocket jump damage reduction',
 'Blast damage to self':'blast dmg to self increased',
 'Knockback taken':'damage force reduction',
 'Spread':'weapon spread bonus|spread penalty',
 'Reload time':'reload time decreased|reload time increased',
 'Draw time':'deploy time decreased|deploy time increased|single wep deploy time decreased',
 'Switch-away time':'switch from wep deploy time decreased|single wep holster time increased',
 'Spin-up time':'minigun spinup time decreased|minigun spinup time increased',
 'Airblast cost':'airblast cost increased',
 'Item meter recharge time':'mult item meter charge rate',
 'Cloak drain':'mult cloak meter consume rate|cloak consume rate increased|cloak consume rate decreased'
});
group(0,{'Self-knockback':'self dmg push force increased|self dmg push force decreased'});
const toggles=new Map(Object.entries({
 'crits become minicrits':'Convert crits to mini-crits','minicrits become crits':'Convert mini-crits to crits',
 'crit vs burning players':'Crit burning enemies','crit vs non burning players':'Crit non-burning enemies',
 'minicrit vs burning player':'Mini-crit burning enemies','mod mini-crit airborne':'Mini-crit airborne targets',
 'mod crit while airborne':'Crit while airborne','set damagetype ignite':'Ignite on hit',
 'crit dmg falloff':'Critical damage falloff','crit from behind':'Crit from behind',
 'crit forces victim to laugh':'Force laughter on crit','crit does no damage':'Zero damage on crit',
 'hit self on miss':'Self-damage on miss','bidirectional teleport':'Two-way teleporters',
 'backstab shield':'Backstab protection','revolver use hit locations':'Hit location checks',
 'provide on active':'Apply while active','boost on damage':'Boost on damage',
 'explode on ignite':'Explosion on ignite','no charge impact range':'Remove charge range requirement',
 'tickle enemies wielding same weapon':'Tickle same-weapon targets'
}));
const num=x=>String(Number(x.toFixed(3)));
const signed=x=>(Number(x.toFixed(3))>0?'+':'')+num(x);
const kind=x=>x>0?'positive':x<0?'negative':'';
const row=(label,value,type='',note='')=>({label,value,kind:type,note});
function mult(label,n,direction=0,note=''){
  return row(label,signed((n-1)*100)+'%',kind((n-1)*direction),note||'×'+num(n));
}
export function describe({key,value,group}){
  const n=Number(value);
  const name=group==='TF2'&&key.startsWith('#') ? numericIds[key.slice(1)]||key : key;
  const k=name.toLowerCase().replaceAll('_',' ').trim();
  const raw=()=>row(key,value,'','Raw '+group+' value');
  if(value==='R') return row(name,'Remove / reset','special');
  if(group==='Setting' && k==='strip') return row('Default attributes',/^(1|true|yes)$/i.test(value)?'Stripped':'Kept','special');
  if(!value.trim()||!Number.isFinite(n)) return raw();
  if(group==='Setting') return row(k==='clip'?'Starting clip':'Starting reserve',value,'special');
  if(group==='FF2'){
    if(['mod crit type glow','mod crit type on bosses'].includes(k)&&[0,1,2].includes(n))
      return row(k.endsWith('glow')?'Crit glow':'Hits on bosses',['Off','Mini-crits','Full crits'][n],'special');
    if(k==='mid-air damage vs bosses') return mult('Airborne damage vs bosses',n,1);
    if(k==='knockback modifier') return row('Knockback modifier','×'+value,'','Server plugin setting');
    if(k==='dmg taken from fall reduced') return mult('Fall damage taken',n,-1);
    if(k==='melee sickle climb') return row('Wall climb',num(n)+' self-damage','special');
    if(k==='charge outlines bosses') return row('Boss outline',num(n)+' s base','special','Scales with charge');
    if(k==='mod airblast stale') return row('Airblast delay multiplier',signed(n),'','Added per boss airblast');
    if(k==='mod airblast rage') return row('Boss rage on airblast',signed(n)+' points');
    if(k==='jarate limit display only') return row('Jarate damage limit',value,'','Display only');
    if(k==='backstab damage') return row('Backstab damage setting',value,'','Server plugin value');
    if(k==='medigun charge adds crit boost') return row('Crit boost on Über',n?'On':'Off','special');
    if(k==='cannot drop') return row('Weapon dropping',n?'Disabled':'Allowed');
    if(['primary weapon disabled','secondary weapon disabled'].includes(k)) return row(k.startsWith('primary')?'Primary weapon':'Secondary weapon',n?'Disabled':'Enabled',n?'negative':'');
    return raw();
  }
  if(group!=='TF2') return raw();
  if(multipliers.has(k)){
    const {label,direction}=multipliers.get(k);
    return mult(label,n,direction,k==='charge recharge rate increased'?'Before the game’s minimum recharge rate':'');
  }
  if(['fire rate bonus','fire rate penalty','fire rate bonus hidden','rocketjump attackrate bonus'].includes(k))
    return mult(k.startsWith('rocket')?'Rocket jump attack interval':'Attack interval',n,-1,
      n>0?'Theoretical attack rate '+signed((1/n-1)*100)+'%':'Configured interval multiplier ×'+value);
  if(['max health additive bonus','max health additive penalty','max health additive bonus non buffed'].includes(k)) return row('Max health',signed(n)+' HP',kind(n));
  if(k==='health regen') return row('Health regeneration',signed(n)+' HP/s',kind(n));
  if(k==='heal on hit for rapidfire') return row('Health on hit',signed(n)+' HP',kind(n));
  if(k==='restore health on kill') return row('Health on boss hit',signed(n/2)+'% max HP',kind(n),'FF2R rounds the heal and caps it at the overheal limit');
  if(k==='drop health pack on kill' && n>0) return row('Small health pack','Every '+Math.round(270/n)+' damage','positive','Damage dealt to bosses');
  if(k==='uber duration bonus') return row('Über duration',signed(n)+' s',kind(n));
  if(k==='add uber charge on hit') return row('ÜberCharge on hit',signed(n*100)+'%',kind(n));
  if(k==='kill refills meter') return row('Charge meter refill',signed(n*100)+'%',kind(n));
  if(k==='clipsize increase on kill') return row('Clip growth per kill',signed(n)+' rounds',kind(n));
  if(k==='max pipebombs decreased') return row('Active sticky limit',signed(n),kind(n));
  if(k==='item meter damage for full charge') return row('Damage for full meter',value);
  if(k==='item meter charge rate') return row('Timed meter recharge',num(n)+' s');
  if(k==='effect bar recharge rate increased') return row('Effect bar recharge modifier','×'+num(n));
  if(k==='flame spread degree') return row('Flame spread',num(n)+'°');
  if(k==='flame speed') return row('Flame speed',num(n)+' units/s');
  if(k==='speed boost on hit'||k==='speed boost on hit enemy') return row('Speed boost on hit',num(n)+' s','positive');
  if(k==='bleeding duration') return row('Bleed duration',num(n)+' s');
  if(k==='airblast disabled'||k==='cannot disguise') return row(k==='airblast disabled'?'Airblast':'Disguise',n?'Disabled':'Enabled',n?'negative':'');
  if(toggles.has(k)&&[0,1].includes(n)) return row(toggles.get(k),n?'On':'Off','special');
  return raw();
}
