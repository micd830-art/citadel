var CitadelsUI;
(function (CitadelsUI) {
    const C = Citadels;
    const root = document.getElementById('app');
    const STORE = 'citadels-local-v1';
    const PREF = 'citadels-prefs-v1';
    const read = (key) => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
    const save = (key, x) => { try { localStorage.setItem(key, JSON.stringify(x)); } catch { } };
    let prefs = { name: '', volume: 45, speed: 1, ...read(PREF) };
    let g = null, selected = null, replacing = false, replaceIds = new Set();
    let aiTimer = null, deadline = 0, clockKey = '', paused = false, pauseLeft = 0, playAcc = 0, playSince = 0, netBase = 0;
    let td = null, lastTouch = 0; // 터치 끌어 놓기 상태
    let confirmAction = null, modal = '', soundCtx = null, toast = '', toastId = null, scene = 'home';
    let settings = { count: 4, goal: 8, goalMode: 'edition2016', seconds: 90, level: 'normal', extra: false, roleMode: 'classic', roleIds: [1, 2, 3, 4, 5, 6, 7, 8, 9], districtMode: 'classic', districtIds: [...C.classicUniqueIds], ...(read(PREF)?.settings ?? {}) };
    settings.districtIds = (settings.districtIds ?? []).filter(id => C.uniqueIds.includes(id));
    let ME = 0, mode = 'local', net = null, joinCode = '', netError = '', chat = [], chatOpen = false, unread = 0, tickT = null;
    const ONLINE = typeof window !== 'undefined' && window.CITADEL_ONLINE === true;
    const hc = (p) => p.handCount ?? p.hand.length;
    const dc = (s) => s.deckCount ?? s.deck.length;
    const legalNow = () => !g ? [] : mode === 'online' ? (g.legal ?? []) : C.legal(g);
    const marksNow = (s) => mode === 'online' ? (s.markers ?? {}) : C.markerView(s, ME);
    const scoresNow = () => mode === 'online' ? (g.scores ?? C.scores(g)) : C.scores(g);
    const seatOrder = () => { const n = g.players.length; return Array.from({ length: n - 1 }, (_, k) => (ME + 1 + k) % n); };
    let endHint = '', setupError = '', held = null, reveal = null, guideTab = 'rules', draftSel = null, log = [];
    const roleAllowed = (id, count) => (id !== 15 || count >= 5) && (id !== 27 || count >= 3);
    const settingsFrom = (s) => ({ count: s.count, goal: s.goal, goalMode: s.goalMode ?? 'fixed', seconds: s.seconds, level: s.level, extra: s.extra, roleMode: s.roleMode ?? 'classic', roleIds: [...(s.roleIds ?? [1, 2, 3, 4, 5, 6, 7, 8, 9])], districtMode: s.districtMode ?? 'classic', districtIds: [...(s.districtIds ?? C.classicUniqueIds)] });
    const josa = (w, pair) => { const ch = String(w).trim().slice(-1), code = ch.charCodeAt(0) - 0xAC00; const bat = code >= 0 && code <= 11171 ? code % 28 !== 0 : /[0136-8lmnrLMNR]$/.test(ch); if (pair === '으로') { const rieul = code >= 0 && code <= 11171 && code % 28 === 8; return w + (bat && !rieul && !/[178lLrR]$/.test(ch) ? '으로' : '로'); } const [a, b] = { 이가: ['이', '가'], 은는: ['은', '는'], 와과: ['과', '와'], 을를: ['을', '를'] }[pair]; return w + (bat ? a : b); };
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // ---------- art ----------
    const ROLE_SLUG = ['', 'assassin', 'thief', 'magician', 'king', 'bishop', 'merchant', 'architect', 'warlord', 'artist', 'patrician', 'alchemist', 'trader', 'navigator', 'scholar', 'queen', 'marshal', 'abbot', 'diplomat', 'tax-collector', 'spy', 'wizard', 'seer', 'cardinal', 'witch', 'magistrate', 'blackmailer', 'emperor'];
    const DMAP = { post: 'trading-post', hall: 'town-hall', watch: 'watchtower', battle: 'training-ground' };
    const UMAP = { dragon: 'dragon-gate', mine: 'gold-mine', wall: 'great-wall', treasury: 'imperial-treasury', ivory: 'ivory-tower', map: 'map-room', poor: 'poor-house', well: 'wishing-well', vault: 'secret-vault', school: 'school-of-magic', haunted: 'haunted-quarter', den: 'thieves-den' };
    const ROLE_DETAIL = {
        1: '직업 하나를 지목해 암살합니다. 그 직업은 불려도 공개하지 않고 이번 라운드 차례를 통째로 건너뜁니다.',
        24: '자원을 가져온 뒤 직업 하나에 마법을 걸고 차례를 멈춥니다(멈춘 동안 건설 불가). 그 직업이 불리면 주인은 자원만 가져오고 차례가 끝나며, 마녀가 그 직업으로 차례를 이어 갑니다. 능력·건설 한도는 그 직업 것을 쓰고 손패·금화·도시는 마녀 것을 씁니다. 왕이 걸려도 왕관은 왕 주인이 받습니다. 그 직업이 이번 판에 없으면 마녀는 다시 차례를 하지 못합니다.',
        25: '영장 3장을 직업 3개에 엎어 둡니다(그중 1장만 진짜). 진짜 영장이 붙은 직업의 사람이 금화를 내고 건물을 지으면, 영장을 공개하고 그 건물을 내 도시에 공짜로 가져옵니다. 상대는 낸 금화를 돌려받습니다. 그 차례의 첫 건물만 해당되고, 내가 같은 건물을 가졌으면 압수할 수 없습니다.',
        2: '직업 하나를 지목합니다. 그 직업이 공개되는 순간 그 사람의 금화를 모두 가져옵니다. 1번 직업, 암살된 직업, 마법에 걸린 직업은 지목할 수 없습니다.',
        20: '상대 한 명과 건물 유형 하나를 고릅니다. 그 사람 손패를 보고, 그 유형 카드 한 장마다 그 사람 금화 1개를 가져오고 덱에서 카드 1장을 뽑습니다. 금화가 모자라면 있는 만큼만 가져오고 카드는 다 뽑습니다.',
        26: '협박 표식 2개를 직업 2개에 엎어 둡니다(그중 하나만 진짜). 협박받은 사람은 자원을 가져온 뒤 금화 절반(내림)을 뇌물로 주거나 거절합니다. 거절하면 내가 표식을 공개할 수 있고, 진짜라면 그 사람 금화를 모두 가져옵니다. 1번, 암살된 직업, 마법에 걸린 직업에는 걸 수 없습니다.',
        3: '둘 중 하나를 합니다. ① 다른 사람과 손패를 통째로 바꿉니다(내 손패가 없으면 그냥 가져옵니다). ② 손패에서 원하는 만큼 덱 밑에 버리고 같은 수만큼 새로 뽑습니다.',
        21: '다른 사람의 손패를 보고 1장을 골라, 비용을 내고 바로 짓거나 내 손패로 가져옵니다. 이렇게 짓는 건물은 건설 한도에 들어가지 않고, 이번 차례에는 같은 이름 건물도 지을 수 있습니다.',
        22: '손패가 있는 다른 사람 모두에게서 카드를 1장씩 무작위로 가져온 뒤, 그 사람들에게 내 손패에서 1장씩 돌려줍니다. 이번 차례에 2채까지 지을 수 있습니다.',
        4: '귀족 건물마다 금화 1개를 받습니다. 공개되면 왕관을 가져와 다음 라운드에 가장 먼저 직업을 고릅니다. 암살당해도 라운드가 끝날 때 왕관을 받습니다.',
        10: '귀족 건물마다 카드 1장을 받습니다. 왕관은 왕과 똑같이 가져옵니다(암살·마법의 경우도 같음).',
        27: '귀족 건물마다 금화 1개를 받습니다. 왕관을 가진 사람에게서 왕관을 가져와 나 아닌 다른 사람에게 주고, 그 사람에게서 금화 1개나 무작위 카드 1장을 받습니다. 암살당하면 라운드 끝에 왕관만 옮기고 아무것도 받지 않습니다. 2인 판에서는 쓰지 않습니다.',
        5: '종교 건물마다 금화 1개를 받습니다. 이번 라운드에 8번 직업(장군·원수·외교관)은 내 건물에 능력을 쓸 수 없습니다. 주교가 암살당하면 보호받지 못합니다.',
        17: '종교 건물 수만큼 금화와 카드를 원하는 비율로 받습니다. 내가 가장 부자가 아니면, 가장 부자인 사람에게서 금화 1개를 받습니다(동률이면 내가 고릅니다).',
        23: '종교 건물마다 카드 1장을 받습니다. 지을 금화가 모자라면 한 사람에게서 모자란 만큼 금화를 받고, 받은 금화 1개마다 그 사람에게 카드 1장을 줍니다.',
        6: '상업 건물마다 금화 1개를 받고, 금화 1개를 더 받습니다.',
        11: '차례가 끝날 때, 이번 차례에 건물을 짓느라 낸 금화를 모두 돌려받습니다(대장간·세금 등 다른 데 쓴 금화는 제외).',
        12: '상업 건물마다 금화 1개를 받습니다. 상업 건물은 건설 한도에 들어가지 않아 몇 채든 지을 수 있습니다.',
        7: '카드 2장을 더 받습니다. 이번 차례에 3채까지 지을 수 있습니다.',
        13: '금화 4개나 카드 4장을 더 받습니다. 대신 이번 차례에는 건물을 짓지 못합니다.',
        14: '덱에서 7장을 뽑아 1장을 갖고 나머지 6장은 덱에 섞어 넣습니다. 이번 차례에 2채까지 지을 수 있습니다.',
        8: '군사 건물마다 금화 1개를 받습니다. 건물 하나를 (비용 − 1)금화를 내고 파괴할 수 있습니다. 완성된 도시의 건물, 주교의 건물, 보루는 파괴할 수 없고, 내 건물은 파괴할 수 있습니다.',
        16: '군사 건물마다 금화 1개를 받습니다. 다른 사람 도시에서 비용 3 이하 건물 하나를, 그 비용을 주인에게 내고 내 도시로 가져옵니다. 완성된 도시, 주교의 건물, 보루, 내가 이미 가진 건물은 안 됩니다.',
        18: '군사 건물마다 금화 1개를 받습니다. 내 건물 하나와 다른 사람 건물 하나를 맞바꿉니다. 상대 건물이 더 비싸면 차액을 그 사람에게 냅니다. 상대 도시가 완성됐거나, 주교의 건물이거나, 보루이거나, 같은 건물이 생기게 되면 안 됩니다.',
        9: '내 건물을 최대 2채까지, 1채에 금화 1개를 내고 장식합니다. 장식한 건물은 비용과 점수가 영구히 1 오릅니다. 한 건물은 한 번만 장식할 수 있습니다.',
        15: '4번 직업을 공개한 사람이 내 바로 옆자리면 금화 3개를 받습니다. 4번이 암살당했어도 라운드 끝에 옆자리로 밝혀지면 받습니다. 5인 이상에서만 씁니다.',
        19: '이 직업이 판에 있으면, 누가 건물을 지을 때마다(세금징수원 본인 제외) 금화 1개를 세금으로 쌓아 둡니다(금화가 없으면 면제). 내 차례에 쌓인 세금을 모두 가져갑니다. 안 가져가면 다음 라운드로 넘어갑니다.'
    };
    const INCOME = { 4: 'noble', 10: 'noble', 5: 'faith', 6: 'trade', 12: 'trade', 8: 'military', 16: 'military', 18: 'military', 23: 'faith', 27: 'noble' };
    const roleSrc = (r) => `assets/art/role-${String(r).padStart(2, '0')}-${ROLE_SLUG[r]}.jpg`;
    const distSrc = (id) => C.defs[id].kind === 'unique' ? `assets/art/unique-${UMAP[id] ?? id}.jpg` : `assets/art/district-${DMAP[id] ?? id}.jpg`;
    const KIND = { noble: '#E4B34E', faith: '#5989AC', trade: '#72975D', military: '#C55C4A', unique: '#9275A2' };
    const SEAL = { 4: '#A9781A', 5: '#3F6F95', 6: '#4F7A3E', 8: '#A8463A' };
    const seal = (r) => SEAL[C.rank(r)] ?? '#3A2A1E';
    const CROWN = (w = 30) => `<svg class="crown" width="${w}" height="${Math.round(w * .76)}" viewBox="0 0 34 26" role="img" aria-label="왕관"><path d="M3 21 L1 6 L10 13 L17 2 L24 13 L33 6 L31 21 Z" fill="#E0B54B" stroke="#6E4A12" stroke-width="2" stroke-linejoin="round"/><rect x="3" y="20" width="28" height="5" rx="1" fill="#C89A33" stroke="#6E4A12" stroke-width="2"/></svg>`;
    const coins = (n, cls = 'stack') => `<span class="${cls}">${Array.from({ length: Math.min(n, 8) }, () => '<i class="coin"></i>').join('')}</span>`;
    function card(c, o = {}) {
        const d = C.defs[c.id], v = C.value(c), sz = o.size ?? 'md';
        const attrs = o.action ? `data-action="${o.action}" data-value="${c.uid}"` : '';
        const drag = o.drag ? `draggable="true" data-drag="${c.uid}"` : '';
        const tag = o.action ? 'button' : 'div';
        const top = c.id === 'statue' ? ' top' : '';
        return `<${tag} class="card face dc ${sz}${top}${o.selected ? ' sel' : ''}${o.muted ? ' muted' : ''}" style="--k:${KIND[d.kind]};${o.style ?? ''}" data-uid="${c.uid}" ${attrs} ${drag} title="${esc(d.name + ' · ' + C.kinds[d.kind] + ' · ' + v + '금화' + (d.kind === 'unique' ? ' · ' + d.desc : ''))}"><span class="pic fit" style="--bg:url(${distSrc(c.id)})"><img src="${distSrc(c.id)}" alt="" draggable="false" loading="lazy"></span>${sz === 'xs' ? `<span class="cost">${v}</span>` : coins(v, 'pips')}<b class="nm">${esc(d.name)}${c.art ? ' ✦' : ''}</b>${sz === 'xs' ? '' : `<small>${C.kinds[d.kind]} 건물</small>`}<i class="stripe"></i></${tag}>`;
    }
    function roleCard(r, o = {}) {
        const sz = o.size ?? 'md', tag = o.action ? 'button' : 'div';
        return `<${tag} class="card face rc ${sz}${o.muted ? ' muted' : ''}${o.glow ? ' glow' : ''}${o.sel ? ' sel' : ''}${o.cls ? ' ' + o.cls : ''}" data-r="${r}" ${o.action ? `data-action="${o.action}" data-value="${r}"` : ''} title="${esc(C.rank(r) + '번 ' + C.roles[r][0] + ' · ' + C.roles[r][1])}"><span class="pic"><img src="${roleSrc(r)}" alt="" draggable="false" loading="lazy"></span><span class="seal" style="background:${seal(r)}">${C.rank(r)}</span><b class="nm">${C.roles[r][0]}</b>${sz === 'lg' || sz === 'md' ? `<small>${esc(C.roles[r][1])}</small>` : ''}${o.tag ? `<em class="tag">${o.tag}</em>` : ''}</${tag}>`;
    }
    const back = (kind = 'role', cls = '') => `<div class="back-${kind} ${cls}"></div>`;
    const WATCH = '<svg class="swi" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="9.3" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6.3 1.5h3.4M8 1.5v2.3M8 9.3V6.4M12.4 4.5l1.1-1.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const MEDALS = { 1: ['금메달', '#EDC45C', '#B07F22', '#6E4A0E'], 2: ['은메달', '#E0E4E8', '#939DA6', '#4A545C'], 3: ['동메달', '#D79462', '#94552A', '#5A2F12'] };
    // 1·2·3등 메달. 2인은 금메달만, 3인은 금·은메달까지 준다.
    function medal(place, n) {
        if (place > Math.min(3, n - 1)) return '<span class="medal none" aria-hidden="true"></span>';
        const [label, face, rim, ink] = MEDALS[place];
        return `<svg class="medal" viewBox="0 0 30 40" role="img" aria-label="${label}"><title>${label}</title><path d="M5.5 0h7.5l5.5 15h-7.5z" fill="#B23A2E"/><path d="M24.5 0H17l-5.5 15H19z" fill="#7E241B"/><circle cx="15" cy="26" r="12.6" fill="${rim}"/><circle cx="15" cy="26" r="10.2" fill="${face}"/><circle cx="15" cy="26" r="8.4" fill="none" stroke="${rim}" stroke-opacity=".45" stroke-width=".9"/><path d="M8.2 23a7.6 7.6 0 0 1 5.4-5.4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.7" stroke-linecap="round"/><text x="15" y="30.6" text-anchor="middle" font-size="13" font-weight="700" fill="${ink}" font-family="Georgia,'Times New Roman',serif">${place}</text></svg>`;
    }
    function btn(text, type, value, cls = '') { return `<button class="btn ${cls}" data-action="${type}" ${value === undefined ? '' : `data-value="${value}"`}>${text}</button>`; }
    // ---------- sound / toast ----------
    let noiseBuf = null;
    function actx() { try { soundCtx ??= new AudioContext(); void soundCtx.resume(); return soundCtx; } catch { return null; } }
    function noise(ctx) { if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * .6, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(); s.buffer = noiseBuf; return s; }
    function env(ctx, node, t, peak, attack, decay) { const gn = ctx.createGain(); gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(peak, t + attack); gn.gain.exponentialRampToValueAtTime(.0001, t + attack + decay); node.connect(gn); gn.connect(ctx.destination); return gn; }
    function tone(ctx, t, f, peak, decay, type = 'sine', f2) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + decay); env(ctx, o, t, peak, .004, decay); o.start(t); o.stop(t + decay + .05); }
    function hiss(ctx, t, peak, decay, type, f, q = 1) { const n = noise(ctx), fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q; n.connect(fl); env(ctx, fl, t, peak, .005, decay); n.start(t); n.stop(t + decay + .05); }
    function snd(kind = 'click', count = 1) {
        if (!prefs.volume) return;
        const ctx = actx(); if (!ctx) return;
        const v = prefs.volume / 100, t0 = ctx.currentTime + .01;
        try {
            if (kind === 'coin' || kind === 'gold') for (let k = 0; k < Math.min(count, 6); k++) { const t = t0 + k * .075 + Math.random() * .02, f = 2600 + Math.random() * 500; tone(ctx, t, f, .05 * v, .16); tone(ctx, t, f * 1.52, .03 * v, .1); tone(ctx, t, f * 2.7, .015 * v, .06); hiss(ctx, t, .03 * v, .02, 'highpass', 5000); }
            else if (kind === 'card') for (let k = 0; k < Math.min(count, 4); k++) { const t = t0 + k * .09; hiss(ctx, t, .07 * v, .09, 'bandpass', 2400 + Math.random() * 900, .8); hiss(ctx, t + .05, .03 * v, .05, 'bandpass', 1200, .7); }
            else if (kind === 'flip') { hiss(ctx, t0, .08 * v, .06, 'bandpass', 3000, .9); hiss(ctx, t0 + .07, .06 * v, .07, 'bandpass', 1800, .9); tone(ctx, t0 + .12, 520, .025 * v, .5); tone(ctx, t0 + .12, 780, .015 * v, .6); }
            else if (kind === 'build') { hiss(ctx, t0, .06 * v, .05, 'bandpass', 2000, .8); tone(ctx, t0 + .06, 150, .16 * v, .22, 'sine', 70); hiss(ctx, t0 + .06, .08 * v, .12, 'lowpass', 600); }
            else if (kind === 'destroy') { hiss(ctx, t0, .14 * v, .45, 'lowpass', 900); tone(ctx, t0, 120, .12 * v, .35, 'triangle', 45); for (let k = 1; k < 5; k++) hiss(ctx, t0 + k * .07 + Math.random() * .04, .05 * v, .06, 'bandpass', 700 + Math.random() * 900, 2); }
            else if (kind === 'crown') { [660, 880, 1320].forEach((f, k) => tone(ctx, t0 + k * .06, f, .04 * v, .7)); }
            else if (kind === 'swoosh') { const n = noise(ctx), fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 1.2; fl.frequency.setValueAtTime(3200, t0); fl.frequency.exponentialRampToValueAtTime(500, t0 + .32); n.connect(fl); env(ctx, fl, t0, .09 * v, .06, .28); n.start(t0); n.stop(t0 + .4); }
            else if (kind === 'bang') { const b = Math.min(1, v * 1.9); tone(ctx, t0, 130, .27 * b, .5, 'sine', 40); tone(ctx, t0, 78, .17 * b, .62, 'triangle', 30); tone(ctx, t0, 55, .12 * b, .7, 'sine', 28); const n = noise(ctx), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = .7; fl.frequency.setValueAtTime(5200, t0); fl.frequency.exponentialRampToValueAtTime(220, t0 + .5); n.connect(fl); env(ctx, fl, t0, .3 * b, .005, .54); n.start(t0); n.stop(t0 + .6); hiss(ctx, t0 + .012, .08 * b, .08, 'highpass', 3000); }
            else if (kind === 'tick') { tone(ctx, t0, 1320, .05 * v, .07); }
            else if (kind === 'knife') { hiss(ctx, t0, .06 * v, .18, 'highpass', 3500); tone(ctx, t0, 1800, .02 * v, .25, 'sine', 900); }
            else { tone(ctx, t0, 420, .04 * v, .06, 'sine', 300); }
        } catch { }
    }
    // ---------- countdown voice (내 차례 마지막 10초) ----------
    // 기기에 들어 있는 한국어 음성으로 "십 … 일"을 읽고, 0초에 작게 "펑" 터진다. 한국어 음성이 없으면 짧은 똑딱 소리로 대신한다.
    const KO_NUM = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십'];
    const TTS = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
    let koVoice, said = -1, voiceReady = false;
    function pickVoice() {
        if (koVoice !== undefined) return koVoice;
        try {
            const vs = TTS ? TTS.getVoices().filter(v => /^ko/i.test(v.lang)) : [];
            if (!vs.length) return null;
            const score = v => (/natural|neural|online/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/yuna|sunhi|heami|injoon|siri/i.test(v.name) ? 1 : 0) + (v.localService ? .5 : 0);
            koVoice = vs.sort((a, b) => score(b) - score(a))[0];
        } catch { return null; }
        return koVoice;
    }
    try { TTS?.addEventListener?.('voiceschanged', () => { koVoice = undefined; }); } catch { }
    function unlockVoice() { if (voiceReady || !TTS) return; voiceReady = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; TTS.speak(u); } catch { } }
    function hush() { try { if (TTS && (TTS.speaking || TTS.pending)) TTS.cancel(); } catch { } }
    function say(n) {
        if (!prefs.volume || prefs.voice === false) return;
        const v = pickVoice();
        if (!v) { snd('tick'); return; }
        try {
            const u = new SpeechSynthesisUtterance(KO_NUM[n]); u.voice = v; u.lang = v.lang; u.rate = 1.15; u.volume = Math.min(1, prefs.volume / 60);
            const busy = TTS.speaking || TTS.pending;
            if (busy) { TTS.cancel(); setTimeout(() => { if (said === n) TTS.speak(u); }, 30); } else TTS.speak(u);
        } catch { snd('tick'); }
    }
    function countdown(left) {
        const mine = scene === 'game' && g && g.phase !== 'finished' && !paused && deadline && g.active === ME && !g.players[ME]?.ai && !(mode === 'online' && net?.room?.status !== 'playing');
        if (!mine || left > 10) { if (said !== -1) { said = -1; hush(); } return; }
        if (left === said) return;
        said = left;
        if (left === 0) { hush(); snd('bang'); } else say(left);
    }
    // ---------- table motion ----------
    const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
    function fxLayer() { let el = document.getElementById('fx'); if (!el) { el = document.createElement('div'); el.id = 'fx'; document.body.appendChild(el); } return el; }
    function snapshot() {
        const m = new Map(), u = new Map();
        for (const el of root.querySelectorAll('[data-k]')) { const r = el.getBoundingClientRect(); if (r.width) m.set(el.dataset.k, r); }
        for (const el of root.querySelectorAll('[data-uid]')) { const r = el.getBoundingClientRect(); if (r.width) u.set(el.closest('[data-k]')?.dataset.k + ':' + el.dataset.uid, { r, el }); }
        return { m, u };
    }
    const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    function rectOf(k) { const el = root.querySelector(`[data-k="${k}"]`); const r = el?.getBoundingClientRect(); return r && r.width ? r : null; }
    function fly(make, from, to, delay, dur = 560, lift = 60, endScale = 1) {
        if (!from || !to) return;
        const el = make(); el.style.left = (from.x) + 'px'; el.style.top = (from.y) + 'px'; fxLayer().appendChild(el);
        const dx = to.x - from.x, dy = to.y - from.y;
        const a = el.animate([{ transform: 'translate(-50%,-50%) scale(.9)', opacity: 0 }, { offset: .12, opacity: 1 }, { transform: `translate(calc(-50% + ${dx / 2}px), calc(-50% + ${dy / 2 - lift}px)) scale(1.08) rotate(${(Math.random() - .5) * 30}deg)` }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${endScale})`, opacity: 1 }], { duration: dur, delay, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' });
        a.onfinish = () => el.remove(); a.oncancel = () => el.remove();
    }
    const coinEl = () => { const d = document.createElement('i'); d.className = 'coin fxc'; return d; };
    const backEl = (kind) => () => { const d = document.createElement('i'); d.className = `back-${kind} fxb`; return d; };
    // 직업 공개: 가운데에서 카드가 뒤집혀 나타나고, 잠깐 머문 뒤 "쉬리릭" 그 사람 자리로 날아가 사라진다.
    // 화면을 다시 그려도 끊기지 않도록 게임 화면 밖의 #fx 층에 그린다. 내려앉은 자리의 카드는 잠깐 금색으로 빛난다.
    function showReveal(r, who) {
        if (scene !== 'game' || !g) return;
        const layer = fxLayer();
        layer.querySelector('.rvx')?.remove();
        const wrap = document.createElement('div');
        wrap.className = 'rvx';
        wrap.innerHTML = `<div class="rvbg"></div><div class="rvc">${roleCard(r, { size: 'lg', glow: true })}<p class="serif">${esc(g.players[who].name)} · ${C.rank(r)}번 ${C.roles[r][0]}</p></div>`;
        layer.appendChild(wrap);
        const bg = wrap.firstChild, box = wrap.lastChild;
        const land = () => { wrap.remove(); root.querySelector(`[data-k="roles-${who}"] [data-r="${r}"]`)?.classList.add('justrev'); };
        if (reduced()) { const a = wrap.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 1200, fill: 'both' }); a.onfinish = land; return; }
        const to = rectOf(`roles-${who}`), br = box.getBoundingClientRect();
        const dx = to ? to.left + to.width / 2 - (br.left + br.width / 2) : 0;
        const dy = to ? to.top + to.height / 2 - (br.top + br.height / 2) : -window.innerHeight * .6;
        bg.animate([{ opacity: 0 }, { opacity: 1, offset: .14 }, { opacity: 1, offset: .66 }, { opacity: 0, offset: .86 }, { opacity: 0 }], { duration: 1450, fill: 'both' });
        const an = box.animate([
            { transform: 'perspective(900px) rotateY(90deg) scale(.82)', opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' },
            { transform: 'perspective(900px) rotateY(0deg) scale(1)', opacity: 1, offset: .18 },
            { transform: 'perspective(900px) rotateY(0deg) scale(1)', opacity: 1, offset: .66, easing: 'cubic-bezier(.6,0,.9,.5)' },
            { transform: `translate(${dx}px, ${dy}px) scale(.16) rotate(-14deg)`, opacity: .15 }
        ], { duration: 1450, fill: 'both' });
        setTimeout(() => snd('swoosh'), 960);
        an.onfinish = land; an.oncancel = () => wrap.remove();
    }
    function animateStep(old, now, snap) {
        if (reduced() || scene !== 'game') return;
        const n = now.players.length;
        let sounds = { coin: 0, card: 0 };
        // buildings: new city cards land from hand / other city
        const oldWhere = new Map(); old.players.forEach((p, i) => p.city.forEach(c => oldWhere.set(c.uid, i)));
        const newWhere = new Map(); now.players.forEach((p, i) => p.city.forEach(c => newWhere.set(c.uid, i)));
        const fromHand = new Array(n).fill(0);
        now.players.forEach((p, i) => p.city.forEach(c => {
            if (oldWhere.get(c.uid) === i) return;
            const el = root.querySelector(`[data-k="city-${i}"] [data-uid="${c.uid}"]`); if (!el) return;
            const src = oldWhere.has(c.uid) ? snap.u.get(`city-${oldWhere.get(c.uid)}:${c.uid}`)?.r : (snap.u.get(`hand-${ME}:${c.uid}`)?.r ?? snap.m.get(`hand-${i}`));
            if (!oldWhere.has(c.uid)) fromHand[i]++;
            const to = el.getBoundingClientRect(); if (!src) return;
            const s = Math.max(.35, Math.min(2.2, src.width / to.width)), a = mid(src), b = mid(to);
            el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y - 0}px) scale(${s}) rotate(-6deg)`, zIndex: 30 }, { offset: .7, transform: 'translate(0,-14px) scale(1.06)' }, { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.3,.1,.3,1)' });
            setTimeout(() => snd('build'), 420);
        }));
        // buildings removed (destroyed / armory / sacrificed / confiscated-away handled above)
        old.players.forEach((p, i) => p.city.forEach(c => {
            if (newWhere.has(c.uid)) return;
            const o = snap.u.get(`city-${i}:${c.uid}`); if (!o) return;
            const ghost = o.el.cloneNode(true); ghost.classList.add('fxg'); ghost.style.left = o.r.left + 'px'; ghost.style.top = o.r.top + 'px'; ghost.style.width = o.r.width + 'px'; ghost.style.height = o.r.height + 'px'; fxLayer().appendChild(ghost);
            const deck = rectOf('deck'); const d = deck ? mid(deck) : mid(o.r), a = mid(o.r);
            const an = ghost.animate([{ transform: 'none', filter: 'none', opacity: 1 }, { offset: .25, transform: 'translate(0,-8px) rotate(-4deg)', filter: 'sepia(.6) brightness(.8)' }, { transform: `translate(${d.x - a.x}px, ${d.y - a.y}px) scale(.4) rotate(18deg)`, opacity: .2, filter: 'sepia(1) brightness(.5)' }], { duration: 820, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'both' });
            an.onfinish = () => ghost.remove();
            snd('destroy');
        }));
        // gold: pair losers with gainers, rest with the bank
        const dg = now.players.map((p, i) => p.gold - old.players[i].gold);
        const gains = dg.map((d, i) => [i, d]).filter(([, d]) => d > 0), losses = dg.map((d, i) => [i, -d]).filter(([, d]) => d > 0);
        const flights = [];
        for (const g2 of gains) { for (const l of losses) { if (!g2[1]) break; const k = Math.min(g2[1], l[1]); if (k > 0) { flights.push([`gold-${l[0]}`, `gold-${g2[0]}`, k]); g2[1] -= k; l[1] -= k; } } if (g2[1] > 0) flights.push(['bank', `gold-${g2[0]}`, g2[1]]); }
        for (const l of losses) if (l[1] > 0) flights.push([`gold-${l[0]}`, 'bank', l[1]]);
        let delay = 0;
        for (const [a, b, k] of flights) { const from = snap.m.get(a) ?? rectOf(a), to = rectOf(b) ?? snap.m.get(b); for (let c = 0; c < Math.min(k, 6); c++) fly(coinEl, from && mid(from), to && mid(to), delay + c * 70, 560, 70); delay += 120; sounds.coin += k; }
        if (sounds.coin) setTimeout(() => snd('coin', sounds.coin), 380);
        // cards into hands (from deck, or from another hand)
        const dh = now.players.map((p, i) => hc(p) - hc(old.players[i]) + fromHand[i]);
        const hg = dh.map((d, i) => [i, d]).filter(([, d]) => d > 0), hl = dh.map((d, i) => [i, -d]).filter(([, d]) => d > 0);
        delay = 0;
        for (const g2 of hg) {
            for (const l of hl) { if (!g2[1]) break; const k = Math.min(g2[1], l[1]); if (k > 0) { for (let c = 0; c < Math.min(k, 5); c++) fly(backEl('dist'), mid(snap.m.get(`hand-${l[0]}`) ?? rectOf(`hand-${l[0]}`)), mid(rectOf(`hand-${g2[0]}`) ?? snap.m.get(`hand-${g2[0]}`)), delay + c * 90, 520, 40); g2[1] -= k; l[1] -= k; sounds.card += k; delay += 100; } }
            if (g2[1] > 0) { const from = (old.phase === 'pick' ? snap.m.get('stage') : null) ?? snap.m.get('deck') ?? rectOf('deck'), to = rectOf(`hand-${g2[0]}`) ?? snap.m.get(`hand-${g2[0]}`); for (let c = 0; c < Math.min(g2[1], 5); c++) fly(backEl('dist'), from && mid(from), to && mid(to), delay + c * 90, 520, 40); sounds.card += g2[1]; delay += 100; }
        }
        // cards that left a hand without going to a city or another hand go back under the deck
        for (const l of hl) if (l[1] > 0) { const from = snap.m.get(`hand-${l[0]}`), to = rectOf('deck'); for (let c = 0; c < Math.min(l[1], 5); c++) fly(backEl('dist'), from && mid(from), to && mid(to), delay + c * 90, 520, 40, .9); sounds.card += l[1]; }
        // the drawn choices (pick phase) come off the deck too
        if (now.draw.length > old.draw.length && now.active === ME) sounds.card += now.draw.length;
        if (sounds.card) setTimeout(() => snd('card', sounds.card), 60);
        // role cards taken during the draft
        if (old.phase === 'draft' && now.players.some((p, i) => p.roles.length > old.players[i].roles.length)) {
            const i = now.players.findIndex((p, k) => p.roles.length > old.players[k].roles.length);
            const from = snap.m.get('stage'), to = rectOf(`roles-${i}`);
            fly(backEl('role'), from && mid(from), to && mid(to), 0, 520, 50);
            snd('card');
        }
        if (now.crown !== old.crown) setTimeout(() => snd('crown'), 200);
    }
    function flash(t, impact = false) {
        toast = t;
        if (toastId !== null) clearTimeout(toastId);
        toastId = window.setTimeout(() => { toast = ''; const el = document.getElementById('toast'); if (el) el.hidden = true; }, 1700);
        const el = document.getElementById('toast');
        if (el) { el.textContent = t; el.hidden = false; }
        if (impact) { const table = document.querySelector('.table'); table?.classList.remove('hit'); requestAnimationFrame(() => table?.classList.add('hit')); }
    }
    // ---------- stopwatch (판 전체 경과 시간) ----------
    function playMs() {
        if (mode === 'online') { const r = net?.room; if (!r || typeof r.elapsed !== 'number') return null; return r.running ? Math.max(0, Date.now() - netBase) : r.elapsed; }
        return playAcc + (playSince ? Date.now() - playSince : 0);
    }
    function playHold() { if (playSince) { playAcc += Date.now() - playSince; playSince = 0; } }
    function playRun() { if (!playSince) playSince = Date.now(); }
    const two = (x) => String(x).padStart(2, '0');
    function fmtTime(ms) { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return h ? `${h}:${two(m)}:${two(t % 60)}` : `${m}:${two(t % 60)}`; }
    function fmtLong(ms) { const t = Math.max(1, Math.round(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, x = t % 60; return [h && `${h}시간`, m && `${m}분`, x && `${x}초`].filter(Boolean).join(' '); }
    function updateWatch() { const el = document.getElementById('sw'); if (!el) return; const ms = playMs(), t = ms === null ? '' : fmtTime(ms); if (el.textContent !== t) el.textContent = t; }
    // ---------- clock ----------
    function remember() { if (g && mode === 'local') save(STORE, { g, held, remaining: paused ? pauseLeft : deadline ? Math.max(0, deadline - Date.now()) : 0, paused, play: playMs() }); }
    function clock(reset = false) {
        if (!g || g.phase === 'finished' || mode !== 'local') return;
        const key = `${g.round}:${g.role}:${g.draftIndex}:${g.active}`;
        if (reset || key !== clockKey) {
            if (reset) held = null;
            else if (g.phase === 'reaction' && !held && deadline) held = { key: clockKey, left: Math.max(0, deadline - Date.now()) };
            clockKey = key;
            if (held && held.key === key) { deadline = Date.now() + held.left; held = null; }
            else deadline = g.settings.seconds ? Date.now() + g.settings.seconds * 1000 : 0;
        }
        updateClock();
    }
    function updateClock() {
        if (!g) return;
        const el = document.getElementById('clock');
        const left = deadline ? Math.max(0, Math.ceil(((paused ? Date.now() + pauseLeft : deadline) - Date.now()) / 1000)) : 0;
        if (el) {
            const text = deadline ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '∞';
            if (el.textContent !== text) el.textContent = text;
            el.classList.toggle('urgent', !!deadline && left <= 10);
        }
        const bar = document.getElementById('timebar');
        if (bar) { const w = deadline ? `${Math.min(100, left / g.settings.seconds * 100)}%` : '100%'; if (bar.style.width !== w) bar.style.width = w; bar.classList.toggle('urgent', !!deadline && left <= 10); }
        countdown(deadline ? left : 99);
    }
    function schedule() {
        if (aiTimer !== null) clearTimeout(aiTimer);
        if (mode !== 'local' || !g || scene !== 'game' || paused || g.phase === 'finished' || modal) return;
        if (g.players[g.active].ai) {
            const fresh = reveal && Date.now() - reveal.t < 1400;
            aiTimer = window.setTimeout(() => { if (g && !paused && !modal) perform(C.ai(g), true); }, (fresh ? 1400 : g.phase === 'draft' || g.phase === 'discard' ? 380 : 620) * (prefs.speed ?? 1));
        }
    }
    function tick() {
        if (scene !== 'game' || !g || paused || g.phase === 'finished') { if (said !== -1) { said = -1; hush(); } return; }
        updateClock(); updateWatch();
        if (mode !== 'local') return;
        if (deadline && Date.now() >= deadline && !g.players[g.active].ai) {
            modal = ''; confirmAction = null;
            perform(C.ai(g), true);
            flash('시간 초과 · 대신 두었습니다');
        }
    }
    // ---------- actions ----------
    function cardName(uid, ...states) { for (const s of states) for (const p of s?.players ?? []) { const c = [...p.city, ...p.hand].find(c => c.uid === uid); if (c) return C.defs[c.id].name; } return ''; }
    function present(old, a, snap) {
        if (g.role && g.role !== old.role && g.phase !== 'finished' && g.players[g.active]?.revealed.includes(g.role)) reveal = { r: g.role, who: g.active, t: Date.now() };
        selected = null; replacing = false; replaceIds.clear(); draftSel = null;
        if (a) logAction(old, a, g);
        render();
        if (reveal && Date.now() - reveal.t < 50) { const t = reveal.t; setTimeout(() => { if (reveal && reveal.t === t) document.querySelectorAll('.card.justrev').forEach(e => e.classList.remove('justrev')); }, 2800); }
        try { animateStep(old, g, snap); } catch { }
        if (!a) return;
        const actor = old.players[old.active], name = a.type === 'build' || a.type === 'destroy' ? cardName(a.value, old, g) : '';
        if (['build', 'destroy', 'assassinate', 'steal', 'decorate'].includes(a.type) && a.value !== undefined) flash(a.type === 'build' ? `${actor.name} · ${name} 건설` : a.type === 'destroy' ? `${name} 파괴` : a.type === 'assassinate' ? `${C.roles[a.value][0]} 암살 지목` : a.type === 'steal' ? `${C.roles[a.value][0]} 도둑 표적` : '건물 장식', a.type === 'build' || a.type === 'destroy');
        if (a.type === 'assassinate' || a.type === 'steal') snd('knife');
        if (g.role && g.role !== old.role && reveal && reveal.t > Date.now() - 50) { snd('flip'); showReveal(reveal.r, reveal.who); }
    }
    function perform(a, auto = false) {
        if (!g || g.phase === 'finished' || paused) return;
        if (mode === 'online') { netSend({ t: 'act', a, v: g.version }); return; }
        try {
            const old = g, snap = snapshot();
            g = C.step(g, a);
            C.invariant(g);
            if (g.phase === 'finished') playHold();
            clock(); remember();
            present(old, a, snap);
        } catch (e) { flash(e.message); render(); }
    }
    // ---------- online ----------
    const ROOMS = 'citadel-rooms-v1';
    const savedRooms = () => { const x = read(ROOMS); return x && typeof x === 'object' ? x : {}; };
    function keepRoom(code, tok) { const x = savedRooms(); if (tok) x[code] = { token: tok, at: Date.now() }; else delete x[code]; save(ROOMS, x); }
    async function api(path, body) {
        const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || '서버에 연결하지 못했습니다.');
        return data;
    }
    async function createRoom() {
        const n = nickname(); netError = '';
        try { const r = await api('/api/rooms', { name: n, settings: settingsFrom(settings) }); keepRoom(r.code, r.token); connect(r.code, r.token); }
        catch (e) { netError = e.message; render(); }
    }
    async function joinRoom(code) {
        code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); netError = '';
        if (code.length !== 5) { netError = '방 코드는 5글자입니다.'; render(); return; }
        try { const r = await api(`/api/rooms/${code}/join`, { name: nickname(), token: savedRooms()[code]?.token }); keepRoom(r.code, r.token); connect(r.code, r.token); }
        catch (e) { netError = e.message; render(); }
    }
    function nickname() { const n = (document.getElementById('nickname')?.value.trim() || prefs.name || '여행자').slice(0, 18); prefs.name = n; save(PREF, prefs); return n; }
    function connect(code, tok) {
        if (net?.ws) { net.closing = true; try { net.ws.close(); } catch { } }
        mode = 'online'; g = null; scene = 'lobby'; modal = ''; log = []; reveal = null; paused = false;
        net = { code, token: tok, ws: null, status: 'connecting', room: null, tries: 0, closing: false };
        try { history.replaceState(null, '', '#r-' + code); } catch { }
        openSocket(); render();
    }
    function openSocket() {
        if (!net) return;
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${proto}//${location.host}/api/rooms/${net.code}/ws?token=${encodeURIComponent(net.token)}`);
        net.ws = ws; net.status = 'connecting';
        ws.onopen = () => { net.status = 'open'; net.tries = 0; render(); };
        ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } onNet(m); };
        ws.onclose = (e) => {
            if (!net || net.ws !== ws) return;
            if (net.closing) return;
            if (e.code === 1008 || e.code === 4403 || e.code === 1000 && e.reason === 'left') { leaveOnline(false); return; }
            net.status = 'closed'; render();
            const wait = e.code === 4000 ? 200 : Math.min(10000, 800 * 2 ** net.tries++);
            setTimeout(() => { if (net && net.ws === ws && !net.closing) openSocket(); }, wait);
        };
    }
    function netSend(m) { if (net?.ws?.readyState === 1) net.ws.send(JSON.stringify(m)); else flash('연결이 끊겼습니다 · 다시 연결 중'); }
    function onNet(m) {
        if (m.t === 'error') { flash(m.text); return; }
        if (m.t === 'chatlog') { const live = chat.filter(x => x.rt && Date.now() - x.rt < 10000); chat = m.list.map(x => ({ ...x, rt: live.find(y => y.at === x.at && y.seat === x.seat)?.rt ?? 0 })); renderChat(); return; }
        if (m.t === 'chat') { chat = [...chat, { ...m.m, rt: Date.now() }].slice(-1000); renderChat(); clearTimeout(tickT); tickT = setTimeout(renderChat, 10100); return; }
        if (m.t !== 'snap') return;
        net.room = m.room; ME = m.room.you;
        if (typeof m.room.elapsed === 'number') { const b = Date.now() - m.room.elapsed; if (!m.room.running || !netBase || Math.abs(b - netBase) > 1500) netBase = b; }
        if (!m.view) { if (scene !== 'home') { scene = 'lobby'; g = null; } render(); return; }
        const old = scene === 'game' && g ? g : null, snap = old ? snapshot() : null;
        g = m.view; scene = 'game';
        deadline = m.left ? Date.now() + m.left : 0;
        const a = old && m.last && m.last.v === g.version && old.version < g.version ? m.last.a : null;
        if (old) present(old, a, snap); else render();
        updateClock();
    }
    function fitLog() {
        const ol = document.getElementById('clog'); if (!ol) return;
        const items = [...ol.children].slice(-5);
        ol.style.maxHeight = '';
        if (ol.children.length > 5) { const top = items[0].getBoundingClientRect().top, bottom = items[items.length - 1].getBoundingClientRect().bottom; ol.style.maxHeight = Math.ceil(bottom - top) + 1 + 'px'; }
        ol.scrollTop = ol.scrollHeight;
    }
    function renderChat() {
        const old = document.querySelector('.chat'); if (!old) { render(); return; }
        const keep = document.getElementById('chatin'), v = keep?.value ?? '', f = document.activeElement === keep;
        old.outerHTML = chatPanel();
        const ci = document.getElementById('chatin'); if (ci) { ci.value = v; if (f) ci.focus(); }
        fitLog();
    }
    function leaveOnline(sendLeave) {
        if (net) {
            if (sendLeave) netSend({ t: 'leave' });
            if (sendLeave) keepRoom(net.code, null);
            net.closing = true; try { net.ws?.close(); } catch { }
        }
        net = null; mode = 'local'; g = null; ME = 0; scene = 'home'; modal = ''; deadline = 0; chat = []; chatOpen = false; unread = 0;
        try { history.replaceState(null, '', location.pathname); } catch { }
        render();
    }
    function onlineHome() {
        const rooms = Object.entries(savedRooms()).sort((a, b) => b[1].at - a[1].at).slice(0, 3);
        return `<div class="online"><div class="go2">${btn('방 만들기', 'netcreate', undefined, 'gold')}</div><form class="joinf" id="joinform"><input id="joincode" class="codein" maxlength="5" autocomplete="off" placeholder="방 코드" value="${esc(joinCode)}" aria-label="방 코드"><button class="btn line dark" type="submit">코드로 들어가기</button></form>${rooms.length ? `<div class="back">${rooms.map(([c]) => btn(`방 ${esc(c)} 다시 들어가기`, 'netresume', undefined, 'line dark').replace('data-action="netresume"', `data-action="netresume" data-code="${esc(c)}"`)).join('')}</div>` : ''}${netError ? `<p class="notice" role="alert">${esc(netError)}</p>` : ''}</div>`;
    }
    // 채팅: 왼쪽 아래 반투명 막대. 새 메시지는 막대 오른쪽 띠에 한 줄로 흘렀다가 사라지고(클릭은 통과),
    // 지난 대화는 '기록'을 눌렀을 때만 위로 펼친다. 게임 화면 아래에 띠만큼 자리를 비워 두어 판을 가리지 않는다.
    function chatPanel() {
        if (mode !== 'online' || !net) return '';
        const now = Date.now(), last = chat[chat.length - 1], fresh = last && last.rt && now - last.rt < 10000;
        const hhmm = (t) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
        const line = (x) => `<b>${esc(x.name)}</b> ${esc(x.text)}`;
        return `<aside class="chat${chatOpen ? ' open' : ''}" aria-label="채팅">${chatOpen ? `<div class="clog"><ol id="clog">${chat.map(x => `<li class="${x.seat === ME ? 'mine' : ''}"><time>${hhmm(x.at)}</time>${line(x)}</li>`).join('') || '<li class="none">아직 대화가 없습니다. 인사를 건네 보세요.</li>'}</ol></div>` : ''}${window.innerWidth < 760 && !chatOpen ? `<form class="cbar compact" id="chatform"><button type="button" class="cbtn" data-action="chat" aria-expanded="false">채팅</button></form>` : `<form class="cbar" id="chatform"><button type="button" class="cbtn" data-action="chat" aria-expanded="${chatOpen}">${chatOpen ? '접기' : '채팅'}</button><input id="chatin" maxlength="200" autocomplete="off" placeholder="채팅 입력 후 Enter" aria-label="채팅 메시지"></form>`}${!chatOpen && last ? `<ol class="ctick" aria-live="polite"><li class="${fresh ? 'new' : 'old'}">${line(last)}</li></ol>` : ''}</aside>`;
    }
    function lobby() {
        const r = net?.room, s = r?.settings;
        if (!r) return `<div class="wood home"><section class="paper book lobbyc"><h1 class="serif">방에 들어가는 중…</h1><p>${net?.status === 'closed' ? '연결이 끊겨 다시 연결하고 있습니다.' : '서버에 연결하고 있습니다.'}</p>${btn('취소', 'netleave', undefined, 'line')}</section></div>`;
        const host = r.host === r.you, link = `${location.origin}/#r-${r.code}`;
        const seats = Array.from({ length: Math.max(s.count, r.seats.length) }, (_, i) => r.seats[i]);
        const lv = { easy: '쉬움', normal: '보통', hard: '어려움' };
        return `<div class="wood home"><section class="paper book lobbyc"><div class="book-head"><h1 class="serif">손님을 기다리는 테이블</h1><p>친구에게 방 코드나 초대 링크를 보내세요. 빈자리는 시작할 때 AI가 앉습니다.</p></div>
<div class="codebox"><span class="lab">방 코드</span><b class="serif code">${esc(r.code)}</b><div class="go2">${btn('초대 링크 복사', 'copylink', undefined, 'line')}</div><small class="linktext">${esc(link)}</small></div>
<ol class="seats">${seats.map((x, i) => x ? `<li class="${i === r.you ? 'me' : ''}"><span class="pen">${esc(x.name)}</span><em>${i === r.host ? '방장' : ''}${i === r.you ? ' · 나' : ''}</em><i class="dot ${x.online ? 'on' : ''}" title="${x.online ? '접속 중' : '연결 끊김'}"></i></li>` : `<li class="empty"><span>빈자리</span><em>시작하면 ${lv[s.level]} AI</em></li>`).join('')}</ol>
${host ? `<div class="opts"><div class="row wide"><span class="lab">인원 (지금 ${r.seats.length}명 입장)</span><div class="chips">${[2, 3, 4, 5, 6, 7, 8].filter(n => n >= r.seats.length).map(n => `<button class="opt${s.count === n ? ' on' : ''}" data-action="rset" data-key="count" data-v="${n}">${n}명</button>`).join('')}</div></div>
<div class="row"><span class="lab">AI 상대</span><div class="chips">${r.levels.map(v => `<button class="opt${s.level === v ? ' on' : ''}" data-action="rset" data-key="level" data-v="${v}">${lv[v]}</button>`).join('')}</div></div>
<div class="row"><span class="lab">한 턴 시간</span><div class="chips">${[[60, '60초'], [90, '90초'], [0, '무제한']].map(([v, l]) => `<button class="opt${s.seconds === v ? ' on' : ''}" data-action="rset" data-key="seconds" data-v="${v}">${l}</button>`).join('')}</div></div></div>
<div class="go">${btn('게임 시작', 'rstart', undefined, 'ink big')}</div>` : `<p class="wait serif">방장이 시작하기를 기다리고 있습니다<span class="dots"><i></i><i></i><i></i></span></p>`}
${btn('방에서 나가기', 'netleave-ask', undefined, 'line')}${net.status !== 'open' ? '<p class="notice">연결이 끊겨 다시 연결하고 있습니다…</p>' : ''}</section><div id="toast" class="toast fixed" ${toast ? '' : 'hidden'}>${esc(toast)}</div></div>`;
    }
    const CONFIRM = ['assassinate', 'steal', 'swap', 'redraw', 'destroy', 'seize', 'armory', 'laboratory', 'exchange', 'sacrificeBuild', 'abbotGift', 'theaterSwap', 'denBuild', 'museum', 'spy', 'wizardLook', 'wizardTake', 'wizardBuild', 'seerTake', 'seerGive', 'cardinalBuild'];
    function request(a) {
        if (!g || g.active !== ME || paused) return;
        if (a.type === 'end') { const left = legalNow().filter(x => ['build', 'income', 'bonus', 'tax', 'navGold', 'navCards', 'scholar', 'abbotIncome'].includes(x.type) || ['assassinate', 'steal', 'swap', 'warrantReal', 'threatReal', 'crownGold', 'crownCard', 'crownNone', 'spy', 'wizardLook', 'seerTake', 'destroy', 'seize', 'exchange'].includes(x.type)); if (left.length) { confirmAction = a; endHint = left.some(x => x.type === 'build') ? '아직 지을 수 있는 건물이 있습니다.' : left.some(x => ['income', 'bonus', 'tax', 'navGold', 'navCards', 'scholar', 'abbotIncome'].includes(x.type)) ? '아직 받지 않은 수입이나 보너스가 있습니다.' : '아직 쓰지 않은 직업 능력이 있습니다.'; openModal('confirm'); return; } }
        if (CONFIRM.includes(a.type) || C.newActionLabel(a, g.players) !== undefined) { confirmAction = a; openModal('confirm'); }
        else perform(a);
    }
    function openModal(m) { modal = m; render(); }
    function closeModal() { modal = ''; confirmAction = null; render(); }
    function nameOf(a) {
        const label = C.newActionLabel(a, g.players);
        if (label) return label;
        if (a.type === 'spy') { const [i, k] = C.unpair(a.value); return g.players[i].name + ' / ' + Object.values(C.kinds)[k]; }
        if (a.type === 'wizardLook') return g.players[a.value].name;
        if (a.type === 'wizardTake' || a.type === 'wizardBuild') return C.defs[g.inspection.cards.find(c => c.uid === a.value).id].name;
        if (a.type === 'seerGive') return C.defs[g.players[ME].hand.find(c => c.uid === a.value).id].name + ' → ' + g.players[g.pending.targets[0]].name;
        if (a.type === 'cardinalBuild') { const [uid, i] = C.unpair(a.value); return C.defs[g.players[ME].hand.find(c => c.uid === uid).id].name + ' / ' + g.players[i].name; }
        if (a.type === 'theaterSwap') { const [r, i] = C.unpair(a.value); return C.roles[r][0] + ' / ' + g.players[i].name; }
        if (a.type === 'denBuild') { const [, paid] = C.unpair(a.value); return '금화 ' + paid + '개와 카드 ' + (a.ids?.length ?? 0) + '장'; }
        if (a.type === 'museum') return C.defs[g.players[ME].hand.find(c => c.uid === a.value).id].name;
        if (a.type === 'exchange' || a.type === 'sacrificeBuild') { const [x, y] = C.unpair(a.value), cs = g.players.flatMap(p => [...p.city, ...p.hand]), n = (id) => C.defs[cs.find(c => c.uid === id).id].name; return n(x) + ' / ' + n(y); }
        if (a.type === 'abbotGift') return g.players[a.value].name;
        if (['draft', 'discard', 'assassinate', 'steal'].includes(a.type)) return C.roles[a.value][0];
        if (a.type === 'swap') return g.players[a.value].name;
        if (['destroy', 'seize', 'armory', 'laboratory'].includes(a.type)) { const c = g.players.flatMap(p => [...p.city, ...p.hand]).find(c => c.uid === a.value); return C.defs[c.id].name; }
        if (a.type === 'end') return '';
        return '';
    }
    function titleOf(a) { return { draft: '직업 선택', discard: '직업 제외', assassinate: '암살 대상 지정', steal: '도둑 대상 지정', swap: '손패 교환', redraw: '카드 교환', destroy: '건물 파괴', spy: '스파이 능력', wizardLook: '상대 손패 확인', wizardTake: '카드 가져오기', wizardBuild: '즉시 건설', seerTake: '무작위 카드 가져오기', seerGive: '카드 돌려주기', cardinalBuild: '카드 교환 후 건설', theaterSwap: '비공개 직업 교환', denBuild: '카드로 비용 지불', museum: '박물관 보관', exchange: '건물 교환', sacrificeBuild: '기존 건물 제거 후 건설', abbotGift: '금화 받기', seize: '건물 인수', armory: '무기고 사용', laboratory: '카드 버리기', end: '턴 종료' }[a.type] || '행동'; }
    function logAction(old, a, now) {
        const who = old.players[old.active], name = who.name, me = old.active === ME;
        const after = now.players[old.active];
        const dg = after.gold - who.gold, dh = hc(after) - hc(who);
        const dname = (uid) => cardName(uid, old, now);
        const owner = (uid) => old.players.find(p => p.city.some(c => c.uid === uid))?.name ?? '';
        let t = '';
        switch (a.type) {
            case 'draft': case 'discard': case 'pick': case 'end': case 'theaterSkip': return;
            case 'gold': t = `금화 ${dg}개를 받았습니다`; break;
            case 'cards': t = '덱에서 카드를 가져갔습니다'; break;
            case 'build': t = `${dname(a.value)} 건설`; break;
            case 'destroy': case 'armory': t = `${owner(a.value)}의 ${dname(a.value)} 파괴`; break;
            case 'seize': t = `${owner(a.value)}의 ${dname(a.value)} 인수`; break;
            case 'assassinate': t = `${C.rank(a.value)}번 ${C.roles[a.value][0]} 암살 지목`; break;
            case 'steal': t = `${C.rank(a.value)}번 ${C.roles[a.value][0]} 도둑 표적`; break;
            case 'bewitch': t = `${C.roles[a.value][0]}에게 마법`; break;
            case 'swap': t = `${josa(old.players[a.value].name, '와과')} 손패를 통째로 바꿨습니다`; break;
            case 'redraw': t = `카드 ${a.ids?.length ?? 0}장 교체`; break;
            case 'income': case 'bonus': case 'abbotIncome': case 'navGold': case 'navCards': case 'tax': t = [dg > 0 ? `금화 +${dg}` : '', dh > 0 ? `카드 +${dh}` : ''].filter(Boolean).join(' · ') || '수입 없음'; break;
            case 'decorate': t = `${dname(a.value)} 장식`; break;
            case 'crownGold': case 'crownCard': case 'crownNone': t = `왕관을 ${old.players[a.value].name}에게`; break;
            case 'theaterSwap': t = '극장에서 직업을 바꿨습니다'; break;
            default: t = titleOf(a);
        }
        log = [{ who: me ? '나' : name, t, r: old.role }, ...log].slice(0, 30);
    }
    function newGame() {
        let n = document.getElementById('nickname')?.value.trim() || prefs.name || '여행자';
        n = n.slice(0, 18); prefs.name = n; prefs.settings = settingsFrom(settings); save(PREF, prefs);
        const entropy = new Uint32Array(8); crypto.getRandomValues(entropy);
        const extra = settings.roleMode === 'custom' && settings.count >= 4 && settings.count <= 7 ? settings.extra : false;
        try { g = C.create({ ...settings, extra, roleIds: [...settings.roleIds], districtIds: [...settings.districtIds], name: n, seed: entropy[0], entropy: Array.from(entropy) }); }
        catch (e) { setupError = e.message; render(); return; }
        setupError = ''; scene = 'game'; paused = false; modal = ''; selected = null; reveal = null; log = []; draftSel = null; clockKey = ''; playAcc = 0; playSince = Date.now(); clock(true); remember(); render();
    }
    // ---------- home ----------
    const opt = (key, v, label, on) => `<button class="opt${on ? ' on' : ''}" data-action="opt" data-key="${key}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
    // 특수 건물 직접 고르기: 14장까지만. 다 고르면 나머지는 잠기고, 하나를 해제해야 다른 것을 고를 수 있다.
    function distHint(n) { return n > 14 ? `${n}장을 골랐습니다. 14장만 쓸 수 있으니 ${n - 14}장을 해제하세요.` : n === 14 ? '14장을 모두 골랐습니다. 다른 건물로 바꾸려면 고른 것 하나를 먼저 해제하세요.' : `${14 - n}장 더 고르세요.`; }
    function syncChecks() {
        const box = root.querySelector('.checks'); if (!box) return;
        const n = settings.districtIds.length, full = n >= 14;
        box.classList.toggle('full', full);
        for (const i of box.querySelectorAll('input[data-district]')) { i.disabled = full && !i.checked; i.closest('.chk')?.classList.toggle('locked', i.disabled); }
        const lab = document.getElementById('distlab'); if (lab) lab.textContent = `특수 건물 ${n} / 14장 선택`;
        const hint = document.getElementById('disthint'); if (hint) hint.textContent = distHint(n);
    }
    function home() {
        const stored = read(STORE), s = settings;
        const roleCustom = s.roleMode === 'custom' ? `<div class="subx"><span class="lab">직업 직접 고르기 · 번호마다 하나</span><div class="grid9">${C.roleGroups.map((ids, i) => { const nine = i === 8, off = nine && s.count === 2, opt9 = nine && s.count >= 4 && s.count <= 7; return `<label><span>${i + 1}번</span><select data-role-rank="${i}" ${off ? 'disabled' : ''}>${off ? '<option>2인은 쓰지 않음</option>' : (opt9 ? `<option value="0" ${!s.extra ? 'selected' : ''}>넣지 않음</option>` : '') + ids.filter(id => roleAllowed(id, s.count)).map(id => `<option value="${id}" ${s.roleIds[i] === id && !(opt9 && !s.extra) ? 'selected' : ''}>${C.roles[id][0]}</option>`).join('')}</select></label>`; }).join('')}</div><p class="hint">9번 직업은 3인·8인에서는 꼭 들어가고, 4~7인에서는 넣을지 고를 수 있습니다(공식 규칙). 여왕은 5인 이상, 황제는 3인 이상에서만 씁니다.</p><div class="hide"></div></div>` : '';
        const dn = s.districtIds.length, dfull = dn >= 14;
        const distCustom = s.districtMode === 'custom' ? `<div class="subx"><span class="lab" id="distlab">특수 건물 ${dn} / 14장 선택</span><div class="checks${dfull ? ' full' : ''}">${C.uniqueIds.map(id => { const on = s.districtIds.includes(id), off = dfull && !on; return `<label class="chk${off ? ' locked' : ''}"><input type="checkbox" data-district="${id}" ${on ? 'checked' : ''} ${off ? 'disabled' : ''}><span>${esc(C.defs[id].name)} <i>${C.defs[id].cost}</i></span></label>`; }).join('')}</div><p class="hint" id="disthint">${distHint(dn)}</p></div>` : '';
        return `<div class="wood home"><div class="box" aria-hidden="false"><div class="box-in"><img src="assets/art/district-castle.jpg" alt="게임 상자 그림: 언덕 위의 성"><div class="box-title"><span class="serif">Citadel</span></div></div></div>
