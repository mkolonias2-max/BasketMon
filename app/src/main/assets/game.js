/* BasketMon rules engine v1. Deterministic actions; no network, no paid currency. */
(function(root){
'use strict';
const SLOTS=['PG','SG','SF','PF','C'];
const BAT=SLOTS.slice();
const OFFENSE={
 balanced:{name:'Balanced',description:'Mix drives, midrange and threes.'},
 perimeter:{name:'Perimeter shooting',description:'Spacing, jump shots and open looks; favors passing and shooting.'},
 threes:{name:'Three-point barrage',description:'High three-point volume; vulnerable to perimeter pressure.'},
 inside:{name:'Attack the rim',description:'Post-ups, drives and offensive rebounds; vulnerable to rim protectors.'},
 motion:{name:'Motion / ball movement',description:'Share the ball and find open teammates; counters double-teams.'},
 isolation:{name:'Star isolation',description:'Feed your chosen star; vulnerable to traps.'},
 transition:{name:'Fast break',description:'Extra possessions and rim attacks; rewards speed, stamina and ball handling.'}};
const DEFENSE={
 balanced:{name:'Balanced man-to-man',description:'Normal coverage at every position.'},
 perimeter:{name:'Perimeter pressure',description:'Contest threes and midrange; leave more space inside.'},
 rim:{name:'Rim protection',description:'Pack the paint and contest drives; concede more outside looks.'},
 double:{name:'Double-team the star',description:'Send help to the chosen opponent; other shooters get open looks.'},
 press:{name:'Full-court press',description:'Force turnovers; fatigue and open lanes if beaten.'},
 zone:{name:'2–3 zone',description:'Protect the paint and rebounds; vulnerable to outside shooting.'}};
const DEFAULT_TACTICS=Object.freeze({offense:'balanced',defense:'balanced',focus:'auto',target:'auto'});
function validTactics(t){return !!t&&Object.prototype.hasOwnProperty.call(OFFENSE,t.offense)&&Object.prototype.hasOwnProperty.call(DEFENSE,t.defense)&&['auto',...SLOTS].includes(t.focus)&&['auto',...SLOTS].includes(t.target)}
function setTactics(s,catalog,t){assert(validTactics(t),'Invalid tactics');const next=migrate(s);next.tactics={offense:t.offense,defense:t.defense,focus:t.focus,target:t.target};validate(next,catalog,false,true);return next}
function opponentTactics(gym,stage=CHALLENGERS){
 const spec=gym>=GYMS.length?LEAGUE[gym-GYMS.length]:GYMS[gym];if(!spec)return {...DEFAULT_TACTICS};
 const themes={balanced:['balanced','balanced'],speed:['transition','press'],defense:['balanced','perimeter'],power:['threes','balanced'],pitch:['inside','rim'],history:['motion','zone'],legend:['isolation','double'],myth:['motion','double'],contact:['motion','perimeter']};
 const names={'Detroit Pistons 2003–04':['balanced','rim'],'San Antonio Spurs 2013–14':['motion','balanced'],'Dallas Mavericks 2010–11':['perimeter','zone'],'Olympiacos 2012–13':['isolation','balanced'],'Panathinaikos 2010–11':['motion','rim'],'FC Barcelona 2009–10':['motion','perimeter'],'Argentina 2004':['motion','zone'],'Yugoslavia 1990':['perimeter','balanced'],'Boston Celtics 2007–08':['balanced','rim'],'Miami Heat 2012–13':['transition','press'],'Spain 2006':['inside','zone'],'Los Angeles Lakers 2000–01':['inside','rim'],'Golden State Warriors 2016–17':['threes','perimeter'],'Greece 1987':['isolation','zone'],'Real Madrid 2017–18':['motion','balanced'],'Boston Celtics 1985–86':['motion','rim'],'Los Angeles Lakers 1986–87':['transition','balanced'],'Chicago Bulls 1995–96':['isolation','perimeter'],'USA Dream Team 1992':['transition','double']};
 const [offense,defense]=names[spec.name]||themes[spec.theme]||themes.balanced;
 return {...DEFAULT_TACTICS,offense,defense,focus:spec.name==='Greece 1987'||spec.name==='Chicago Bulls 1995–96'?'SG':'auto'};
}
const RARITY=['Common','Uncommon','Rare','Hall Rare','Legendary','Mythical','GOAT'];
const PRICES=[100,350,1500,8000,40000,100000];
const FLOORS=[25,40,60,70,80,100,180],CHALLENGERS=3,STAGES=4;
const SHINY_COUNTS=[1,2,3,4,5,6],BRILLIANT_COST_BONUS=40,MAX_ABILITY=150;
const MERGE_COUNTS=[5,10,15,20,25,30],SELL_BP=[20,60,250,1000,3000,10000,0];
const PACK_WEIGHTS=[[985000,13000,1800,180,19,1,0],[0,980000,18000,1800,190,10,0],[0,0,970000,28000,1900,100,0],[0,0,0,970000,29000,1000,0],[0,0,0,0,990000,9999,1],[0,0,0,0,0,999990,10]];
const GYMS=[
 {name:'Neighborhood Gym',theme:'balanced',cap:550,reward:0},
 {name:'Speed Gym',theme:'speed',cap:580,reward:1},
 {name:'Perimeter Defense Gym',theme:'defense',cap:620,reward:1},
 {name:'Three-Point Gym',theme:'power',cap:660,reward:2},
 {name:'Rim Protection Gym',theme:'pitch',cap:700,reward:2},
 {name:'Heritage Gym',theme:'history',cap:750,reward:3},
 {name:'Legends Gym',theme:'legend',cap:810,reward:4},
 {name:'Mythical Gym',theme:'myth',cap:900,reward:5},
 {name:'Ball Handling Gym',theme:'contact',cap:940,reward:4,firstBP:2000},
 {name:'Fast Break Gym',theme:'speed',cap:990,reward:4,firstBP:2500},
 {name:'Shot Blocking Gym',theme:'pitch',cap:1040,reward:4,firstBP:3000},
 {name:'Lockdown Gym',theme:'defense',cap:1090,reward:4,firstBP:3500},
 {name:'Scoring Champion Gym',theme:'power',cap:1140,reward:4,firstBP:4000},
 {name:'Player of the Year Gym',theme:'myth',cap:1190,reward:5,firstBP:4500},
 {name:'Triple Double Gym',theme:'contact',cap:1240,reward:5,firstBP:5000},
 {name:'World All-Star Gym',theme:'legend',cap:1290,reward:5,firstBP:5500},
 {name:'Dynasty Gym',theme:'history',cap:1340,reward:5,firstBP:6000},
 {name:'Immortals Gym',theme:'myth',cap:1390,reward:5,firstBP:6500},
 {name:'Pantheon Gym',theme:'myth',cap:1440,reward:5,firstBP:7000},
 {name:'Celestial Gym',theme:'myth',cap:1490,reward:5,firstBP:7500}
];
const RUN_SECONDS=[25,27,29,31,34,36,38,40,42,44,46,48,50,52,54,56,58,60,62,64];
const ORIGINAL_GYMS=8,BASE_MAX_ALLOWANCE=2000,MAX_ALLOWANCE=2000,ALLOWANCE_TITLES=0;
const LEAGUE_AUTO_WINS=20, LEAGUE_BATTLE_MS=10000;
const TITLE_INTERVALS=[1,3,7,14,28,84],LEGACY_TITLE_INTERVALS=[1,10,25,50,100,300];
const WAGER_UPGRADE=[.30,.27,.24,.20,.15,0];
const OFFLINE_MS=86400000;
const MAX_LEVEL=1000;
const SHINY_FACTORY_COST=1000000, SHINY_FACTORY_MS=86400000;
const SHINY_FACTORY_WEIGHTS=[300000,200000,150000,130000,120000,100000];
const MAX_GYM_LEVEL=100;
const GYM_UPGRADE_COST=[0,10000,25000,50000,100000,250000,500000,1000000,2000000,5000000,...Array.from({length:MAX_GYM_LEVEL-10},(_,i)=>5500000+i*500000)];
const FACTORY_UPGRADE_COST=[25000,100000,350000,1000000,3000000,10000000];
const FACTORY_MS=[120000,300000,900000,2700000,10800000,43200000];
function xpForLevel(level){const n=level-1;return 20*n+n*(n-1)/2}
const MAX_XP=xpForLevel(MAX_LEVEL);
function levelOf(b){let lo=1,hi=MAX_LEVEL;const xp=b.xp??0;while(lo<hi){const m=Math.ceil((lo+hi)/2);if(xpForLevel(m)<=xp)lo=m;else hi=m-1}return lo}
function trainingBonus(b){return Math.floor(levelOf(b)/100)}
const TRAINING_THRESHOLDS=new Set(Array.from({length:10},(_,i)=>xpForLevel((i+1)*100)));
function awardXP(s,result,batch=null){
 if(!batch){const played=new Set(result.participants||[]);for(const b of s.collection)if(played.has(b.id))b.xp=Math.min(MAX_XP,(b.xp??0)+1);return}
 for(const id of new Set(result.participants||[])){
  const b=batch.owned.get(id);if(!b)continue;
  const before=b.xp??0;b.xp=Math.min(MAX_XP,before+1);
  if(b.xp!==before&&TRAINING_THRESHOLDS.has(b.xp))batch.dirty=true;
 }
}
function emptyEstate(){return {level:0,defending:false,defenseDue:0,defenses:0,wins:0,losses:0,draws:0,earned:0,factoryLevel:0,factoryTier:0,producing:false,factoryDue:0,produced:0,lastProduced:null,shinyBuilt:false,shinyProducing:false,shinyDue:0,shinyProduced:0,lastShiny:null}}
function defenseDuration(e){return (121-clamp(e.level,1,MAX_GYM_LEVEL))*1000}
function factoryDuration(e){return FACTORY_MS[e.factoryTier]}
function leagueUnlocked(s){return Array.from({length:ORIGINAL_GYMS},(_,i)=>i).every(i=>s.badges.includes(i))}
function estateUnlocked(s){return (s.league?.titles??0)>0&&Array.from({length:ORIGINAL_GYMS},(_,i)=>i).every(i=>s.badges.includes(i))}

// Historical club-season XIs adapted to BasketMon's fixed formation.
const LEAGUE=[{"name":"Detroit Pistons 2003–04","year":2004,"theme":"defense","cap":1200,"lineup":["Chauncey Billups","Richard Hamilton","Tayshaun Prince","Rasheed Wallace","Ben Wallace"]},{"name":"San Antonio Spurs 2013–14","year":2014,"theme":"contact","cap":1230,"lineup":["Tony Parker","Danny Green","Kawhi Leonard","Tim Duncan","Tiago Splitter"]},{"name":"Dallas Mavericks 2010–11","year":2011,"theme":"power","cap":1260,"lineup":["Jason Kidd","DeShawn Stevenson","Shawn Marion","Dirk Nowitzki","Tyson Chandler"]},{"name":"Olympiacos 2012–13","year":2013,"theme":"speed","cap":1290,"lineup":["Vangelis Mantzaris","Vassilis Spanoulis","Kostas Papanikolaou","Georgios Printezis","Kyle Hines"]},{"name":"Panathinaikos 2010–11","year":2011,"theme":"history","cap":1320,"lineup":["Dimitris Diamantidis","Drew Nicholas","Stratos Perperoglou","Antonis Fotsis","Mike Batiste"]},{"name":"FC Barcelona 2009–10","year":2010,"theme":"myth","cap":1350,"lineup":["Ricky Rubio","Juan Carlos Navarro","Pete Mickeal","Erazem Lorbek","Boniface Ndong"]},{"name":"Argentina 2004","year":2004,"theme":"defense","cap":1380,"lineup":["Pepe Sanchez","Manu Ginobili","Andres Nocioni","Luis Scola","Fabricio Oberto"]},{"name":"Yugoslavia 1990","year":1990,"theme":"contact","cap":1410,"lineup":["Zoran Cutura","Dražen Petrović","Toni Kukoc","Dino Radja","Vlade Divac"]},{"name":"Boston Celtics 2007–08","year":2008,"theme":"power","cap":1440,"lineup":["Rajon Rondo","Ray Allen","Paul Pierce","Kevin Garnett","Kendrick Perkins"]},{"name":"Miami Heat 2012–13","year":2013,"theme":"speed","cap":1470,"lineup":["Mario Chalmers","Dwyane Wade","LeBron James","Udonis Haslem","Chris Bosh"]},{"name":"Spain 2006","year":2006,"theme":"history","cap":1500,"lineup":["Jose Calderon","Juan Carlos Navarro","Carlos Jimenez","Jorge Garbajosa","Pau Gasol"]},{"name":"Los Angeles Lakers 2000–01","year":2001,"theme":"myth","cap":1530,"lineup":["Derek Fisher","Kobe Bryant","Rick Fox","Horace Grant","Shaquille O'Neal"]},{"name":"Golden State Warriors 2016–17","year":2017,"theme":"defense","cap":1560,"lineup":["Stephen Curry","Klay Thompson","Kevin Durant","Draymond Green","Zaza Pachulia"]},{"name":"Greece 1987","year":1987,"theme":"contact","cap":1590,"lineup":["Panagiotis Giannakis","Nikos Galis","Fanis Christodoulou","Argyris Kambouris","Panagiotis Fasoulas"]},{"name":"Real Madrid 2017–18","year":2018,"theme":"power","cap":1620,"lineup":["Facundo Campazzo","Luka Doncic","Rudy Fernandez","Trey Thompkins","Edy Tavares"]},{"name":"Boston Celtics 1985–86","year":1986,"theme":"speed","cap":1650,"lineup":["Dennis Johnson","Danny Ainge","Larry Bird","Kevin McHale","Robert Parish"]},{"name":"Los Angeles Lakers 1986–87","year":1987,"theme":"history","cap":1680,"lineup":["Magic Johnson","Byron Scott","James Worthy","A.C. Green","Kareem Abdul-Jabbar"]},{"name":"Chicago Bulls 1995–96","year":1996,"theme":"myth","cap":1710,"lineup":["Ron Harper","Michael Jordan","Scottie Pippen","Dennis Rodman","Luc Longley"]},{"name":"USA Dream Team 1992","year":1992,"theme":"defense","cap":1740,"lineup":["Magic Johnson","Michael Jordan","Larry Bird","Charles Barkley","David Robinson"]}];
function leagueDuration(stage){return stage>=LEAGUE.length-3?0:LEAGUE_BATTLE_MS}
function leagueReward(stage,result){return result.won?750+100*stage:result.draw?75+10*stage:150+20*stage}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function assert(x,msg){if(!x)throw Error(msg)}
function random(s){s.rng=(s.rng+0x6D2B79F5)>>>0;let t=s.rng;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
const pick=(s,a)=>a[Math.min(a.length-1,Math.floor(random(s)*a.length))];
const indexes=new WeakMap();function index(catalog){if(!indexes.has(catalog))indexes.set(catalog,new Map(catalog.map(f=>[f.id,f])));return indexes.get(catalog)}
function maxAllowance(s){return MAX_ALLOWANCE}
function allowance(s){return Math.min(maxAllowance(s),300+Math.floor(s.wins/2)*10+20*s.badges.length)}
const qualities=new WeakMap();
function strength(f){if(qualities.has(f))return qualities.get(f);const q=positionAbility(f);qualities.set(f,q);return q;}
function baseCost(f){const q=strength(f);return f.rarity>=2?FLOORS[f.rarity]+Math.max(0,Math.round((q-45)*2.8)):Math.max(FLOORS[f.rarity],Math.round(q*.85+5))}
function cost(f,b){return baseCost(f)+(b.brilliant?BRILLIANT_COST_BONUS:b.shiny?5:0)}
function gymStage(s,gym){return s.gymProgress?.[gym]??0}
function stageName(stage){return stage===CHALLENGERS?'Gym Leader':'Challenger '+(stage+1)}
function stageCap(gym,stage){return Math.min(1800,Math.round(GYMS[gym].cap*.58)+gym*26)-[60,40,20,0][stage]}
function emptyIdle(){return {mode:'off',gym:0,due:0,battles:0,wins:0,earned:0,elapsed:0}}
function emptyLeagueIdle(){return {active:false,due:0,battles:0,wins:0,earned:0,elapsed:0,instantFinals:true}}
// v0.1.3: one-for-one catalog replacements. Keep owned IDs, XP, variants and lineup slots intact.
const LEGACY_FORM_REPLACEMENTS=Object.freeze({"diana-taurasi-0":"gail-goodrich-0","maya-moore-0":"adrian-dantley-0","lauren-jackson-0":"spencer-haywood-0","candace-parker-0":"dave-debusschere-0","lisa-leslie-0":"bob-mcadoo-0","sue-bird-0":"terrell-brandon-0","cheryl-miller-0":"marques-johnson-0"});
const LEGACY_NAME_REPLACEMENTS=Object.freeze({"Diana Taurasi":"Gail Goodrich","Maya Moore":"Adrian Dantley","Lauren Jackson":"Spencer Haywood","Candace Parker":"Dave DeBusschere","Lisa Leslie":"Bob McAdoo","Sue Bird":"Terrell Brandon","Cheryl Miller":"Marques Johnson"});
function migrateMenCatalog(next){
 for(const list of [next.collection,next.mergeNotices,next.inventoryHistory]){
  if(!Array.isArray(list))continue;
  for(const entry of list)if(entry&&Object.hasOwn(LEGACY_FORM_REPLACEMENTS,entry.form))entry.form=LEGACY_FORM_REPLACEMENTS[entry.form];
 }
 if(next.menCatalogRevision===1)return;
 // Cached match reports may include old names as text or box-score keys.
 const rewrite=value=>{
  if(typeof value==='string'){
   if(Object.hasOwn(LEGACY_FORM_REPLACEMENTS,value))return LEGACY_FORM_REPLACEMENTS[value];
   for(const [oldName,newName] of Object.entries(LEGACY_NAME_REPLACEMENTS))value=value.split(oldName).join(newName);
   return value;
  }
  if(Array.isArray(value))return value.map(rewrite);
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[rewrite(k),rewrite(v)]));
  return value;
 };
 for(const key of ['last','lastGym','lastLeague','lastWager','lastDefense'])if(next[key])next[key]=rewrite(next[key]);
 next.menCatalogRevision=1;
}
function migrate(s){const {history:obsoleteMatchHistory,...current}=s;const next=clone(current);migrateMenCatalog(next);if(next.tactics===undefined)next.tactics={...DEFAULT_TACTICS};if(next.autoMatchup===undefined)next.autoMatchup=true;if(next.autoWager===undefined)next.autoWager=null;const oldCampaign=!Array.isArray(next.gymProgress)||next.gymProgress.length===ORIGINAL_GYMS;if(oldCampaign){next.legacyTitleThrough=next.legacyTitleThrough??(next.league?.titles??0);if(!Array.isArray(next.gymProgress)){next.gymProgress=GYMS.map(()=>0);next.legacyRebalance=true}else next.gymProgress=next.gymProgress.concat(Array(GYMS.length-ORIGINAL_GYMS).fill(0));if(next.leagueIdle?.active&&!leagueUnlocked(next)){next.leagueIdle.active=false;next.leagueIdle.due=0}}if(!next.idle)next.idle=emptyIdle();if(!next.league)next.league={stage:0,titles:0,wins:0,losses:0};if(!next.inventoryHistory)next.inventoryHistory=[];if(!next.mergeNotices)next.mergeNotices=[];if(next.autoMergeCount===undefined)next.autoMergeCount=0;if(next.noticeSeq===undefined)next.noticeSeq=next.autoMergeCount;if(!next.fusionReserve)next.fusionReserve=Array(6).fill(false);next.estate={...emptyEstate(),...next.estate};if(!next.leagueIdle)next.leagueIdle=emptyLeagueIdle();else if(next.leagueIdle.instantFinals!==true){if(next.leagueIdle.active&&leagueDuration(next.league.stage)===0)next.leagueIdle.due=Math.max(0,next.leagueIdle.due-LEAGUE_BATTLE_MS);next.leagueIdle.instantFinals=true;}if(next.league.rewardedTitles===undefined)next.league.rewardedTitles=0;if(next.league.shinyRewardedTitles===undefined)next.league.shinyRewardedTitles=0;if(!next.lastLeague&&next.last?.league)next.lastLeague=clone(next.last);if(!next.lastGym&&next.last&&!next.last.league&&!next.last.wager)next.lastGym=clone(next.last);if(!next.lastWager&&next.last?.wager)next.lastWager=clone(next.last);return next}
function qualityWeight(f,min){return Math.exp(-(5-min)*.012*Math.max(0,strength(f)-35))}
function weightedPick(s,items,weight){let r=random(s)*items.reduce((a,x)=>a+weight(x),0);for(const x of items){r-=weight(x);if(r<0)return x}return items.at(-1)}
function affordablePool(catalog,slots,used,budget,shinyReserve,filter){
 const reserve=new Set(used);let suffix=0;
 const candidates=catalog.filter(filter);
 for(const slot of slots.slice(1).reverse()){
  let best=null;
  for(const f of candidates)if(f.pos.includes(slot)&&!reserve.has(f.person)&&(!best||baseCost(f)<baseCost(best)))best=f;
  assert(best,'Missing affordable roster reserve at '+slot);reserve.add(best.person);suffix+=baseCost(best)+shinyReserve;
 }
 const current=candidates.filter(f=>f.pos.includes(slots[0])&&!reserve.has(f.person)&&baseCost(f)+shinyReserve<=budget-suffix);
 assert(current.length,'Cannot construct a roster under its allowance');return current;
}
function abilityBand(v){return v<30?'red':v<50?'yellow':v<70?'green':v<=100?'blue':'white'}
function trainedRating(v,b){return (v>100?v:b.brilliant?Math.max(120,v+30):clamp(v+(b.shiny?5:0),1,100))+trainingBonus(b)}
function attributes(f,b){return f.stats.map(v=>trainedRating(v,b))}
function pitchStats(f,b){return f.pitch.map(v=>trainedRating(v,b))}
function create(seed,catalog){
 const s={version:1,autoMatchup:true,tactics:{...DEFAULT_TACTICS},autoWager:null,estate:emptyEstate(),inventoryHistory:[],mergeNotices:[],autoMergeCount:0,noticeSeq:0,fusionReserve:Array(6).fill(false),idle:emptyIdle(),leagueIdle:emptyLeagueIdle(),league:{stage:0,titles:0,wins:0,losses:0,rewardedTitles:0,shinyRewardedTitles:0},rng:Number(seed)>>>0,bp:0,wins:0,losses:0,badges:[],gymProgress:GYMS.map(()=>0),collection:[],lineup:{},order:BAT.slice(),nextId:1,last:null,starter:true};
 const selected=new Set();let spent=0;
 for(let i=0;i<SLOTS.length;i++){
  const slot=SLOTS[i],pool=affordablePool(catalog,SLOTS.slice(i),selected,300-spent,5,f=>f.rarity<6),f=drawForm(s,pool,0),b=grant(s,f);
  selected.add(f.person);s.lineup[slot]=b.id;spent+=cost(f,b);
 }
 for(const slot of SLOTS){const pool=catalog.filter(f=>f.rarity===0&&f.pos.includes(slot)&&!selected.has(f.person));const f=pick(s,pool);selected.add(f.person);grant(s,f)}validate(s,catalog);return s;
}
function drawForm(s,pool,min){
 const eligible=pool.filter(f=>f.rarity>=min);assert(eligible.length,'No available bobbleheads in this pack');
 const tiers=[];for(let i=min;i<6;i++)if(eligible.some(f=>f.rarity===i))tiers.push(i);
 const t=weightedPick(s,tiers,i=>PACK_WEIGHTS[min][i]);
 const groups=new Map();for(const f of eligible)if(f.rarity===t){if(!groups.has(f.person))groups.set(f.person,[]);groups.get(f.person).push(f)}
 return weightedPick(s,pick(s,[...groups.values()]),f=>qualityWeight(f,min));
}
const SHINY_DENOMINATOR=300;
function grant(s,f){const b={id:String(s.nextId++),form:f.id,shiny:f.rarity<6&&random(s)<1/SHINY_DENOMINATOR,xp:0};s.collection.push(b);return b}
function validate(s,catalog,allowEmpty=false,allowOverCap=false){
 assert(s&&s.version===1&&Number.isInteger(s.rng)&&s.rng>=0&&s.rng<=4294967295,'Invalid save version or seed');
 assert(Number.isSafeInteger(s.bp)&&s.bp>=0&&Number.isInteger(s.wins)&&s.wins>=0&&Number.isInteger(s.losses)&&s.losses>=0,'Invalid progression');
 assert(Array.isArray(s.collection)&&Array.isArray(s.badges),'Invalid collection');assert(s.tactics===undefined||validTactics(s.tactics),'Invalid saved tactics');assert(s.autoMatchup===undefined||typeof s.autoMatchup==='boolean','Invalid automatic matchup setting');
 assert(new Set(s.badges).size===s.badges.length&&s.badges.every(i=>Number.isInteger(i)&&i>=0&&i<GYMS.length),'Invalid badges');
 assert(!s.gymProgress||(Array.isArray(s.gymProgress)&&s.gymProgress.length===GYMS.length&&s.gymProgress.every(x=>Number.isInteger(x)&&x>=0&&x<STAGES)),'Invalid gym progression');
 if(s.idle){const i=s.idle;assert(['off','highest','farm','single'].includes(i.mode)&&Number.isInteger(i.gym)&&i.gym>=0&&i.gym<GYMS.length&&['due','battles','wins','earned','elapsed'].every(k=>Number.isSafeInteger(i[k])&&i[k]>=0),'Invalid idle state')}
 if(s.league)assert(Number.isInteger(s.league.stage)&&s.league.stage>=0&&s.league.stage<LEAGUE.length&&['titles','wins','losses'].every(k=>Number.isSafeInteger(s.league[k])&&s.league[k]>=0),'Invalid League state');
 if(s.leagueIdle){const i=s.leagueIdle;assert(typeof i.active==='boolean'&&['due','battles','wins','earned','elapsed'].every(k=>Number.isSafeInteger(i[k])&&i[k]>=0),'Invalid League timer');if(i.active)assert(s.league.wins>=LEAGUE_AUTO_WINS&&leagueUnlocked(s)&&(i.due>0||leagueDuration(s.league.stage)===0),'League automation locked')}
 if(s.autoWager!=null){const a=s.autoWager;assert(typeof a.active==='boolean'&&Number.isInteger(a.tier)&&a.tier>=0&&a.tier<6&&['due','battles','wins','losses','draws','shinies'].every(k=>Number.isSafeInteger(a[k])&&a[k]>=0)&&a.wins+a.losses+a.draws===a.battles&&(!a.active?a.due===0:a.due>0&&s.badges.length>=4),'Invalid auto wager state')}
 if(s.league?.rewardedTitles!==undefined)assert(Number.isSafeInteger(s.league.rewardedTitles)&&s.league.rewardedTitles>=0&&s.league.rewardedTitles<=s.league.titles,'Invalid title reward ledger');
 if(s.league?.shinyRewardedTitles!==undefined)assert(Number.isSafeInteger(s.league.shinyRewardedTitles)&&s.league.shinyRewardedTitles>=0&&s.league.shinyRewardedTitles<=s.league.titles,'Invalid League shiny reward ledger');
 if(s.estate){
  const e=s.estate;
  assert(['level','defenseDue','defenses','wins','losses','draws','earned','factoryLevel','factoryTier','factoryDue','produced','shinyDue','shinyProduced'].every(k=>Number.isSafeInteger(e[k])&&e[k]>=0),'Invalid gym estate');
  assert(e.level<=MAX_GYM_LEVEL&&e.factoryLevel<=6&&e.factoryTier<Math.max(1,e.factoryLevel)&&typeof e.defending==='boolean'&&typeof e.producing==='boolean'&&typeof e.shinyBuilt==='boolean'&&typeof e.shinyProducing==='boolean','Invalid facility level');
  assert(e.wins+e.losses+e.draws===e.defenses&&(!e.level||estateUnlocked(s))&&(!e.factoryLevel||e.level>0)&&(!e.shinyBuilt||e.level>0),'Invalid estate record');
  assert((!e.defending||e.level>0&&e.defenseDue>0)&&(!e.producing||e.factoryLevel>0&&e.factoryDue>0)&&(!e.shinyProducing||e.shinyBuilt&&e.shinyDue>0),'Invalid estate timer');
 }
 if(s.fusionReserve)assert(Array.isArray(s.fusionReserve)&&s.fusionReserve.length===6&&s.fusionReserve.every(x=>typeof x==='boolean'),'Invalid fusion reserve');
 if(s.autoMergeCount!==undefined)assert(Number.isSafeInteger(s.autoMergeCount)&&s.autoMergeCount>=0,'Invalid merge count');
 if(s.noticeSeq!==undefined)assert(Number.isSafeInteger(s.noticeSeq)&&s.noticeSeq>=(s.autoMergeCount??0),'Invalid reward notice sequence');
 if(s.mergeNotices)assert(Array.isArray(s.mergeNotices)&&s.mergeNotices.every((n,i)=>Number.isSafeInteger(n.seq)&&n.seq>0&&n.seq<=(s.noticeSeq??s.autoMergeCount)&&(!i||n.seq>s.mergeNotices[i-1].seq)&&typeof n.form==='string'&&index(catalog).has(n.form)&&typeof n.shiny==='boolean'&&typeof n.received==='string'&&((n.kind==='shiny-factory'||n.kind==='wager-shiny')?n.shiny===true&&n.slot===null:(n.kind===undefined||n.kind==='merge'||n.kind==='shiny-fusion')&&Number.isInteger(n.fromTier)&&n.fromTier>=0&&n.fromTier<6&&(n.slot===null||SLOTS.includes(n.slot)))),'Invalid reward notifications');
 const forms=index(catalog),owned=new Map();
 for(const b of s.collection){assert(!owned.has(b.id)&&forms.has(b.form)&&typeof b.shiny==='boolean'&&/^\d+$/.test(b.id),'Invalid owned bobblehead');assert(b.brilliant===undefined||typeof b.brilliant==='boolean'&&(!b.brilliant||b.shiny&&forms.get(b.form).rarity===5),'Invalid Brilliant variant');assert(Number.isSafeInteger(b.xp??0)&&(b.xp??0)>=0&&(b.xp??0)<=MAX_XP,'Invalid bobblehead XP');owned.set(b.id,b)}
 assert(Number.isInteger(s.nextId)&&s.nextId>Math.max(0,...s.collection.map(x=>Number(x.id))),'Invalid inventory ID');
 assert(s.order.length===BAT.length&&new Set(s.order).size===BAT.length&&s.order.every(x=>BAT.includes(x)),'Invalid slot order');
 let sum=0;const identities=new Set(),ids=new Set();
 for(const slot of SLOTS){const id=s.lineup[slot];if(!id&&allowEmpty)continue;const b=owned.get(id);assert(b,'Missing '+slot);const f=forms.get(b.form);assert(f.pos.includes(slot),'Ineligible '+slot);assert(!ids.has(id)&&!identities.has(f.person),'Duplicate player identity');ids.add(id);identities.add(f.person);sum+=cost(f,b)}
 if(!allowOverCap)assert(sum<=allowance(s),'Team exceeds roster allowance; reduce lineup cost before battling');
 return sum;
}
function clone(s){return JSON.parse(JSON.stringify(s))}
function rebalanceLegacy(s,catalog){
 assert(s.legacyRebalance===true,'Legacy roster adjustment is unavailable');
 assert(validate(s,catalog,false,true)>allowance(s),'Lineup is already legal');
 const next=migrate(s),forms=index(catalog);
 // Preserve collection and reuse the cheapest eligible owned figures where possible.
 // Only if that cannot form a legal team, supply inexpensive common replacement figures.
 function build(allowNew){
  const picks={},ids=new Set(),people=new Set();let spent=0;
  for(const slot of SLOTS.slice().reverse()){
   const owned=next.collection.filter(b=>!ids.has(b.id)&&!people.has(forms.get(b.form).person)&&forms.get(b.form).pos.includes(slot)).sort((a,b)=>cost(forms.get(a.form),a)-cost(forms.get(b.form),b)||Number(a.id)-Number(b.id));
   let best=owned[0],f=best?forms.get(best.form):null,price=best?cost(f,best):Infinity;
   if(allowNew){for(const x of catalog)if(x.rarity===0&&true&&x.pos.includes(slot)&&!people.has(x.person)&&baseCost(x)<price){best=null;f=x;price=baseCost(x)}}
   if(!f)return null;people.add(f.person);if(best)ids.add(best.id);spent+=price;picks[slot]={b:best,f};
  }
  return spent<=allowance(next)?picks:null;
 }
 const picks=build(false)||build(true);assert(picks,'Cannot construct replacement roster');
 for(const slot of SLOTS){let {b,f}=picks[slot];if(!b){b={id:String(next.nextId++),form:f.id,shiny:false};next.collection.push(b)}next.lineup[slot]=b.id}
 next.legacyRebalance=false;validate(next,catalog);return next;
}
const PACK_QUANTITIES=[1,10,100,1000];
function openPacks(s,catalog,tier,quantity){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Unknown pack');
 assert(PACK_QUANTITIES.includes(quantity),'Invalid pack quantity');
 const price=PRICES[tier]*quantity;
 assert(s.bp>=price,'Not enough BP');
 const next=migrate(s),groups=Array.from({length:7},()=>new Map());
 // Prepare the same tier/identity/season distribution once for the whole purchase.
 for(const f of catalog)if(f.rarity>=tier){
  const g=groups[f.rarity];if(!g.has(f.person))g.set(f.person,[]);g.get(f.person).push(f);
 }
 const tiers=[],pools=groups.map(g=>[...g.values()]);
 for(let i=tier;i<7;i++)if(pools[i].length&&PACK_WEIGHTS[tier][i]>0)tiers.push(i);
 assert(tiers.length,'No available bobbleheads in this pack');
 const bobbles=[];
 next.bp-=price;
 for(let i=0;i<quantity;i++){
  const t=weightedPick(next,tiers,j=>PACK_WEIGHTS[tier][j]);
  const f=weightedPick(next,pick(next,pools[t]),x=>qualityWeight(x,tier));
  bobbles.push(grant(next,f));
 }
 validate(next,catalog,false,true);
 return {state:next,bobbles,price};
}
function openPack(s,catalog,tier){
 const r=openPacks(s,catalog,tier,1);
 return {state:r.state,bobble:r.bobbles[0]};
}
// Bulk purchases are atomic and retain the same automatic merge rules.
// Consolidate only newly generated merge notices; prior notices stay queued.
function openBulkPacks(s,catalog,tier,quantity){
 assert(quantity!==1,'Use single pack purchase');
 const opened=openPacks(s,catalog,tier,quantity);
 const shinies=opened.bobbles.filter(b=>b.shiny||index(catalog).get(b.form).rarity===6).map(b=>({...b}));
 let next=opened.state,mergeCount=0,more;
 const previousSeq=next.noticeSeq;
 do{
  const r=settleAutoMerges(next,catalog,256);
  next=r.state;mergeCount+=r.count;more=r.more;
 }while(more);
 const notices=next.mergeNotices.filter(n=>n.seq>previousSeq);
 const mergeShinies=notices.filter(n=>n.shiny).map(n=>({id:n.received,form:n.form,shiny:true,brilliant:!!n.brilliant,xp:next.collection.find(b=>b.id===n.received)?.xp??0}));
 const lineupChanges=notices.filter(n=>n.slot).length;
 next.mergeNotices=next.mergeNotices.filter(n=>n.seq<=previousSeq);
 validate(next,catalog,false,true);
 return {state:next,quantity,price:opened.price,shinies,mergeShinies,mergeCount,lineupChanges};
}
function duplicateCandidates(s,catalog,tier,protectedId=null){
 const forms=index(catalog),active=new Set(Object.values(s.lineup)),groups=new Map();
 for(const b of s.collection){const f=forms.get(b.form);if(f.rarity!==tier)continue;if(!groups.has(f.person))groups.set(f.person,[]);groups.get(f.person).push(b)}
 const result=[];
 for(const items of groups.values()){
  const keep=items.filter(b=>active.has(b.id)||b.shiny||b.id===protectedId);
  const eligible=items.filter(b=>!active.has(b.id)&&!b.shiny&&b.id!==protectedId).sort((a,b)=>strength(forms.get(a.form))+trainingBonus(a)-strength(forms.get(b.form))-trainingBonus(b)||Number(a.id)-Number(b.id));
  // When there is no protected copy, retain the strongest normal season.
  if(!keep.length)eligible.pop();
  result.push(...eligible);
 }
 return result.sort((a,b)=>strength(forms.get(a.form))-strength(forms.get(b.form))||Number(a.id)-Number(b.id));
}
function mergePreview(s,catalog,tier,targetId=null){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Unknown merge tier');
 if(tier===5){
  const target=s.collection.find(b=>b.id===targetId);
  assert(target&&!target.shiny&&index(catalog).get(target.form).rarity===5,'Choose a normal Mythical to upgrade');
  assert(!Object.values(s.lineup).includes(targetId),'Remove target from active lineup first');
 }
 return duplicateCandidates(s,catalog,tier,targetId).slice(0,MERGE_COUNTS[tier]);
}
function mergeBobbleheads(s,catalog,tier,ids,targetId=null){
 const preview=mergePreview(s,catalog,tier,targetId),n=MERGE_COUNTS[tier];
 assert(Array.isArray(ids)&&ids.length===n&&new Set(ids).size===n,'Incorrect number of duplicates');
 assert(preview.length===n&&preview.every(b=>ids.includes(b.id)),'Duplicate selection changed; review again');
 const next=migrate(s),consumed=new Set(ids);next.collection=next.collection.filter(b=>!consumed.has(b.id));
 let bobble;
 if(tier===5){bobble=next.collection.find(b=>b.id===targetId);bobble.shiny=true}
 else{const pool=catalog.filter(f=>f.rarity===tier+1);assert(pool.length,'No next-tier figures');bobble=grant(next,drawForm(next,pool,tier+1))}
 next.inventoryHistory.unshift({kind:tier===5?'shiny-upgrade':'merge',tier,consumed:ids.slice(),received:bobble.id,form:bobble.form});
 next.inventoryHistory=next.inventoryHistory.slice(0,100);
 validate(next,catalog,false,true);return {state:next,bobble};
}
// Automatic merges preserve all Shinies, trained reserves, and one identity copy.
function autoCandidates(s,catalog,tier,allowActive=false,targetId=null){
 const forms=index(catalog),active=new Set(Object.values(s.lineup)),groups=new Map();
 const score=b=>strength(forms.get(b.form))+trainingBonus(b);
 const cmp=(a,b)=>score(a)-score(b)||(a.xp??0)-(b.xp??0)||Number(a.id)-Number(b.id);
 for(const b of s.collection){const f=forms.get(b.form);if(f.rarity!==tier)continue;if(!groups.has(f.person))groups.set(f.person,[]);groups.get(f.person).push(b)}
 const result=[];
 for(const items of groups.values()){
  const eligible=items.filter(b=>!b.shiny&&b.id!==targetId&&(active.has(b.id)?allowActive:(b.xp??0)===0)).sort(cmp);
  if(eligible.length===items.length)eligible.pop();
  result.push(...eligible);
 }
 return result.sort(cmp);
}
function planAutoMerge(s,catalog,tier){
 if(s.fusionReserve?.[tier])return null;
 const forms=index(catalog),slots=new Map(Object.entries(s.lineup).map(([slot,id])=>[id,slot])),n=MERGE_COUNTS[tier];
 if(tier===5){
  const pool=autoCandidates(s,catalog,5,false);if(pool.length<n)return null;
  const total=validate(s,catalog,false,true);
  const targets=s.collection.filter(b=>forms.get(b.form).rarity===5&&!b.shiny&&(!slots.has(b.id)||total+5<=allowance(s)))
   .sort((a,b)=>Number(slots.has(b.id))-Number(slots.has(a.id))||strength(forms.get(b.form))+trainingBonus(b)-strength(forms.get(a.form))-trainingBonus(a)||(b.xp??0)-(a.xp??0)||Number(a.id)-Number(b.id));
  for(const target of targets){
   const copies=autoCandidates(s,catalog,5,false,target.id).slice(0,n);
   if(copies.length===n)return {tier,copies,target,slot:slots.get(target.id)||null,pool:null};
  }
  return null;
 }
 const candidates=autoCandidates(s,catalog,tier,true);
 if(candidates.length<n)return null;
 // At most one active slot is replaced by the one upgraded reward.
 const selected=[];let active=null;
 for(const b of candidates){if(slots.has(b.id)){if(active)continue;active=b}selected.push(b);if(selected.length===n)break}
 if(selected.length===n&&active){
  const slot=slots.get(active.id),remaining=new Set();
  for(const b of s.collection)if(slots.has(b.id)&&b.id!==active.id)remaining.add(forms.get(b.form).person);
  const budget=allowance(s)-validate(s,catalog,false,true)+cost(forms.get(active.form),active);
  const pool=catalog.filter(f=>f.rarity===tier+1&&f.pos.includes(slot)&&!remaining.has(f.person)&&baseCost(f)+5<=budget);
  if(pool.length)return {tier,copies:selected,target:null,slot,pool};
 }
 const spare=autoCandidates(s,catalog,tier,false).slice(0,n);
 return spare.length===n?{tier,copies:spare,target:null,slot:null,pool:null}:null;
}
function settleAutoMerges(s,catalog,limit=32){
 assert(Number.isInteger(limit)&&limit>0&&limit<=256,'Invalid merge batch');
 let next=s,count=0;
 // Avoid copying the save when no merge is eligible.
 while(count<limit){
  let plan=null;for(let tier=0;tier<6&&!plan;tier++)plan=planAutoMerge(next,catalog,tier);
  if(!plan)break;
  if(!count)next=migrate(s);
  const {tier,copies,target,slot,pool}=plan,ids=copies.map(b=>b.id),consumed=new Set(ids);
  next.collection=next.collection.filter(b=>!consumed.has(b.id));
  let bobble;
  if(tier===5){bobble=next.collection.find(b=>b.id===target.id);bobble.shiny=true}
  else {bobble=grant(next,pool?drawForm(next,pool,tier+1):exactTierDraw(next,catalog,tier+1));if(slot)next.lineup[slot]=bobble.id}
  next.autoMergeCount++;const notice={seq:++next.noticeSeq,kind:'merge',fromTier:tier,form:bobble.form,shiny:bobble.shiny,received:bobble.id,slot};
  next.mergeNotices.push(notice);
  next.inventoryHistory.unshift({kind:tier===5?'auto-shiny-upgrade':'auto-merge',tier,consumed:ids,received:bobble.id,form:bobble.form,slot});
  next.inventoryHistory=next.inventoryHistory.slice(0,100);
  validate(next,catalog,false,true);count++;
 }
 return {state:count?next:s,count,more:count===limit};
}
function setFusionReserve(s,catalog,tier,enabled){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6&&typeof enabled==='boolean','Invalid fusion reserve');
 const next=migrate(s);next.fusionReserve[tier]=enabled;validate(next,catalog,false,true);return next;
}
function shinyFusionPlan(s,catalog,tier){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Unknown fusion tier');
 const forms=index(catalog),slots=new Map(Object.entries(s.lineup).map(([k,id])=>[id,k])),need=SHINY_COUNTS[tier],normalNeed=MERGE_COUNTS[tier]-need;
 const shiny=s.collection.filter(b=>b.shiny&&!b.brilliant&&forms.get(b.form).rarity===tier).sort((a,b)=>Number(slots.has(a.id))-Number(slots.has(b.id))||(a.xp??0)-(b.xp??0)||strength(forms.get(a.form))-strength(forms.get(b.form))||Number(a.id)-Number(b.id));
 const selected=[];let active=null;
 for(const b of shiny){if(slots.has(b.id)){if(active)continue;active=b}selected.push(b);if(selected.length===need)break}
 // Count remaining copies after selecting Shiny ingredients; retain one normal copy of each identity when needed.
 const chosen=new Set(selected.map(b=>b.id)),remaining=s.collection.filter(b=>!chosen.has(b.id)),view={...s,collection:remaining};
 const normals=autoCandidates(view,catalog,tier,false).slice(0,normalNeed);
 const slot=active?slots.get(active.id):null;
 let pool=null;
 if(slot){
  const used=new Set(s.collection.filter(b=>slots.has(b.id)&&b.id!==active.id).map(b=>forms.get(b.form).person));
  const budget=allowance(s)-validate(s,catalog,false,true)+cost(forms.get(active.form),active);
  const targetTier=Math.min(5,tier+1),bonus=tier===5?BRILLIANT_COST_BONUS:5;
  pool=catalog.filter(f=>f.rarity===targetTier&&f.pos.includes(slot)&&!used.has(f.person)&&baseCost(f)+bonus<=budget);
 }
 return {tier,shiny:selected,normals,slot,pool,ready:selected.length===need&&normals.length===normalNeed&&(!slot||pool.length>0),need,normalNeed};
}
function shinyFusion(s,catalog,tier,ids){
 const plan=shinyFusionPlan(s,catalog,tier);
 assert(plan.ready,'Insufficient ingredients or no legal active replacement');
 const expected=[...plan.shiny,...plan.normals].map(b=>b.id);
 assert(Array.isArray(ids)&&ids.length===expected.length&&new Set(ids).size===ids.length&&expected.every(id=>ids.includes(id)),'Ingredients changed; review fusion again');
 const next=migrate(s),consumed=new Set(ids);
 next.collection=next.collection.filter(b=>!consumed.has(b.id));
 const targetTier=Math.min(5,tier+1),f=plan.pool?drawForm(next,plan.pool,targetTier):exactTierDraw(next,catalog,targetTier),bobble=grant(next,f);
 bobble.shiny=true;if(tier===5)bobble.brilliant=true;
 if(plan.slot)next.lineup[plan.slot]=bobble.id;
 next.mergeNotices.push({seq:++next.noticeSeq,kind:'shiny-fusion',fromTier:tier,form:bobble.form,shiny:true,brilliant:!!bobble.brilliant,received:bobble.id,slot:plan.slot});
 next.inventoryHistory.unshift({kind:tier===5?'brilliant-fusion':'shiny-fusion',tier,consumed:ids.slice(),received:bobble.id,form:bobble.form,slot:plan.slot});next.inventoryHistory=next.inventoryHistory.slice(0,100);
 validate(next,catalog,false,true);return {state:next,bobble};
}
function acknowledgeMerge(s,catalog,seq){
 assert(s.mergeNotices?.[0]?.seq===seq,'Merge notification already acknowledged or out of order');
 const next=migrate(s);next.mergeNotices.shift();validate(next,catalog,false,true);return next;
}
function sellPrice(f,b){return SELL_BP[f.rarity]*(b.brilliant?20:b.shiny?2:1)}
function sellBobblehead(s,catalog,id){
 const b=s.collection.find(x=>x.id===id);assert(b,'Bobblehead no longer owned');
 assert(index(catalog).get(b.form).rarity!==6,'GOAT cards are protected');assert(!Object.values(s.lineup).includes(id),'Cannot sell active lineup member');
 const next=migrate(s),amount=sellPrice(index(catalog).get(b.form),b);
 next.collection=next.collection.filter(x=>x.id!==id);next.bp+=amount;
 next.inventoryHistory.unshift({kind:'sale',id,form:b.form,bp:amount});
 next.inventoryHistory=next.inventoryHistory.slice(0,100);
 validate(next,catalog,false,true);return {state:next,amount};
}
// Page sales are limited to the exact rendered owned-copy IDs.
function pageSalePlan(s,catalog,ids){
 assert(Array.isArray(ids)&&ids.length<=20&&new Set(ids).size===ids.length,'Invalid collection page');
 const owned=new Map(s.collection.map(b=>[b.id,b])),active=new Set(Object.values(s.lineup)),forms=index(catalog);
 const items=[];let amount=0,protectedCount=0,missing=0;
 for(const id of ids){
  const b=owned.get(id);
  if(!b){missing++;continue}
  if(active.has(id)||b.shiny||b.brilliant||forms.get(b.form).rarity===6){protectedCount++;continue}
  const bp=sellPrice(forms.get(b.form),b);
  items.push({id,form:b.form,bp});amount+=bp;
 }
 return {items,amount,protectedCount,missing};
}
function sellPage(s,catalog,ids){
 const plan=pageSalePlan(s,catalog,ids);
 assert(!plan.missing,'Collection page changed; refresh before selling');
 assert(plan.items.length,'No eligible players on this page');
 const next=migrate(s),sold=new Set(plan.items.map(b=>b.id));
 next.collection=next.collection.filter(b=>!sold.has(b.id));
 next.bp+=plan.amount;
 for(const item of plan.items)next.inventoryHistory.unshift({kind:'sale',...item});
 next.inventoryHistory=next.inventoryHistory.slice(0,100);
 validate(next,catalog,false,true);
 return {state:next,amount:plan.amount,count:plan.items.length,protectedCount:plan.protectedCount};
}
// Whole-rarity sales deliberately ignore display filters and pagination.
function raritySalePlan(s,catalog,tier){
 assert(Number.isInteger(tier)&&tier>=0&&tier<RARITY.length,'Invalid sale rarity');
 const active=new Set(Object.values(s.lineup)),forms=index(catalog),items=[];
 let amount=0,protectedCount=0;
 for(const b of s.collection){
  const f=forms.get(b.form);if(f.rarity!==tier)continue;
  if(active.has(b.id)||b.shiny||b.brilliant||f.rarity===6){protectedCount++;continue}
  const bp=sellPrice(f,b);items.push({id:b.id,form:b.form,bp});amount+=bp;
 }
 return {items,amount,protectedCount};
}
function sellRarity(s,catalog,tier){
 const plan=raritySalePlan(s,catalog,tier);
 assert(plan.items.length,'No eligible players of this rarity');
 const next=migrate(s),sold=new Set(plan.items.map(b=>b.id));
 next.collection=next.collection.filter(b=>!sold.has(b.id));next.bp+=plan.amount;
 // Preserve the same most-recent-first bounded sale history as individual sales.
 next.inventoryHistory=plan.items.slice(-100).reverse().map(item=>({kind:'sale',...item})).concat(next.inventoryHistory).slice(0,100);
 validate(next,catalog,false,true);
 return {state:next,amount:plan.amount,count:plan.items.length,protectedCount:plan.protectedCount};
}
// Opt-in variant sale; preserve the exact starters and displayed automatic bench.
function mythicalVariantSalePlan(s,catalog){
 const forms=index(catalog),protectedIds=new Set(Object.values(s.lineup)),bench=benchCandidates(s,catalog);
 for(const slot of SLOTS)for(const p of bench[slot])protectedIds.add(p.owned);
 const items=[];let amount=0,protectedCount=0,shinies=0,brilliants=0;
 for(const b of s.collection){
  const f=forms.get(b.form);if(f.rarity!==5||(!b.shiny&&!b.brilliant))continue;
  if(protectedIds.has(b.id)){protectedCount++;continue}
  const bp=sellPrice(f,b);items.push({id:b.id,form:b.form,bp});amount+=bp;
  if(b.brilliant)brilliants++;else shinies++;
 }
 return {items,amount,protectedCount,shinies,brilliants};
}
function sellMythicalVariants(s,catalog,expectedIds){
 const plan=mythicalVariantSalePlan(s,catalog);
 assert(plan.items.length,'No unused Shiny or Brilliant Mythicals');
 assert(Array.isArray(expectedIds)&&expectedIds.length===plan.items.length&&expectedIds.every((id,i)=>id===plan.items[i].id),'Sale selection changed; review again');
 const next=migrate(s),sold=new Set(expectedIds);
 next.collection=next.collection.filter(b=>!sold.has(b.id));next.bp+=plan.amount;
 next.inventoryHistory=plan.items.slice(-100).reverse().map(item=>({kind:'sale',...item})).concat(next.inventoryHistory).slice(0,100);
 validate(next,catalog,false,true);
 return {state:next,amount:plan.amount,count:plan.items.length,protectedCount:plan.protectedCount};
}
function assign(s,catalog,slot,id){
 assert(SLOTS.includes(slot),'Invalid position');const next=migrate(s);next.lineup[slot]=id;const before=validate(s,catalog,false,true),after=validate(next,catalog,false,true);assert(after<=allowance(next)||after<before,'Team exceeds roster allowance; choose a lower-cost replacement');return next;
}
function setOrder(s,catalog,order){const next=migrate(s);next.order=order.slice();validate(next,catalog,false,true);return next}
const POSITION_SLOTS=SLOTS.slice();
function ownedPlayer(f,b){return {...f,owned:b.id,shiny:b.shiny,brilliant:!!b.brilliant,stats:attributes(f,b),pitch:pitchStats(f,b),contact:trainedRating(f.contact,b),cost:cost(f,b)}}
function team(s,catalog){
 const forms=index(catalog),owned=new Map(s.collection.map(b=>[b.id,b]));
 return Object.fromEntries(SLOTS.map(slot=>{const b=owned.get(s.lineup[slot]);return [slot,ownedPlayer(forms.get(b.form),b)]}))
}
// Position-player ability uses the hitting/fielding component, not pitching grades or rarity.
function positionAbility(f){return [.12,.19,.19,.22,.15,.13].reduce((sum,v,i)=>sum+v*f.stats[i],0)}
function benchCandidates(s,catalog,excludedId=null,rate=positionAbility){
 const forms=index(catalog),active=new Set(Object.values(s.lineup)),people=new Set(s.collection.filter(b=>active.has(b.id)).map(b=>forms.get(b.form).person));
 const result=Object.fromEntries(POSITION_SLOTS.map(slot=>[slot,[]]));
 const ranked=[];
 for(const b of s.collection){
  const f=forms.get(b.form);
  if(active.has(b.id)||b.id===excludedId||people.has(f.person)||!POSITION_SLOTS.some(slot=>f.pos.includes(slot)))continue;
  const player=ownedPlayer(f,b);ranked.push({player,ability:rate(player)});
 }
 ranked.sort((a,b)=>b.ability-a.ability||Number(a.player.owned)-Number(b.player.owned));
 // With nine slots, only the best nine distinct identities per slot can be
 // needed in an optimal assignment. Keep the best eligible form per identity.
 const n=POSITION_SLOTS.length,choices=POSITION_SLOTS.map(()=>new Map()),identities=new Set();
 for(const {player,ability} of ranked)for(let i=0;i<n;i++){
  const row=choices[i];
  if(row.size>=n||!player.pos.includes(POSITION_SLOTS[i])||row.has(player.person))continue;
  row.set(player.person,{player,ability});identities.add(player.person);
 }
 // Rectangular Hungarian assignment: maximize covered slots first, then total
 // effective ability. Dummy columns allow empty slots when reserves are scarce.
 const ids=[...identities],m=ids.length+n;
 const weight=choices.map(row=>Array.from({length:m},(_,j)=>{
  if(j>=ids.length)return 0;
  const entry=row.get(ids[j]);return entry?-(10000+entry.ability):10000;
 }));
 const u=Array(n+1).fill(0),v=Array(m+1).fill(0),p=Array(m+1).fill(0),way=Array(m+1).fill(0);
 for(let i=1;i<=n;i++){
  p[0]=i;let j0=0;
  const min=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
  do{
   used[j0]=true;const i0=p[j0];let delta=Infinity,j1=0;
   for(let j=1;j<=m;j++)if(!used[j]){
    const cur=weight[i0-1][j-1]-u[i0]-v[j];
    if(cur<min[j]){min[j]=cur;way[j]=j0}
    if(min[j]<delta){delta=min[j];j1=j}
   }
   for(let j=0;j<=m;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta}else min[j]-=delta;
   j0=j1;
  }while(p[j0]!==0);
  do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0!==0);
 }
 for(let j=1;j<=ids.length;j++)if(p[j]){
  const i=p[j]-1,entry=choices[i].get(ids[j-1]);
  if(entry)result[POSITION_SLOTS[i]].push(entry.player);
 }
 return result;
}
// No lineup edit or merge occurs inside a tick. Rebuild only on grants or rating milestones.
function batchRoster(s,catalog,batch){
 if(!batch)return {ours:team(s,catalog),bench:benchCandidates(s,catalog)};
 if(batch.dirty||batch.size!==s.collection.length){
  batch.owned=new Map(s.collection.map(b=>[b.id,b]));
  batch.ours=team(s,catalog);batch.bench=benchCandidates(s,catalog);
  batch.size=s.collection.length;batch.dirty=false;batch.matchups=new Map();batch.fingerprint=s.autoMatchup===false?null:matchupFingerprint(s);
 }
 return batch;
}

