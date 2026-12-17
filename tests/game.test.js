const test=require('node:test'),assert=require('node:assert/strict'),M=require('../app/src/main/assets/game'),C=require('../app/src/main/assets/catalog');test('catalog and roster',()=>{assert.equal(C.filter(f=>f.rarity===6).length,5);assert.equal(new Set(C.map(f=>f.id)).size,C.length);for(let n=0;n<60;n++){const s=M.create(n,C);assert.equal(Object.keys(s.lineup).length,5);assert.equal(s.collection.length,10);M.validate(s,C);assert.equal(Object.keys(M.benchCandidates(s,C)).length,5);}});test('all opponents and basketball simulation',()=>{let s=M.create(123,C);for(let i=0;i<M.GYMS.length+M.LEAGUE.length;i++){const o=M.opponent(s,C,i);assert.equal(Object.keys(o).length,5);const r=M.play(s,M.team(s,C),o);assert.ok(r.home+r.away>50);assert.notEqual(r.home,r.away);}});test('packs and GOAT protections',()=>{let s=M.create(4,C);s.bp=100000000;const r=M.openPacks(s,C,5,1000);assert.equal(r.bobbles.length,1000);const goat=C.find(f=>f.rarity===6),b={id:String(r.state.nextId++),form:goat.id,shiny:false,xp:0};r.state.collection.push(b);assert.throws(()=>M.sellBobblehead(r.state,C,b.id));assert.ok(!M.wagerCandidates(r.state,C).some(x=>x.id===b.id));assert.equal(M.raritySalePlan(r.state,C,6).items.length,0);});test('manual bonus is consumed',()=>{const s=M.create(8,C),o=M.opponent(s,C,0),a={...s},b={...s,flickBonus:5};const r=M.play(a,M.team(s,C),o,[M.BAT,M.BAT],9),q=M.play(b,M.team(s,C),o,[M.BAT,M.BAT],9);assert.equal(q.home,r.home+5);assert.equal(b.flickBonus,undefined);});
 test('tactics are saved, validated and change shot mix',()=>{let s=M.create(123,C);assert.deepEqual(s.tactics,M.DEFAULT_TACTICS);let old={...s};delete old.tactics;assert.deepEqual(M.migrate(old).tactics,M.DEFAULT_TACTICS);assert.throws(()=>M.setTactics(s,C,{...s.tactics,offense:'cheat'}));const home=M.team(s,C),away=M.opponent(s,C,0),simulate=(offense,defense='balanced',enemy=M.DEFAULT_TACTICS)=>{let r=[];for(let seed=1;seed<=35;seed++){const x=M.setTactics({...s,rng:seed},C,{...s.tactics,offense,defense,focus:'PG',target:'PG'});r.push(M.play(x,home,away,[M.BAT,M.BAT],9,{},enemy))}return r};const sum=(rs,side,key)=>rs.reduce((n,r)=>n+r.boxScore[side][key],0);const three=simulate('threes'),inside=simulate('inside');assert.ok(sum(three,'home','three')>sum(inside,'home','three')*2);assert.ok(sum(inside,'home','rim')>sum(three,'home','rim'));const iso={...M.DEFAULT_TACTICS,offense:'isolation',focus:'PG'};const normal=simulate('balanced','balanced',iso),doubled=simulate('balanced','double',iso);assert.ok(sum(doubled,'home','doubles')>0);const attempts=rs=>rs.reduce((n,r)=>n+(r.boxScore.away.byPlayer[away.PG.person]?.attempts||0),0);assert.ok(attempts(doubled)<attempts(normal));const rim=simulate('balanced','rim',{...M.DEFAULT_TACTICS,offense:'inside'});const baseline=simulate('balanced','balanced',{...M.DEFAULT_TACTICS,offense:'inside'});assert.ok(sum(rim,'away','rimMade')/sum(rim,'away','rim')<sum(baseline,'away','rimMade')/sum(baseline,'away','rim'));assert.ok(M.opponentTactics(M.GYMS.length+12).offense==='threes');});

 test('Dream Team is five ordinary Mythicals and can be beaten by a strong ordinary roster',()=>{const s=M.create(1,C),index=M.LEAGUE.findIndex(x=>x.name==='USA Dream Team 1992'),gym=M.GYMS.length+index,opp=M.opponent(s,C,gym);assert.ok(index>=0);for(const p of Object.values(opp)){assert.equal(p.rarity,5);assert.equal(p.brilliant,false);assert.equal(p.shiny,false);const base=C.find(f=>f.id===p.id);assert.deepEqual(p.stats,base.stats);assert.deepEqual(p.pitch,base.pitch);assert.equal(p.contact,base.contact)}assert.equal(opp.SG.name,'Michael Jordan');assert.equal(C.filter(f=>f.rarity===6).length,5);const names=["Stephen Curry","Kobe Bryant","LeBron James","Tim Duncan","Shaquille O'Neal"],home=Object.fromEntries(M.SLOTS.map((k,i)=>[k,C.find(f=>f.name===names[i]&&f.rarity===5)]));let wins=0;for(let seed=1;seed<=200;seed++){const result=M.play({rng:seed,tactics:{...M.DEFAULT_TACTICS,offense:'motion'}},home,opp,[M.BAT,M.BAT],18,{},M.opponentTactics(gym));wins+=Number(result.won)}assert.ok(wins>=60&&wins<=170,'Dream Team must remain competitive: '+wins+' wins in 200');});