<section class="paper book"><div class="book-head"><h1 class="serif">선술집 방명록</h1><p>가입 없이 이름만 적으면 바로 자리에 앉을 수 있습니다.</p></div>
<label class="namef"><span class="lab">이름</span><input id="nickname" class="pen" maxlength="18" placeholder="여행자" value="${esc(prefs.name)}" autocomplete="off"></label>
<div class="opts"><div class="row wide"><span class="lab">인원 (나 + AI)</span><div class="chips">${[2, 3, 4, 5, 6, 7, 8].map(n => opt('count', n, n + '명', s.count === n)).join('')}</div></div>
<div class="row"><span class="lab">AI 상대</span><div class="chips">${[['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']].map(([v, l]) => opt('level', v, l, s.level === v)).join('')}</div></div>
<div class="row"><span class="lab">완성 건물 수</span><div class="chips">${opt('goal', 'official', '공식 규칙', s.goalMode === 'edition2016')}${[7, 8].map(n => opt('goal', n, n + '채', s.goalMode !== 'edition2016' && s.goal === n)).join('')}</div></div>
<div class="row"><span class="lab">한 턴 시간</span><div class="chips">${[[60, '60초'], [90, '90초'], [0, '무제한']].map(([v, l]) => opt('seconds', v, l, s.seconds === v)).join('')}</div></div>
<div class="row"><span class="lab">직업 카드</span><div class="chips">${[['classic', '기본'], ['random', '랜덤'], ['custom', '직접']].map(([v, l]) => opt('roleMode', v, l, s.roleMode === v)).join('')}</div></div>
<div class="row"><span class="lab">특수 건물</span><div class="chips">${[['classic', '기본 14'], ['random', '랜덤 14'], ['custom', '직접']].map(([v, l]) => opt('districtMode', v, l, s.districtMode === v)).join('')}</div></div>
</div>
${roleCustom}${distCustom}${setupError ? `<p class="notice" role="alert">${esc(setupError)}</p>` : ''}
<div class="go">${btn(ONLINE ? '혼자 AI와 하기' : '게임하기', 'start', undefined, 'ink big')}${ONLINE ? onlineHome() : ''}<div class="go2">${stored?.g && stored.g.phase !== 'finished' ? btn('하던 판 이어 하기', 'resume', undefined, 'line') : ''}${btn('규칙 설명서', 'guide', undefined, 'line')}${btn('설정', 'settings', undefined, 'line')}</div></div>
<p class="foot">${ONLINE ? '친구와 할 때는 방을 만들고 코드나 링크를 보내세요' : '이 기기 안에서만 도는 혼자 연습판입니다'} · 엔진 0.6.2</p></section><div id="toast" class="toast fixed" ${toast ? '' : 'hidden'}>${esc(toast)}</div></div>`;
    }
    // ---------- table ----------
    // 방금 공개된 직업 카드: 그 사람 자리에서 뒤집히고(0.7초) 잠깐 금색 테두리로 빛난다. 화면 가운데를 가리지 않는다.
    const revCls = (i, r) => !reveal || reveal.who !== i || reveal.r !== r ? '' : Date.now() - reveal.t >= 1400 && Date.now() - reveal.t < 2800 ? 'justrev' : '';
    function plate(p, i, extra = '') { return `<span class="plate serif${g.active === i && g.phase !== 'finished' ? ' on' : ''}${i === ME ? ' you' : ''}">${esc(p.name)}</span>${g.crown === i ? CROWN(28) : ''}${extra}`; }
    function seatRoles(p, i) {
        if (g.phase === 'draft' || g.phase === 'discard') return p.roles.map((_, k) => back('role', 'mini' + (k ? ' tilt' : ''))).join('') || '<div class="slot mini"></div>';
        return p.roles.map(r => p.revealed.includes(r) ? roleCard(r, { size: 'xs', tag: g.killed === r ? '암살' : '', cls: revCls(i, r) }) : back('role', 'mini')).join('');
    }
    function opponent(i) {
        const p = g.players[i];
        return `<section class="opp${g.active === i ? ' active' : ''}"><div class="ohead">${plate(p, i)}<span class="res"><span class="pile" data-k="gold-${i}">${coins(Math.min(p.gold, 3), 'cfan')}</span><b>${p.gold}</b><span class="backs" data-k="hand-${i}">${Array.from({ length: Math.min(hc(p), 3) }, () => '<i class="back-dist"></i>').join('')}</span><b>${hc(p)}</b></span></div><div class="obody"><div class="oroles" data-k="roles-${i}">${seatRoles(p, i)}</div><div class="ocity" data-k="city-${i}">${p.city.map(c => card(c, { size: 'xs' })).join('') || '<span class="empty">빈 터</span>'}</div></div><div class="ometa">${p.ai ? `${p.level === 'easy' ? '쉬움' : p.level === 'hard' ? '어려움' : '보통'} AI` : mode === 'online' && net?.room?.seats[i] && !net.room.seats[i].online ? '<span class="off">연결 끊김</span>' : '사람'} · 도시 ${C.citySize(p)}/${g.settings.goal}${g.first === i ? ' · 최초 완성' : ''}</div></section>`;
    }
    function track() {
        const s = g, cur = s.role ? C.rank(s.role) : 0;
        const roles = [...s.roles].sort((a, b) => C.rank(a) - C.rank(b) || a - b);
        return `<div class="track">${roles.map(r => {
            const owner = s.players.findIndex(p => p.revealed.includes(r));
            const face = s.faceup.includes(r);
            const note = face ? '제외' : r === s.killed ? '암살됨' : owner >= 0 ? s.players[owner].name : r === s.robbed ? '도둑 표적' : s.witch?.target === r ? '마녀' : '';
            const state = r === s.role ? 'now' : face ? 'out' : cur && C.rank(r) < cur ? 'past' : '';
            return `<div class="tk ${state}${r === s.killed ? ' dead' : ''}" title="${esc(C.roles[r][0] + ' · ' + C.roles[r][1])}"><span class="disc serif" style="--s:${seal(r)}">${C.rank(r)}</span><b class="serif">${C.roles[r][0]}</b><small>${esc(note)}</small></div>`;
        }).join('')}</div>`;
    }
    function stage(a) {
        const s = g, p = s.players[s.active], mine = s.active === ME;
        if (s.phase === 'draft' || s.phase === 'discard') {
            const passer = s.draftIndex > 0 ? s.players[s.draftOrder[s.draftIndex - 1]].name : '';
            if (!mine) return `<div class="slip quiet"><p class="say serif">${esc(josa(p.name, '이가'))} 직업 카드를 고르는 중</p><p class="sub">고른 카드는 엎어 두고, 남은 카드를 다음 사람에게 넘깁니다.</p><div class="dots"><i></i><i></i><i></i></div></div>`;
            return `<div class="draft"><p class="say serif">${s.phase === 'draft' ? (passer ? `${esc(josa(passer, '이가'))} 남은 직업 카드를 건넸습니다` : '왕관을 쥔 당신이 먼저 고릅니다') : '이번 라운드에서 뺄 직업을 한 장 고르세요'}</p><p class="sub">${s.phase === 'draft' ? '한 장을 골라 내 앞에 엎어 둡니다. 다른 사람에게는 보이지 않습니다.' : '고른 카드는 엎어서 치웁니다.'}</p><div class="fanrow">${a.map(x => roleCard(x.value, { size: 'lg', action: 'draftsel', sel: draftSel === x.value })).join('')}</div>${draftSel && a.some(x => x.value === draftSel) ? `<div class="acts">${btn(s.phase === 'draft' ? `${C.rank(draftSel)}번 ${josa(C.roles[draftSel][0], '으로')} 하기` : `${C.roles[draftSel][0]} 빼기`, s.phase, draftSel, 'gold')}</div>` : '<p class="sub">카드를 누르면 고른 표시가 되고, 한 번 더 누르거나 아래 버튼으로 정합니다.</p>'}</div>`;
        }
        if (s.phase === 'finished') return '';
        const mark = marksNow(s);
        const info = [mark.warrants ? `영장: ${mark.warrants.targets.map(id => C.roles[id][0]).join(' · ')}${'signed' in mark.warrants ? ' (진짜 ' + C.roles[mark.warrants.signed][0] + ')' : ''}` : '', mark.threats ? `협박: ${mark.threats.targets.map(id => C.roles[id][0]).join(' · ')}${'signed' in mark.threats ? ' (진짜 ' + C.roles[mark.threats.signed][0] + ')' : ''}` : '', s.witch ? `마녀가 ${C.roles[s.witch.target][0]}에게 주문` : '', mark.reactionCard ? `확인 중인 건물: ${C.defs[mark.reactionCard.id].name}` : ''].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('');
        const turnOwner = s.phase === 'reaction' && s.reaction ? s.reaction.actor : s.active;
        const who = s.role ? `<p class="say serif">${turnOwner === ME ? '당신' : esc(s.players[turnOwner].name)}의 차례 · <b>${C.rank(s.role)}번 ${C.roles[s.role][0]}</b></p>` : `<p class="say serif">${esc(s.message)}</p>`;
        const head = who + (info ? `<p class="marks">${info}</p>` : '');
        if (s.phase === 'theater') return `<div class="slip">${`<p class="say serif">극장 · 비공개 직업 바꾸기</p>`}${mine ? `<p class="sub">내 직업 카드를 다른 사람의 직업 카드와 몰래 바꿀 수 있습니다. 상대 카드는 보지 않고 무작위로 받습니다.</p><div class="acts">${a.map(x => { if (x.type === 'theaterSkip') return btn('바꾸지 않기', x.type, x.value, 'line'); const [r, i] = C.unpair(x.value); return btn(`내 ${C.roles[r][0]} ↔ ${esc(s.players[i].name)}의 카드`, x.type, x.value); }).join('')}</div>` : `<p class="sub">${esc(josa(p.name, '이가'))} 고민하는 중</p><div class="dots"><i></i><i></i><i></i></div>`}</div>`;
        if (!mine) return `<div class="slip quiet">${head}<p class="sub">${esc(s.message)}</p><div class="dots"><i></i><i></i><i></i></div></div>`;
        const rmsg = s.phase === 'reaction' && s.reaction ? (s.reaction.kind === 'warrant' ? `${esc(josa(s.players[s.reaction.actor].name, '이가'))} ${esc(josa(C.defs[s.reaction.card.id].name, '을를'))} 지으려 합니다. 치안판사인 당신이 영장을 공개해 몰수할 수 있습니다.` : `${esc(josa(s.players[s.reaction.actor].name, '이가'))} 뇌물을 거절했습니다. 협박장을 공개할까요? 진짜라면 그 사람 금화를 모두 가져옵니다.`) : s.phase === 'threat' ? '협박을 받았습니다. 금화 절반(내림)을 협박범에게 주거나 거절하세요. 거절하면 협박범이 표식을 공개할 수 있습니다.' : esc(s.message);
        if (['threat', 'reaction', 'advisor'].includes(s.phase)) return `<div class="slip">${head}<p class="sub strong">${rmsg}</p><div class="acts">${a.map(x => btn(esc(nameOf(x) || ({ bribe: '금화 주고 넘기기', refuseBribe: '거절하기', skipThreat: '넘어가기', revealThreat: '협박장 공개', skipWarrant: '넘어가기', confiscate: '압수하기' }[x.type] ?? x.type)), x.type, x.value)).join('')}</div></div>`;
        if (s.phase === 'ability') return `<div class="slip">${head}<p class="sub strong">직업 능력 · 카드를 고르세요</p>${s.inspection?.viewer === ME ? `<div class="cards">${s.inspection.cards.map(c => card(c, { size: 'sm' })).join('')}</div>` : ''}<div class="acts">${a.map(x => btn(esc((x.type === 'wizardTake' ? '가져오기 · ' : x.type === 'wizardBuild' ? '바로 건설 · ' : '돌려주기 · ') + nameOf(x)), x.type, x.value)).join('')}</div></div>`;
        if (s.phase === 'resource') return `<div class="slip">${head}<p class="sub strong">먼저 자원을 가져오세요</p><div class="res2"><button class="take" data-action="gold"><span class="bankpile">${coins(C.has(p, 'mine') ? 3 : 2, 'row')}</span><b>은행에서 금화 ${C.has(p, 'mine') ? 3 : 2}개</b></button>${dc(s) ? `<button class="take" data-action="cards"><span class="deckpile"><i class="back-dist"></i><i class="back-dist"></i></span><b>${C.has(p, 'library') ? `덱에서 카드 ${C.has(p, 'observatory') ? 3 : 2}장 모두` : `덱에서 ${C.has(p, 'observatory') ? 3 : 2}장 보고 1장`}</b></button>` : ''}</div></div>`;
        if (s.phase === 'pick') return `<div class="slip">${head}<p class="sub strong">한 장을 골라 손에 넣으세요. 나머지는 덱 밑으로 갑니다.</p><div class="cards">${s.draw.map(c => card(c, { size: 'md', action: 'pick' })).join('')}</div></div>`;
        const by = (t) => a.filter(x => x.type === t);
        let acts = '';
        if (by('income').length) { const k = INCOME[s.role], n = p.city.filter(c => C.defs[c.id].kind === k || c.id === 'school').length; acts += btn(`${C.kinds[k]} 건물 수입 · ${s.role === 10 || s.role === 23 ? '카드' : '금화'} ${n}`, 'income'); }
        if (by('bonus').length) acts += btn(s.role === 6 ? '금화 1개 더 받기' : '카드 2장 더 받기', 'bonus');
        const targets = [...by('assassinate'), ...by('steal')];
        if (targets.length) acts += `<div class="grp"><small>${s.role === 1 || s.role === 24 ? '암살할 직업' : '훔칠 직업'}</small>${targets.map(x => btn(`${C.rank(x.value)} ${C.roles[x.value][0]}`, x.type, x.value)).join('')}</div>`;
        if (by('swap').length) acts += `<div class="grp"><small>손패를 통째로 바꿀 상대</small>${by('swap').map(x => btn(esc(s.players[x.value].name), x.type, x.value)).join('')}${by('redraw').length ? btn(replacing ? '교체 취소' : '내 카드 골라 바꾸기', 'toggle-redraw', undefined, 'line') : ''}</div>`;
        if (by('denBuild').length || by('cardinalBuild').length) acts += btn(replacing ? '카드 선택 취소' : '지불할 카드 고르기', 'toggle-redraw', undefined, 'line');
        if (replacing && by('redraw').length) acts += `<p class="sub">손패에서 바꿀 카드를 누르세요 · ${replaceIds.size}장 선택</p>${btn('고른 카드 바꾸기', 'redraw-submit')}`;
        if (by('destroy').length) acts += `<div class="grp scroll"><small>파괴할 건물 · 드는 금화</small>${by('destroy').map(x => { const q = s.players.find(p => p.city.some(c => c.uid === x.value)), c = q.city.find(c => c.uid === x.value); return btn(`${esc(q.name)} · ${C.defs[c.id].name} (${C.destroyCost(q, c)})`, 'destroy', x.value); }).join('')}</div>`;
        if (by('decorate').length) acts += `<div class="grp"><small>장식할 내 건물 · 1채에 금화 1개</small>${by('decorate').map(x => btn(C.defs[p.city.find(c => c.uid === x.value).id].name, 'decorate', x.value)).join('')}</div>`;
        for (const x of a) { const label = C.newActionLabel(x, s.players); if (label) acts += btn(esc(label), x.type, x.value); }
        const extra = { spy: '스파이', wizardLook: '마법사', seerTake: '예언자 능력', cardinalBuild: '추기경 건설', museum: '박물관 보관', denBuild: '도둑 소굴 건설', tax: '세금 걷기', abbotIncome: '수도원장 수입', abbotGift: '가장 부자에게서 금화 1개', exchange: '외교관 교환', sacrificeBuild: '건물 헐고 짓기', navGold: '항해 · 금화 4', navCards: '항해 · 카드 4장', scholar: '학자 · 카드 7장 보기', smithy: '대장간 · 금화 2로 카드 3장', laboratory: '연구소 · 카드 버리고 금화', seize: '원수 · 건물 인수', armory: '무기고 · 건물 파괴' };
        const grouped = {};
        if (by('spy').length) acts += `<div class="grp"><small>스파이 · 손패를 볼 사람과 건물 유형</small>${s.players.map((q, i) => { const xs = by('spy').filter(x => C.unpair(x.value)[0] === i); return xs.length ? `<div class="pickrow"><b>${esc(q.name)} <i>${hc(q)}장</i></b>${xs.map(x => { const k = Object.keys(C.kinds)[C.unpair(x.value)[1]]; return `<button class="btn kbtn" style="--k:${KIND[k]}" data-action="spy" data-value="${x.value}">${C.kinds[k]}</button>`; }).join('')}</div>` : ''; }).join('')}</div>`;
        if (by('exchange').length) { const own = [...new Set(by('exchange').map(x => C.unpair(x.value)[0]))]; acts += `<div class="grp scroll"><small>외교관 · 내 건물과 상대 건물 맞바꾸기 (괄호는 내가 낼 차액)</small>${own.map(u => { const oc = p.city.find(c => c.uid === u); return `<div class="pickrow"><b>내 ${esc(C.defs[oc.id].name)} ↔</b>${by('exchange').filter(x => C.unpair(x.value)[0] === u).map(x => { const t = C.unpair(x.value)[1], q = s.players.find(q => q.city.some(c => c.uid === t)), tc = q.city.find(c => c.uid === t); return `<button class="btn" data-action="exchange" data-value="${x.value}">${esc(q.name)} ${esc(C.defs[tc.id].name)} (${C.diplomatCost(q, oc, tc)})</button>`; }).join('')}</div>`; }).join('')}</div>`; }
        for (const x of a.filter(x => x.type in extra && x.type !== 'spy' && x.type !== 'exchange')) {
            const c = [...p.hand, ...s.players.flatMap(q => q.city)].find(c => c.uid === x.value);
            let detail = c ? ' · ' + C.defs[c.id].name : '';
            if (['exchange', 'sacrificeBuild', 'abbotGift', 'spy', 'wizardLook', 'cardinalBuild'].includes(x.type)) detail = ' · ' + nameOf(x);
            if (x.type === 'abbotIncome') detail = ' · 금화 ' + x.value + ' + 나머지 카드';
            if (x.type === 'cardinalBuild') { const [uid] = C.unpair(x.value), c = p.hand.find(h => h.uid === uid); detail += ' · 카드 ' + (C.cost(p, c) - p.gold) + '장'; }
            if (x.type === 'denBuild') { const [uid, paid] = C.unpair(x.value), c = p.hand.find(h => h.uid === uid); detail = ' · 금화 ' + paid + ' + 카드 ' + (C.cost(p, c) - paid) + '장'; }
            if (x.type === 'tax') detail = ' · ' + (s.tax ?? 0) + '개';
            (grouped[x.type] ??= []).push(btn(esc(extra[x.type] + detail), x.type, x.value));
        }
        for (const [t, list] of Object.entries(grouped)) acts += list.length > 3 ? `<div class="grp scroll"><small>${extra[t]}</small>${list.join('')}</div>` : list.join('');
        return `<div class="slip">${head}${s.inspection?.viewer === ME ? `<div class="cards">${s.inspection.cards.map(c => card(c, { size: 'sm' })).join('')}</div>` : ''}<div class="acts">${acts || '<p class="sub">손패에서 건물을 골라 짓거나 턴을 마치세요.</p>'}</div></div>`;
    }
    function handFan(p, a, mine) {
        const n = p.hand.length;
        if (!n) return '<p class="empty big">손에 든 카드가 없습니다</p>';
        // 카드가 겹치지 않게 나란히 놓고, 한 줄에 다 안 들어가면 작은 카드로, 그래도 넘치면 다음 줄로 넘긴다.
        const W = window.innerWidth, avail = W < 760 ? W - 48 : W < 1180 ? W - 90 : Math.min(560, (W - 300) * .45);
        const size = W >= 760 && n * 128 <= avail ? 'md' : 'sm';
        return `<div class="handgrid ${size}">${p.hand.map((c, i) => {
            const ok = a.some(x => x.type === 'build' && x.value === c.uid);
            const sel = replacing ? replaceIds.has(c.uid) : selected === c.uid;
            return card(c, { size, action: 'select', drag: mine && ok, selected: sel, muted: mine && !ok && !replacing, style: `rotate:${i % 2 ? .8 : -.8}deg` });
        }).join('')}</div>`;
    }
    function whyNot(p, c) {
        const s = g, d = C.defs[c.id];
        if (s.active !== ME) return '내 차례가 아닙니다. 지금은 구경만 할 수 있습니다.';
        if (s.phase === 'resource') return '먼저 자원을 가져오세요.';
        if (s.phase !== 'action') return '지금 하는 선택을 먼저 마치세요.';
        if (c.id === 'vault') return '비밀 금고는 지을 수 없습니다. 손에 들고 있으면 끝날 때 3점입니다.';
        if (c.id === 'monument' && p.city.length >= 5) return '건물이 5채 이상이면 기념비를 지을 수 없습니다.';
        if (C.buildingLimit(s.role) === 0) return '항해사는 이번 차례에 짓지 못합니다.';
        if (p.city.some(x => x.id === c.id) && !C.has(p, 'quarry')) return '이미 같은 건물이 있습니다.';
        if (s.built >= C.buildingLimit(s.role) && c.id !== 'stables' && !(s.role === 12 && d.kind === 'trade')) return '이번 차례 건설 한도를 채웠습니다.';
        if (C.cost(p, c) > p.gold) return `금화가 ${C.cost(p, c) - p.gold}개 모자랍니다.`;
        return '지금은 지을 수 없습니다.';
    }
    function mySeat(a) {
        const s = g, p = s.players[ME], mine = s.active === ME && s.phase === 'action';
        const chosen = p.hand.find(c => c.uid === selected);
        const can = chosen && mine && !replacing && a.some(x => x.type === 'build' && x.value === chosen.uid);
        const roles = p.roles.map(r => roleCard(r, { size: 'sm', tag: r === s.killed ? '암살됨' : p.revealed.includes(r) ? '공개' : '', cls: revCls(ME, r) })).join('') || back('role', 'ghost');
        const detail = chosen ? `<div class="detail"><b class="serif">${C.defs[chosen.id].name}</b><span>${C.kinds[C.defs[chosen.id].kind]} 건물 · 비용 ${C.cost(p, chosen)} · ${C.value(chosen)}점</span>${C.defs[chosen.id].kind === 'unique' ? `<p>${esc(C.defs[chosen.id].desc)}</p>` : ''}${can ? btn(`건설하기 · 금화 ${C.cost(p, chosen)}`, 'build', chosen.uid, 'gold') : `<p class="warn">${whyNot(p, chosen)}</p>`}</div>` : '';
        const endBtn = mine && a.some(x => x.type === 'end') ? btn('턴 마치기', 'end', undefined, 'line') : '';
        return `<div class="seat"><div class="ohead">${plate(p, ME, s.settings.seconds ? `<span id="clock" class="clock"></span>` : '')}</div><div class="mine"><div class="myroles" data-k="roles-${ME}">${roles}</div><div class="purse" data-k="gold-${ME}">${coins(p.gold, 'tower')}<b>${p.gold}</b><small>금화</small></div></div>${mine ? `<p class="built">이번 턴 건설 ${s.built} / ${C.buildingLimit(s.role)}</p>` : ''}${detail}${endBtn}</div>`;
    }
    function table() {
        const s = g, p = s.players[ME], a = legalNow(), mine = s.active === ME && s.phase === 'action';
        const others = seatOrder().map(i => opponent(i)).join('');
        return `<div class="wood game${mode === 'online' ? ' net' : ''}"><div class="felt table${paused ? ' paused' : ''}">