function setAutoMatchup(s,catalog,enabled){assert(typeof enabled==='boolean','Invalid matchup setting');const next=migrate(s);next.autoMatchup=enabled;validate(next,catalog,false,true);return next}
function matchupPlan(enemy){
 const offense={balanced:'motion',perimeter:'inside',rim:'threes',zone:'threes',double:'motion',press:'motion'}[enemy.defense]||'motion';
 const defense={balanced:'balanced',perimeter:'perimeter',threes:'perimeter',inside:'rim',motion:'zone',isolation:'double',transition:'zone'}[enemy.offense]||'balanced';
 return {offense,defense,focus:'auto',target:enemy.offense==='isolation'?enemy.focus:'auto'};
}
function matchupRating(p,t,slot){
 const a=p.stats,b=p.pitch;
 let value=positionAbility(p);
 if(t.offense==='threes')value+=.48*b[3]+.12*a[4];
 else if(t.offense==='inside')value+=.40*a[3]+.20*b[0];
 else if(t.offense==='motion')value+=.32*a[4]+.22*b[2]+.12*b[3];
 else if(t.offense==='transition')value+=.30*a[5]+.20*a[0]+.12*b[2];
 if(t.defense==='perimeter')value+=.40*a[2]+.12*a[5];
 else if(t.defense==='rim'||t.defense==='zone')value+=((slot==='C'||slot==='PF')?.48:.20)*b[1]+.20*b[0]+.12*a[2];
 else if(t.defense==='double'||t.defense==='press')value+=.30*a[2]+.18*a[5]+.10*a[0];
 return value;
}
// Reuse equivalent roster inputs, never match results or RNG.
const matchupCaches=new WeakMap();
function matchupFingerprint(s){
 const representatives=new Map(),parts=[JSON.stringify(s.lineup)];
 for(const b of s.collection){
  const key=b.form+':'+Number(b.shiny)+':'+Number(!!b.brilliant);
  const old=representatives.get(key);
  if(!old||(b.xp??0)>(old.xp??0))representatives.set(key,b);
  parts.push(JSON.stringify([b.id,b.form,b.shiny,!!b.brilliant,trainingBonus(b)]));
 }
 parts.push(JSON.stringify([...representatives.values()].map(b=>b.id)));
 return parts.join('|');
}
function cachedMatchupRoster(s,catalog,enemy,fingerprint){
 let cache=matchupCaches.get(catalog);
 if(!cache||cache.fingerprint!==fingerprint){cache={fingerprint,plans:new Map()};matchupCaches.set(catalog,cache)}
 const key=JSON.stringify([allowance(s),matchupPlan(enemy)]);
 if(!cache.plans.has(key)){
  if(cache.plans.size>=96)cache.plans.clear();
  cache.plans.set(key,matchupRoster(s,catalog,enemy));
 }
 return cache.plans.get(key);
}
function matchupRoster(s,catalog,enemy,excludedId=null){
 const tactics=matchupPlan(enemy),cap=allowance(s),base=team(s,catalog),forms=index(catalog),rate=(p,k)=>matchupRating(p,tactics,k);
 const pool=new Map();
 for(const b of s.collection){if(b.id===excludedId)continue;const key=b.form+':'+Number(b.shiny)+':'+Number(!!b.brilliant);const old=pool.get(key);if(!old||(b.xp??0)>(old.xp??0))pool.set(key,b)}
 const players=[...pool.values()].map(b=>ownedPlayer(forms.get(b.form),b));
 // Bounded search: keep strong, cost-efficient and cheap candidates plus the known legal lineup.
 const choices=SLOTS.map(k=>{
  const all=players.filter(p=>p.pos.includes(k)).map(p=>({p,v:rate(p,k)}));
  const ranked=all.slice().sort((a,b)=>b.v-a.v||a.p.cost-b.p.cost);
  const efficient=all.slice().sort((a,b)=>(b.v-0.18*b.p.cost)-(a.v-0.18*a.p.cost));
  const cheap=all.slice().sort((a,b)=>a.p.cost-b.p.cost||b.v-a.v);
  const own=base[k];return [...new Map([...ranked.slice(0,18),...efficient.slice(0,12),...cheap.slice(0,8),{p:own,v:rate(own,k)}].filter(x=>x.p.owned!==excludedId).map(x=>[x.p.owned,x])).values()];
 });
 let beam=[{players:{},people:new Set(),cost:0,value:0}];
 for(let i=0;i<SLOTS.length;i++){
  const k=SLOTS[i],minRemaining=choices.slice(i+1).reduce((n,row)=>n+Math.min(...row.map(x=>x.p.cost)),0),next=[];
  for(const entry of beam)for(const {p,v} of choices[i])if(!entry.people.has(p.person)&&entry.cost+p.cost+minRemaining<=cap){
   next.push({players:{...entry.players,[k]:p},people:new Set([...entry.people,p.person]),cost:entry.cost+p.cost,value:entry.value+v});
  }
  next.sort((a,b)=>b.value-a.value||a.cost-b.cost);
  // Retain a range of budgets to avoid spending all the allowance on early slots.
  const buckets=new Map(),kept=[];
  for(const x of next){const bucket=Math.floor(x.cost/25),count=buckets.get(bucket)||0;if(count>=4)continue;buckets.set(bucket,count+1);kept.push(x);if(kept.length>=80)break}
  beam=kept;
 }
 const baseline={players:base,cost:SLOTS.reduce((n,k)=>n+base[k].cost,0),value:SLOTS.reduce((n,k)=>n+rate(base[k],k),0)};
 const best=beam[0]&&beam[0].value>baseline.value?beam[0]:baseline;
 const lineup=Object.fromEntries(SLOTS.map(k=>[k,best.players[k].owned]));
 const bench=benchCandidates({...s,lineup},catalog,excludedId,p=>Math.max(...p.pos.map(k=>rate(p,k))));
 return {ours:best.players,bench,tactics,teamCost:best.cost,automatic:true};
}
function matchRoster(s,catalog,batch,gym,stage=CHALLENGERS,excludedId=null){
 const enemy=opponentTactics(gym,stage);
 if(s.autoMatchup===false){
  const r=excludedId===null?batchRoster(s,catalog,batch):{ours:team(s,catalog),bench:benchCandidates(s,catalog,excludedId)};
  return {...r,tactics:s.tactics||DEFAULT_TACTICS,teamCost:SLOTS.reduce((n,k)=>n+r.ours[k].cost,0),automatic:false,enemy};
 }
 if(batch){
  if(batch.dirty||batch.size!==s.collection.length||!batch.matchups){batchRoster(s,catalog,batch);batch.matchups=new Map()}
  const key=JSON.stringify([allowance(s),matchupPlan(enemy)]);
  if(!batch.matchups.has(key))batch.matchups.set(key,cachedMatchupRoster(s,catalog,enemy,batch.fingerprint));
  return {...batch.matchups.get(key),enemy};
 }
 return {...matchupRoster(s,catalog,enemy,excludedId),enemy};
}
function playMatch(s,roster,theirs,maxInnings){
 const result=play(s,roster.ours,theirs,[BAT,s.order],maxInnings,roster.bench,roster.enemy,roster.tactics);
 result.autoMatchup=roster.automatic;
 result.startingFive=Object.fromEntries(SLOTS.map(k=>[k,{id:roster.ours[k].owned,name:roster.ours[k].name,year:roster.ours[k].year,cost:roster.ours[k].cost}]));
 result.teamCost=roster.teamCost;return result;
}

