"use strict";
var Citadels;
(function (Citadels) {
    Citadels.kinds = { noble: '귀족', faith: '종교', trade: '상업', military: '군사', unique: '특수' };
    Citadels.roles = [['', ''], ['암살자', '직업 하나를 지정해 이번 라운드의 행동을 막습니다.'], ['도둑', '직업을 지정하고 공개 시 그 플레이어의 금화를 가져옵니다.'], ['마술사', '상대와 손패를 바꾸거나 원하는 카드를 덱과 교환합니다.'], ['왕', '왕관을 받고 귀족 건물마다 금화 1개를 받습니다.'], ['주교', '공개 후 장군의 공격을 막고 종교 건물 수입을 받습니다.'], ['상인', '추가 금화 1개와 상업 건물 수입을 받습니다.'], ['건축가', '추가 카드 2장, 이번 턴 최대 3개 건설.'], ['장군', '군사 건물 수입과 건물 하나를 비용−1 금화로 제거하는 능력.'], ['예술가', '금화 1개로 건물 하나의 가치를 높입니다. 턴당 최대 2개.']];
    // Stable IDs 1–9 retain compatibility with old saved games; new IDs are not ranks.
    Citadels.roles.push(['귀족', '왕관을 받고 귀족 건물마다 카드 1장 획득.'], ['연금술사', '턴 종료 시 건설에 지불한 금화 환급.'], ['무역상', '상업 건물 수입, 상업 건설은 횟수 제한에서 제외.'], ['항해사', '금화 4개 또는 카드 4장 획득. 건설 불가.'], ['학자', '카드 최대 7장 중 1장 선택, 나머지는 덱에 섞음. 최대 2개 건설.'], ['여왕', '공개된 4번 직업의 이웃이면 금화 3개 획득.'], ['원수', '군사 건물 수입, 비용 3 이하의 상대 건물을 구입해 가져옴.']);
    Citadels.roles.push(['수도원장', '종교 건물 수만큼 금화와 카드를 선택하고 가장 부유한 상대에게서 금화 1개를 받음.'], ['외교관', '군사 건물 수입, 상대 건물과 교환하며 높은 가치의 차액을 지불.'], ['세금징수원', '건설 시 남은 금화에서 세금 1개를 적립. 자신의 턴에 징수.']);
    Citadels.roles.push(['스파이', '상대와 건물 유형을 지정해 손패를 확인하고 일치하는 카드 수만큼 카드와 금화를 얻음.'], ['마법사', '상대 손패를 확인해 카드 1장을 가져오거나 즉시 건설. 이번 턴 중복 건설 가능.'], ['예언자', '다른 플레이어마다 무작위 카드 1장을 가져온 뒤 각자 1장씩 돌려줌. 최대 2개 건설.'], ['추기경', '종교 건물 수입은 카드. 부족한 건설 금화를 한 상대에게서 카드로 교환.']);
    Citadels.roles.push(['마녀', '자원 획득 후 직업 하나를 지정해 그 직업의 행동을 대신 수행.'], ['치안판사', '영장 3개를 배치하고 진짜 영장 대상의 첫 유료 건물을 몰수할 수 있음.'], ['협박범', '협박 표식 2개를 배치하고 뇌물 또는 공개 여부를 선택.'], ['황제', '귀족 건물 수입과 왕관 양도. 새 왕관 소유자에게서 자원 하나 획득.']);
    Citadels.roleRanks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 4, 6, 6, 7, 7, 9, 8, 5, 8, 9, 2, 3, 3, 5, 1, 1, 2, 4];
    Citadels.rank = (id) => Citadels.roleRanks[id] ?? 0;
    Citadels.roleGroups = Array.from({ length: 9 }, (_, i) => Citadels.roleRanks.flatMap((r, id) => r === i + 1 ? [id] : []));
    const basic = [['manor', '저택', 'noble', 3, 5, 'manor'], ['castle', '성', 'noble', 4, 4, 'castle'], ['palace', '궁전', 'noble', 5, 3, 'palace'], ['temple', '사원', 'faith', 1, 3, 'temple'], ['church', '교회', 'faith', 2, 3, 'church'], ['monastery', '수도원', 'faith', 3, 3, 'monastery'], ['cathedral', '대성당', 'faith', 5, 2, 'cathedral'], ['tavern', '선술집', 'trade', 1, 5, 'tavern'], ['market', '시장', 'trade', 2, 4, 'market'], ['post', '교역소', 'trade', 2, 3, 'post'], ['docks', '부두', 'trade', 3, 3, 'docks'], ['harbor', '항구', 'trade', 4, 3, 'harbor'], ['hall', '시청', 'trade', 5, 2, 'hall'], ['watch', '망루', 'military', 1, 3, 'watch'], ['prison', '감옥', 'military', 2, 3, 'prison'], ['battle', '훈련장', 'military', 3, 3, 'battle'], ['fortress', '요새', 'military', 5, 2, 'fortress']];
    const unique = [['dragon', '용의 문', 6, '최종 점수 +2.'], ['factory', '공방', 5, '다른 특수 건물 건설 비용 −1.'], ['mine', '금광', 6, '자원으로 금화를 선택하면 추가 금화 1개.'], ['wall', '대성벽', 6, '다른 건물을 대상으로 하는 장군의 비용 +1.'], ['treasury', '왕실 금고', 5, '종료 시 보유 금화당 +1점.'], ['ivory', '상아탑', 5, '유일한 특수 건물이라면 +5점.'], ['keep', '보루', 3, '장군의 능력 대상으로 지정할 수 없음.'], ['library', '도서관', 6, '자원으로 카드를 선택하면 뽑은 카드 모두 유지.'], ['map', '지도실', 5, '종료 시 손패 한 장당 +1점.'], ['park', '공원', 6, '턴 종료 시 손패가 없으면 카드 2장 획득.'], ['poor', '구빈원', 4, '턴 종료 시 금화가 없으면 금화 1개 획득.'], ['statue', '동상', 3, '종료 시 왕관 소유자라면 +5점.'], ['well', '소원의 우물', 5, '종료 시 자신의 특수 건물당 +1점.'], ['basilica', '바실리카', 4, '종료 시 홀수 비용 건물당 +1점.']];
    Citadels.classicUniqueIds = unique.map(x => x[0]);
    unique.push(['capitol', '의사당', 5, '같은 유형 건물 3개 이상이면 최종 +3점.'], ['vault', '비밀 금고', 0, '건설 불가. 종료 시 손패에 있으면 +3점.'], ['stables', '마구간', 2, '건설 횟수 제한에서 제외.'], ['smithy', '대장간', 5, '턴당 한 번 금화 2개로 카드 3장 획득.'], ['laboratory', '연구소', 5, '턴당 한 번 손패 1장을 버려 금화 2개 획득.'], ['observatory', '천문대', 4, '자원으로 카드 선택 시 3장 뽑기.'], ['school', '마법학교', 6, '건물 유형별 수입에 해당 유형으로 계산.'], ['armory', '무기고', 3, '내 무기고를 버려 미완성 도시의 건물 하나 제거.']);
    unique.push(['monument', '기념비', 4, '건물 5개 이상이면 건설 불가. 도시 완성 계산에서 2개로 취급.'], ['quarry', '채석장', 5, '동일한 건물을 추가 건설할 수 있음.'], ['haunted', '유령 지구', 2, '최종 점수에서 가장 유리한 유형으로 자동 계산.'], ['framework', '건축 골조', 3, '골조를 제거하고 다른 건물을 비용 없이 건설 가능.'], ['necropolis', '공동묘지', 5, '내 도시 건물 하나를 제거해 비용 없이 건설 가능.']);
    unique.push(['museum', '박물관', 4, '턴당 한 번 손패 1장을 건물 아래에 비공개 보관. 종료 시 보관 카드당 +1점.'], ['theater', '극장', 6, '직업 선택 단계가 끝나면 자신의 직업 하나를 상대의 무작위 직업과 교환 가능.'], ['den', '도둑 소굴', 6, '건설 비용의 일부 또는 전부를 손패 카드로 지불 가능.']);
    Citadels.uniqueIds = unique.map(x => x[0]);
    Citadels.defs = Object.fromEntries([...basic.map(([id, name, kind, cost, count, icon]) => [id, { id, name, kind, cost, count, icon, desc: Citadels.kinds[kind] + ' 건물' }]), ...unique.map(([id, name, cost, desc]) => [id, { id, name, kind: 'unique', cost, count: 1, icon: id, desc }])]);
})(Citadels || (Citadels = {}));
var Citadels;
(function (Citadels) {
    const rot = (x, n) => (x << n | x >>> (32 - n)) >>> 0;
    function chachaBlock(key, counter, nonce) {
        const base = [0x61707865, 0x3320646e, 0x79622d32, 0x6b206574, ...key, counter >>> 0, ...nonce];
        const x = base.slice();
        const q = (a, b, c, d) => { x[a] = (x[a] + x[b]) >>> 0; x[d] = rot(x[d] ^ x[a], 16); x[c] = (x[c] + x[d]) >>> 0; x[b] = rot(x[b] ^ x[c], 12); x[a] = (x[a] + x[b]) >>> 0; x[d] = rot(x[d] ^ x[a], 8); x[c] = (x[c] + x[d]) >>> 0; x[b] = rot(x[b] ^ x[c], 7); };
        for (let i = 0; i < 10; i++) {
            q(0, 4, 8, 12);
            q(1, 5, 9, 13);
            q(2, 6, 10, 14);
            q(3, 7, 11, 15);
            q(0, 5, 10, 15);
            q(1, 6, 11, 12);
            q(2, 7, 8, 13);
            q(3, 4, 9, 14);
        }
        return x.map((v, i) => (v + base[i]) >>> 0);
    }
    Citadels.chachaBlock = chachaBlock;
    function stream(seed, domain, entropy) { let v = seed >>> 0 || 123456789; const key = entropy?.length === 8 ? entropy.map(x => x >>> 0) : Array.from({ length: 8 }, () => { v ^= v << 13; v ^= v >>> 17; v ^= v << 5; return v >>> 0; }); return { key, domain, counter: 0, words: [], index: 0 }; }
    function sample(s, n) { if (!Number.isInteger(n) || n < 1 || n > 0x100000000)
        throw Error('invalid random range'); const limit = Math.floor(0x100000000 / n) * n; let v; do {
        if (s.index >= s.words.length) {
            if (s.counter > 0xffffffff)
                throw Error('random stream exhausted');
            s.words = chachaBlock(s.key, s.counter++, [s.domain, 0, 0]);
            s.index = 0;
        }
        v = s.words[s.index++];
    } while (v >= limit); return v % n; }
    function rand(g, n) { return sample(g.random ??= stream(g.rng, 1), n); }
    Citadels.rand = rand;
    function aiRand(g, n) { return sample(g.aiRandom ??= stream(g.rng, 2), n); }
    Citadels.aiRand = aiRand;
    function shuffle(g, a) { for (let i = a.length - 1; i > 0; i--) {
        const j = rand(g, i + 1);
        [a[i], a[j]] = [a[j], a[i]];
    } return a; }
    function has(p, id) { return p.city.some(c => c.id === id); }
    Citadels.has = has;
    function value(c) { return Citadels.defs[c.id].cost + (c.art ? 1 : 0); }
    Citadels.value = value;
    function cost(p, c) { return Math.max(0, Citadels.defs[c.id].cost - (Citadels.defs[c.id].kind === 'unique' && c.id !== 'factory' && has(p, 'factory') ? 1 : 0)); }
    Citadels.cost = cost;
    function take(g, p, n) { p.hand.push(...g.deck.splice(0, n)); }
    function citySize(p) { return p.city.length + (has(p, 'monument') ? 1 : 0); }
    Citadels.citySize = citySize;
    function check(g, p) { if (g.first === null && citySize(p) >= g.settings.goal)
        g.first = g.players.indexOf(p); }
    function create(settings) {
        if (settings.goalMode === 'edition2016')
            settings = { ...settings, goal: settings.count <= 3 ? 8 : 7 };
        if (settings.entropy !== undefined && (!Array.isArray(settings.entropy) || settings.entropy.length !== 8 || settings.entropy.some(x => !Number.isInteger(x) || x < 0 || x > 0xffffffff)))
            throw Error('잘못된 난수 설정');
        if (!Number.isInteger(settings.count) || settings.count < 2 || settings.count > 8 || !Number.isInteger(settings.goal) || settings.goal < 5 || settings.goal > 10)
            throw Error('잘못된 설정');
        const players = Array.from({ length: settings.count }, (_, i) => ({ name: i ? ['', '로빈', '엘리너', '오스카', '미라', '테오', '루나', '레오'][i] : settings.name, ai: i > 0, level: settings.level, gold: 2, hand: [], city: [], roles: [], revealed: [] }));
        const g = { settings: { ...settings, entropy: undefined, seed: undefined }, rng: settings.entropy ? 0 : settings.seed >>> 0 || 123456789, random: stream(settings.seed, 1, settings.entropy), aiRandom: stream(settings.seed, 2, settings.entropy), round: 0, players, deck: [], crown: 0, phase: 'draft', active: 0, role: 0, roles: Array.from({ length: settings.count === 3 || settings.count === 8 || settings.count >= 4 && settings.extra ? 9 : 8 }, (_, i) => i + 1), pool: [], faceup: [], hidden: 0, draftOrder: [], draftIndex: 0, killed: 0, robbed: 0, thief: -1, bishop: -1, used: [], built: 0, decorated: 0, draw: [], first: null, message: '', version: 0, turns: 0 };
        if (settings.roleMode === 'random')
            g.roles = g.roles.map(r => { const ids = Citadels.roleGroups[r - 1].filter(id => (id !== 15 || settings.count >= 5) && (id !== 27 || settings.count >= 3)); return ids[rand(g, ids.length)]; });
        else if (settings.roleMode === 'custom') {
            const ids = settings.roleIds;
            if (!Array.isArray(ids) || ids.length !== 9 || ids.some((id, i) => !Number.isInteger(id) || !Citadels.roles[id]?.[0] || Citadels.rank(id) !== i + 1 || id === 15 && settings.count < 5 || id === 27 && settings.count < 3))
                throw Error('순위별 직업을 하나씩 선택하세요.');
            g.roles = g.roles.map(r => ids[r - 1]);
        }
        const selected = settings.districtMode === 'random' ? shuffle(g, [...Citadels.uniqueIds]).slice(0, 14) : settings.districtMode === 'custom' ? settings.districtIds : Citadels.classicUniqueIds;
        if (!selected || selected.length !== 14 || new Set(selected).size !== 14 || selected.some(id => !Citadels.uniqueIds.includes(id)))
            throw Error('특수 건물 14종을 선택하세요.');
        g.settings.districtIds = [...selected];
        const selectedSet = new Set(selected);
        g.deck = expectedIds.flatMap((id, i) => Citadels.defs[id].kind !== 'unique' || selectedSet.has(id) ? [{ uid: i + 1, id }] : []);
        shuffle(g, g.deck);
        for (const p of players)
            take(g, p, 4);
        g.crown = rand(g, players.length);
        startRound(g);
        return g;
    }
    Citadels.create = create;
    function startRound(g) { g.round++; g.role = 0; g.killed = 0; g.robbed = 0; g.thief = -1; g.bishop = -1; delete g.witch; delete g.warrants; delete g.threats; delete g.reaction; delete g.advisorDone; g.used = []; g.draw = []; delete g.inspection; delete g.pending; g.players.forEach(p => { p.roles = []; p.revealed = []; }); g.pool = shuffle(g, [...g.roles]); g.faceup = []; const n = g.players.length; const face = n >= 4 ? Math.max(0, g.roles.length - n - 2) : 0; for (let i = 0; i < face; i++) {
        const candidates = g.pool.filter(x => Citadels.rank(x) !== 4);
        const x = candidates[rand(g, candidates.length)];
        g.pool.splice(g.pool.indexOf(x), 1);
        g.faceup.push(x);
    } g.hidden = g.pool.shift(); g.draftOrder = Array.from({ length: n <= 3 ? n * 2 : n }, (_, i) => (g.crown + i) % n); g.draftIndex = 0; g.active = g.draftOrder[0]; g.phase = 'draft'; g.message = '이번 라운드의 직업을 비밀리에 선택하세요.'; }
    function nextDraft(g) { g.draftIndex++; const n = g.players.length; if (n === 3 && g.draftIndex === 3)
        g.pool.splice(rand(g, g.pool.length), 1); if (g.draftIndex === g.draftOrder.length) {
        g.pool = [];
        g.role = 0;
        const theater = g.players.findIndex(p => has(p, 'theater'));
        if (theater >= 0) {
            g.active = theater;
            g.phase = 'theater';
            g.message = '극장 능력 선택 중';
        }
        else
            nextRole(g);
        return;
    } if (n >= 4 && g.draftIndex === n - 1 && g.roles.length === n + 1)
        g.pool.push(g.hidden); g.active = g.draftOrder[g.draftIndex]; g.phase = 'draft'; }
    function queenReward(g, heir) { const n = g.players.length; const queen = g.players.findIndex(p => p.revealed.includes(15)); if (queen >= 0 && ((queen + 1) % n === heir || (queen + n - 1) % n === heir))
        g.players[queen].gold += 3; }
    function nextRole(g) { for (let i = g.role ? g.roles.indexOf(g.role) + 1 : 0; i < g.roles.length; i++) {
        g.role = g.roles[i];
        const idx = g.players.findIndex(p => p.roles.includes(g.role));
        if (idx < 0 || g.role === g.killed)
            continue;
        g.active = idx;
        const p = g.players[idx];
        p.revealed.push(g.role);
        if (g.role === g.robbed && g.thief >= 0) {
            g.players[g.thief].gold += p.gold;
            p.gold = 0;
        }
        if (Citadels.rank(g.role) === 4 && g.role !== 27)
            g.crown = idx;
        if (g.role === 5)
            g.bishop = g.witch?.target === g.role ? g.witch.owner : idx;
        if (g.role === 15 && g.witch?.target !== 15) {
            const king = g.players.findIndex(q => q.revealed.some(r => Citadels.rank(r) === 4));
            if (king >= 0)
                queenReward(g, king);
        }
        g.phase = 'resource';
        delete g.inspection;
        delete g.pending;
        g.used = [];
        g.built = 0;
        g.paidBuild = 0;
        g.decorated = 0;
        g.pickMode = 'resource';
        g.turns++;
        g.message = Citadels.roles[g.role][0] + '의 차례';
        return;
    } if (g.killed === 27 && !g.advisorDone) {
        const heir = g.players.findIndex(p => p.roles.includes(27));
        if (heir >= 0) {
            g.active = heir;
            g.role = 27;
            g.players[heir].revealed.push(27);
            g.phase = 'advisor';
            g.message = '황제의 보좌관이 왕관을 양도합니다.';
            return;
        }
    } if (Citadels.rank(g.killed) === 4 && g.killed !== 27) {
        const heir = g.players.findIndex(p => p.roles.includes(g.killed));
        if (heir >= 0) {
            g.crown = heir;
            g.players[heir].revealed.push(g.killed);
            queenReward(g, heir);
        }
    } finishRound(g); }
    function finishRound(g) { if (g.first !== null) {
        g.phase = 'finished';
        g.active = -1;
        g.message = '왕국의 새로운 지배자가 결정되었습니다.';
    }
    else
        startRound(g); }
    function buildingLimit(r) { return r === 13 ? 0 : r === 7 ? 3 : r === 14 || r === 22 ? 2 : 1; }
    Citadels.buildingLimit = buildingLimit;
    function incomeKind(r) { return { 4: 'noble', 10: 'noble', 5: 'faith', 6: 'trade', 12: 'trade', 8: 'military', 16: 'military', 18: 'military', 23: 'faith', 27: 'noble' }[r]; }
    function incomeCount(p, k) { let n = 0; for (const c of p.city)
        if (Citadels.defs[c.id].kind === k || c.id === 'school')
            n++; return n; }
    function afterResource(g) {
        if (g.witch?.target === g.role && !g.witch.resumed) {
            districtEndTurn(g, g.players[g.active]);
            g.witch.resumed = true;
            g.active = g.witch.owner;
            if (g.role === 15) {
                const king = g.players.findIndex(q => q.revealed.some(r => Citadels.rank(r) === 4));
                const n = g.players.length;
                if (king >= 0 && ((g.active + 1) % n === king || (g.active + n - 1) % n === king))
                    g.players[g.active].gold += 3;
            }
        }
        if (g.threats?.targets.includes(g.role) && !g.threats.resolved.includes(g.role)) {
            g.phase = 'threat';
            g.message = '협박에 대응하세요.';
            return;
        }
        g.phase = 'action';
        g.message = '능력을 사용하거나 건물을 건설하세요.';
    }
    function markerActions(g, m, type) { return g.roles.filter(r => Citadels.rank(r) > (type.startsWith('threat') ? 2 : 1) && r !== g.killed && r !== g.witch?.target && !m?.targets.includes(r)).map(value => ({ type, value })); }
    function crownActions(g, advisor = false) { return g.players.flatMap((p, i) => i === g.active || i === g.crown ? [] : advisor ? [{ type: 'crownNone', value: i }] : [...(p.gold ? [{ type: 'crownGold', value: i }] : []), ...(p.hand.length ? [{ type: 'crownCard', value: i }] : []), ...(!p.gold && !p.hand.length ? [{ type: 'crownNone', value: i }] : [])]); }
    function taxBuild(g, p) { if (g.roles.includes(19) && g.role !== 19 && p.gold > 0) {
        p.gold--;
        g.tax = (g.tax ?? 0) + 1;
    } }
    function settleBuild(g, p, c, paid) { p.city.push(c); g.paidBuild = (g.paidBuild ?? 0) + paid; taxBuild(g, p); check(g, p); g.message = p.name + ' · ' + Citadels.defs[c.id].name + ' 건설'; }
    function markerView(g, viewer) { const project = (m, size) => !m ? undefined : viewer === m.owner ? { targets: [...m.targets], signed: m.signed, resolved: [...m.resolved], revealed: (m.revealed ?? []).map(role => ({ role, real: role === m.signed })) } : m.targets.length === size ? { targets: [...m.targets].sort((a, b) => a - b), resolved: [...m.resolved], revealed: (m.revealed ?? []).map(role => ({ role, real: role === m.signed })) } : undefined; return { warrants: project(g.warrants, 3), threats: project(g.threats, 2), ...(g.reaction?.card ? { reactionCard: { ...g.reaction.card } } : {}) }; }
    Citadels.markerView = markerView;
    function newActionLabel(a, players) { const v = a.value; switch (a.type) {
        case 'bewitch': return '마녀 · ' + Citadels.roles[v][0] + ' 지정';
        case 'warrantReal': return '진짜 영장 · ' + Citadels.roles[v][0];
        case 'warrantFake': return '가짜 영장 · ' + Citadels.roles[v][0];
        case 'threatReal': return '진짜 협박 · ' + Citadels.roles[v][0];
        case 'threatFake': return '가짜 협박 · ' + Citadels.roles[v][0];
        case 'bribe': return '금화 절반으로 뇌물 지급';
        case 'refuseBribe': return '뇌물 거부';
        case 'revealThreat': return '협박 표식 공개';
        case 'skipThreat': return '표식 공개하지 않기';
        case 'confiscate': return '영장 공개 및 건물 몰수';
        case 'skipWarrant': return '몰수하지 않기';
        case 'crownGold': return players[v].name + '에게 왕관 · 금화 1개 받기';
        case 'crownCard': return players[v].name + '에게 왕관 · 카드 1장 받기';
        case 'crownNone': return players[v].name + '에게 왕관 양도';
    } }
    Citadels.newActionLabel = newActionLabel;
    function districtEndTurn(g, p) { if (has(p, 'park') && !p.hand.length)
        take(g, p, 2); if (has(p, 'poor') && !p.gold)
        p.gold++; }
    function endTurn(g) { const p = g.players[g.active]; districtEndTurn(g, p); if (g.role === 11)
        p.gold += g.paidBuild ?? 0; nextRole(g); }
    function legal(g) {
        if (g.phase === 'finished')
            return [];
        const p = g.players[g.active];
        switch (g.phase) {
            case 'advisor': return crownActions(g, true);
            case 'threat': return [{ type: 'bribe' }, { type: 'refuseBribe' }];
            case 'reaction': {
                const r = g.reaction;
                if (r.kind === 'threat')
                    return [{ type: 'skipThreat' }, { type: 'revealThreat' }];
                const c = r.card;
                return [{ type: 'skipWarrant' }, ...(g.warrants?.signed === g.role && !has(p, c.id) ? [{ type: 'confiscate' }] : [])];
            }
            case 'draft': return g.pool.map(value => ({ type: 'draft', value }));
            case 'discard': return g.pool.map(value => ({ type: 'discard', value }));
            case 'ability': {
                if (g.pending?.kind === 'wizard') {
                    const q = g.players[g.pending.targets[0]], a = [];
                    for (const c of q.hand) {
                        a.push({ type: 'wizardTake', value: c.uid });
                        if (c.id !== 'vault' && !(c.id === 'monument' && p.city.length >= 5) && cost(p, c) <= p.gold)
                            a.push({ type: 'wizardBuild', value: c.uid });
                    }
                    return a;
                }
                if (g.pending?.kind === 'seer')
                    return p.hand.map(c => ({ type: 'seerGive', value: c.uid }));
                return [];
            }
            case 'theater': return [{ type: 'theaterSkip' }, ...p.roles.flatMap(r => g.players.flatMap((q, i) => i !== g.active && q.roles.length ? [{ type: 'theaterSwap', value: pair(r, i) }] : []))];
            case 'resource': return [{ type: 'gold' }, ...(g.deck.length ? [{ type: 'cards' }] : [])];
            case 'pick': return g.draw.map(c => ({ type: 'pick', value: c.uid }));
            case 'action': break;
            default: return [];
        }
        const r = g.role;
        if (r === 24)
            return g.roles.filter(x => x !== 24).map(value => ({ type: 'bewitch', value }));
        if (r === 25 && g.warrants && g.warrants.targets.length < 3)
            return markerActions(g, g.warrants, 'warrantFake');
        if (r === 26 && g.threats && g.threats.targets.length < 2)
            return markerActions(g, g.threats, 'threatFake');
        const a = r === 27 && !g.used.includes('crown') ? [] : [{ type: 'end' }];
        if (r === 27 && !g.used.includes('crown'))
            a.push(...crownActions(g));
        if (r === 25 && !g.warrants)
            a.push(...markerActions(g, undefined, 'warrantReal'));
        if (r === 26 && !g.threats)
            a.push(...markerActions(g, undefined, 'threatReal'));
        const income = incomeKind(r);
        if (income && !g.used.includes('income'))
            a.push({ type: 'income' });
        if (r === 6 && !g.used.includes('bonus'))
            a.push({ type: 'bonus' });
        if (r === 7 && !g.used.includes('bonus'))
            a.push({ type: 'bonus' });
        if (r === 13 && !g.used.includes('bonus')) {
            a.push({ type: 'navGold' });
            if (g.deck.length)
                a.push({ type: 'navCards' });
        }
        if (r === 14 && !g.used.includes('bonus') && g.deck.length)
            a.push({ type: 'scholar' });
        if (r === 1 && !g.used.includes('ability'))
            for (const x of g.roles.filter(x => x !== 1))
                a.push({ type: 'assassinate', value: x });
        if (r === 2 && !g.used.includes('ability'))
            for (const x of g.roles.filter(x => Citadels.rank(x) > 2 && x !== g.killed && x !== g.witch?.target))
                a.push({ type: 'steal', value: x });
        if (r === 3 && !g.used.includes('ability')) {
            g.players.forEach((q, i) => { if (i !== g.active)
                a.push({ type: 'swap', value: i }); });
            if (p.hand.length)
                a.push({ type: 'redraw' });
        }
        if (r === 8 && !g.used.includes('ability'))
            g.players.forEach((q, i) => { if (citySize(q) >= g.settings.goal || i === g.bishop)
                return; for (const c of q.city)
                if (c.id !== 'keep' && destroyCost(q, c) <= p.gold)
                    a.push({ type: 'destroy', value: c.uid }); });
        if (r === 9 && g.decorated < 2 && p.gold > 0)
            for (const c of p.city.filter(c => !c.art))
                a.push({ type: 'decorate', value: c.uid });
        if (r === 16 && !g.used.includes('ability'))
            g.players.forEach((q, i) => { if (i === g.active || i === g.bishop || citySize(q) >= g.settings.goal)
                return; for (const c of q.city)
                if (c.id !== 'keep' && value(c) <= 3 && !has(p, c.id) && marshalCost(q, c) <= p.gold)
                    a.push({ type: 'seize', value: c.uid }); });
        if (r === 20 && !g.used.includes('ability'))
            g.players.forEach((_, i) => { if (i !== g.active)
                Object.keys(Citadels.kinds).forEach((_, k) => a.push({ type: 'spy', value: pair(i, k) })); });
        if (r === 21 && !g.used.includes('ability'))
            g.players.forEach((q, i) => { if (i !== g.active && q.hand.length)
                a.push({ type: 'wizardLook', value: i }); });
        if (r === 22 && !g.used.includes('ability') && g.players.some((q, i) => i !== g.active && q.hand.length))
            a.push({ type: 'seerTake' });
        if (r === 17) {
            if (!g.used.includes('abbotIncome')) {
                const n = incomeCount(p, 'faith');
                for (let gold = 0; gold <= n; gold++)
                    a.push({ type: 'abbotIncome', value: gold });
            }
            if (!g.used.includes('abbotGift')) {
                const richest = Math.max(...g.players.map(q => q.gold));
                if (p.gold < richest)
                    g.players.forEach((q, i) => { if (q.gold === richest)
                        a.push({ type: 'abbotGift', value: i }); });
            }
        }
        if (r === 18 && !g.used.includes('ability'))
            for (const own of p.city)
                if (own.id !== 'keep')
                    g.players.forEach((q, i) => { if (i === g.active || i === g.bishop || citySize(q) >= g.settings.goal || has(q, own.id))
                        return; for (const target of q.city)
                        if (target.id !== 'keep' && !has(p, target.id) && diplomatCost(q, own, target) <= p.gold)
                            a.push({ type: 'exchange', value: pair(own.uid, target.uid) }); });
        if (r === 19 && (g.tax ?? 0) > 0 && !g.used.includes('tax'))
            a.push({ type: 'tax' });
        if (has(p, 'smithy') && !g.used.includes('smithy') && p.gold >= 2 && g.deck.length)
            a.push({ type: 'smithy' });
        if (has(p, 'museum') && !g.used.includes('museum'))
            for (const c of p.hand)
                a.push({ type: 'museum', value: c.uid });
        if (has(p, 'laboratory') && !g.used.includes('laboratory'))
            for (const c of p.hand)
                a.push({ type: 'laboratory', value: c.uid });
        if (has(p, 'armory'))
            g.players.forEach(q => { if (citySize(q) >= g.settings.goal)
                return; for (const c of q.city)
                if (c.id !== 'armory')
                    a.push({ type: 'armory', value: c.uid }); });
        if (r !== 13)
            for (const c of p.hand) {
                if (c.id === 'vault' || c.id === 'monument' && p.city.length >= 5 || has(p, c.id) && !has(p, 'quarry') && r !== 21 || !freeBuild(r, c) && g.built >= buildingLimit(r))
                    continue;
                if (cost(p, c) <= p.gold)
                    a.push({ type: 'build', value: c.uid });
                else if (r === 23) {
                    const shortage = cost(p, c) - p.gold;
                    if (p.hand.length - 1 >= shortage)
                        g.players.forEach((q, i) => { if (i !== g.active && q.gold >= shortage)
                            a.push({ type: 'cardinalBuild', value: pair(c.uid, i) }); });
                }
                if (c.id === 'den')
                    for (let gold = Math.max(0, cost(p, c) - (p.hand.length - 1)); gold <= Math.min(p.gold, cost(p, c) - 1); gold++)
                        a.push({ type: 'denBuild', value: pair(c.uid, gold) });
                for (const sacrifice of p.city)
                    if (sacrifice.id === 'framework' || c.id === 'necropolis')
                        a.push({ type: 'sacrificeBuild', value: pair(c.uid, sacrifice.uid) });
            }
        return a;
    }
    Citadels.legal = legal;
    // Pair encoding contains only public/own card UIDs and is validated against legal actions.
    function pair(a, b) { return a * 1000 + b; }
    Citadels.pair = pair;
    function unpair(v) { return [Math.floor(v / 1000), v % 1000]; }
    Citadels.unpair = unpair;
    function diplomatCost(p, own, target) { return Math.max(0, value(target) - value(own)) + (has(p, 'wall') && target.id !== 'wall' ? 1 : 0); }
    Citadels.diplomatCost = diplomatCost;
    function discardDistrict(g, c) { delete c.art; g.deck.push(c); if (g.museum?.[c.uid]) {
        g.deck.push(...g.museum[c.uid]);
        delete g.museum[c.uid];
    } }
    function buildCard(g, p, c, paid, counted = true, cardsPaid = 0) { p.gold -= paid; p.hand = p.hand.filter(x => x.uid !== c.uid); if (counted && !freeBuild(g.role, c))
        g.built++; const m = g.warrants; if ((paid > 0 || cardsPaid > 0) && m?.targets.includes(g.role) && !m.resolved.includes(g.role)) {
        m.resolved.push(g.role);
        g.reaction = { kind: 'warrant', actor: g.active, card: c, paid };
        g.active = m.owner;
        g.phase = 'reaction';
        g.message = '영장 확인 중';
        return;
    } settleBuild(g, p, c, paid); }
    function freeBuild(r, c) { return c.id === 'stables' || r === 12 && Citadels.defs[c.id].kind === 'trade'; }
    function marshalCost(p, c) { return value(c) + (has(p, 'wall') && c.id !== 'wall' ? 1 : 0); }
    Citadels.marshalCost = marshalCost;
    function destroyCost(p, c) { return value(c) - 1 + (has(p, 'wall') && c.id !== 'wall' ? 1 : 0); }
    Citadels.destroyCost = destroyCost;
    function step(input, action, actor = input.active) {
        if (actor !== input.active || !legal(input).some(a => a.type === action.type && a.value === action.value))
            throw Error('허용되지 않은 행동');
        const g = structuredClone(input);
        const p = g.players[g.active];
        const v = action.value;
        g.version++;
        switch (action.type) {
            case 'bewitch':
                g.witch = { owner: g.active, target: v, resumed: false };
                g.message = '마녀가 ' + Citadels.roles[v][0] + ' 직업을 지정했습니다.';
                nextRole(g);
                break;
            case 'warrantReal':
            case 'threatReal': {
                const m = { owner: g.active, signed: v, targets: [v], resolved: [] };
                if (action.type === 'warrantReal')
                    g.warrants = m;
                else
                    g.threats = m;
                g.used.push('ability');
                break;
            }
            case 'warrantFake':
                g.warrants.targets.push(v);
                break;
            case 'threatFake':
                g.threats.targets.push(v);
                break;
            case 'bribe': {
                const m = g.threats, n = Math.floor(p.gold / 2);
                p.gold -= n;
                g.players[m.owner].gold += n;
                m.resolved.push(g.role);
                g.phase = 'action';
                break;
            }
            case 'refuseBribe':
                g.reaction = { kind: 'threat', actor: g.active };
                g.active = g.threats.owner;
                g.phase = 'reaction';
                g.message = '협박 표식 공개 여부 선택';
                break;
            case 'skipThreat':
            case 'revealThreat': {
                const m = g.threats, q = g.players[g.reaction.actor];
                if (action.type === 'revealThreat')
                    (m.revealed ??= []).push(g.role);
                if (action.type === 'revealThreat' && m.signed === g.role) {
                    p.gold += q.gold;
                    q.gold = 0;
                }
                m.resolved.push(g.role);
                g.active = g.reaction.actor;
                delete g.reaction;
                g.phase = 'action';
                break;
            }
            case 'skipWarrant':
            case 'confiscate': {
                const r = g.reaction, q = g.players[r.actor], c = r.card, paid = r.paid;
                if (action.type === 'confiscate') {
                    (g.warrants.revealed ??= []).push(g.role);
                    q.gold += paid;
                    p.city.push(c);
                    check(g, p);
                    taxBuild(g, p);
                    g.message = '치안판사가 ' + Citadels.defs[c.id].name + ' 건물을 몰수했습니다.';
                }
                else
                    settleBuild(g, q, c, paid);
                g.active = r.actor;
                delete g.reaction;
                g.phase = 'action';
                break;
            }
            case 'crownGold':
            case 'crownCard':
            case 'crownNone': {
                const advisor = g.phase === 'advisor', q = g.players[v];
                g.crown = v;
                if (action.type === 'crownGold') {
                    q.gold--;
                    p.gold++;
                }
                else if (action.type === 'crownCard')
                    p.hand.push(q.hand.splice(rand(g, q.hand.length), 1)[0]);
                g.used.push('crown');
                if (advisor) {
                    g.advisorDone = true;
                    queenReward(g, g.active);
                    finishRound(g);
                }
                break;
            }
            case 'draft':
                p.roles.push(v);
                g.pool.splice(g.pool.indexOf(v), 1);
                if (g.players.length === 2 && g.draftIndex > 0) {
                    g.phase = 'discard';
                    g.message = '남은 직업 중 한 장을 비공개로 제외하세요.';
                }
                else
                    nextDraft(g);
                break;
            case 'discard':
                g.pool.splice(g.pool.indexOf(v), 1);
                nextDraft(g);
                break;
            case 'spy': {
                const [seat, k] = unpair(v), q = g.players[seat], kind = Object.keys(Citadels.kinds)[k];
                g.inspection = { viewer: g.active, target: seat, cards: structuredClone(q.hand) };
                const n = q.hand.filter(c => Citadels.defs[c.id].kind === kind).length, amount = Math.min(q.gold, n);
                q.gold -= amount;
                p.gold += amount;
                take(g, p, n);
                g.used.push('ability');
                g.message = '스파이 능력 사용';
                break;
            }
            case 'wizardLook': {
                const q = g.players[v];
                g.inspection = { viewer: g.active, target: v, cards: structuredClone(q.hand) };
                g.pending = { kind: 'wizard', targets: [v] };
                g.phase = 'ability';
                g.used.push('ability');
                g.message = '마법사 카드 선택 중';
                break;
            }
            case 'wizardTake':
            case 'wizardBuild': {
                const q = g.players[g.pending.targets[0]], c = q.hand.find(c => c.uid === v);
                q.hand = q.hand.filter(h => h.uid !== v);
                p.hand.push(c);
                delete g.pending;
                g.phase = 'action';
                if (action.type === 'wizardBuild')
                    buildCard(g, p, c, cost(p, c), false);
                break;
            }
            case 'seerTake': {
                const targets = [];
                g.players.forEach((q, i) => { if (i === g.active || !q.hand.length)
                    return; targets.push(i); p.hand.push(q.hand.splice(rand(g, q.hand.length), 1)[0]); });
                g.used.push('ability');
                if (targets.length) {
                    g.pending = { kind: 'seer', targets };
                    g.phase = 'ability';
                    g.message = '예언자 카드 돌려주기';
                }
                break;
            }
            case 'seerGive': {
                const q = g.players[g.pending.targets.shift()], c = p.hand.find(c => c.uid === v);
                p.hand = p.hand.filter(h => h.uid !== v);
                q.hand.push(c);
                if (!g.pending.targets.length) {
                    delete g.pending;
                    g.phase = 'action';
                }
                break;
            }
            case 'cardinalBuild': {
                const [uid, i] = unpair(v), c = p.hand.find(c => c.uid === uid), q = g.players[i], shortage = cost(p, c) - p.gold, ids = action.ids ?? [];
                if (ids.length !== shortage || new Set(ids).size !== ids.length || ids.includes(uid) || ids.some(id => !p.hand.some(h => h.uid === id)))
                    throw Error('교환할 카드 확인');
                const chosen = new Set(ids);
                q.hand.push(...p.hand.filter(h => chosen.has(h.uid)));
                p.hand = p.hand.filter(h => !chosen.has(h.uid));
                p.gold += shortage;
                q.gold -= shortage;
                buildCard(g, p, c, cost(p, c));
                break;
            }
            case 'theaterSkip':
                nextRole(g);
                break;
            case 'theaterSwap': {
                const [own, seat] = unpair(v), q = g.players[seat], index = rand(g, q.roles.length), other = q.roles[index];
                q.roles[index] = own;
                p.roles[p.roles.indexOf(own)] = other;
                nextRole(g);
                break;
            }
            case 'gold':
                p.gold += 2 + (has(p, 'mine') ? 1 : 0);
                afterResource(g);
                break;
            case 'cards':
                g.pickMode = 'resource';
                g.draw = g.deck.splice(0, has(p, 'observatory') ? 3 : 2);
                if (has(p, 'library') || g.draw.length <= 1) {
                    p.hand.push(...g.draw);
                    g.draw = [];
                    afterResource(g);
                }
                else
                    g.phase = 'pick';
                break;
            case 'pick':
                p.hand.push(g.draw.find(c => c.uid === v));
                g.deck.push(...g.draw.filter(c => c.uid !== v));
                if (g.pickMode === 'scholar')
                    shuffle(g, g.deck);
                const scholar = g.pickMode === 'scholar';
                g.pickMode = 'resource';
                g.draw = [];
                if (scholar)
                    g.phase = 'action';
                else
                    afterResource(g);
                break;
            case 'build': {
                const c = p.hand.find(c => c.uid === v);
                buildCard(g, p, c, cost(p, c));
                break;
            }
            case 'sacrificeBuild': {
                const [uid, sid] = unpair(v), c = p.hand.find(c => c.uid === uid), s = p.city.find(c => c.uid === sid);
                p.city = p.city.filter(c => c.uid !== sid);
                discardDistrict(g, s);
                buildCard(g, p, c, 0);
                break;
            }
            case 'denBuild': {
                const [uid, paid] = unpair(v), c = p.hand.find(c => c.uid === uid), ids = action.ids ?? [];
                if (ids.length !== cost(p, c) - paid || new Set(ids).size !== ids.length || ids.includes(uid) || ids.some(id => !p.hand.some(h => h.uid === id)))
                    throw Error('지불 카드 확인');
                const chosen = new Set(ids);
                g.deck.push(...p.hand.filter(h => chosen.has(h.uid)));
                p.hand = p.hand.filter(h => !chosen.has(h.uid));
                buildCard(g, p, c, paid, true, ids.length);
                break;
            }
            case 'income': {
                const k = incomeKind(g.role);
                const amount = incomeCount(p, k);
                if (g.role === 10 || g.role === 23)
                    take(g, p, amount);
                else
                    p.gold += amount;
                g.used.push('income');
                break;
            }
            case 'bonus':
                if (g.role === 6)
                    p.gold++;
                else
                    take(g, p, 2);
                g.used.push('bonus');
                break;
            case 'abbotIncome': {
                const n = incomeCount(p, 'faith');
                p.gold += v;
                take(g, p, n - v);
                g.used.push('abbotIncome');
                break;
            }
            case 'abbotGift':
                g.players[v].gold--;
                p.gold++;
                g.used.push('abbotGift');
                break;
            case 'tax':
                p.gold += g.tax ?? 0;
                g.tax = 0;
                g.used.push('tax');
                break;
            case 'exchange': {
                const [uid, tid] = unpair(v), own = p.city.find(c => c.uid === uid), q = g.players.find(q => q.city.some(c => c.uid === tid)), target = q.city.find(c => c.uid === tid);
                p.gold -= diplomatCost(q, own, target);
                q.gold += Math.max(0, value(target) - value(own));
                p.city = p.city.filter(c => c.uid !== uid);
                q.city = q.city.filter(c => c.uid !== tid);
                p.city.push(target);
                q.city.push(own);
                check(g, p);
                check(g, q);
                g.used.push('ability');
                break;
            }
            case 'navGold':
                p.gold += 4;
                g.used.push('bonus');
                break;
            case 'navCards':
                take(g, p, 4);
                g.used.push('bonus');
                break;
            case 'scholar':
                g.used.push('bonus');
                g.pickMode = 'scholar';
                g.draw = g.deck.splice(0, 7);
                g.phase = 'pick';
                break;
            case 'smithy':
                p.gold -= 2;
                take(g, p, 3);
                g.used.push('smithy');
                break;
            case 'museum': {
                const c = p.city.find(c => c.id === 'museum'), stored = (g.museum ??= {})[c.uid] ??= [];
                stored.push(p.hand.find(c => c.uid === v));
                p.hand = p.hand.filter(c => c.uid !== v);
                g.used.push('museum');
                break;
            }
            case 'laboratory':
                g.deck.push(...p.hand.filter(c => c.uid === v));
                p.hand = p.hand.filter(c => c.uid !== v);
                p.gold += 2;
                g.used.push('laboratory');
                break;
            case 'seize': {
                const q = g.players.find(q => q.city.some(c => c.uid === v));
                const c = q.city.find(c => c.uid === v);
                p.gold -= marshalCost(q, c);
                q.gold += value(c);
                q.city = q.city.filter(c => c.uid !== v);
                p.city.push(c);
                check(g, p);
                g.used.push('ability');
                break;
            }
            case 'armory': {
                const own = p.city.find(c => c.id === 'armory');
                const q = g.players.find(q => q.city.some(c => c.uid === v));
                const c = q.city.find(c => c.uid === v);
                p.city = p.city.filter(x => x.uid !== own.uid);
                q.city = q.city.filter(x => x.uid !== v);
                discardDistrict(g, own);
                discardDistrict(g, c);
                break;
            }
            case 'assassinate':
                g.killed = v;
                g.used.push('ability');
                g.message = Citadels.roles[v][0] + ' 직업이 지목되었습니다.';
                break;
            case 'steal':
                g.robbed = v;
                g.thief = g.active;
                g.used.push('ability');
                g.message = Citadels.roles[v][0] + ' 직업이 도둑의 표적이 되었습니다.';
                break;
            case 'swap':
                [p.hand, g.players[v].hand] = [g.players[v].hand, p.hand];
                g.used.push('ability');
                break;
            case 'redraw': {
                const ids = action.ids ?? [];
                if (!ids.length || new Set(ids).size !== ids.length || ids.some(id => !p.hand.some(c => c.uid === id)))
                    throw Error('교환 카드 확인');
                const selected = p.hand.filter(c => ids.includes(c.uid));
                p.hand = p.hand.filter(c => !ids.includes(c.uid));
                g.deck.push(...selected);
                take(g, p, selected.length);
                g.used.push('ability');
                break;
            }
            case 'destroy': {
                const q = g.players.find(q => q.city.some(c => c.uid === v));
                const c = q.city.find(c => c.uid === v);
                p.gold -= destroyCost(q, c);
                q.city = q.city.filter(c => c.uid !== v);
                discardDistrict(g, c);
                g.used.push('ability');
                g.message = Citadels.defs[c.id].name + ' 건물이 파괴되었습니다.';
                break;
            }
            case 'decorate':
                p.gold--;
                p.city.find(c => c.uid === v).art = true;
                g.decorated++;
                break;
            case 'end':
                endTurn(g);
                break;
        }
        return g;
    }
    Citadels.step = step;
    function scores(g) { return g.players.map((p, i) => { const base = p.city.reduce((n, c) => n + value(c), 0), complete = g.first === i ? 4 : citySize(p) >= g.settings.goal ? 2 : 0; const variants = has(p, 'haunted') ? ['unique', 'noble', 'faith', 'trade', 'military'] : ['unique']; let best = { diversity: 0, extra: -1 }; for (const variant of variants) {
        const types = p.city.map(c => c.id === 'haunted' ? variant : Citadels.defs[c.id].kind), kinds = new Set(types), diversity = kinds.size === 5 ? 3 : 0, unique = types.filter(k => k === 'unique').length;
        const extra = (has(p, 'dragon') ? 2 : 0) + (has(p, 'treasury') ? p.gold : 0) + (has(p, 'ivory') && unique === 1 ? 5 : 0) + (has(p, 'map') ? p.hand.length : 0) + (has(p, 'statue') && g.crown === i ? 5 : 0) + (has(p, 'well') ? unique : 0) + (has(p, 'basilica') ? p.city.filter(c => value(c) % 2 === 1).length : 0) + (has(p, 'capitol') && [...kinds].some(k => types.filter(t => t === k).length >= 3) ? 3 : 0) + (p.hand.some(c => c.id === 'vault') ? 3 : 0) + p.city.reduce((n, c) => n + (g.museum?.[c.uid]?.length ?? 0), 0);
        if (diversity + extra > best.diversity + best.extra)
            best = { diversity, extra };
    } return { i, name: p.name, base, diversity: best.diversity, complete, extra: best.extra, total: base + best.diversity + complete + best.extra, tie: Math.max(0, ...p.revealed.map(Citadels.rank)) }; }).sort((a, b) => b.total - a.total || b.tie - a.tie).map((x, _, all) => ({ ...x, place: all.findIndex(y => y.total === x.total && y.tie === x.tie) + 1 })); }
    Citadels.scores = scores;
    const expectedIds = Object.values(Citadels.defs).flatMap(d => Array.from({ length: d.count }, () => d.id));
    function invariant(g) { const all = [...g.deck, ...g.draw, ...(g.reaction?.card ? [g.reaction.card] : []), ...g.players.flatMap(p => [...p.hand, ...p.city]), ...Object.values(g.museum ?? {}).flat()]; const activeIds = new Set(g.settings.districtIds ?? Citadels.classicUniqueIds); const expectedCount = expectedIds.length - Citadels.uniqueIds.length + activeIds.size; if (all.length !== expectedCount || new Set(all.map(c => c.uid)).size !== expectedCount || all.some(c => !Number.isInteger(c.uid) || expectedIds[c.uid - 1] !== c.id || Citadels.defs[c.id].kind === 'unique' && !activeIds.has(c.id)))
        throw Error('card conservation'); if (g.players.some(p => !Number.isSafeInteger(p.gold) || p.gold < 0 || p.city.some(c => c.id === 'vault')))
        throw Error('invalid city/gold'); if (Object.keys(g.museum ?? {}).some(uid => !g.players.some(p => p.city.some(c => c.uid === Number(uid) && c.id === 'museum'))))
        throw Error('orphan museum cards'); if (g.tax !== undefined && (!Number.isSafeInteger(g.tax) || g.tax < 0))
        throw Error('invalid tax'); for (const [m, max] of [[g.warrants, 3], [g.threats, 2]]) {
        if (m && (!g.players[m.owner] || m.targets.length > max || new Set(m.targets).size !== m.targets.length || !m.targets.includes(m.signed) || m.targets.some(r => !g.roles.includes(r)) || m.resolved.some(r => !m.targets.includes(r)) || (m.revealed ?? []).some(r => !m.targets.includes(r))))
            throw Error('invalid markers');
    } if (g.reaction && (!g.players[g.reaction.actor] || g.phase !== 'reaction'))
        throw Error('invalid reaction'); const selected = g.players.flatMap(p => p.roles); if (new Set(selected).size !== selected.length || selected.some(x => !g.roles.includes(x)))
        throw Error('role conservation'); if (g.phase !== 'finished' && (!g.players[g.active] || !legal(g).length))
        throw Error('no active action'); }
    Citadels.invariant = invariant;
})(Citadels || (Citadels = {}));
var Citadels;
(function (Citadels) {
    function aiView(g) { const cards = (xs) => xs.map(c => ({ ...c })); const own = g.players[g.active]; return { active: g.active, phase: g.phase, role: g.role, settings: { goal: g.settings.goal }, own: { ...own, hand: cards(own.hand), city: cards(own.city), roles: [...own.roles], revealed: [...own.revealed] }, players: g.players.map(p => ({ gold: p.gold, city: cards(p.city), handCount: p.hand.length, revealed: [...p.revealed] })), draw: cards(g.draw), roles: [...g.roles], faceup: [...g.faceup], killed: g.killed, witchTarget: g.witch?.target ?? 0, crown: g.crown, markers: Citadels.markerView(g, g.active), ...(g.inspection?.viewer === g.active ? { inspection: cards(g.inspection.cards) } : {}), legal: Citadels.legal(g) }; }
    Citadels.aiView = aiView;
    function chooseAI(g, random) {
        const p = g.own, a = g.legal;
        if (!a.length)
            throw Error('no legal action');
        const mode = p.level;
        const others = g.players.filter((_, i) => i !== g.active);
        const noise = () => random(100) / 100;
        const pick = (list) => list[random(list.length)];
        const sorted = (list, f) => { let best = list[0], score = -Infinity; for (const x of list) {
            const v = f(x) + noise() * .15;
            if (v > score) {
                best = x;
                score = v;
            }
        } return best; };
        const known = new Set([...(g.faceup ?? []), ...p.roles]);
        const roleValue = (id) => ({ 1: 0, 2: 1, 3: 1.5, 4: 2.5, 5: 2, 6: 3, 7: 3.5, 8: 2.5, 9: 2 })[Citadels.rank(id)] ?? 0;
        const useful = (list) => { const f = list.filter(x => !known.has(x.value)); return f.length ? f : list; };
        const size = (q) => q.city.length + (q.city.some(c => c.id === 'monument') ? 1 : 0);
        const leader = Math.max(...others.map(size), 0);
        const crownScore = (x) => { const q = g.players[x.value]; return -size(q) * 1.5 - q.gold * .15 + (x.type === 'crownGold' ? (p.gold < 4 ? 1.2 : .6) : x.type === 'crownCard' ? (p.hand.length < 2 ? 1.4 : .4) : 0); };
        if (g.phase === 'draft') {
            if (mode === 'easy')
                return pick(a);
            return sorted(a, x => { const id = x.value, r = Citadels.rank(id); const color = { 4: 'noble', 5: 'faith', 6: 'trade', 8: 'military' }[r]; let s = { 1: 1, 2: 1, 3: p.hand.length < 2 ? 5 : 1, 4: 2, 5: 2, 6: 3, 7: p.gold >= 3 ? 6 : p.hand.length < 2 ? 5 : 2, 8: 2, 9: 1 }[r]; return s + (id === 13 ? -2 : 0) + (id === 11 ? 1 : 0) + (color ? p.city.filter(c => Citadels.defs[c.id].kind === color).length * 1.4 : 0) + noise() * (mode === 'hard' ? .6 : 3); });
        }
        if (g.phase === 'discard')
            return pick(a);
        if (g.phase === 'theater') {
            const swaps = a.filter(x => x.type === 'theaterSwap' && [1, 2, 3].includes(Citadels.rank(Citadels.unpair(x.value)[0])));
            return swaps.length && mode !== 'easy' ? pick(swaps) : a[0];
        }
        if (g.phase === 'reaction')
            return a.find(x => x.type === 'confiscate') ?? (mode !== 'easy' && g.markers?.threats?.signed !== g.role ? a.find(x => x.type === 'skipThreat') : a.find(x => x.type === 'revealThreat')) ?? a[0];
        if (g.phase === 'threat')
            return p.gold >= 2 ? a[0] : a[1];
        if (g.phase === 'advisor')
            return mode === 'easy' ? pick(a) : sorted(a, crownScore);
        const special = a.filter(x => ['bewitch', 'warrantReal', 'warrantFake', 'threatReal', 'threatFake', 'crownGold', 'crownCard', 'crownNone'].includes(x.type));
        if (special.length) {
            if (mode === 'easy')
                return pick(special);
            const crowns = special.filter(x => x.type.startsWith('crown'));
            if (crowns.length)
                return sorted(crowns, crownScore);
            return sorted(useful(special), x => roleValue(x.value) + noise());
        }
        if (g.phase === 'ability') {
            const builds = a.filter(x => x.type === 'wizardBuild');
            if (builds.length)
                return sorted(builds, x => { const c = g.inspection.find(c => c.uid === x.value); return Citadels.value(c); });
            if (a[0].type === 'wizardTake')
                return sorted(a, x => { const c = g.inspection.find(c => c.uid === x.value); return -Citadels.cost(p, c) + Number(!Citadels.has(p, c.id)) * 3; });
            return sorted(a, x => { const c = p.hand.find(c => c.uid === x.value); return Number(Citadels.has(p, c.id)) * 8 + Citadels.value(c) - Number(c.id === 'vault') * 10; });
        }
        if (g.phase === 'resource') {
            if (a.length === 1)
                return a[0];
            const usable = p.hand.filter(c => !Citadels.has(p, c.id));
            return a.find(x => x.type === (usable.length === 0 || p.gold >= 5 && usable.length < 3 ? 'cards' : 'gold'));
        }
        if (g.phase === 'pick')
            return sorted(a, x => { const c = g.draw.find(c => c.uid === x.value); return (Citadels.has(p, c.id) || p.hand.some(h => h.id === c.id) ? -9 : 0) + (Citadels.cost(p, c) <= p.gold ? 5 : 0) - Citadels.cost(p, c) * .4; });
        const nav = a.find(x => x.type === (p.hand.length < 3 ? 'navCards' : 'navGold')) ?? a.find(x => x.type === 'navGold');
        if (nav)
            return nav;
        const tax = a.find(x => x.type === 'tax');
        if (tax)
            return tax;
        const gift = a.find(x => x.type === 'abbotGift');
        if (gift)
            return gift;
        const abbot = a.filter(x => x.type === 'abbotIncome');
        if (abbot.length)
            return p.hand.length < 2 ? abbot[0] : abbot.at(-1);
        const spy = a.filter(x => x.type === 'spy');
        if (spy.length)
            return sorted(spy, x => { const [seat] = Citadels.unpair(x.value); return g.players[seat].handCount + Math.min(g.players[seat].gold, 4) * .4 + noise(); });
        const wiz = a.filter(x => x.type === 'wizardLook');
        if (wiz.length)
            return sorted(wiz, x => g.players[x.value].handCount);
        const seer = a.find(x => x.type === 'seerTake');
        if (seer)
            return seer;
        const bonus = a.find(x => x.type === 'bonus' || x.type === 'scholar');
        if (bonus)
            return bonus;
        const build = a.filter(x => x.type === 'build');
        const income = a.find(x => x.type === 'income');
        if (income && (!build.length || p.gold < 4))
            return income;
        if (build.length) {
            if (mode === 'easy')
                return pick(build);
            return sorted(build, x => { const c = p.hand.find(c => c.uid === x.value); return (mode === 'hard' && p.city.length >= g.settings.goal - 2 ? Citadels.value(c) : 4 - Citadels.cost(p, c) * .6) + (p.city.some(h => Citadels.defs[h.id].kind === Citadels.defs[c.id].kind) ? 0 : 1.5); });
        }
        if (income)
            return income;
        const cardinal = a.find(x => x.type === 'cardinalBuild');
        if (cardinal && mode !== 'easy') {
            const [uid] = Citadels.unpair(cardinal.value), c = p.hand.find(c => c.uid === uid);
            const ids = p.hand.filter(c => c.uid !== uid).sort((a, b) => Number(Citadels.has(p, b.id)) - Number(Citadels.has(p, a.id)) || Number(a.id === 'vault') - Number(b.id === 'vault') || Citadels.value(b) - Citadels.value(a)).slice(0, Citadels.cost(p, c) - p.gold).map(c => c.uid);
            return { ...cardinal, ids };
        }
        const den = a.find(x => x.type === 'denBuild' && (() => { const [uid, paid] = Citadels.unpair(x.value), c = p.hand.find(h => h.uid === uid); return Citadels.cost(p, c) - paid <= Math.max(0, p.hand.length - 2); })());
        if (den && mode !== 'easy') {
            const [uid, paid] = Citadels.unpair(den.value), c = p.hand.find(h => h.uid === uid);
            const ids = p.hand.filter(h => h.uid !== uid).sort((a, b) => Number(Citadels.has(p, b.id)) - Number(Citadels.has(p, a.id)) || Number(a.id === 'vault') - Number(b.id === 'vault') || Citadels.value(b) - Citadels.value(a)).slice(0, Citadels.cost(p, c) - paid).map(h => h.uid);
            return { ...den, ids };
        }
        const swap = a.filter(x => x.type === 'swap' && g.players[x.value].handCount > p.hand.length + 1);
        if (swap.length)
            return sorted(swap, x => g.players[x.value].handCount);
        const redraw = a.find(x => x.type === 'redraw');
        if (redraw) {
            const ids = p.hand.filter(c => Citadels.has(p, c.id)).map(c => c.uid);
            if (ids.length)
                return { ...redraw, ids };
        }
        const attack = a.filter(x => x.type === 'assassinate' || x.type === 'steal');
        if (attack.length)
            return mode === 'easy' ? sorted(attack, x => x.value === 7 || x.value === 6 ? 3 + noise() : noise() * 2) : sorted(useful(attack), x => roleValue(x.value) + noise() * 2);
        const destroy = a.filter(x => x.type === 'destroy' && !p.city.some(c => c.uid === x.value));
        if (destroy.length && mode !== 'easy') {
            const best = sorted(destroy, x => { const q = others.find(q => q.city.some(c => c.uid === x.value)); const c = q.city.find(c => c.uid === x.value); return q.city.length * 2 - Citadels.destroyCost(q, c); });
            if (p.gold >= 2 || others.some(q => q.city.length >= g.settings.goal - 1))
                return best;
        }
        const sacrifice = a.find(x => x.type === 'sacrificeBuild' && (() => { const [c, s] = Citadels.unpair(x.value), card = p.hand.find(h => h.uid === c), own = p.city.find(h => h.uid === s); return Citadels.value(card) > Citadels.value(own) && card.id !== 'vault'; })());
        if (sacrifice && mode !== 'easy')
            return sacrifice;
        const exchange = a.find(x => x.type === 'exchange' && (() => { const [c, t] = Citadels.unpair(x.value), own = p.city.find(h => h.uid === c), target = others.flatMap(q => q.city).find(h => h.uid === t); return Citadels.value(target) > Citadels.value(own); })());
        if (exchange && mode !== 'easy')
            return exchange;
        const seize = a.find(x => x.type === 'seize');
        if (seize && mode !== 'easy')
            return seize;
        const lab = a.find(x => x.type === 'laboratory' && (Citadels.has(p, p.hand.find(c => c.uid === x.value).id) || p.hand.find(c => c.uid === x.value).id !== 'vault' && p.hand.length > 4));
        if (lab)
            return lab;
        const smithy = a.find(x => x.type === 'smithy');
        if (smithy && p.hand.length < 2)
            return smithy;
        const armory = a.find(x => x.type === 'armory' && others.some(q => q.city.length >= g.settings.goal - 1 && q.city.some(c => c.uid === x.value)));
        if (armory && mode === 'hard')
            return armory;
        const museum = a.find(x => x.type === 'museum' && (() => { const c = p.hand.find(h => h.uid === x.value); return c.id !== 'vault' && (Citadels.has(p, c.id) || p.hand.length > 4); })());
        if (museum)
            return museum;
        const decorate = a.find(x => x.type === 'decorate');
        if (decorate && (p.gold >= 4 || p.city.length >= g.settings.goal - 1))
            return decorate;
        return { type: 'end' };
    }
    Citadels.chooseAI = chooseAI;
    // Hard AI: determinized Monte Carlo. Every fact the AI could not legally know
    // (other hands, deck order, museum cards, unrevealed roles, others' signed markers,
    // the RNG streams) is resampled before each rollout, so real secrets never influence the choice.
    function determinize(g, me, r) {
        const s = structuredClone(g);
        const sh = (a) => { for (let i = a.length - 1; i > 0; i--) {
            const j = r(i + 1);
            [a[i], a[j]] = [a[j], a[i]];
        } return a; };
        const others = s.players.map((_, i) => i).filter(i => i !== me);
        const mine = new Set(s.players[me].city.map(c => c.uid));
        const museums = Object.keys(s.museum ?? {}).filter(uid => !mine.has(Number(uid)));
        const pool = sh([...s.deck, ...others.flatMap(i => s.players[i].hand), ...museums.flatMap(uid => s.museum[uid])].sort((a, b) => a.uid - b.uid));
        for (const i of others)
            s.players[i].hand = pool.splice(0, s.players[i].hand.length);
        for (const uid of museums)
            s.museum[uid] = pool.splice(0, s.museum[uid].length);
        s.deck = pool;
        const known = new Set([...s.faceup, ...s.players[me].roles, ...(s.active === me ? s.pool : []), ...s.players.flatMap(p => p.revealed)]);
        const unknown = sh(s.roles.filter(x => !known.has(x)).sort((a, b) => a - b));
        for (const i of others) {
            const p = s.players[i];
            p.roles = p.roles.map(x => p.revealed.includes(x) ? x : unknown.shift());
        }
        if (unknown.length)
            s.hidden = unknown[0];
        for (const key of ['warrants', 'threats']) {
            const m = s[key];
            if (m && m.owner !== me && !(m.revealed ?? []).includes(m.signed)) {
                const c = m.targets.filter(x => !(m.revealed ?? []).includes(x)).sort((a, b) => a - b);
                m.signed = c[r(c.length)];
            }
        }
        if (s.inspection && s.inspection.viewer !== me)
            delete s.inspection;
        s.players.forEach(p => p.level = 'normal');
        const fresh = (domain) => ({ key: Array.from({ length: 8 }, () => (r(0x10000) * 0x10000 + r(0x10000)) >>> 0), domain, counter: 0, words: [], index: 0 });
        s.random = fresh(1);
        s.aiRandom = fresh(2);
        return s;
    }
    function evaluate(s, me) {
        const sc = Citadels.scores(s), own = sc.find(x => x.i === me), p = s.players[me];
        let v = own.total - Math.max(...sc.filter(x => x.i !== me).map(x => x.total));
        if (s.phase === 'finished')
            v += own.place === 1 ? 15 : 0;
        else
            v += Math.min(p.gold, 8) * .35 + Math.min(p.hand.length, 4) * .5;
        return v;
    }
    // 검색은 조각으로 나눠 할 수 있다: searchStart → searchStep(여러 번) → searchPick.
    // 서버(무료 플랜 CPU 10ms)는 조각마다 다른 호출에서 돌리고, 로컬에서는 한 번에 끝까지 돌린다.
    const ROLLOUTS = 8;
    function searchStart(g, base) {
        const me = g.active, legal = Citadels.legal(g);
        let cands = null;
        if (g.phase === 'draft' || g.phase === 'resource' && legal.length > 1)
            cands = legal;
        else if (g.phase === 'action' && ['build', 'end', 'income'].includes(base.type)) {
            const builds = legal.filter(x => x.type === 'build');
            if (builds.length)
                cands = [...builds, ...legal.filter(x => x.type === 'end' || x.type === 'income')];
        }
        if (!cands || cands.length < 2)
            return null;
        return { me, version: g.version, base, cands, totals: cands.map(() => 0), counts: cands.map(() => 0), tries: cands.map(() => 0), next: 0 };
    }
    // budget: 시뮬레이션 step 호출 수의 상한 (Infinity면 끝까지). 진행 중인 모의 라운드는 다음 조각에서 이어 간다. 끝났으면 true.
    function searchStep(g, st, budget = Infinity) {
        const r = (n) => Citadels.aiRand(g, n);
        const total = st.cands.length * ROLLOUTS;
        let used = 0;
        while (used < budget) {
            if (st.cur) {
                const cur = st.cur;
                try {
                    if (cur.s.phase !== 'finished' && cur.s.round === cur.round && cur.n < 300) {
                        cur.s = Citadels.step(cur.s, ai(cur.s));
                        cur.n++;
                        used++;
                        continue;
                    }
                    st.totals[cur.c] += evaluate(cur.s, st.me);
                    st.counts[cur.c]++;
                }
                catch { }
                st.cur = null;
                continue;
            }
            if (st.tries.reduce((a, b) => a + b, 0) >= total)
                return true;
            const c = st.next;
            st.next = (st.next + 1) % st.cands.length;
            if (st.tries[c] >= ROLLOUTS)
                continue;
            st.tries[c]++;
            try {
                const s = Citadels.step(determinize(g, st.me, r), st.cands[c], st.me);
                st.cur = { c, s, round: s.round, n: 0 };
            }
            catch { }
            used++;
        }
        return !st.cur && st.tries.reduce((a, b) => a + b, 0) >= total;
    }
    function searchPick(st) {
        let best = st.base, bestValue = -Infinity;
        st.cands.forEach((a, c) => { if (st.counts[c] && st.totals[c] / st.counts[c] > bestValue) { bestValue = st.totals[c] / st.counts[c]; best = a; } });
        return best;
    }
    function searchAI(g, base) {
        const st = searchStart(g, base);
        if (!st)
            return base;
        searchStep(g, st);
        return searchPick(st);
    }
    Citadels.searchStart = searchStart;
    Citadels.searchStep = searchStep;
    Citadels.searchPick = searchPick;
    Citadels.baseAI = (g) => chooseAI(aiView(g), n => Citadels.aiRand(g, n));
    function ai(g) { const base = chooseAI(aiView(g), n => Citadels.aiRand(g, n)); return g.players[g.active].level === 'hard' ? searchAI(g, base) : base; }
    Citadels.ai = ai;
})(Citadels || (Citadels = {}));

export default Citadels;