<header class="bar"><span class="logo serif">Citadel</span><span class="chip">라운드 ${s.round}</span><span class="chip">목표 ${s.settings.goal}채</span>${playMs() === null ? '' : `<span class="chip sw" title="플레이 시간">${WATCH}<b id="sw" aria-label="플레이 시간">${fmtTime(playMs())}</b></span>`}<span class="msg">${esc(s.message)}</span><span class="tslot"><span id="toast" class="toast" ${toast ? '' : 'hidden'}>${esc(toast)}</span></span>${mode === 'online' ? `<span class="chip net ${net?.status === 'open' ? 'ok' : 'bad'}">방 ${esc(net?.code ?? '')} · ${net?.status === 'open' ? '연결됨' : '다시 연결 중'}</span>` : ''}<nav>${btn('설명서', 'guide', undefined, 'tab')}${btn('설정', 'settings', undefined, 'tab')}${mode === 'local' ? btn(paused ? '계속' : '멈춤', 'pause', undefined, 'tab') : ''}${btn('나가기', 'leave', undefined, 'tab')}</nav></header>
<div class="opps n${s.players.length - 1}">${others}</div>
<div class="mid"><div class="stock"><div class="bank"><div class="tray" data-k="bank">${coins(8, 'heap')}</div><span>은행</span></div><div class="deck"><div class="dpile" data-k="deck"><i class="back-dist"></i><i class="back-dist"></i><i class="back-dist"></i></div><span>건물 덱 ${dc(s)}장</span></div></div>
<div class="center" data-k="stage"><div class="tbar"><div id="timebar"></div></div>${track()}${stage(a)}</div>
<div class="aside"><div class="out"><div class="outs">${s.faceup.map(r => roleCard(r, { size: 'xs', muted: true })).join('') || '<span class="empty">없음</span>'}</div><span>공개 제외</span></div><div class="out"><div class="outs">${back('role', 'mini tilt')}</div><span>비공개 제외</span></div>${log.length ? `<ol class="log" aria-label="최근 기록">${log.slice(0, 6).map(x => `<li><b>${esc(x.who)}</b> ${esc(x.t)}</li>`).join('')}</ol>` : ''}</div></div>
<div class="me">${mySeat(a)}<div class="city${mine ? ' can' : ''}" id="drop-city"><span class="lab2">내 도시 ${C.citySize(p)} / ${s.settings.goal}${mine ? ' · 손패를 끌어 놓아도 됩니다' : ''}</span><div class="row" data-k="city-${ME}">${p.city.map(c => card(c, { size: 'sm' })).join('') || '<span class="empty big">아직 빈 땅입니다</span>'}</div></div>
<div class="hand" data-k="hand-${ME}"><span class="lab2">내 손패 ${p.hand.length}장${replacing ? ' · 바꿀 카드를 고르세요' : ''}</span>${handFan(p, a, mine)}</div></div>
${paused ? '<div class="pausecard paper"><b class="serif">잠시 멈춤</b><p>시계가 멈췄습니다.</p>' + btn('계속하기', 'pause', undefined, 'ink') + '</div>' : ''}${chatPanel()}</div></div>`;
    }
    function result() {
        const sc = scoresNow(), w = sc.filter(x => x.place === 1), top = w[0], second = sc.find(x => x.place > 1);
        const byName = (n) => g.players.find(p => p.name === n);
        const sub = second ? `${top.total}점 · ${second.place}위 ${esc(josa(second.name, '와과'))} ${top.total - second.total}점 차` : `${top.total}점`;
        const firstName = g.first !== null && g.first !== undefined ? g.players[g.first].name : '';
        const took = playMs();
        return `<div class="wood game"><div class="felt table result"><div class="cities">${sc.map(x => { const p = byName(x.name); return `<div class="rc-row"><div class="ohead">${medal(x.place, sc.length)}<span class="plate serif${x.place === 1 ? ' on' : ''}">${esc(x.name)}</span><span class="note">${x.place}위 · 건물 ${p.city.length}채</span></div><div class="row">${p.city.map(c => card(c, { size: sc.length <= 6 ? 'rs' : 'xs' })).join('')}</div></div>`; }).join('')}</div>