test('opponent-aware lineup persists, respects the cap and leaves the manual roster untouched',()=>{let s=M.create(123,C);assert.equal(M.MAX_ALLOWANCE,2000);assert.equal(M.allowance({...s,wins:10000}),2000);const old={...s};delete old.autoMatchup;assert.equal(M.migrate(old).autoMatchup,true);const manual=JSON.stringify(s.lineup),plan=JSON.stringify(s.tactics);const a=M.matchupRoster(s,C,{...M.DEFAULT_TACTICS,offense:'threes',defense:'perimeter'});assert.equal(a.tactics.defense,'perimeter');assert.equal(a.tactics.offense,'inside');assert.equal(new Set(Object.values(a.ours).map(p=>p.person)).size,5);assert.ok(a.teamCost<=M.allowance(s));for(const k of M.SLOTS)assert.ok(a.ours[k].pos.includes(k));const r=M.battle(s,C,0);assert.equal(r.last.autoMatchup,true);assert.equal(JSON.stringify(r.lineup),manual);assert.equal(JSON.stringify(r.tactics),plan);const off=M.setAutoMatchup(s,C,false);assert.equal(M.migrate(JSON.parse(JSON.stringify(off))).autoMatchup,false);assert.equal(M.battle(off,C,0).last.autoMatchup,false);const q=M.beginIdle(s,C,'single',0,1000),idle=M.tick(q,C,q.idle.due,1);assert.equal(idle.state.last.autoMatchup,true);assert.equal(JSON.stringify(idle.state.lineup),manual);});

test('men-only catalog replacement migrates existing saves without loss',()=>{
 const pairs={"diana-taurasi-0":"gail-goodrich-0","maya-moore-0":"adrian-dantley-0","lauren-jackson-0":"spencer-haywood-0","candace-parker-0":"dave-debusschere-0","lisa-leslie-0":"bob-mcadoo-0","sue-bird-0":"terrell-brandon-0","cheryl-miller-0":"marques-johnson-0"};
 const names={"Diana Taurasi":"Gail Goodrich","Maya Moore":"Adrian Dantley","Lauren Jackson":"Spencer Haywood","Candace Parker":"Dave DeBusschere","Lisa Leslie":"Bob McAdoo","Sue Bird":"Terrell Brandon","Cheryl Miller":"Marques Johnson"};
 const s=M.create(42,C);s.wins=10000;s.bp=123456;
 const cards=[];for(const [oldId,newId] of Object.entries(pairs)){
  assert.ok(!C.some(f=>f.id===oldId));assert.ok(C.some(f=>f.id===newId));
  const b={id:String(s.nextId++),form:oldId,shiny:true,xp:1248};s.collection.push(b);cards.push(b);
 }
 assert.ok(C.every(f=>!Object.hasOwn(names,f.name)&&!Object.hasOwn(names,f.person)));
 s.lineup.PG=cards[0].id;s.noticeSeq=1;s.mergeNotices=[{seq:1,kind:'shiny-factory',form:cards[0].form,shiny:true,received:cards[0].id,slot:null}];
 s.inventoryHistory=[{kind:'shiny-factory',form:cards[0].form,received:cards[0].id}];
 s.lastGym={opponent:{PG:{name:'Diana Taurasi'}},boxScore:{home:{byPlayer:{'Diana Taurasi':{points:20}}}}};
 const migrated=M.migrate(JSON.parse(JSON.stringify(s)));assert.equal(migrated.collection.length,s.collection.length);assert.equal(migrated.bp,s.bp);assert.equal(migrated.nextId,s.nextId);assert.deepEqual(migrated.lineup,s.lineup);
 for(const b of cards){const after=migrated.collection.find(x=>x.id===b.id);assert.deepEqual(after,{...b,form:pairs[b.form]});}
 const f=C.find(x=>x.id==='gail-goodrich-0'),b=migrated.collection.find(x=>x.id===cards[0].id);assert.equal(f.rarity,5);assert.deepEqual(f.pos,['SG','PG']);assert.deepEqual(f.stats,[97,100,98,100,99,99]);assert.deepEqual(f.pitch,[74,70,100,100]);assert.equal(f.contact,100);assert.equal(M.cost(f,b),256);assert.deepEqual(M.attributes(f,b),[100,100,100,100,100,100]);
 assert.equal(migrated.mergeNotices[0].form,f.id);assert.equal(migrated.inventoryHistory[0].form,f.id);assert.equal(migrated.lastGym.opponent.PG.name,'Gail Goodrich');assert.equal(migrated.lastGym.boxScore.home.byPlayer['Gail Goodrich'].points,20);
 M.validate(migrated,C);assert.deepEqual(M.migrate(migrated),migrated);
});