function positionFatigueLimit(p){return 5+p.stats[0]/20}
function positionFatigue(p,work){return Math.min(22,Math.max(0,work-positionFatigueLimit(p)*.65)*3)}
function fatiguedPositionPlayer(p,work){
 const penalty=positionFatigue(p,work);
 if(!penalty)return p;
 return {...p,contact:Math.max(1,p.contact-penalty),stats:p.stats.map((v,i)=>i===0?v:Math.max(1,v-penalty))};
}
function themeScore(f,theme){return theme==='contact'?f.contact:theme==='speed'?f.stats[5]:theme==='defense'?f.stats[2]:theme==='power'?f.pitch[3]:theme==='pitch'?(f.pitch[1]):theme==='history'?f.rarity*15:theme==='legend'||theme==='myth'?f.rarity*20:50}
const opponentCache=new WeakMap();
function opponent(s,catalog,gym,stage=CHALLENGERS){
 if(!opponentCache.has(catalog))opponentCache.set(catalog,new Map());const cache=opponentCache.get(catalog),key=gym+':'+stage;if(cache.has(key))return cache.get(key);
 const spec=gym>=GYMS.length?LEAGUE[gym-GYMS.length]:GYMS[gym],chosen=new Set(),out={};let spent=0;const cap=gym>=GYMS.length?spec.cap:stageCap(gym,stage);
 if(gym>=GYMS.length){
  for(let i=0;i<SLOTS.length;i++){
   const slot=SLOTS[i],name=spec.lineup[i],f=catalog.find(x=>x.name===name&&x.year===spec.year);assert(f,'Missing historical League player: '+name+' '+spec.year);
   // Adapt historical formations for this opponent only; collectible eligibility is unchanged.
   out[slot]={...f,pos:f.pos.includes(slot)?f.pos:[...f.pos,slot],cost:baseCost(f),shiny:false};spent+=baseCost(f);
  }
  assert(spent<=cap,'Historical League XI exceeds roster allowance: '+spec.name);
 }else{
 const draw={rng:(0x42b1f37d+Math.imul(gym+1,0x9e3779b9)+Math.imul(stage+1,0x85ebca6b))>>>0};
 for(let i=0;i<SLOTS.length;i++){
  const slot=SLOTS[i],pool=affordablePool(catalog,SLOTS.slice(i),chosen,cap-spent,0,f=>f.rarity<6);
  let f=pick(draw,pool),best=-Infinity;const share=(cap-spent)/(SLOTS.length-i);
  for(let j=0;j<(gym>=GYMS.length?220:gym>=ORIGINAL_GYMS?100:40);j++){const x=pick(draw,pool),v=strength(x)*(gym>=GYMS.length?1.2:gym>=ORIGINAL_GYMS?0.85:.55)+themeScore(x,spec.theme)*.25+random(draw)*12-Math.max(0,baseCost(x)-share)*.5;if(v>best){best=v;f=x}}
  chosen.add(f.person);spent+=baseCost(f);out[slot]={...f,cost:baseCost(f),shiny:false};
 }
 }
 // Later opponents use trained and upgraded variants, paying the same roster costs as players.
 if(gym>=ORIGINAL_GYMS){
  const leagueStage=gym-GYMS.length,advanced=leagueStage>=0,rank=advanced?leagueStage: gym-ORIGINAL_GYMS;
  // The Dream Team is already five Mythicals; stacking Brilliant and maximum training made it effectively unbeatable.
  const dreamTeam=advanced&&spec.name==='USA Dream Team 1992';
  const training=dreamTeam?0:advanced?Math.min(10,5+Math.floor(rank/2)):Math.floor((rank*4+stage)/9);
  let brilliant=dreamTeam?0:advanced?Math.max(0,Math.floor((rank-3)/2)):0,shiny=dreamTeam?0:advanced?Math.min(5,5+rank):Math.floor((rank*4+stage)/8);
  const ordered=SLOTS.slice().sort((a,b)=>out[b].rarity-out[a].rarity||strength(out[b])-strength(out[a]));
  for(const slot of ordered){
   const f=out[slot],b={shiny:false,brilliant:false,xp:xpForLevel(training?training*100:1)};
   if(brilliant&&f.rarity===5&&spent+BRILLIANT_COST_BONUS<=cap){b.shiny=true;b.brilliant=true;brilliant--;spent+=BRILLIANT_COST_BONUS}
   else if(shiny&&spent+5<=cap){b.shiny=true;shiny--;spent+=5}
   out[slot]={...f,shiny:b.shiny,brilliant:b.brilliant,cost:cost(f,b),stats:attributes(f,b),pitch:pitchStats(f,b),contact:trainedRating(f.contact,b)};
  }
 }
 cache.set(key,out);return out;
}
function play(s,home,away,orders=[BAT,BAT],maxInnings=18,homeBench={},awayTactics=DEFAULT_TACTICS,homeTactics=s.tactics||DEFAULT_TACTICS){
 const teams=[{...away},{...home}],tactics=[awayTactics,homeTactics],score=[0,0],shots=[0,0],logs=[],participants=new Set(),substitutions=[],entered=new Set(SLOTS.map(k=>home[k].person));let minutes=48;
 const stats=[0,1].map(()=>({rim:0,mid:0,three:0,rimMade:0,midMade:0,threeMade:0,turnovers:0,offRebounds:0,blocks:0,doubles:0,assists:0,freeThrows:0,byPlayer:{}}));
 const emit=(m,msg)=>logs.push(m+"' · "+msg+" · "+score[0]+"–"+score[1]);
 const average=(team,fn)=>SLOTS.reduce((a,k)=>a+fn(team[k]),0)/5;
 const threat=p=>.48*p.stats[1]+.25*p.stats[3]+.27*p.pitch[3];
 const starSlot=(team,selection)=>selection!=='auto'?selection:SLOTS.reduce((a,b)=>threat(team[b])>threat(team[a])?b:a);
 let focus=tactics.map((t,i)=>starSlot(teams[i],t.focus)),targets=tactics.map((t,i)=>starSlot(teams[1-i],t.target));
 const fresh=[Object.fromEntries(SLOTS.map(k=>[k,0])),Object.fromEntries(SLOTS.map(k=>[k,0]))];
 function fatigue(side,k,m){const p=teams[side][k],t=tactics[side],work=(m-fresh[side][k])*(1+(t.offense==='transition'?.16:0)+(t.defense==='press'?.22:0));return Math.max(0,work-14-p.stats[0]*.26)*.55}
 for(const p of Object.values(home))if(p.owned)participants.add(p.owned);
 emit(0,'You: '+OFFENSE[tactics[1].offense].name+' / '+DEFENSE[tactics[1].defense].name+'; opponent: '+OFFENSE[tactics[0].offense].name+' / '+DEFENSE[tactics[0].defense].name);
 for(const side of [0,1])if(tactics[side].defense==='double')emit(0,(side===1?'Your':'Opponent')+' double-team targets '+teams[1-side][targets[side]].name);
 const shotMix={balanced:[.45,.30,.25],perimeter:[.18,.43,.39],threes:[.15,.12,.73],inside:[.73,.19,.08],motion:[.43,.22,.35],isolation:[.42,.34,.24],transition:[.64,.15,.21]};
 const summarize=team=>({passing:average(team,p=>p.stats[4]),handling:average(team,p=>p.pitch[2]),speed:average(team,p=>p.stats[5]),perimeter:average(team,p=>p.stats[2]),rim:.43*team.C.pitch[1]+.30*team.PF.pitch[1]+.27*average(team,p=>p.pitch[1]),reb:average(team,p=>p.pitch[0])});
 let summaries=teams.map(summarize);
 function possession(side,m){
  const own=teams[side],opp=teams[1-side],o=tactics[side].offense,d=tactics[1-side].defense,T=stats[side],D=stats[1-side],target=targets[1-side];
  const {passing,handling,speed}=summaries[side],{speed:oppSpeed,perimeter,rim}=summaries[1-side];
  let turnover=.115+(perimeter-passing)*.0009+(60-handling)*.00065;
  if(d==='press')turnover+=.055+(oppSpeed-handling)*.0012;
  if(o==='transition')turnover+=.022+(60-speed)*.0006;
  if(o==='motion')turnover-=.018+(passing-60)*.00045;
  let k=weightedPick(s,SLOTS,k=>{const p=own[k];let w=Math.max(8,threat(p));if(o==='threes'||o==='perimeter')w*=Math.max(.15,p.pitch[3]/70)**2;if(o==='inside')w*=Math.max(.3,p.stats[3]/70)**2*(k==='PF'||k==='C'?1.5:1);if(o==='isolation')w*=k===focus[side]?5:.62;if(o==='motion')w=.5*w+35;if(o==='transition')w*=Math.max(.25,p.stats[5]/70);return w});
  let p=own[k],trapped=d==='double'&&k===target,open=d==='double'&&!trapped;
  if(trapped){D.doubles++;turnover+=.045;if(random(s)<clamp(.24+passing*.0035+(o==='motion'?.13:o==='isolation'?-.085:0),.12,.83)){
    k=weightedPick(s,SLOTS.filter(x=>x!==target),x=>Math.max(8,own[x].pitch[3]+own[x].stats[3]));p=own[k];open=true;trapped=false;turnover-=.025;
    if(D.doubles%8===1)emit(m,'Double-team beaten: '+p.name+' gets an open look');
  }}
  if(random(s)<clamp(turnover,.025,.32)){T.turnovers++;return}
  const [rw,mw,tw]=shotMix[o],weights=[rw*Math.max(.2,p.stats[3]/70),mw*Math.max(.25,p.stats[1]/70),tw*Math.max(.055,p.pitch[3]/70)**1.5];
  const type=weightedPick(s,[0,1,2],i=>weights[i]),key=['rim','mid','three'][type],matchup=opp[k],tired=fatigue(side,k,m);
  let contest=(type===0?.55*rim+.45*matchup.stats[2]:.50*perimeter+.50*matchup.stats[2])-fatigue(1-side,k,m)*.45;
  if(d==='rim')contest+=type===0?19:type===2?-13:-5;
  if(d==='perimeter')contest+=type===0?-12:type===2?18:13;
  if(d==='zone')contest+=type===0?15:type===1?4:-10;
  if(d==='press')contest-=type===0?8:4;
  if(trapped)contest+=26;if(open)contest-=14;
  const skill=type===0?p.stats[3]:type===1?p.stats[1]:p.pitch[3];
  let chance=[.55,.43,.34][type]+(skill-65)*[.0044,.0042,.0048][type]-(contest-65)*.0033-tired*.0022;
  if(o==='motion')chance+=.014+(passing-55)*.0007;
  if(o==='isolation'&&k===focus[side])chance+=.012;
  if(o==='transition'&&type===0)chance+=.018+(speed-oppSpeed)*.0013;
  if(o==='perimeter'&&type!==0)chance+=.012+(passing-55)*.00045;
  if(o==='inside'&&type===0)chance+=.012;
  if(o==='threes'&&type===2)chance+=.012;
  if(type===0&&(d==='rim'||d==='zone')&&random(s)<clamp((rim-30)*.0011,.005,.12)){D.blocks++;chance=0}
  shots[side]++;T[key]++;const line=T.byPlayer[p.person]||(T.byPlayer[p.person]={name:p.name,attempts:0,points:0});line.attempts++;
  function points(n){score[side]+=n;line.points+=n}
  if(random(s)<(chance===0?0:clamp(chance,.08,.84))){T[key+'Made']++;points(type===2?3:2);if(o==='motion'||open||random(s)<.45)T.assists++;if(shots[side]%6===0||m>46)emit(m,p.name+(type===2?' hits a three!':type===0?' finishes at the rim!':' hits a jumper!'))}
  else if(type===0&&chance!==0&&random(s)<.15){for(let i=0;i<2;i++)if(random(s)<clamp(p.contact/100,.18,.98)){points(1);T.freeThrows++}}
  else {const reb=summaries[side].reb,defReb=summaries[1-side].reb;if(random(s)<clamp(.21+(reb-defReb)*.003+(o==='inside'?.06:0)-(d==='zone'?.035:0),.05,.48)){T.offRebounds++;if(random(s)<.43){points(2);T.rim++;T.rimMade++;shots[side]++;line.attempts++}}}
 }
 function phase(m){
  if(m===24){for(const k of SLOTS){const p=teams[1][k],b=(homeBench[k]||[]).find(x=>!entered.has(x.person));if(b&&(homeTactics===s.tactics?positionAbility(b)+12>=positionAbility(p):matchupRating(b,homeTactics,k)+12>=matchupRating(p,homeTactics,k))){teams[1][k]=b;fresh[1][k]=m;entered.add(b.person);if(b.owned)participants.add(b.owned);substitutions.push({minute:m,slot:k,out:p.owned,in:b.owned});emit(m,b.name+' checks in')}}focus=tactics.map((t,i)=>starSlot(teams[i],t.focus));targets=tactics.map((t,i)=>starSlot(teams[1-i],t.target));summaries=teams.map(summarize)}
  for(const side of [0,1]){possession(side,m);if(tactics[side].offense==='transition'&&random(s)<.065)possession(side,m)}
 }
 for(let q=1;q<=96;q++){phase(q/2);if(q%24===0)emit(q/2,'End of quarter '+q/24)}
 const bonus=Number.isInteger(s.flickBonus)?clamp(s.flickBonus,0,5):0;delete s.flickBonus;if(bonus){score[1]+=bonus;emit(48,'Flick challenge: +'+bonus+' free throws')}
 if(score[0]===score[1]&&maxInnings>9){for(let ot=0;ot<5&&score[0]===score[1];ot++){minutes+=5;for(let n=0;n<10;n++)phase(minutes-5+n/2);emit(minutes,'Overtime '+(ot+1))}if(score[0]===score[1])score[random(s)<.5?0:1]++}
 emit(minutes,'Final buzzer');return {away:score[0],home:score[1],minutes,penalties:null,shots,logs,participants:[...participants],substitutions,tactics:{home:{...tactics[1]},away:{...tactics[0]}},boxScore:{away:stats[0],home:stats[1]},won:score[1]>score[0],draw:score[0]===score[1]};
}
function gymPool(catalog,gym){return catalog.filter(f=>f.rarity<6)}
function recordGymResult(next,catalog,gym,result,stage,teamCost){
 let reward=0,prize=null,cleared=false,firstClear=false;
 if(result.won){
  next.wins++;
  if(stage===CHALLENGERS){
   cleared=true;firstClear=!next.badges.includes(gym);next.gymProgress[gym]=0;
   reward=80+gym*25+Math.min(100,result.home/2)+Math.max(0,stageCap(gym,stage)-teamCost);
   if(gym>=ORIGINAL_GYMS)reward+=100*(gym-ORIGINAL_GYMS+1);
   if(firstClear){next.badges.push(gym);reward+=GYMS[gym].firstBP??0;prize=grant(next,drawForm(next,gymPool(catalog,gym),GYMS[gym].reward))}
  }else{next.gymProgress[gym]=stage+1;reward=40+gym*12+Math.min(60,result.home/3)+40*Math.max(0,gym-ORIGINAL_GYMS+1)}
 }else if(!result.draw){next.losses++;reward=15+Math.min(40,result.home/2)}
 else reward=25;
 reward=Math.floor(reward);next.bp+=reward;return {reward,prize:prize?.id||null,cleared,firstClear};
}
function battle(s,catalog,gym){return resolveGym(s,catalog,gym,null)}
function resolveGym(s,catalog,gym,batch){
 assert(Number.isInteger(gym)&&gym>=0&&gym<GYMS.length,'Unknown gym');
 assert(gym===0||s.badges.includes(gym-1),'Defeat the previous gym first');if(!batch)validate(s,catalog);
 const next=batch?s:migrate(s),stage=gymStage(next,gym),roster=matchRoster(next,catalog,batch,gym,stage),theirs=opponent(next,catalog,gym,stage);
 const result=playMatch(next,roster,theirs,18),progression=recordGymResult(next,catalog,gym,result,stage,roster.teamCost);awardXP(next,result,batch);
 next.last={...result,gym,stage,...progression,opponent:Object.fromEntries(SLOTS.map(k=>[k,{name:theirs[k].name,year:theirs[k].year}]))};
 next.lastGym=clone(next.last);
 
 if(!batch)validate(next,catalog);return next;
}
function highestGym(s){let g=0;while(g<GYMS.length-1&&s.badges.includes(g))g++;return g}
function stageDuration(gym,stage){
 const total=RUN_SECONDS[gym]*1000;
 // 20%, 20%, 25%, 35%: all four durations sum exactly to the advertised run time.
 return Math.round([total*.2,total*.2,total*.25,total*.35][stage]);
}
function idleGym(s){return s.idle.mode==='highest'?highestGym(s):s.idle.gym}
function beginIdle(s,catalog,mode,gym,now){
 assert(['highest','farm','single'].includes(mode),'Invalid auto mode');assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');validate(s,catalog);
 const next=migrate(s);if(mode==='highest')gym=highestGym(next);
 assert(Number.isInteger(gym)&&gym>=0&&gym<=highestGym(next),'Gym locked');
 if(mode==='farm')assert(next.badges.includes(gym),'Clear this gym before farming');
 next.idle={...emptyIdle(),mode,gym,due:now+stageDuration(gym,gymStage(next,gym))};return next;
}
function stopIdle(s){const next=migrate(s);next.idle.mode='off';next.idle.due=0;return next}
function restartIdle(s,now){const next=migrate(s);if(next.idle.mode!=='off'){const gym=idleGym(next);next.idle.due=now+stageDuration(gym,gymStage(next,gym))}if(next.leagueIdle.active)next.leagueIdle.due=now+leagueDuration(next.league.stage);if(next.estate.defending)next.estate.defenseDue=now+defenseDuration(next.estate);return next}
function beginLeagueIdle(s,catalog,now){
 assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');validate(s,catalog);
 assert(leagueUnlocked(s)&&s.league.wins>=LEAGUE_AUTO_WINS,'Win 20 League matches to unlock automation');
 const next=migrate(s);if(next.leagueIdle.active)return next;
 next.leagueIdle={...emptyLeagueIdle(),active:true,due:now+leagueDuration(next.league.stage)};return next;
}
function stopLeagueIdle(s){const next=migrate(s);next.leagueIdle.active=false;next.leagueIdle.due=0;return next}
function stopAllIdle(s){const next=stopAutoWager(stopLeagueIdle(stopIdle(s)),'Stopped');next.estate.defending=false;next.estate.defenseDue=0;next.estate.producing=false;next.estate.factoryDue=0;next.estate.shinyProducing=false;next.estate.shinyDue=0;return next}
function titleRewardTiers(title,legacy=false){assert(Number.isSafeInteger(title)&&title>0,'Invalid title');return (legacy?LEGACY_TITLE_INTERVALS:TITLE_INTERVALS).map((n,t)=>title%n===0?t:-1).filter(t=>t>=0)}
const tierGroups=new WeakMap();
function exactTierDraw(s,catalog,tier){
 if(!tierGroups.has(catalog)){
  const maps=Array.from({length:7},()=>new Map());
  for(const f of catalog){const m=maps[f.rarity];if(!m.has(f.person))m.set(f.person,[]);m.get(f.person).push(f)}
  tierGroups.set(catalog,maps.map(m=>[...m.values()]));
 }
 const groups=tierGroups.get(catalog)[tier];assert(groups.length,'Missing exact rarity');
 return weightedPick(s,pick(s,groups),f=>qualityWeight(f,tier));
}
function grantLeagueShinies(next,catalog,limit=100){
 const prizes=[];
 next.league.shinyRewardedTitles??=0;
 for(let count=0;next.league.shinyRewardedTitles<next.league.titles&&count<limit;count++){
  const title=next.league.shinyRewardedTitles+1;
  const tier=weightedPick(next,[0,1,2,3,4,5],t=>SHINY_FACTORY_WEIGHTS[t]);
  const b=grant(next,exactTierDraw(next,catalog,tier));b.shiny=true;
  next.league.shinyRewardedTitles=title;
  prizes.push({id:b.id,tier,title,guaranteedShiny:true});
 }
 if(prizes.length){next.inventoryHistory.unshift({kind:'league-title-shinies',from:prizes[0].title,to:prizes.at(-1).title,received:prizes.map(p=>p.id)});next.inventoryHistory=next.inventoryHistory.slice(0,100)}
 return prizes;
}
function grantTitleRewards(next,catalog,limit=100){
 const prizes=[];
 for(let count=0;next.league.rewardedTitles<next.league.titles&&count<limit;count++){
  const title=++next.league.rewardedTitles;
  for(const tier of titleRewardTiers(title,title<=(next.legacyTitleThrough??0))){
   const b=grant(next,exactTierDraw(next,catalog,tier));
   prizes.push({id:b.id,tier,title});
  }
 }
 if(prizes.length){
  next.inventoryHistory.unshift({kind:'league-title-rewards',from:prizes[0].title,to:prizes.at(-1).title,received:prizes.map(p=>p.id)});
  next.inventoryHistory=next.inventoryHistory.slice(0,100);
 }
 return prizes.concat(grantLeagueShinies(next,catalog,limit));
}
function estateCommand(s,catalog,action,now,tier=0){
 assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');assert(estateUnlocked(s),'Win the League before opening your gym');
 const next=migrate(s),e=next.estate;
 function pay(bp){assert(next.bp>=bp,'Not enough BP');next.bp-=bp}
 if(action==='open'){assert(!e.level,'Gym already open');validate(next,catalog);e.level=1;e.defending=true;e.defenseDue=now+defenseDuration(e)}
 else{assert(e.level>0,'Open your gym first');
  if(action==='upgrade-gym'){assert(e.level<MAX_GYM_LEVEL,'Gym fully upgraded');pay(GYM_UPGRADE_COST[e.level]);e.level++;if(e.defending)e.defenseDue=now+defenseDuration(e)}
  else if(action==='defend'){validate(next,catalog);if(!e.defending){e.defending=true;e.defenseDue=now+defenseDuration(e)}}
  else if(action==='pause-defense'){e.defending=false;e.defenseDue=0}
  else if(action==='upgrade-factory'){assert(e.factoryLevel<6,'Factory fully upgraded');pay(FACTORY_UPGRADE_COST[e.factoryLevel]);e.factoryLevel++;if(e.factoryLevel===1){e.factoryTier=0;e.producing=true;e.factoryDue=now+factoryDuration(e)}}
  else if(action==='set-tier'){assert(Number.isInteger(tier)&&tier>=0&&tier<e.factoryLevel,'Factory tier locked');if(e.factoryTier!==tier){e.factoryTier=tier;if(e.producing)e.factoryDue=now+factoryDuration(e)}}
  else if(action==='produce'){assert(e.factoryLevel>0,'Build factory first');if(!e.producing){e.producing=true;e.factoryDue=now+factoryDuration(e)}}
  else if(action==='pause-factory'){e.producing=false;e.factoryDue=0}
  else if(action==='build-shiny'){assert(!e.shinyBuilt,'Shiny factory already built');pay(SHINY_FACTORY_COST);e.shinyBuilt=true;e.shinyProducing=true;e.shinyDue=now+SHINY_FACTORY_MS}
  else if(action==='resume-shiny'){assert(e.shinyBuilt,'Build Shiny factory first');if(!e.shinyProducing){e.shinyProducing=true;e.shinyDue=now+SHINY_FACTORY_MS}}
  else if(action==='pause-shiny'){e.shinyProducing=false;e.shinyDue=0}
  else throw Error('Unknown facility action');
 }
 validate(next,catalog,false,true);return next;
}
function defenseBattle(s,catalog){return resolveDefense(s,catalog,null)}
function resolveDefense(s,catalog,batch){
 const next=batch?s:migrate(s),e=next.estate;assert(e.level&&e.defending,'Gym defense inactive');if(!batch)validate(next,catalog);
 // A rotating set of actual AI rosters from advanced gyms and League champions.
 const ceiling=Math.min(GYMS.length+LEAGUE.length-1,5+Math.floor(e.level*0.6)),floor=Math.max(0,ceiling-3),g=floor+Math.floor(random(next)*(ceiling-floor+1)),stage=g>=GYMS.length?CHALLENGERS:Math.floor(random(next)*STAGES);
 const theirs=opponent(next,catalog,g,stage),roster=matchRoster(next,catalog,batch,g,stage),result=playMatch(next,roster,theirs,9);
 awardXP(next,result,batch);e.defenses++;if(result.won)e.wins++;else if(result.draw)e.draws++;else e.losses++;
 const reward=(result.won?100:result.draw?50:25)*e.level;e.earned+=reward;next.bp+=reward;
 next.lastDefense={...result,estate:true,gym:g<GYMS.length?g:GYMS.length-1,challenger:g<GYMS.length?GYMS[g].name:LEAGUE[g-GYMS.length].name,reward,prize:null};
 if(!batch)validate(next,catalog);return next;
}
function produceBobblehead(next,catalog){
 const e=next.estate;assert(e.producing&&e.factoryLevel>e.factoryTier,'Factory inactive');
 const b=grant(next,exactTierDraw(next,catalog,e.factoryTier));e.produced++;e.lastProduced=b.id;
 next.inventoryHistory.unshift({kind:'factory',tier:e.factoryTier,received:b.id,form:b.form});next.inventoryHistory=next.inventoryHistory.slice(0,100);return b;
}
function produceShiny(next,catalog){
 const e=next.estate;assert(e.shinyBuilt&&e.shinyProducing,'Shiny factory inactive');
 const tier=weightedPick(next,[0,1,2,3,4,5],t=>SHINY_FACTORY_WEIGHTS[t]);
 const b=grant(next,exactTierDraw(next,catalog,tier));b.shiny=true;e.shinyProduced++;e.lastShiny=b.id;
 next.mergeNotices.push({seq:++next.noticeSeq,kind:'shiny-factory',form:b.form,shiny:true,received:b.id,slot:null});
 next.inventoryHistory.unshift({kind:'shiny-factory',tier,received:b.id,form:b.form});next.inventoryHistory=next.inventoryHistory.slice(0,100);return b;
}
// A future deadline beyond a day belongs to the old weekly cycle.
// Preserve progress, but never invent retroactive rewards for an unfinished cycle.
function repairShinyDeadline(s,now){
 assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');
 const e=s.estate;
 if(!e?.shinyBuilt||!e.shinyProducing||!Number.isSafeInteger(e.shinyDue)||e.shinyDue<=now+SHINY_FACTORY_MS)return s;
 const next=clone(s);
 next.estate.shinyDue=Math.max(now,Math.min(now+SHINY_FACTORY_MS,e.shinyDue-6*86400000));
 return next;
}
function tick(s,catalog,now,maxBattles=64){
 assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');
 s=repairShinyDeadline(s,now);
 if(s.leagueIdle?.active&&s.leagueIdle.instantFinals!==true)s=migrate(s);
 const pending=(s.league?.rewardedTitles??0)<(s.league?.titles??0)||(s.league?.shinyRewardedTitles??0)<(s.league?.titles??0),gymDue=s.idle?.mode!=='off'&&s.idle?.due<=now,leagueDue=s.leagueIdle?.active&&s.leagueIdle.due<=now,defenseDue=s.estate?.defending&&s.estate.defenseDue<=now,factoryDue=s.estate?.producing&&s.estate.factoryDue<=now,shinyDue=s.estate?.shinyProducing&&s.estate.shinyDue<=now,wagerDue=s.autoWager?.active&&s.autoWager.due<=now;
 if(!pending&&!gymDue&&!leagueDue&&!defenseDue&&!factoryDue&&!shinyDue&&!wagerDue)return {state:s,completed:0,gymCompleted:0,leagueCompleted:0,defenseCompleted:0,factoryCompleted:0,shinyCompleted:0,wagerCompleted:0,rewardCount:0,more:false};
 let next=migrate(s),completed=0,gymCompleted=0,leagueCompleted=0,defenseCompleted=0,factoryCompleted=0,shinyCompleted=0,wagerCompleted=0;
 const rewards=grantTitleRewards(next,catalog);let rewardCount=rewards.length;
 function result(more){return {state:next,completed,gymCompleted,leagueCompleted,defenseCompleted,factoryCompleted,shinyCompleted,wagerCompleted,rewardCount,more}}
 if(next.league.rewardedTitles<next.league.titles||next.league.shinyRewardedTitles<next.league.titles)return result(true);
 const teamCost=validate(next,catalog,false,true),batch={teamCost,dirty:true,size:-1};
 if(teamCost>allowance(next)){
  next=stopAutoWager(stopLeagueIdle(stopIdle(next)),'Lineup exceeds allowance');next.estate.defending=false;next.estate.defenseDue=0;
 }
 const cutoff=now-OFFLINE_MS;
 if(next.autoWager?.active&&next.autoWager.due<cutoff)next.autoWager.due=cutoff+AUTO_WAGER_MS;
 if(next.idle.mode!=='off'&&next.idle.due<cutoff)next.idle.due=cutoff+stageDuration(idleGym(next),gymStage(next,idleGym(next)));
 if(next.leagueIdle.active&&next.leagueIdle.due<cutoff)next.leagueIdle.due=cutoff+leagueDuration(next.league.stage);
 if(next.estate.defending&&next.estate.defenseDue<cutoff)next.estate.defenseDue=cutoff+defenseDuration(next.estate);
 if(next.estate.producing&&next.estate.factoryDue<cutoff)next.estate.factoryDue=cutoff+factoryDuration(next.estate);
 // Shiny production preserves the full saved deadline; overdue items settle in bounded batches.
 function deadlines(){return [next.idle.mode==='off'?Infinity:next.idle.due,next.leagueIdle.active?next.leagueIdle.due:Infinity,next.estate.defending?next.estate.defenseDue:Infinity,next.estate.producing?next.estate.factoryDue:Infinity,next.estate.shinyProducing?next.estate.shinyDue:Infinity,next.autoWager?.active?next.autoWager.due:Infinity]}
 while(completed<maxBattles){
  const ds=deadlines(),due=Math.min(...ds);if(due>now)break;
  // Stable priority at simultaneous deadlines: gym, League, defense, factory.
  switch(ds.indexOf(due)){
   case 0:{
    const i=next.idle,gym=idleGym(next),duration=stageDuration(gym,gymStage(next,gym));
    next=resolveGym(next,catalog,gym,batch);
    next.idle={...i,battles:i.battles+1,wins:i.wins+Number(next.last.won),earned:i.earned+next.last.reward,elapsed:i.elapsed+duration};gymCompleted++;
    if(i.mode==='single'){next.idle.mode='off';next.idle.due=0}
    else{const g=idleGym(next);next.idle.due=due+stageDuration(g,gymStage(next,g))}
    break;
   }
   case 1:{
    const i=next.leagueIdle,duration=leagueDuration(next.league.stage);next=resolveLeague(next,catalog,true,batch);rewardCount+=next.lastLeague.prizes?.length??0;
    next.leagueIdle={...i,due:due+leagueDuration(next.league.stage),battles:i.battles+1,wins:i.wins+Number(next.lastLeague.won),earned:i.earned+next.lastLeague.reward,elapsed:i.elapsed+duration};leagueCompleted++;break;
   }
   case 2:next=resolveDefense(next,catalog,batch);next.estate.defenseDue=due+defenseDuration(next.estate);defenseCompleted++;break;
   case 3:produceBobblehead(next,catalog);next.estate.factoryDue=due+factoryDuration(next.estate);factoryCompleted++;break;
   case 4:produceShiny(next,catalog);next.estate.shinyDue=due+SHINY_FACTORY_MS;shinyCompleted++;break;
   case 5:{
    const a=next.autoWager,r=autoWagerBatch(next,catalog,a.tier,1);next=r.state;
    const active=!r.exhausted&&r.battles>0;
    next.autoWager={...a,active,due:active?due+AUTO_WAGER_MS:0,battles:a.battles+r.battles,wins:a.wins+r.wins,losses:a.losses+r.losses,draws:a.draws+r.draws,shinies:a.shinies+r.shinies,reason:active?'':'No eligible duplicates remain'};
    wagerCompleted+=r.battles;batch.teamCost=validate(next,catalog,false,true);batch.dirty=true;break;
   }
  }
  completed++;
 }
 validate(next,catalog,false,true);return result(Math.min(...deadlines())<=now);
}
function leagueBattle(s,catalog,automatic=false){return resolveLeague(s,catalog,automatic,null)}
function resolveLeague(s,catalog,automatic,batch){
 assert(leagueUnlocked(s),'Earn the first '+ORIGINAL_GYMS+' gym badges to enter the BasketMon League');
 if(!batch)validate(s,catalog);const next=batch?s:migrate(s);
 assert(automatic?next.leagueIdle.active&&next.league.wins>=LEAGUE_AUTO_WINS:!next.leagueIdle.active,'Stop League auto-challenge before a manual match');
 assert(next.league.rewardedTitles===next.league.titles&&next.league.shinyRewardedTitles===next.league.titles,'Claim pending title rewards first');
 const stage=next.league.stage,spec=LEAGUE[stage],theirs=opponent(next,catalog,GYMS.length+stage,CHALLENGERS),roster=matchRoster(next,catalog,batch,GYMS.length+stage);
 const result=playMatch(next,roster,theirs,18);awardXP(next,result,batch);let reward=leagueReward(stage,result),title=false,prizes=[];
 if(result.won){
  next.wins++;next.league.wins++;
  if(stage===LEAGUE.length-1){title=true;next.league.titles++;next.league.stage=0;if(next.league.titles===1)reward+=15000;prizes=grantTitleRewards(next,catalog)}else next.league.stage++;
 }else if(!result.draw){next.losses++;next.league.losses++}
 next.bp+=reward;next.last={...result,gym:GYMS.length-1,league:true,leagueStage:stage,champion:spec.name,reward,title,prize:null,prizes,opponent:Object.fromEntries(SLOTS.map(k=>[k,{name:theirs[k].name,year:theirs[k].year}]))};
 next.lastLeague=clone(next.last);
 if(!batch)validate(next,catalog);return next;
}
function wagerPrize(s,catalog,f){
 const compatible=x=>x.person!==f.person&&x.pos.some(p=>f.pos.includes(p));
 const upgrade=f.rarity<5&&random(s)<WAGER_UPGRADE[f.rarity];
 let tier=f.rarity+Number(upgrade),pool=catalog.filter(x=>x.rarity===tier&&compatible(x));
 if(!pool.length){tier=f.rarity;pool=catalog.filter(x=>x.rarity===tier&&compatible(x))}
 assert(pool.length,'No eligible wager reward');
 return grant(s,drawForm(s,pool,tier));
}
function wagerCandidates(s,catalog){
 const forms=index(catalog),used=new Set(Object.values(s.lineup)),counts=Array.from({length:7},()=>new Map());
 for(const b of s.collection){const f=forms.get(b.form),row=counts[f.rarity];for(const p of new Set(f.pos))row.set(p,(row.get(p)||0)+1)}
 return s.collection.filter(b=>{const f=forms.get(b.form);return f.rarity<6&&!b.brilliant&&!used.has(b.id)&&f.pos.some(p=>(counts[f.rarity].get(p)||0)>1)});
}
// Random stakes must be spare copies of an identity still represented in the collection.
function randomWagerPools(s,catalog,eligible=wagerCandidates(s,catalog)){
 const pools=Array.from({length:6},()=>[]);
 if(s.badges.length<4)return pools;
 const forms=index(catalog),counts=new Map();
 for(const b of s.collection){const p=forms.get(b.form).person;counts.set(p,(counts.get(p)||0)+1)}
 for(const b of eligible){const f=forms.get(b.form);if(!b.shiny&&!b.brilliant&&counts.get(f.person)>1)pools[f.rarity].push(b)}
 return pools;
}
function randomWagerPlan(s,catalog,tier){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Invalid wager tier');
 const pool=randomWagerPools(s,catalog)[tier];
 if(!pool.length)return null;
 const rng={rng:s.rng},b=pick(rng,pool);
 return {id:b.id,tier,rng:rng.rng};
}
function repeatWagerPlan(s,catalog,previous=s.lastWager){
 if(!previous?.wager||s.badges.length<4||!Number.isInteger(previous.stakeTier)||previous.stakeTier<0||previous.stakeTier>=6)return null;
 const tier=previous.stakeTier,forms=index(catalog);
 if(!previous.lost){
  const retained=wagerCandidates(s,catalog).find(b=>b.id===previous.wager&&forms.get(b.form).rarity===tier);
  if(retained)return {id:retained.id,tier,rng:s.rng};
 }
 return randomWagerPlan(s,catalog,tier);
}
function randomWager(s,catalog,tier,expectedId,bonus=0){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Invalid wager tier');
 const pool=randomWagerPools(s,catalog)[tier];
 // The preview already chose the card. Do not select another card after free throws.
 assert(pool.some(b=>b.id===expectedId),'Confirmed stake is no longer eligible');
 const rng={rng:s.rng};random(rng);
 return wager({...s,rng:rng.rng},catalog,expectedId,bonus);
}
function repeatWager(s,catalog,expectedId,bonus=0,confirmedTier=s.lastWager?.stakeTier){
 assert(Number.isInteger(confirmedTier)&&confirmedTier>=0&&confirmedTier<6,'Invalid wager tier');
 const previous=s.lastWager;
 if(previous&&!previous.lost&&previous.wager===expectedId&&previous.stakeTier===confirmedTier&&wagerCandidates(s,catalog).some(b=>b.id===expectedId&&index(catalog).get(b.form).rarity===confirmedTier)){
  return wager(s,catalog,expectedId,bonus);
 }
 return randomWager(s,catalog,confirmedTier,expectedId,bonus);
}
// Saved scheduler: one wager per 10-second deadline, online or on return.
const AUTO_WAGER_MS=10000;
function beginAutoWager(s,catalog,tier,now){assert(Number.isSafeInteger(now)&&now>=0,'Invalid time');validate(s,catalog);assert(!s.autoWager?.active,'Stop the current auto wager first');assert(randomWagerPlan(s,catalog,tier),'No eligible duplicate of this rarity remains');const next=migrate(s);next.autoWager={active:true,tier,due:now+AUTO_WAGER_MS,battles:0,wins:0,losses:0,draws:0,shinies:0,reason:''};return next}
function stopAutoWager(s,reason='Stopped'){const next=migrate(s);if(next.autoWager?.active)next.autoWager={...next.autoWager,active:false,due:0,reason};return next}
function autoWagerBatch(s,catalog,tier,limit=1){
 assert(Number.isInteger(tier)&&tier>=0&&tier<6,'Invalid wager tier');
 assert(Number.isInteger(limit)&&limit>=1&&limit<=8,'Invalid wager batch');
 assert(s.badges.length>=4,'Wager battles unlock after four gyms');
 let next=s,battles=0,wins=0,losses=0,draws=0,shinies=0,exhausted=false;
 while(battles<limit){
  const plan=randomWagerPlan(next,catalog,tier);
  if(!plan){exhausted=true;break}
  const priorSeq=next.noticeSeq??next.autoMergeCount??0;
  next=wager({...next,rng:plan.rng},catalog,plan.id);
  const result=next.lastWager;
  battles++;wins+=Number(result.won);draws+=Number(result.draw);losses+=Number(result.lost);
  const prize=next.collection.find(b=>b.id===result.prize);
  if(prize?.shiny)shinies++;
  let more;
  do{const merged=settleAutoMerges(next,catalog,256);next=merged.state;more=merged.more}while(more);
  // All rewards generated by automatic wagers are silent, including Shiny exchanges.
  const generated=next.mergeNotices.filter(n=>n.seq>priorSeq);
  shinies+=generated.filter(n=>n.shiny).length;
  next.mergeNotices=next.mergeNotices.filter(n=>n.seq<=priorSeq);
 }
 if(!exhausted)exhausted=!randomWagerPools(next,catalog)[tier].length;
 validate(next,catalog,false,true);
 return {state:next,battles,wins,losses,draws,shinies,exhausted};
}
function wager(s,catalog,id,flickBonus=0){
 assert(s.badges.length>=4,'Wager battles unlock after four gyms');
 const b=wagerCandidates(s,catalog).find(x=>x.id===id);assert(b,'Wager requires a spare and comparable replacement; active roster protected');
 validate(s,catalog);const next=migrate(s),f=index(catalog).get(b.form),gym=Math.min(next.badges.length-1,GYMS.length-1),roster=matchRoster(next,catalog,null,gym,CHALLENGERS,id),theirs=opponent(next,catalog,gym);
 assert(Number.isInteger(flickBonus)&&flickBonus>=0&&flickBonus<=5,'Invalid free throw bonus');next.flickBonus=flickBonus;const result=playMatch(next,roster,theirs,18);awardXP(next,result);let prize=null;
 if(result.won){next.wins++;prize=wagerPrize(next,catalog,f)}
 else if(!result.draw){next.losses++;next.collection=next.collection.filter(x=>x.id!==id)}
 next.last={...result,gym,reward:0,prize:prize?.id||null,wager:id,stakeTier:f.rarity,upgraded:!!prize&&index(catalog).get(prize.form).rarity>f.rarity,lost:!result.won&&!result.draw,opponent:Object.fromEntries(SLOTS.map(k=>[k,{name:theirs[k].name,year:theirs[k].year}]))};
 next.lastWager=clone(next.last);
 validate(next,catalog);return next;
}
const api={OFFENSE,DEFENSE,DEFAULT_TACTICS,setTactics,setAutoMatchup,matchupPlan,matchupRoster,opponentTactics,leagueUnlocked,SHINY_DENOMINATOR,ORIGINAL_GYMS,BASE_MAX_ALLOWANCE,MAX_ALLOWANCE,ALLOWANCE_TITLES,leagueReward,SLOTS,BAT,RARITY,PRICES,GYMS,SHINY_COUNTS,BRILLIANT_COST_BONUS,MAX_ABILITY,setFusionReserve,shinyFusionPlan,shinyFusion,autoCandidates,planAutoMerge,settleAutoMerges,acknowledgeMerge,MAX_LEVEL,MAX_XP,abilityBand,trainedRating,SHINY_FACTORY_COST,SHINY_FACTORY_MS,SHINY_FACTORY_WEIGHTS,produceShiny,repairShinyDeadline,xpForLevel,levelOf,trainingBonus,awardXP,MAX_GYM_LEVEL,GYM_UPGRADE_COST,FACTORY_UPGRADE_COST,FACTORY_MS,estateUnlocked,maxAllowance,estateCommand,defenseDuration,factoryDuration,defenseBattle,produceBobblehead,TITLE_INTERVALS,WAGER_UPGRADE,LEAGUE_AUTO_WINS,LEAGUE_BATTLE_MS,leagueDuration,titleRewardTiers,grantTitleRewards,grantLeagueShinies,beginLeagueIdle,stopLeagueIdle,stopAllIdle,wagerPrize,MERGE_COUNTS,SELL_BP,duplicateCandidates,mergePreview,mergeBobbleheads,sellPrice,sellBobblehead,pageSalePlan,sellPage,raritySalePlan,sellRarity,mythicalVariantSalePlan,sellMythicalVariants,RUN_SECONDS,LEAGUE,OFFLINE_MS,highestGym,stageDuration,idleGym,beginIdle,stopIdle,restartIdle,tick,leagueBattle,FLOORS,PACK_WEIGHTS,CHALLENGERS,STAGES,strength,baseCost,qualityWeight,gymStage,stageName,stageCap,migrate,rebalanceLegacy,recordGymResult,opponent,allowance,cost,attributes,pitchStats,index,create,validate,PACK_QUANTITIES,openPack,openPacks,openBulkPacks,assign,setOrder,team,positionAbility,benchCandidates,positionFatigueLimit,positionFatigue,play,battle,wagerCandidates,randomWagerPools,randomWagerPlan,repeatWagerPlan,randomWager,repeatWager,AUTO_WAGER_MS,beginAutoWager,stopAutoWager,autoWagerBatch,wager};
if(typeof module!=='undefined')module.exports=api;root.BasketMon=api;
})(globalThis);