<div class="win">${mode === 'online' && net?.room?.status === 'ended' ? '<p class="endnote">사람이 1명만 남아 판이 중도에 끝났습니다. 지금까지의 점수입니다.</p>' : ''}<div class="champ"><span class="serif kicker">우승자</span><div class="who">${CROWN(46)}<span class="serif">${esc(w.map(x => x.name).join(' · '))}</span></div><span class="gap">${w.length > 1 ? `${top.total}점 공동 우승` : sub}</span>${took === null ? '' : `<span class="took">${WATCH}플레이 시간 <b>${fmtLong(took)}</b></span>`}</div>
<div class="pad"><i class="tape"></i><p class="serif t">Citadel 점수표</p><p class="m">${g.round}라운드 · 완성 목표 ${g.settings.goal}채${firstName ? ' · ' + esc(firstName) + ' 처음 완성' : ''}</p><table><thead><tr><th>이름</th><th>건물</th><th>다섯 유형</th><th>완성</th><th>특수</th><th>합계</th></tr></thead><tbody>${sc.map(x => `<tr><td class="serif">${esc(x.name)}</td><td class="pen">${x.base}</td><td class="pen">${x.diversity}</td><td class="pen">${x.complete}</td><td class="pen">${x.extra}</td><td class="pen tot">${x.total}${x.place === 1 ? '<svg viewBox="0 0 64 44" aria-hidden="true"><path d="M8 26 C4 10 30 3 48 7 C62 11 60 33 40 38 C22 42 6 36 9 22" fill="none" stroke="#B23A2E" stroke-width="2.2" stroke-linecap="round"/></svg>' : ''}</td></tr>`).join('')}</tbody></table><p class="pen sign">우승자: ${esc(w.map(x => x.name).join(', '))}</p></div>
<div class="again">${mode === 'online' ? (net?.room?.host === ME ? btn('같은 자리로 한 판 더', 'rmatch', undefined, 'gold') : '<span class="waitr">방장이 다음 판을 열면 함께 이어집니다</span>') + btn('방에서 나가기', 'netleave', undefined, 'line light') : btn('같은 설정으로 한 판 더', 'rematch', undefined, 'gold') + btn('방명록으로', 'home', undefined, 'line light')}</div></div></div></div>`;
    }

    function guide() {
        const tabs = [['rules', '규칙'], ['roles', '직업 27종'], ['districts', '건물'], ['play', '조작법']];
        const inGame = (id) => g && g.roles.includes(id);
        const inDeck = (id) => g && (g.settings.districtIds ?? C.classicUniqueIds).includes(id);
        let body = '';
        if (guideTab === 'rules') body = `
