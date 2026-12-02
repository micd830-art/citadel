// v0.6.2 회귀 테스트: node test_v061.js <engine.js>
const C=require('./engine-cjs.cjs');
let pass=0,fail=0;const t=(name,f)=>{try{f();pass++;console.log('PASS',name)}catch(e){fail++;console.log('FAIL',name,'-',e.message)}};
const eq=(a,b,m)=>{if(a!==b)throw Error(`${m}: expected ${b}, got ${a}`)};
const base={name:'P',count:4,goal:8,seconds:0,level:'normal',extra:false,roleMode:'classic',districtMode:'classic',seed:7};

t('치안판사 몰수 시 세금은 치안판사가 낸다',()=>{
  let g=C.create(base);
  g.roles=[25,2,3,4,5,6,19,8];g.tax=0;
  const mag=0,bld=1;g.players[mag].gold=5;g.players[bld].gold=6;
  const card=g.deck.find(c=>C.defs[c.id].cost===2&&C.defs[c.id].kind!=='unique');g.deck=g.deck.filter(c=>c!==card);
  g.players[bld].hand.push(card);g.players[bld].city=[];g.players[mag].city=[];
  g.warrants={owner:mag,signed:6,targets:[6,3,4],resolved:[]};
  g.phase='action';g.role=6;g.active=bld;g.used=[];g.built=0;g.paidBuild=0;g.players[bld].roles=[6];
  g=C.step(g,{type:'build',value:card.uid});
  eq(g.phase,'reaction','반응 단계');eq(g.active,mag,'치안판사 차례');
  g=C.step(g,{type:'confiscate'});
  eq(g.players[bld].gold,6,'대상 금화(전액 환불, 세금 없음)');
  eq(g.players[mag].gold,4,'치안판사 금화(세금 1 납부)');
  eq(g.tax,1,'세금 적립');
  eq(g.players[mag].city.length,1,'몰수 건물');C.invariant(g);
});
t('엔트로피 사용 시 상태에 시드가 남지 않는다',()=>{
  const g=C.create({...base,entropy:[1,2,3,4,5,6,7,8]});
  eq(g.settings.seed,undefined,'settings.seed');eq(g.rng,0,'rng');eq(g.settings.entropy,undefined,'entropy');
});
t('같은 시드라도 엔트로피가 다르면 덱이 다르다',()=>{
  const a=C.create({...base,entropy:[1,2,3,4,5,6,7,8]}),b=C.create({...base,entropy:[1,2,3,4,5,6,7,9]});
  if(JSON.stringify(a.deck)===JSON.stringify(b.deck))throw Error('동일 덱');
});
t('잘못된 엔트로피는 거부',()=>{let ok=false;try{C.create({...base,entropy:[1,2,3]})}catch{ok=true}if(!ok)throw Error('통과됨')});
t('동점은 같은 순위',()=>{
  const g=C.create(base);g.players.forEach(p=>{p.city=[];p.revealed=[];p.hand=[];p.gold=0});g.first=null;
  const s=C.scores(g);if(!s.every(x=>x.place===1))throw Error(JSON.stringify(s.map(x=>x.place)));
});
t('AI 뷰에 공개 정보 포함, 비밀 정보 미포함',()=>{
  let g=C.create({...base,count:5});while(g.phase==='draft')g=C.step(g,C.ai(g));
  const v=C.aiView(g);for(const k of ['roles','faceup','killed','witchTarget','crown','markers'])if(!(k in v))throw Error('없음: '+k);
  if(v.players.some(p=>'hand' in p||'roles' in p))throw Error('상대 손패/직업 노출');
});
t('AI(보통)는 공개 제외 직업과 자기 직업을 공격하지 않는다',()=>{
  let bad=0;for(let s=1;s<=200;s++){let g=C.create({...base,count:4+s%2,roleMode:'random',seed:s});let n=0;
   while(g.phase!=='finished'&&n++<3000){const a=C.ai(g);
    if(['assassinate','steal','bewitch'].includes(a.type)&&(g.faceup.includes(a.value)||g.players[g.active].roles.includes(a.value)))bad++;
    g=C.step(g,a);}}
  eq(bad,0,'잘못된 대상 선택 수');
});
t('무작위 합법 행동 퍼징 1,400판: 크래시/보존 위반 없음',()=>{
  for(let seed=1;seed<=1400;seed++){const count=2+seed%7;let g=C.create({...base,count,level:['easy','normal'][seed%2],extra:seed%2==0,roleMode:'random',districtMode:'random',seed});
   let x=seed*2654435761>>>0;const r=n=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%n};let n=0;
   while(g.phase!=='finished'){if(++n>20000)throw Error('교착 seed '+seed);
    let a=r(3)===0?C.ai(g):(L=>L[r(L.length)])(C.legal(g));const p=g.players[g.active];
    if(a.type==='redraw')a={...a,ids:p.hand.slice(0,1+r(p.hand.length)).map(c=>c.uid)};
    if(a.type==='cardinalBuild'&&!a.ids){const[u]=C.unpair(a.value),c=p.hand.find(h=>h.uid===u);a={...a,ids:p.hand.filter(h=>h.uid!==u).slice(0,C.cost(p,c)-p.gold).map(h=>h.uid)}}
    if(a.type==='denBuild'&&!a.ids){const[u,pd]=C.unpair(a.value),c=p.hand.find(h=>h.uid===u);a={...a,ids:p.hand.filter(h=>h.uid!==u).slice(0,C.cost(p,c)-pd).map(h=>h.uid)}}
    g=C.step(g,a);C.invariant(g);}C.scores(g);}
});
t('어려움 AI: 2~8인 완주 및 불변식 유지',()=>{
  for(let count=2;count<=8;count++){let g=C.create({...base,count,level:'hard',roleMode:'random',districtMode:'random',seed:100+count});let n=0;
   while(g.phase!=='finished'){if(++n>20000)throw Error('교착 '+count);g=C.step(g,C.ai(g));C.invariant(g);}}
});
t('어려움 AI: 숨은 정보를 바꿔도 같은 결정 (비밀 미사용)',()=>{
  let diff=0,checked=0;
  for(let seed=1;seed<=40;seed++){let g=C.create({...base,count:4,level:'hard',roleMode:'random',districtMode:'random',seed});
   for(let n=0;n<400&&g.phase!=='finished';n++){
    if(['draft','resource','action'].includes(g.phase)&&n%7===0){
     const me=g.active,alt=structuredClone(g);
     // 상대 손패와 덱을 섞고, 상대 비공개 직업끼리 교환, 실제 난수 스트림 교체
     const others=alt.players.map((_,i)=>i).filter(i=>i!==me);
     const pool=[...alt.deck,...others.flatMap(i=>alt.players[i].hand)].reverse();
     for(const i of others)alt.players[i].hand=pool.splice(0,alt.players[i].hand.length);alt.deck=pool;
     const hid=others.flatMap(i=>alt.players[i].roles.filter(r=>!alt.players[i].revealed.includes(r)));
     const known=new Set([...alt.faceup,...alt.players[me].roles,...(alt.active===me?alt.pool:[]),...alt.players.flatMap(p=>p.revealed)]);
     const U=alt.roles.filter(r=>!known.has(r)).reverse();
     for(const i of others){const p=alt.players[i];p.roles=p.roles.map(r=>p.revealed.includes(r)?r:U.shift());}
     alt.random={...alt.random,key:alt.random.key.map(x=>x^0x5a5a5a5a),words:[],index:0};
     const a1=C.ai(structuredClone(g)),a2=C.ai(alt);checked++;
     if(a1.type!==a2.type||a1.value!==a2.value)diff++;}
    g=C.step(g,C.ai(g));}}
  if(diff)throw Error(`${diff}/${checked} 결정이 숨은 정보에 따라 달라짐`);
  console.log('   검사한 결정 수:',checked);
});

