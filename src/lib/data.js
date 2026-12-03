const SCHEMA = 2;
const PROFILE = '1993년생 남성, 180cm 72kg. 헬스 초보(평소 운동 거의 안 함, 테니스만 가끔). 상체가 많이 마름, 철봉 0개. 목표: 옷태, 어깨 넓어지기, 가슴 키우기. 오른쪽 어깨가 안 좋아 프리웨이트 벤치·등운동은 하지 않고 머신만 사용(딥스·풀오버·스미스 벤치 제외).';
const PROGRAM = '첫 4주 전신 루틴(주 3~4회, 하루씩 쉬며 A/B 교대). 날마다 40분(핵심 종목만)/60분(기본)/80분(보충 종목 추가, 2주차부터) 코스 중 선택. 1주차 2세트 12~15회(자세 익히기), 2주차 큰 운동 3세트·작은 운동 2세트 10~12회, 3주차 3세트, 4주차부터 레터럴·메인 가슴 프레스 4세트. 휴식은 큰 운동 120초·고립 운동 90초. 볼륨 목표(적극적): 가슴·어깨·등·하체 부위별 주간 세트 1주 6 → 2주 9 → 3주 12 → 4주 이후 14, 팔 4→6→8→10. 세트마다 여유 횟수(RIR)를 기록하며 목표 RIR은 가슴 프레스 2~3(어깨 보호), 나머지 1~2. 모든 세트에서 목표 횟수 최대치를 채우면 다음에 한 칸 증량(어시스트 친업은 보조 무게를 낮추는 게 증량). 5주차부터 분할 전환 검토.';
const EX = {
  lp:{name:'45도 레그프레스',gear:'Life Fitness Signature PL',lo:10,hi:12,rest:120,step:5,start:40,part:'하체',mov:'legpress',alts:['lp_st','lp_opt','lp_flex']},
  cp:{name:'체스트 프레스',gear:'Hammer Strength MTS',lo:10,hi:12,rest:120,step:5,start:20,part:'가슴',mov:'chestpress',alts:['cp_opt','cp_imp','cp_usp','cp_iso']},
  pd:{name:'프런트 풀다운',gear:'Hammer Strength MTS',lo:10,hi:12,rest:120,step:5,start:25,part:'등',mov:'pulldown',alts:['pd_usp','pd_flex','pd_hr']},
  lc:{name:'시티드 레그컬',gear:'Hammer Strength MTS',lo:12,hi:12,rest:90,step:5,start:15,part:'하체',mov:'legcurl',alts:['lc_st','lc_opt']},
  lat:{name:'케이블 레터럴 레이즈',gear:'Flex Fitness 8 Station',lo:15,hi:15,rest:90,step:1.25,start:2.5,part:'어깨',mov:'latcable',alts:['lat_dual','lat_db']},
  rd:{name:'펙덱 리어델트',gear:'Star Trac Inspiration 펙덱 리어델트 X2',lo:15,hi:15,rest:90,step:5,start:10,part:'어깨',mov:'reardelt',alts:['rd_cable','rd_fp']},
  ab:{name:'업도미널',gear:'Life Fitness Optima',lo:15,hi:15,rest:90,step:5,start:15,part:'코어',mov:'abcrunch',alts:['ab_cable']},
  hack:{name:'핵스쿼트',gear:'Flex Fitness (OG)',lo:10,hi:12,rest:120,step:5,start:0,part:'하체',mov:'hack',alts:['hack_usp','hack_v','lp']},
  inc:{name:'인클라인 프레스',gear:'Hammer Strength MTS',lo:10,hi:12,rest:120,step:5,start:15,part:'가슴',mov:'incline',alts:['inc_imp','inc_pl','inc_usp']},
  chin:{name:'어시스트 친업',gear:'HOIST ROC-IT 어시스트 친딥',lo:6,hi:10,rest:120,step:5,start:45,part:'등',assist:true,mov:'chin',alts:['pd_flex','pd','pd_usp']},
  row:{name:'DY 로우',gear:'Hammer Strength MTS',lo:10,hi:12,rest:120,step:5,start:20,part:'등',mov:'row',alts:['row_opt','row_usp','row_tbar','row_mid','pd_hr']},
  fly:{name:'펙덱 플라이',gear:'Star Trac Inspiration 펙덱 리어델트 X2',lo:12,hi:15,rest:90,step:5,start:15,part:'가슴',mov:'fly',alts:['fly_cross']},
  curl:{name:'바이셉 컬',gear:'Life Fitness Optima',lo:12,hi:12,rest:90,step:2.5,start:10,part:'팔',mov:'curl',alts:['curl_mts','curl_usp','curl_cable']},
  sp:{name:'숄더 프레스',gear:'Star Trac Inspiration',lo:10,hi:12,rest:120,step:5,start:20,part:'어깨',mov:'shoulderpress',alts:[]},
  tri:{name:'트라이셉스 익스텐션',gear:'Life Fitness Optima',lo:12,hi:12,rest:90,step:5,start:10,part:'팔',mov:'tri',alts:['tri_push']},
  /* 대체 기구 (base의 횟수·휴식을 따름) */
  lp_st:{base:'lp',name:'레그프레스',gear:'Star Trac Inspiration',start:30},
  lp_opt:{base:'lp',name:'레그프레스',gear:'Life Fitness Optima',start:30},
  lp_flex:{base:'lp',name:'45도 레그프레스',gear:'Star Trac (Flex ver.)',start:40},
  cp_opt:{base:'cp',name:'체스트 프레스',gear:'Life Fitness Optima',start:20},
  cp_imp:{base:'cp',name:'체스트 프레스',gear:'Star Trac Impact (Flex ver.)',start:20},
  cp_usp:{base:'cp',name:'레버리지 체스트',gear:'USP Leverage',start:10},
  cp_iso:{base:'cp',name:'ISO 벤치프레스',gear:'Hammer Strength ISO (원판)',start:10},
  pd_usp:{base:'pd',name:'레버리지 랫풀다운',gear:'USP Leverage',start:20},
  pd_flex:{base:'pd',name:'랫풀다운',gear:'Flex Fitness 8 Station',start:25},
  pd_hr:{base:'pd',name:'하이로우',gear:'Hammer Strength MTS',start:20,mov:'highrow'},
  lc_st:{base:'lc',name:'시티드 레그컬',gear:'Star Trac Inspiration',start:15},
  lc_opt:{base:'lc',name:'레그컬',gear:'Life Fitness Optima',start:15},
  lat_dual:{base:'lat',name:'케이블 레터럴 레이즈',gear:'Star Trac Inspiration 듀얼 풀리',start:2.5},
  lat_db:{base:'lat',name:'덤벨 레터럴 레이즈',gear:'덤벨존 (2~4kg 가볍게)',step:1,start:2,mov:'latdb'},
  rd_cable:{base:'rd',name:'케이블 리어델트 플라이',gear:'Flex Fitness 8 Station',step:1.25,start:2.5,mov:'cablerear'},
  rd_fp:{base:'rd',name:'케이블 페이스풀',gear:'Flex Fitness 8 Station',step:2.5,start:5,mov:'facepull'},
  ab_cable:{base:'ab',name:'케이블 크런치',gear:'Flex Fitness 8 Station',start:10,mov:'cablecrunch'},
  hack_usp:{base:'hack',name:'레버리지 스쿼트 프레스',gear:'USP Leverage',start:0},
  hack_v:{base:'hack',name:'브이스쿼트',gear:'Hammer Strength PL (원판)',start:0},
  inc_imp:{base:'inc',name:'인클라인 프레스',gear:'Star Trac Impact (Flex ver.)',start:15},
  inc_pl:{base:'inc',name:'인클라인 체스트',gear:'Life Fitness Signature PL (원판)',start:10},
  inc_usp:{base:'inc',name:'레버리지 인클라인 체스트',gear:'USP Leverage',start:10},
  row_opt:{base:'row',name:'시티드 로우',gear:'Life Fitness Optima',start:20,mov:'seatedrow'},
  row_usp:{base:'row',name:'레버리지 로우',gear:'USP Leverage',start:15},
  row_tbar:{base:'row',name:'티바로우',gear:'Star Trac (Flex ver.)',start:10,mov:'tbar'},
  row_mid:{base:'row',name:'미드로우',gear:'Life Fitness Signature PL (원판)',start:10},
  fly_cross:{base:'fly',name:'케이블 크로스오버',gear:'Flex Fitness 8 Station / 듀얼 풀리',step:2.5,start:5,mov:'crossover'},
  curl_mts:{base:'curl',name:'바이셉스',gear:'Hammer Strength MTS',start:10},
  curl_usp:{base:'curl',name:'레버리지 암 컬',gear:'USP Leverage',start:5},
  curl_cable:{base:'curl',name:'케이블 컬',gear:'Flex Fitness 8 Station',step:2.5,start:10,mov:'cablecurl'},
  tri_push:{base:'tri',name:'케이블 푸시다운',gear:'Flex Fitness 8 Station',step:2.5,start:10,mov:'pushdown'}
};
for (const [id, e] of Object.entries(EX)) if (e.base) { const b = EX[e.base]; EX[id] = {lo:b.lo, hi:b.hi, rest:b.rest, step:b.step, part:b.part, mov:b.mov, ...e}; }
const baseOf = id => EX[id].base || id;
/* 사용법 (사진: free-exercise-db, 퍼블릭 도메인) */
const MOV = {
  legpress:{steps:['등과 엉덩이를 등판에 붙이고, 발은 발판 가운데에 어깨너비로 둬요.','안전 손잡이를 풀고 무릎이 90도쯤 될 때까지 천천히 내려요.','발뒤꿈치로 밀어 올리되, 무릎을 끝까지 펴서 잠그지 않아요.'],caution:'엉덩이가 등판에서 들릴 만큼 깊게 내리지 마세요.'},
  chestpress:{steps:['의자 높이를 손잡이가 가슴 중간에 오도록 맞춰요.','날개뼈를 뒤로 모아 등판에 붙이고, 숨을 내쉬며 밀어요.','팔꿈치를 완전히 펴지 말고, 2초 동안 천천히 돌아와요.'],caution:'팔꿈치는 몸통에서 45도 정도만 벌려요. 오른쪽 어깨가 찌릿하면 바로 멈추세요.'},
  incline:{steps:['손잡이가 윗가슴 높이에 오도록 의자를 맞춰요.','날개뼈를 모은 채 위·앞으로 밀어요.','천천히 돌아오고, 손잡이가 어깨 뒤로 넘어가지 않게 해요.'],caution:'평평한 프레스보다 어깨 부담이 커요. 불편하면 등받이를 낮추거나 체스트 프레스로 바꾸세요.'},
  pulldown:{steps:['허벅지 패드를 꽉 맞게 내리고 앉아요.','손잡이를 어깨너비보다 조금 넓게 잡아요.','가슴을 내밀며 팔꿈치를 옆구리로 끌어내린다는 느낌으로 쇄골 쪽까지 당겨요.','팔이 다 펴질 때까지 천천히 올려요.'],caution:'목 뒤로 당기지 마세요. 몸을 뒤로 크게 젖히지 않아요.'},
  highrow:{steps:['가슴 패드에 가슴을 대고 앉아요.','위쪽 손잡이를 잡고 팔꿈치를 뒤·아래로 당겨요.','날개뼈를 모은 채 1초 멈췄다가 천천히 돌아와요.'],caution:'어깨를 으쓱 올리지 마세요.'},
  legcurl:{steps:['무릎을 기구의 회전축에 맞추고, 발목 패드를 아킬레스건 위에 둬요.','허벅지 패드로 다리를 고정해요.','발뒤꿈치를 엉덩이 쪽으로 당기고 1초 멈췄다가 천천히 돌아와요.'],caution:'엉덩이가 들리면 무게가 무거운 거예요.'},
  legext:{steps:['무릎을 회전축에 맞추고 발목 패드를 정강이 아래쪽에 둬요.','다리를 쭉 펴고 1초 멈춰요.','천천히 내려요.'],caution:'반동으로 차올리지 마세요.'},
  latcable:{steps:['케이블을 가장 낮은 칸에 걸고 손잡이를 잡아요.','팔꿈치를 살짝 굽힌 채 옆으로 들어 올려요. 어깨 높이까지만.','2초 동안 천천히 내려요.'],caution:'승모근으로 으쓱하지 않게. 오른쪽 어깨는 통증 없는 높이까지만 올려요.'},
  latdb:{steps:['아주 가벼운 덤벨(2~4kg)을 양손에 들어요.','팔꿈치를 살짝 굽혀 옆으로 어깨 높이까지 들어 올려요.','천천히 내려요.'],caution:'케이블이 다 차 있을 때만 대신 쓰는 동작이에요. 무게 욕심 금지.'},
  reardelt:{steps:['가슴을 패드에 대고 기구를 마주 보고 앉아요.','손잡이를 어깨 높이로 맞추고 팔을 거의 편 채 잡아요.','팔을 뒤로 벌리며 날개뼈를 모았다가 천천히 돌아와요.'],caution:'가벼운 무게로 어깨 뒤쪽에 힘이 들어가는 걸 느껴요.'},
  cablerear:{steps:['케이블 두 개를 어깨 높이에 걸고 손잡이를 엇갈려 잡아요.','팔을 거의 편 채 양옆 뒤로 벌려요.','천천히 돌아와요.'],caution:'몸을 뒤로 젖히지 마세요.'},
  facepull:{steps:['케이블을 눈높이에 걸고 로프를 달아요.','로프를 얼굴 쪽으로 당기며 양손을 귀 옆으로 벌려요.','팔꿈치를 높게 유지하고 천천히 돌아와요.'],caution:'준비운동으로도 좋은 어깨 보호 동작이에요. 가볍게.'},
  abcrunch:{steps:['패드에 등을 대고 손잡이(또는 패드)를 잡아요.','숨을 내쉬며 배를 말듯이 상체를 숙여요.','천천히 돌아와요.'],caution:'팔로 당기지 말고 배로 접어요.'},
  cablecrunch:{steps:['높은 케이블에 로프를 걸고 무릎을 꿇어요.','로프를 머리 옆에 고정해요.','배를 말아 팔꿈치를 무릎 쪽으로 내려요.'],caution:'엉덩이를 뒤로 빼며 앉지 마세요.'},
  hack:{steps:['등과 어깨를 패드에 붙이고 발은 발판 가운데에 어깨너비로 둬요.','안전 레버를 풀고 허벅지가 바닥과 평행할 때까지 천천히 앉아요.','발뒤꿈치로 밀며 일어나요.'],caution:'처음엔 원판 없이 빈 기구로 자세부터 익혀요.'},
  chin:{steps:['보조 무게를 정하고(높을수록 쉬움) 무릎 패드에 무릎을 올려요.','손잡이를 어깨너비로 잡아요.','가슴을 손잡이 쪽으로 끌어올려 턱이 손잡이 위로 가게 해요.','천천히 내려와요.'],caution:'사진은 밴드 보조 버전이에요. 동작은 같아요. 보조 무게가 0이 되면 맨몸 1개 성공!'},
  row:{steps:['가슴을 패드에 대고 앉아요.','손잡이를 잡고 팔꿈치를 뒤로 당겨 날개뼈를 모아요.','1초 멈췄다가 천천히 돌아와요.'],caution:'MTS는 한쪽씩도 돼요. 오른쪽이 불편하면 왼쪽과 비교해 보세요.'},
  seatedrow:{steps:['발판에 발을 대고 허리를 곧게 세워요.','손잡이를 배꼽 쪽으로 당기며 날개뼈를 모아요.','천천히 팔을 펴요.'],caution:'허리를 앞뒤로 흔들지 마세요.'},
  tbar:{steps:['가슴 패드에 엎드려요.','손잡이를 잡고 팔꿈치를 몸 쪽으로 당겨요.','천천히 내려요.'],caution:'허리를 꺾지 말고 가슴을 패드에 붙여요.'},
  shoulderpress:{steps:['손잡이가 어깨 높이(귀 아래)에 오도록 의자를 맞춰요.','등을 등판에 붙이고, 손바닥이 마주 보는 손잡이가 있으면 그쪽을 잡아요.','숨을 내쉬며 위로 밀되, 팔꿈치를 끝까지 잠그지 말고 천천히 내려요.'],caution:'오른쪽 어깨가 찌릿하면 끝까지 올리지 말고 이마 높이까지만 밀어요. 통증이 계속되면 이 종목은 빼고 레터럴 레이즈로 대신해요.'},
  fly:{steps:['손잡이가 가슴 높이에 오도록 의자를 맞춰요.','팔꿈치를 살짝 굽힌 채 앞으로 모아 가슴을 쥐어짜요.','천천히 벌리며 돌아와요.'],caution:'팔이 몸통 뒤로 넘어가지 않게 범위를 줄여요.'},
  crossover:{steps:['케이블을 가장 낮은 칸에 걸고 가운데 서요.','아래에서 위로, 가슴 앞에서 양손을 모아요.','천천히 돌아와요.'],caution:'팔꿈치는 살짝 굽힌 채 고정.'},
  curl:{steps:['팔꿈치를 패드 끝, 회전축에 맞춰요.','손목을 고정한 채 손잡이를 당겨 올려요.','천천히 내려요.'],caution:'몸을 뒤로 젖혀 반동 쓰지 않기.'},
  cablecurl:{steps:['낮은 케이블에 바를 걸어요.','팔꿈치를 옆구리에 붙인 채 당겨 올려요.','천천히 내려요.'],caution:'팔꿈치가 앞으로 나오지 않게.'},
  tri:{steps:['팔꿈치를 패드에 대고 고정해요.','손잡이를 아래로 밀어 팔을 펴요.','천천히 돌아와요.'],caution:'어깨가 들리지 않게.'},
  pushdown:{steps:['높은 케이블에 바(또는 로프)를 걸어요.','팔꿈치를 옆구리에 붙인 채 아래로 펴요.','천천히 돌아와요.'],caution:'몸을 숙여 체중으로 누르지 마세요.'}
};
const T = (ids, tier) => ids.map(id => ({id, sets:null, tier}));
const DEFAULT_ROUTINE = {days:[
  {key:'A', name:'전신 A', items:[...T(['lp','cp','pd','lat'], 1), ...T(['lc','rd','ab'], 2), ...T(['fly','tri','rd_fp'], 3)]},
  {key:'B', name:'전신 B', items:[...T(['hack','inc','chin','lat'], 1), ...T(['row','fly','curl','tri'], 2), ...T(['cp','rd','ab'], 3)]}]};
const COURSES = [{min:40, tier:1, name:'핵심'}, {min:60, tier:2, name:'기본'}, {min:80, tier:3, name:'집중'}];
const tierOf = c => (COURSES.find(o => o.min === c) || COURSES[1]).tier;
const COMPOUND = new Set(['lp','cp','pd','hack','inc','chin','row','sp']);
const PRIORITY = new Set(['lat','cp','inc']);
function plan(id, week) {
  const e = EX[id], b = baseOf(id);
  if (week <= 1) return b === 'chin' ? {sets:2,lo:6,hi:10} : {sets:2,lo:Math.max(e.lo,12),hi:Math.max(e.hi,15)};
  if (week === 2) return {sets:COMPOUND.has(b) ? 3 : 2, lo:e.lo, hi:e.hi};
  return {sets:week >= 4 && PRIORITY.has(b) ? 4 : 3, lo:e.lo, hi:e.hi};
}


export { SCHEMA, PROFILE, PROGRAM, EX, baseOf, MOV, DEFAULT_ROUTINE, COURSES, tierOf, COMPOUND, plan };