<section><h3 class="serif">목표</h3><p>직업 카드를 몰래 골라 금화와 건물 카드를 모으고, 건물을 지어 점수가 가장 높은 도시를 만듭니다.</p></section>
<section><h3 class="serif">준비</h3><p>모두 금화 2개와 건물 카드 4장을 받습니다. 무작위로 한 사람이 왕관을 받습니다. 왕관을 가진 사람이 그 라운드에서 직업을 가장 먼저 고릅니다.</p></section>
<section><h3 class="serif">한 라운드의 흐름</h3><ol>
<li><b>직업 고르기.</b> 직업 카드를 섞고 몇 장을 빼 둡니다. 4~7인은 일부를 앞면으로(공개 제외) 빼고, 1장은 뒷면으로(비공개 제외) 뺍니다. 4번 직업(왕 계열)은 공개 제외되지 않습니다. 왕관을 가진 사람부터 남은 카드 중 1장을 몰래 골라 엎어 두고 나머지를 다음 사람에게 넘깁니다. 7인에서는 마지막 사람이 남은 1장과 비공개 제외 카드 중에서 고릅니다.</li>
<li><b>직업 부르기.</b> 1번부터 차례로 직업을 부릅니다. 그 직업을 고른 사람이 카드를 공개하고 자기 차례를 합니다. 아무도 고르지 않았다면 넘어갑니다.</li>
<li><b>내 차례.</b> 먼저 자원을 가져옵니다. 은행에서 금화 2개를 받거나, 덱에서 카드 2장을 보고 1장을 갖습니다(나머지는 덱 밑으로). 그다음 직업 능력을 쓰고, 금화를 내고 손패의 건물을 짓습니다. 능력은 차례 중 아무 때나 한 번 씁니다.</li>
</ol></section>
<section><h3 class="serif">건설</h3><ul><li>건물 비용만큼 금화를 은행에 내고 손패에서 도시로 내려놓습니다.</li><li>한 차례에 1채를 짓습니다. 건축가는 3채, 학자·예언자는 2채, 항해사는 짓지 못합니다.</li><li>같은 이름의 건물은 두 채 지을 수 없습니다(채석장이 있으면 예외).</li><li>건물에는 다섯 유형이 있습니다: <span class="k" style="--k:#E4B34E">귀족</span> <span class="k" style="--k:#5989AC">종교</span> <span class="k" style="--k:#72975D">상업</span> <span class="k" style="--k:#C55C4A">군사</span> <span class="k" style="--k:#9275A2">특수</span>. 왕·주교·상인·장군 같은 직업은 자기 색 건물 수만큼 수입을 받습니다.</li></ul></section>
<section><h3 class="serif">왕관</h3><p>4번 직업(왕·귀족)이 공개되면 그 사람이 왕관을 가져가 다음 라운드에 먼저 고릅니다. 4번이 암살당해도 라운드가 끝날 때 왕관은 그 사람에게 갑니다. 황제는 왕관을 자기가 갖지 않고 다른 사람에게 줍니다.</p></section>
<section><h3 class="serif">2인과 3인</h3><ul><li>각자 직업을 2장씩 갖고, 차례도 두 번 합니다.</li><li><b>2인:</b> 첫 사람은 1장만 고릅니다. 그다음부터는 받은 카드에서 1장을 갖고 1장을 비공개로 버린 뒤 넘깁니다.</li><li><b>3인:</b> 9번 직업까지 9장을 씁니다. 세 번째로 고른 뒤 1장을 무작위로 비공개 제외합니다.</li></ul></section>
<section><h3 class="serif">게임 끝과 점수</h3><p>누군가 목표 수만큼 건물을 지으면(공식: 2~3인 8채, 4~8인 7채) 그 라운드를 끝까지 하고 게임이 끝납니다.</p><table class="pts"><tbody>
<tr><td>건물 비용의 합</td><td>예술가가 장식한 건물은 +1</td></tr>
<tr><td>다섯 유형을 모두 지음</td><td>+3</td></tr>
<tr><td>가장 먼저 완성</td><td>+4</td></tr>
<tr><td>그 뒤에 완성</td><td>+2</td></tr>
<tr><td>특수 건물 효과</td><td>건물마다 다름(건물 탭)</td></tr></tbody></table>
<p>동점이면 마지막 라운드에 공개한 직업 번호가 더 높은 사람이 이깁니다.</p></section>`;
        else if (guideTab === 'roles') body = `<p class="hint">번호마다 3종 중 하나를 씁니다. ${g ? '<b>이번 판</b> 표시가 지금 쓰는 직업입니다.' : ''} 9번 직업은 3인·8인에서는 꼭 들어가고 4~7인에서는 고를 수 있습니다. 여왕은 5인 이상, 황제는 3인 이상에서만 씁니다.</p>` + C.roleGroups.map((ids, k) => `<section><h3 class="serif">${k + 1}번</h3><div class="glist">${ids.map(id => `<div class="gi${inGame(id) ? ' now' : ''}"><img src="${roleSrc(id)}" alt="" loading="lazy"><div><b class="serif">${C.roles[id][0]}${inGame(id) ? ' <em>이번 판</em>' : ''}</b><p>${esc(ROLE_DETAIL[id] ?? C.roles[id][1])}</p></div></div>`).join('')}</div></section>`).join('');
        else if (guideTab === 'districts') {
            const plain = Object.entries(C.defs).filter(([, d]) => d.kind !== 'unique');
            const kinds = ['noble', 'faith', 'trade', 'military'];
            body = `<section><h3 class="serif">일반 건물</h3><p class="hint">효과 없이 비용만큼 점수가 됩니다. 색은 유형입니다.</p>${kinds.map(k => `<div class="krow"><span class="k" style="--k:${KIND[k]}">${C.kinds[k]}</span>${plain.filter(([, d]) => d.kind === k).map(([id, d]) => `<span class="dn">${esc(d.name)} <i>${d.cost}</i></span>`).join('')}</div>`).join('')}</section>