const setupTurn=(g,seat,role)=>{g.phase='action';g.role=role;g.active=seat;g.used=[];g.built=0;g.paidBuild=0;g.decorated=0;g.players.forEach(p=>{p.roles=[];p.revealed=[]});g.players[seat].roles=[role];g.players[seat].revealed=[role];return g;};
const takeCard=(g,id)=>{const c=g.deck.find(c=>c.id===id)||g.players.flatMap(p=>p.hand).find(c=>c.id===id);g.deck=g.deck.filter(x=>x!==c);g.players.forEach(p=>p.hand=p.hand.filter(x=>x!==c));return c;};
t('마법에 걸린 플레이어의 공원·구빈원은 자원 획득 후 턴 종료 시 발동',()=>{
  let g=C.create({...base,districtMode:'custom',districtIds:['park','poor','dragon','factory','mine','wall','treasury','ivory','keep','library','map','statue','well','basilica']});
  g.roles=[24,2,3,4,5,6,7,8];
  const victim=1,witch=0;const pk=takeCard(g,'park'),ph=takeCard(g,'poor');
  g.deck.push(...g.players[victim].hand);g.players[victim].city=[pk,ph];g.players[victim].hand=[];g.players[victim].gold=0;
  g.players.forEach(p=>{p.roles=[];p.revealed=[]});g.players[witch].roles=[24];g.players[witch].revealed=[24];g.players[victim].roles=[6];
  g.witch={owner:witch,target:6,resumed:false};g.role=6;g.active=victim;g.phase='resource';g.used=[];g.built=0;g.paidBuild=0;g.decorated=0;
  g.players[victim].revealed=[6];
  g=C.step(g,{type:'gold'});
  eq(g.active,witch,'마녀 재개');eq(g.players[victim].hand.length,2,'공원 카드 2장');
  eq(g.players[victim].gold,2,'구빈원 미발동(금화 2 보유)');C.invariant(g);
});
t('마녀가 재개하지 못하면 마녀의 공원은 발동하지 않음',()=>{
  let g=C.create({...base,districtMode:'custom',districtIds:['park','poor','dragon','factory','mine','wall','treasury','ivory','keep','library','map','statue','well','basilica']});
  g.roles=[24,2,3,4,5,6,7,8];const pk=takeCard(g,'park');
  g=setupTurn(g,0,24);g.phase='action';g.deck.push(...g.players[0].hand);g.players[0].city=[pk];g.players[0].hand=[];
  g.faceup=[6];g.players.forEach((p,i)=>{if(i)p.roles=[];});g.players[1].roles=[2];
  g=C.step(g,{type:'bewitch',value:6});
  eq(g.players[0].hand.length,0,'마녀 손패(공원 미발동)');
});
t('카드로만 지은 도둑 소굴도 영장 대상',()=>{
  let g=C.create({...base,districtMode:'custom',districtIds:['den','poor','dragon','factory','mine','wall','treasury','ivory','keep','library','map','statue','well','basilica']});
  g.roles=[25,2,3,4,5,6,7,8];const den=takeCard(g,'den');
  g=setupTurn(g,1,6);const p=g.players[1];g.deck.push(...p.hand);p.hand=[den,...g.deck.splice(0,6)];p.gold=0;p.city=[];
  g.warrants={owner:0,signed:6,targets:[6,3,4],resolved:[]};
  const a=C.legal(g).find(x=>x.type==='denBuild'&&C.unpair(x.value)[1]===0);if(!a)throw Error('카드 전액 지불 행동 없음');
  g=C.step(g,{...a,ids:p.hand.filter(h=>h.uid!==den.uid).slice(0,C.cost(p,den)).map(h=>h.uid)});
  eq(g.phase,'reaction','영장 반응');g=C.step(g,{type:'confiscate'});
  eq(g.players[0].city.some(c=>c.id==='den'),true,'몰수');eq(g.players[1].gold,0,'금화 환불 0(카드는 미환불)');C.invariant(g);
});
t('공식 종료 목표: 2~3인 8, 4~8인 7',()=>{
  for(const [count,goal] of [[2,8],[3,8],[4,7],[8,7]])eq(C.create({...base,count,goal:8,goalMode:'edition2016'}).settings.goal,goal,count+'인');
});
t('직업 직접 선택 적용 및 검증',()=>{
  const g=C.create({...base,count:5,extra:true,roleMode:'custom',roleIds:[24,20,22,27,23,12,14,18,15]});
  eq(g.roles.join(','),'24,20,22,27,23,12,14,18,15','직업 구성');
  let bad=0;for(const ids of [[1,2,3],[2,1,3,4,5,6,7,8,9],[1,2,3,4,5,6,7,8,15]]){try{C.create({...base,count:4,roleMode:'custom',roleIds:ids})}catch{bad++}}
  eq(bad,3,'잘못된 구성 거부 수');
});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