test('confirmed random and repeat wager use exact stake even after RNG changes',()=>{
 let s=M.create(123,C);s.wins=10000;s.badges=[0,1,2,3];
 const f=C.find(x=>x.rarity===0&&x.pos.includes('PG'));for(let i=0;i<8;i++)s.collection.push({id:String(s.nextId++),form:f.id,shiny:false,xp:0});
 const plan=M.randomWagerPlan(s,C,0);assert.ok(plan);let changed={...s,rng:(s.rng+1)>>>0};
 for(let n=0;n<100&&M.randomWagerPlan(changed,C,0).id===plan.id;n++)changed={...changed,rng:(changed.rng+1)>>>0};
 assert.notEqual(M.randomWagerPlan(changed,C,0).id,plan.id);
 const result=M.randomWager(changed,C,0,plan.id,5);assert.equal(result.lastWager.wager,plan.id);assert.equal(result.lastWager.stakeTier,0);
 const repeatState={...changed,lastWager:{wager:'999999',lost:true,stakeTier:0}};const repeated=M.repeatWager(repeatState,C,plan.id,3,0);assert.equal(repeated.lastWager.wager,plan.id);
 const invalid={...changed,collection:changed.collection.map(b=>b.id===plan.id?{...b,shiny:true}:b)};assert.throws(()=>M.randomWager(invalid,C,0,plan.id),/no longer eligible/);
 assert.throws(()=>M.randomWager(changed,C,1,plan.id),/no longer eligible/);
 assert.throws(()=>M.randomWager(changed,C,0,changed.lineup.PG),/no longer eligible/);
});

test('unused shiny and brilliant mythical sale protects starters and displayed bench',()=>{
 const s=M.create(42,C);s.wins=10000;
 const add=(f,shiny,brilliant=false)=>{const b={id:String(s.nextId++),form:f.id,shiny,brilliant,xp:0};s.collection.push(b);return b};
 const myth=C.filter(f=>f.rarity===5);
 for(let i=0;i<20;i++)add(myth[i%myth.length],true,i%2===0);
 const normal=add(myth[0],false),other=add(C.find(f=>f.rarity===4),true),goat=add(C.find(f=>f.rarity===6),false);
 const first=Object.values(s.lineup),bench=M.benchCandidates(s,C),protectedIds=new Set([...first,...M.SLOTS.flatMap(k=>bench[k].map(p=>p.owned))]);
 const p=M.mythicalVariantSalePlan(s,C);
 assert.ok(p.shinies>0&&p.brilliants>0);
 assert.equal(p.amount,p.shinies*20000+p.brilliants*200000);
 assert.ok(p.items.every(x=>!protectedIds.has(x.id)));
 assert.throws(()=>M.sellMythicalVariants(s,C,[]));
 const r=M.sellMythicalVariants(s,C,p.items.map(x=>x.id));
 assert.equal(r.state.bp,s.bp+p.amount);
 for(const id of [...protectedIds,normal.id,other.id,goat.id])assert.ok(r.state.collection.some(b=>b.id===id));
 for(const item of p.items)assert.ok(!r.state.collection.some(b=>b.id===item.id));
 assert.deepEqual(r.state.lineup,s.lineup);assert.equal(M.mythicalVariantSalePlan(r.state,C).items.length,0);
});
test('cached auto matchup preserves seeded gym battle outcomes across ticks',()=>{
 const s=M.create(15,C);s.wins=10000;s.badges=[0];
 const q=M.beginIdle(s,C,'farm',0,1000),now=q.idle.due;
 const expected=M.battle(q,C,0),actual=M.tick(q,C,now,1).state;
 assert.deepEqual(actual.lastGym,expected.lastGym);assert.equal(actual.rng,expected.rng);
 const b=M.battle(actual,C,0),a=M.tick(actual,C,actual.idle.due,1).state;
 assert.deepEqual(a.lastGym,b.lastGym);assert.equal(a.rng,b.rng);
});