<section><h3 class="serif">특수 건물 30종</h3><p class="hint">한 판에 14종이 덱에 들어갑니다.${g ? ' <b>이번 판</b> 표시가 이번 덱에 든 건물입니다.' : ''} 비용 옆 숫자는 금화입니다.</p><div class="glist">${C.uniqueIds.map(id => { const d = C.defs[id]; return `<div class="gi wide${inDeck(id) ? ' now' : ''}"><img src="${distSrc(id)}" alt="" loading="lazy"><div><b class="serif">${esc(d.name)} <i>${d.cost}</i>${inDeck(id) ? ' <em>이번 판</em>' : ''}</b><p>${esc(d.desc)}</p></div></div>`; }).join('')}</div></section>`;
        }
        else body = `<section><h3 class="serif">테이블 보는 법</h3><ul><li><b>위쪽</b>은 상대 자리입니다. 이름표 옆에 금화와 손패 수, 아래에 직업 카드와 지은 건물이 놓입니다. 금색 이름표가 지금 차례인 사람입니다.</li><li><b>가운데 원판</b>은 직업 순서입니다. 금색 테두리가 지금 부르는 직업이고, 아래 작은 글씨에 공개한 사람, 암살·도둑 표적, 제외 여부가 적힙니다.</li><li><b>왼쪽</b>은 은행과 건물 덱, <b>오른쪽</b>은 이번 라운드에서 빠진 직업입니다.</li><li><b>아래쪽</b>은 내 자리입니다. 내 직업, 금화, 도시, 손패가 놓입니다.</li></ul></section>
<section><h3 class="serif">하는 법</h3><ul><li><b>직업 고르기:</b> 가운데 펼쳐진 카드 중 하나를 누릅니다.</li><li><b>자원:</b> ‘은행에서 금화 2개’ 또는 ‘덱에서 2장 보고 1장’을 누릅니다.</li><li><b>건설:</b> 손패 카드를 눌러 고른 뒤 ‘건설하기’를 누르거나, 카드를 내 도시로 끌어다 놓습니다(휴대폰에서는 카드를 잠깐 누르고 있다가 끌어 놓습니다). 흐리게 보이는 카드는 지금 지을 수 없는 카드입니다.</li><li><b>능력:</b> 가운데 판의 버튼을 누릅니다. 되돌릴 수 없는 행동은 한 번 더 묻습니다.</li><li><b>턴 마치기:</b> 다 했으면 내 자리의 ‘턴 마치기’를 누릅니다.</li></ul></section>
<section><h3 class="serif">시간과 저장</h3><ul><li>한 턴 시간을 정했다면 이름표 옆에 남은 시간이 나옵니다. 시간이 다 되면 AI가 대신 둡니다.</li><li>남은 시간이 10초가 되면 시간 막대가 빨갛게 바뀌고 ‘십, 구, 팔 … 일’ 음성이 나옵니다. 0초가 되면 ‘펑’ 소리와 함께 AI가 대신 둡니다. 그 전에 차례를 마치면 음성도 바로 멈춥니다. 음성은 설정에서 끌 수 있습니다.</li><li>‘멈춤’을 누르면 시계와 AI가 멈춥니다.</li><li>위쪽 막대의 초시계는 판을 시작한 뒤 흐른 시간입니다. 혼자 하는 판에서는 ‘멈춤’이나 ‘잠시 나가기’ 동안 함께 멈춥니다. 판이 끝나면 결과 화면에 전체 플레이 시간이 나옵니다.</li><li>판은 이 기기에 자동으로 저장됩니다. ‘나가기 → 잠시 나가기’ 뒤 방명록에서 이어서 할 수 있고, ‘종료’를 고르면 판이 끝나고 저장도 지워집니다.</li></ul></section>`;
        return `<h2 class="serif">설명서</h2><nav class="gtabs" role="tablist">${tabs.map(([k, l]) => `<button class="gt${guideTab === k ? ' on' : ''}" role="tab" aria-selected="${guideTab === k}" data-action="gtab" data-tab="${k}">${l}</button>`).join('')}</nav><div class="gbody">${body}</div>${btn('닫기', 'close', undefined, 'ink wide')}`;
    }
    function dialog() {
        if (!modal) return '';
        let body = '';
        if (modal === 'confirm' && confirmAction) body = `<h2 class="serif">${titleOf(confirmAction)}</h2><p>${esc(nameOf(confirmAction))}${nameOf(confirmAction) ? ' · ' : ''}${confirmAction.type === 'end' ? esc(endHint) + ' 그래도 턴을 마칠까요?' : '이대로 할까요?'}</p><div class="dbtn">${btn('취소', 'close', undefined, 'line')}${btn('확정', 'confirm', undefined, 'ink')}</div>`;
        else if (modal === 'guide') body = guide();
        else if (modal === 'settings') body = `<h2 class="serif">설정</h2><label class="vol">효과음 <input type="range" id="volume" min="0" max="100" value="${prefs.volume}"></label><div class="vol"><span>카운트다운 음성</span><div class="chips">${[[1, '켜기'], [0, '끄기']].map(([v, l]) => `<button class="opt${(prefs.voice !== false) === !!v ? ' on' : ''}" data-action="voice" data-v="${v}">${l}</button>`).join('')}</div></div><div class="vol"><span>AI 속도</span><div class="chips">${[[1.8, '느리게'], [1, '보통'], [0.45, '빠르게']].map(([v, l]) => `<button class="opt${(prefs.speed ?? 1) === v ? ' on' : ''}" data-action="speed" data-v="${v}">${l}</button>`).join('')}</div></div><div class="dbtn">${btn('전체 화면', 'fullscreen', undefined, 'line')}${btn(prefs.volume ? '음소거' : '소리 켜기', 'mute', undefined, 'line')}</div>${btn('닫기', 'close', undefined, 'ink wide')}`;
        else if (modal === 'leave' && mode === 'online') body = `<h2 class="serif">자리에서 일어날까요?</h2><div class="leave"><div><b>잠시 나가기</b><p>연결만 끊고 자리는 남겨 둡니다. 방명록의 ‘다시 들어가기’나 초대 링크로 돌아올 수 있습니다. 비운 동안 내 차례는 시간이 다 되면 AI가 대신 둡니다.</p>${btn('잠시 나가기', 'netpause', undefined, 'line')}</div><div><b>종료</b><p>이 판에서 아예 나갑니다. 내 자리는 AI가 이어받고 남은 사람끼리 계속합니다. 사람이 1명만 남으면 판이 끝납니다.</p>${btn('종료', 'resign', undefined, 'danger')}</div></div>${btn('계속하기', 'close', undefined, 'ink wide')}`;
        else if (modal === 'leave') body = `<h2 class="serif">자리에서 일어날까요?</h2><div class="leave"><div><b>잠시 나가기</b><p>이 판을 이 기기에 저장해 두고 방명록으로 갑니다. 방명록에서 ‘하던 판 이어 하기’로 돌아올 수 있습니다.</p>${btn('저장하고 잠시 나가기', 'home', undefined, 'line')}</div><div><b>종료</b><p>이 판에서 아예 나갑니다. 지금은 나 혼자 AI와 하는 판이라 남은 사람이 없으니 판이 바로 끝나고, 저장된 판도 지워집니다.</p>${btn('종료', 'resign', undefined, 'danger')}</div></div>${btn('계속하기', 'close', undefined, 'ink wide')}`;
        return `<div class="overlay"><section class="paper dialog${modal === 'guide' ? ' guide' : ''}" role="dialog" aria-modal="true">${body}</section></div>`;
    }
    function render() {
        const y = window.scrollY;
        const ci = document.getElementById('chatin'), cv = ci?.value ?? '', cf = document.activeElement === ci;
        const ji = document.getElementById('joincode'); if (ji) joinCode = ji.value;
        const inTable = scene === 'game' && g && !(g.phase === 'finished' || (mode === 'online' && net?.room?.status === 'ended'));
        root.innerHTML = (scene === 'home' ? home() : scene === 'lobby' || !g ? lobby() : !inTable ? result() : table()) + dialog() + (inTable ? '' : chatPanel());
        const ci2 = document.getElementById('chatin'); if (ci2) { ci2.value = cv; if (cf) ci2.focus(); }
        fitLog();
        if (scene === 'game') {
            updateClock();
            const drop = document.getElementById('drop-city');
            if (td?.on) { root.querySelector(`[data-drag="${td.uid}"]`)?.classList.add('lifting'); tdHover(); }
            drop?.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('drop'); });
            drop?.addEventListener('dragleave', () => drop.classList.remove('drop'));
            drop?.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('drop'); const id = Number(e.dataTransfer?.getData('text/plain')); if (g && g.active === ME && legalNow().some(x => x.type === 'build' && x.value === id)) request({ type: 'build', value: id }); });
        }
        window.scrollTo(0, y);
        schedule();
    }
    root.addEventListener('dragstart', e => { const el = e.target.closest('[data-drag]'); if (td || Date.now() - lastTouch < 900) { e.preventDefault(); return; } if (el && e.dataTransfer) { e.dataTransfer.setData('text/plain', el.dataset.drag); e.dataTransfer.effectAllowed = 'move'; } });
    // ---------- touch drag (휴대폰·태블릿) ----------
    // 브라우저 기본 끌어 놓기는 터치에서 동작하지 않아 따로 만든다. 지을 수 있는 손패 카드를 잠깐(0.18초) 누르고 있으면
    // 카드가 들어 올려지고, 그대로 끌어 내 도시에 놓으면 짓는다. 짧게 톡 누르면 예전처럼 카드 선택,
    // 들어 올리기 전에 손가락이 먼저 움직이면 화면 스크롤로 본다. 화면 위·아래 끝으로 끌면 화면이 따라 움직인다.
    const canBuild = (uid) => !!(g && g.active === ME && !paused && legalNow().some(x => x.type === 'build' && x.value === Number(uid)));
    const dropCity = () => document.getElementById('drop-city');
    function tdOver() { const el = document.elementFromPoint(td.x, td.y); const c = dropCity(); return !!(el && c && c.contains(el)); }
    function tdHover() { if (!td?.on) return; const over = tdOver(); dropCity()?.classList.toggle('drop', over); td.ghost.classList.toggle('over', over); }
    function tdStop() { if (!td) return; clearTimeout(td.timer); cancelAnimationFrame(td.raf); dropCity()?.classList.remove('drop'); const t = td; td = null; return t; }
    function tdLift() {
        if (!td) return;
        const el = root.querySelector(`[data-drag="${td.uid}"]`);
        if (!el || !canBuild(td.uid)) { tdStop(); return; }
        const r = el.getBoundingClientRect(), gh = el.cloneNode(true);
        gh.classList.add('fxg', 'dragghost'); gh.removeAttribute('data-action'); gh.removeAttribute('data-drag'); gh.removeAttribute('draggable');
        Object.assign(gh.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
        fxLayer().appendChild(gh);
        Object.assign(td, { on: true, ghost: gh, r });
        el.classList.add('lifting');
        try { navigator.vibrate?.(12); } catch { }
        snd('card'); tdMove(); tdLoop();
    }
    function tdMove() { if (!td?.on) return; td.ghost.style.transform = `translate3d(${td.x - td.x0}px,${td.y - td.y0}px,0)`; tdHover(); }
    function tdLoop() {
        if (!td?.on) return;
        const edge = 72, H = window.innerHeight;
        const v = td.y < edge ? -Math.ceil((edge - td.y) / 4) : td.y > H - edge ? Math.ceil((td.y - (H - edge)) / 4) : 0;
        if (v) { window.scrollBy(0, v); tdHover(); }
        td.raf = requestAnimationFrame(tdLoop);
    }
    function tdBack(t) {
        const gh = t.ghost, home = root.querySelector(`[data-drag="${t.uid}"]`), cur = home?.getBoundingClientRect();
        gh.style.transition = 'transform .2s ease, opacity .2s ease';
        gh.style.transform = cur ? `translate3d(${cur.left - t.r.left}px,${cur.top - t.r.top}px,0)` : gh.style.transform;
        gh.style.opacity = cur ? '1' : '0'; gh.classList.remove('over');
        setTimeout(() => { gh.remove(); root.querySelector(`[data-drag="${t.uid}"]`)?.classList.remove('lifting'); }, 210);
    }
    root.addEventListener('touchstart', e => {
        lastTouch = Date.now();
        if (td) { const t = tdStop(); if (t?.on) tdBack(t); return; }
        if (e.touches.length !== 1) return;
        const el = e.target.closest('[data-drag]'); if (!el) return;
        const p0 = e.touches[0];
        td = { uid: el.dataset.drag, x0: p0.clientX, y0: p0.clientY, x: p0.clientX, y: p0.clientY, on: false };
        td.timer = setTimeout(tdLift, 180);
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        if (!td) return;
        const p0 = e.touches[0]; if (!p0) return;
        td.x = p0.clientX; td.y = p0.clientY;
        if (!td.on) { if (Math.hypot(td.x - td.x0, td.y - td.y0) > 8) tdStop(); return; }
        if (e.cancelable) e.preventDefault();
        tdMove();
    }, { passive: false });
    document.addEventListener('touchend', e => {
        lastTouch = Date.now();
        if (!td) return;
        if (!td.on) { tdStop(); return; }
        if (e.cancelable) e.preventDefault(); // 끌어 놓은 뒤 카드 선택(클릭)이 따라 일어나지 않게
        const over = tdOver(), t = tdStop();
        if (over && canBuild(t.uid)) { t.ghost.remove(); root.querySelector(`[data-drag="${t.uid}"]`)?.classList.remove('lifting'); request({ type: 'build', value: Number(t.uid) }); }
        else tdBack(t);
    }, { passive: false });
    document.addEventListener('touchcancel', () => { const t = tdStop(); if (t?.on) tdBack(t); });
    root.addEventListener('contextmenu', e => { if (e.target.closest('[data-drag]') && Date.now() - lastTouch < 1500) e.preventDefault(); });
    root.addEventListener('submit', e => {
        e.preventDefault();
        if (e.target.id === 'joinform') { joinCode = document.getElementById('joincode')?.value ?? ''; joinRoom(joinCode); }
        if (e.target.id === 'chatform') { const ci = document.getElementById('chatin'), text = ci?.value.trim(); if (text) { netSend({ t: 'chat', text }); ci.value = ''; } }
    });
    root.addEventListener('change', e => {
        const el = e.target;
        if (el.id === 'nickname') { prefs.name = el.value; save(PREF, prefs); }
        else if (el.dataset.roleRank !== undefined) { const k = Number(el.dataset.roleRank), v = Number(el.value); if (k === 8) { settings.extra = v !== 0; if (v) settings.roleIds[8] = v; } else settings.roleIds[k] = v; prefs.settings = settingsFrom(settings); save(PREF, prefs); }
        else if (el.dataset.district !== undefined) {
            const id = el.dataset.district;
            if (el.checked && settings.districtIds.length >= 14) { el.checked = false; syncChecks(); return; }
            settings.districtIds = el.checked ? [...new Set([...settings.districtIds, id])] : settings.districtIds.filter(x => x !== id);
            prefs.settings = settingsFrom(settings); save(PREF, prefs); snd();
            syncChecks(); // 다시 그리지 않고 제자리에서만 바꾼다 (목록 스크롤이 맨 위로 튀지 않게)
        }
        else if (el.id === 'volume') { prefs.volume = Number(el.value); save(PREF, prefs); snd(); }
    });
    root.addEventListener('click', e => {
        unlockVoice();
        const el = e.target.closest('[data-action]');
        if (!el) return;
        const t = el.dataset.action, v = el.dataset.value !== undefined ? Number(el.dataset.value) : undefined;
        if (t === 'opt') {
            const k = el.dataset.key, raw = el.dataset.v;
            const nick = document.getElementById('nickname'); if (nick) prefs.name = nick.value;
            if (k === 'count') { settings.count = Number(raw); settings.roleIds = settings.roleIds.map((id, i) => roleAllowed(id, settings.count) ? id : C.roleGroups[i].find(x => roleAllowed(x, settings.count))); }
            else if (k === 'goal') { settings.goalMode = raw === 'official' ? 'edition2016' : 'fixed'; if (raw !== 'official') settings.goal = Number(raw); }
            else if (k === 'seconds') settings.seconds = Number(raw);
            else if (k === 'level') settings.level = raw;
            else if (k === 'extra') settings.extra = raw === '1';
            else if (k === 'roleMode' || k === 'districtMode') settings[k] = raw;
            prefs.settings = settingsFrom(settings); save(PREF, prefs);
            snd(); render(); return;
        }
        if (t === 'start') return newGame();
        if (t === 'netcreate') return createRoom();
        if (t === 'netresume') { const c = el.dataset.code, r = savedRooms()[c]; if (r) joinRoom(c); return; }
        if (t === 'netleave') { if (net) keepRoom(net.code, net.room?.status === 'finished' || net.room?.status === 'ended' ? null : net.token); return leaveOnline(net?.room?.status === 'lobby'); }
        if (t === 'netleave-ask') return openModal('leave');
        if (t === 'netpause') { modal = ''; return leaveOnline(false); }
        if (t === 'copylink') { const link = `${location.origin}/#r-${net?.room?.code}`; try { navigator.clipboard.writeText(link).then(() => flash('초대 링크를 복사했습니다'), () => flash('복사가 막혔습니다 · 링크를 길게 눌러 복사하세요')); } catch { flash('복사가 막혔습니다 · 링크를 길게 눌러 복사하세요'); } return; }
        if (t === 'rset') { const k = el.dataset.key, raw = el.dataset.v; netSend({ t: 'settings', settings: { [k]: k === 'level' ? raw : Number(raw) } }); return; }
        if (t === 'rstart') { netSend({ t: 'start' }); return; }
        if (t === 'rmatch') { netSend({ t: 'rematch' }); return; }
        if (t === 'chat') { chatOpen = !chatOpen; unread = 0; if (chatOpen) netSend({ t: 'chatlog' }); renderChat(); if (chatOpen) document.getElementById('chatin')?.focus(); return; }
        if (t === 'resume') {
            const x = read(STORE);
            if (!x?.g) return;
            try {
                C.invariant(x.g);
                g = x.g; settings = settingsFrom(g.settings); scene = 'game'; paused = false; clockKey = ''; reveal = null;
                playAcc = typeof x.play === 'number' ? x.play : 0; playSince = g.phase === 'finished' ? 0 : Date.now();
                clock(true);
                if (g.settings.seconds && x.remaining > 0) deadline = Date.now() + x.remaining;
                held = x.held ?? null;
                render();
            } catch { flash('저장된 판을 되살릴 수 없습니다.'); }
            return;
        }
        if (t === 'voice') { prefs.voice = el.dataset.v === '1'; save(PREF, prefs); if (!prefs.voice) hush(); render(); return; }
        if (t === 'speed') { prefs.speed = Number(el.dataset.v); save(PREF, prefs); render(); return; }
        if (t === 'gtab') { guideTab = el.dataset.tab; render(); document.querySelector('.gbody')?.scrollTo(0, 0); return; }
        if (t === 'guide' || t === 'settings' || t === 'leave') return openModal(t);
        if (t === 'close') return closeModal();
        if (t === 'confirm' && confirmAction) { const a = confirmAction; modal = ''; confirmAction = null; return perform(a); }
        if (t === 'resign' && mode === 'online') { modal = ''; return leaveOnline(true); }
        if (t === 'resign') { try { localStorage.removeItem(STORE); } catch { } g = null; playAcc = 0; playSince = 0; scene = 'home'; modal = ''; paused = false; deadline = 0; clockKey = ''; render(); flash('판을 종료했습니다'); return; }
        if (t === 'home') { remember(); g = null; playAcc = 0; playSince = 0; scene = 'home'; modal = ''; paused = false; deadline = 0; clockKey = ''; render(); return; }
        if (t === 'rematch' && g) { settings = settingsFrom(g.settings); return newGame(); }
        if (t === 'pause' && g) {
            paused = !paused;
            if (paused) { playHold(); said = -1; hush(); } else playRun();
            if (paused) pauseLeft = deadline ? Math.max(0, deadline - Date.now()) : 0;
            else if (deadline) deadline = Date.now() + pauseLeft;
            remember(); render(); return;
        }
        if (t === 'fullscreen') { try { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => { }); } catch { } return; }
        if (t === 'mute') { prefs.volume = prefs.volume ? 0 : 45; save(PREF, prefs); render(); return; }
        if (!g) return;
        if (t === 'draftsel') { if (draftSel === v && g.active === ME) { const ph = g.phase; draftSel = null; return perform({ type: ph, value: v }); } draftSel = v; snd(); render(); return; }
        if (t === 'select') {
            if (replacing) { if (replaceIds.has(v)) replaceIds.delete(v); else replaceIds.add(v); }
            else selected = selected === v ? null : v;
            render(); return;
        }
        if (t === 'toggle-redraw') { replacing = !replacing; replaceIds.clear(); render(); return; }
        if (t === 'cardinalBuild') {
            const [uid] = C.unpair(v), p = g.players[ME], c = p.hand.find(h => h.uid === uid), ids = [...replaceIds];
            if (ids.length !== C.cost(p, c) - p.gold || ids.includes(uid)) { flash('지을 카드는 빼고, 모자란 금화 수만큼 낼 카드를 고르세요.'); return; }
            request({ type: t, value: v, ids }); return;
        }
        if (t === 'denBuild') {
            const [uid, paid] = C.unpair(v), p = g.players[ME], c = p.hand.find(h => h.uid === uid), ids = [...replaceIds];
            if (ids.length !== C.cost(p, c) - paid || ids.includes(uid)) { flash('도둑 소굴 카드는 빼고, 낼 카드 수에 맞춰 고르세요.'); return; }
            request({ type: t, value: v, ids }); return;
        }
        if (t === 'redraw-submit') { if (replaceIds.size) request({ type: 'redraw', ids: [...replaceIds] }); return; }
        request({ type: t, value: v });
    });
    window.addEventListener('keydown', e => {
        if (mode !== 'online' || !net) return;
        const ci = document.getElementById('chatin');
        if (!ci) return;
        if (e.key === 'Enter' && document.activeElement === document.body && !modal) { e.preventDefault(); ci.focus(); }
        else if (e.key === 'Escape' && (document.activeElement === ci || chatOpen)) { ci.blur(); if (chatOpen) { chatOpen = false; renderChat(); } }
    });
    let rz = null;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (scene === 'game' && !modal) render(); }, 150); });
    window.addEventListener('beforeunload', remember);
    window.setInterval(tick, 100);
    if (ONLINE) { const h = location.hash.match(/^#r-([A-Z0-9]{5})$/i); if (h) { joinCode = h[1].toUpperCase(); const r = savedRooms()[joinCode]; if (r) joinRoom(joinCode); } }
    render();
})(CitadelsUI || (CitadelsUI = {}));
