// 방 하나 = Durable Object 하나. 게임 상태의 유일한 원본이며, 행동 검증·AI·시간 제한을 모두 여기서 처리한다.
import { DurableObject } from 'cloudflare:workers';
import C from './engine.js';
import { viewFor, publicAction } from './view.js';

const AI_NAMES = ['로빈', '엘리너', '오스카', '미라', '테오', '루나', '레오', '하나', '도윤', '세아'];
const SECONDS = [0, 60, 90, 120, 180];
const INTRO = 4600; // 판 시작 왕관 추첨 연출 시간(ms)
const OFFLINE_GRACE = 45000;
const SLICE_STEPS = 25;   // 어려움 AI 검색 한 조각의 모의 step 수 (무료 플랜 CPU 10ms 안쪽)
const SLICE_GAP = 8;      // 조각 사이 간격(ms)
const SEARCH_CAP = 3000;  // 이 시간이 지나면 지금까지 가장 좋은 수를 둔다 // 시간 제한이 없을 때, 접속이 끊긴 사람 차례를 AI가 대신하기까지 기다리는 시간
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const token = () => { const b = new Uint8Array(18); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 18);

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.room = null;
    ctx.blockConcurrencyWhile(async () => {
      this.room = (await ctx.storage.get('room')) ?? null;
      // 채팅은 방 상태와 따로 SQLite 표에 쌓는다. 판(epoch)마다 전부 보관하고, 판당 1000개를 넘으면 오래된 것부터 지운다.
      ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS chat (id INTEGER PRIMARY KEY AUTOINCREMENT, epoch INTEGER NOT NULL, seat INTEGER NOT NULL, name TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)');
    });
  }

  async save() { await this.ctx.storage.put('room', this.room); }

  levels() { return ['easy', 'normal', 'hard']; }

  cleanSettings(s = {}, old = {}) {
    const pick = (v, list, d) => list.includes(v) ? v : d;
    const count = Math.max(2, Math.min(8, Number(s.count ?? old.count ?? 4) | 0));
    const roleIds = Array.isArray(s.roleIds) && s.roleIds.length === 9 ? s.roleIds.map(Number) : (old.roleIds ?? [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const districtIds = Array.isArray(s.districtIds) ? s.districtIds.filter(id => C.uniqueIds.includes(id)).slice(0, 30) : (old.districtIds ?? [...C.classicUniqueIds]);
    const goalMode = pick(s.goalMode ?? old.goalMode, ['edition2016', 'fixed'], 'edition2016');
    return {
      count, goalMode, goal: [7, 8].includes(Number(s.goal)) ? Number(s.goal) : (old.goal ?? 8),
      seconds: SECONDS.includes(Number(s.seconds)) ? Number(s.seconds) : (old.seconds ?? 90),
      level: pick(s.level ?? old.level, this.levels(), 'normal'),
      roleMode: pick(s.roleMode ?? old.roleMode, ['classic', 'random', 'custom'], 'classic'), roleIds,
      districtMode: pick(s.districtMode ?? old.districtMode, ['classic', 'random', 'custom'], 'classic'), districtIds,
      extra: !!(s.extra ?? old.extra) && (s.roleMode ?? old.roleMode) === 'custom' && count >= 4 && count <= 7,
    };
  }

  async fetch(req) {
    const url = new URL(req.url), op = url.pathname.split('/').pop();
    if (op === 'create' && req.method === 'POST') {
      if (this.room) return json({ error: 'exists' }, 409);
      const body = await req.json().catch(() => ({}));
      const name = cleanName(body.name) || '여행자';
      const seat = { name, token: token(), ai: false, left: false };
      this.room = { code: body.code, created: Date.now(), host: 0, status: 'lobby', settings: this.cleanSettings(body.settings), seats: [seat], g: null, deadline: 0, turnKey: '', last: null, ended: '', chatEpoch: 0 };
      await this.save();
      return json({ code: this.room.code, seat: 0, token: seat.token });
    }
    if (!this.room || this.room.status === 'closed') return json({ error: '없는 방입니다. 코드를 확인하세요.' }, 404);
    if (op === 'join' && req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const mine = this.room.seats.findIndex(s => s.token && s.token === body.token);
      if (mine >= 0 && !this.room.seats[mine].left) return json({ code: this.room.code, seat: mine, token: this.room.seats[mine].token });
      if (this.room.status !== 'lobby') return json({ error: '이미 시작한 방입니다.' }, 409);
      if (this.room.seats.length >= this.room.settings.count) return json({ error: '자리가 다 찼습니다.' }, 409);
      let name = cleanName(body.name) || '여행자';
      const taken = new Set(this.room.seats.map(s => s.name));
      for (let k = 2; taken.has(name); k++) name = `${cleanName(body.name) || '여행자'} ${k}`;
      const seat = { name, token: token(), ai: false, left: false };
      this.room.seats.push(seat);
      await this.save();
      this.broadcast();
      return json({ code: this.room.code, seat: this.room.seats.length - 1, token: seat.token });
    }
    if (op === 'ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'websocket only' }, 426);
      const seatIndex = this.room.seats.findIndex(s => s.token && s.token === url.searchParams.get('token'));
      if (seatIndex < 0 || this.room.seats[seatIndex].left) return json({ error: '이 방의 자리가 아닙니다.' }, 403);
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1], [String(seatIndex)]);
      this.room.seats[seatIndex].offAt = 0;
      await this.save();
      this.sendTo(pair[1], seatIndex);
      this.sendChatLog(pair[1]);
      this.broadcast(pair[1]);
      await this.schedule();
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    return json({ error: 'not found' }, 404);
  }

  seatOf(ws) { return Number(this.ctx.getTags(ws)[0]); }
  online(seat) { return this.ctx.getWebSockets(String(seat)).length > 0; }
  humans() { return this.room.seats.filter(s => !s.ai && !s.left); }

  snapshot(seat) {
    const r = this.room;
    const room = {
      code: r.code, status: r.status, host: r.host, you: seat, ended: r.ended, levels: this.levels(), chatEpoch: r.chatEpoch ?? 0,
      settings: r.settings,
      seats: r.seats.map((s, i) => ({ name: s.name, ai: s.ai, left: s.left, online: s.ai || this.online(i) })),
    };
    // 판 전체 경과 시간(초시계). 서버 시각 기준이라 모두 같은 시간을 본다.
    if (r.g && r.startedAt) { room.elapsed = Math.max(0, (r.endedAt || Date.now()) - r.startedAt); room.running = r.status === 'playing'; }
    const msg = { t: 'snap', room };
    if (r.g) {
      msg.view = viewFor(r.g, seat);
      if (r.status === 'ended' && !msg.view.scores) msg.view.scores = C.scores(r.g);
      msg.left = r.deadline ? Math.max(0, r.deadline - Date.now()) : 0;
      if (r.last) msg.last = { seat: r.last.seat, a: publicAction(r.last.a, r.last.seat, seat), v: r.last.v };
    }
    return msg;
  }
  sendTo(ws, seat) { try { ws.send(JSON.stringify(this.snapshot(seat))); } catch { } }
  broadcast(except) { for (const ws of this.ctx.getWebSockets()) if (ws !== except) this.sendTo(ws, this.seatOf(ws)); }
  chatLog() {
    const epoch = this.room.chatEpoch ?? 0;
    return this.ctx.storage.sql.exec('SELECT seat, name, text, at FROM chat WHERE epoch = ? ORDER BY id', epoch).toArray();
  }
  sendChatLog(ws) { try { ws.send(JSON.stringify({ t: 'chatlog', epoch: this.room.chatEpoch ?? 0, list: this.chatLog() })); } catch { } }
  error(ws, text) { try { ws.send(JSON.stringify({ t: 'error', text })); } catch { } }

  // 차례가 바뀌면 시계를 새로 맞추고, AI 차례·시간 초과·접속 끊김을 알람으로 처리한다.
  async schedule() {
    const r = this.room, g = r.g;
    if (r.status !== 'playing' || !g || g.phase === 'finished') { await this.ctx.storage.deleteAlarm(); return; }
    const key = `${g.round}:${g.role}:${g.draftIndex}:${g.active}:${g.phase === 'reaction' ? 'r' : ''}`;
    const from = r.introUntil && Date.now() < r.introUntil ? r.introUntil : Date.now();   // 판 시작 왕관 추첨 연출 동안은 시계와 AI가 기다린다
    if (key !== r.turnKey) { r.turnKey = key; r.deadline = r.settings.seconds ? from + r.settings.seconds * 1000 : 0; }
    const s = r.seats[g.active];
    let at;
    if (s.ai || s.left) { r.turnAt = r.turnAt && r.turnKeyAt === key ? r.turnAt : from; r.turnKeyAt = key; at = g.players[g.active].level === 'hard' && s.ai ? Date.now() + SLICE_GAP : r.turnAt + this.pace(g); }
    else {
      const away = !this.online(g.active);
      if (away && !s.offAt) s.offAt = Date.now();
      const graceAt = away ? s.offAt + OFFLINE_GRACE : Infinity;
      at = Math.min(r.deadline || Infinity, graceAt);
      if (!Number.isFinite(at)) { await this.ctx.storage.deleteAlarm(); await this.save(); return; }
    }
    await this.save();
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 50, at));
  }

  pace(g) { return g.phase === 'draft' || g.phase === 'discard' ? 450 : 750; }

  async alarm() {
    const r = this.room;
    if (!r || r.status !== 'playing' || !r.g || r.g.phase === 'finished') return;
    const g = r.g, s = r.seats[g.active], now = Date.now();
    const due = s.ai || s.left || (r.deadline && now >= r.deadline - 30) || (!this.online(g.active) && s.offAt && now >= s.offAt + OFFLINE_GRACE - 30);
    if (!due) { await this.schedule(); return; }
    let a;
    try {
      if ((s.ai || s.left) && s.ai && g.players[g.active].level === 'hard') {
        // 어려움 AI: 검색을 여러 알람 조각으로 나눠 돌린다 (각 호출 CPU 10ms 이내).
        if (now - (r.turnAt || now) > SEARCH_CAP + 2000) { this.search = null; a = C.baseAI(g); await this.apply(g.active, a); return; } // 검색이 계속 실패하면 보통 수로 대신
        if (!this.search || this.search.version !== g.version) {
          const base = C.baseAI(g), st = C.searchStart(g, base);
          this.search = { version: g.version, st, pick: st ? null : base, at: Date.now() };
        }
        const S = this.search;
        if (!S.pick) {
          const done = C.searchStep(g, S.st, SLICE_STEPS);
          if (done || now - S.at > SEARCH_CAP) S.pick = C.searchPick(S.st);
          else { await this.ctx.storage.setAlarm(Date.now() + SLICE_GAP); return; }
        }
        const ready = (r.turnAt || S.at) + this.pace(g);
        if (Date.now() < ready) { await this.ctx.storage.setAlarm(ready); return; }
        a = S.pick; this.search = null;
      }
      else a = s.ai || s.left ? (g.players[g.active].level === 'hard' ? C.baseAI(g) : C.ai(g)) : C.baseAI(g);
    } catch { this.search = null; return; }
    await this.apply(g.active, a);
  }

  async apply(seat, a) {
    const r = this.room;
    const next = C.step(r.g, a, seat);
    C.invariant(next);
    r.g = next;
    r.last = { seat, a, v: next.version };
    if (next.phase === 'finished') { r.status = 'finished'; r.deadline = 0; r.endedAt = Date.now(); }
    await this.schedule();
    await this.save();
    this.broadcast();
  }

  start() {
    const r = this.room, st = r.settings;
    const n = Math.max(st.count, r.seats.length);
    const used = new Set(r.seats.map(s => s.name));
    const names = AI_NAMES.filter(x => !used.has(x));
    while (r.seats.length < n) r.seats.push({ name: names.shift() ?? `AI ${r.seats.length + 1}`, token: '', ai: true, left: false });
    const entropy = new Uint32Array(8); crypto.getRandomValues(entropy);
    const g = C.create({ ...st, count: n, roleIds: [...st.roleIds], districtIds: [...st.districtIds], name: r.seats[0].name, seed: entropy[0], entropy: Array.from(entropy) });
    g.players.forEach((p, i) => { p.name = r.seats[i].name; p.ai = r.seats[i].ai; p.level = st.level; });
    r.g = g; r.status = 'playing'; r.turnKey = ''; r.last = null; r.ended = ''; r.startedAt = Date.now(); r.endedAt = 0; r.introUntil = Date.now() + INTRO; r.turnAt = 0; r.turnKeyAt = "";
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const r = this.room; if (!r) return;
    const seat = this.seatOf(ws), me = r.seats[seat];
    if (!me || me.left) return;
    me.offAt = 0;
    const host = seat === r.host;
    try {
      switch (m.t) {
        case 'ping': ws.send('{"t":"pong"}'); return;
        case 'chat': {
          const text = String(m.text ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200);
          if (!text) return;
          this.lastChat ??= new Map();
          if (Date.now() - (this.lastChat.get(seat) ?? 0) < 600) return;
          this.lastChat.set(seat, Date.now());
          const epoch = r.chatEpoch ?? 0, line = { seat, name: me.name, text, at: Date.now() };
          this.ctx.storage.sql.exec('INSERT INTO chat (epoch, seat, name, text, at) VALUES (?, ?, ?, ?, ?)', epoch, seat, line.name, text, line.at);
          this.ctx.storage.sql.exec('DELETE FROM chat WHERE epoch = ? AND id NOT IN (SELECT id FROM chat WHERE epoch = ? ORDER BY id DESC LIMIT 1000)', epoch, epoch);
          const out = JSON.stringify({ t: 'chat', epoch, m: line });
          for (const w of this.ctx.getWebSockets()) { try { w.send(out); } catch { } }
          return;
        }
        case 'chatlog': this.sendChatLog(ws); return;
        case 'settings':
          if (!host || r.status !== 'lobby') return;
          r.settings = this.cleanSettings({ ...r.settings, ...m.settings }, r.settings);
          if (r.settings.count < r.seats.length) r.settings.count = r.seats.length;
          await this.save(); this.broadcast(); return;
        case 'start':
          if (!host || r.status !== 'lobby') return;
          try { this.start(); } catch (e) { this.error(ws, '시작할 수 없습니다: ' + e.message); return; }
          await this.schedule(); await this.save(); this.broadcast(); return;
        case 'rematch':
          if (!host || (r.status !== 'finished' && r.status !== 'ended')) return;
          r.seats = r.seats.filter(s => !s.ai && !s.left);
          r.host = 0; r.status = 'lobby'; r.g = null; r.deadline = 0; r.last = null; r.ended = ''; r.startedAt = 0; r.endedAt = 0;
          r.chatEpoch = (r.chatEpoch ?? 0) + 1;
          this.ctx.storage.sql.exec('DELETE FROM chat WHERE epoch < ?', r.chatEpoch);
          if (r.settings.count < r.seats.length) r.settings.count = r.seats.length;
          await this.ctx.storage.deleteAlarm(); await this.save(); this.broadcast();
          for (const w of this.ctx.getWebSockets()) this.sendChatLog(w);
          return;
        case 'act': {
          if (r.status !== 'playing' || !r.g) return;
          if (r.g.active !== seat) { this.error(ws, '지금은 내 차례가 아닙니다.'); this.sendTo(ws, seat); return; }
          if (m.v !== r.g.version) { this.sendTo(ws, seat); return; }
          const a = m.a ?? {};
          const clean = { type: String(a.type ?? '').slice(0, 24) };
          if (a.value !== undefined) clean.value = Number(a.value);
          if (Array.isArray(a.ids)) clean.ids = a.ids.slice(0, 40).map(Number).filter(Number.isInteger);
          try { await this.apply(seat, clean); } catch (e) { this.error(ws, e.message || '허용되지 않은 행동'); this.sendTo(ws, seat); }
          return;
        }
        case 'leave': await this.leave(seat); try { ws.close(1000, 'left'); } catch { } return;
      }
    } catch (e) { this.error(ws, '서버 오류: ' + (e.message || e)); }
  }

  // 종료(아예 나가기): 남은 사람끼리 계속하고, 사람이 1명 이하로 남으면 판을 끝낸다.
  async leave(seat) {
    const r = this.room, s = r.seats[seat];
    if (r.status === 'lobby') {
      r.seats.splice(seat, 1);
      for (const ws of this.ctx.getWebSockets()) { const k = this.seatOf(ws); if (k === seat) continue; if (k > seat) { try { ws.close(4000, 'reseat'); } catch { } } }
      if (!r.seats.length) { r.status = 'closed'; await this.save(); return; }
      if (r.host === seat) r.host = 0; else if (r.host > seat) r.host--;
      await this.save(); this.broadcast(); return;
    }
    s.left = true; s.token = '';
    if (r.g) { r.g.players[seat].ai = true; r.g.players[seat].name = s.name + ' (나감)'; }
    if (r.status === 'playing' && this.humans().length <= 1) { r.status = 'ended'; r.ended = 'left'; r.deadline = 0; r.endedAt = Date.now(); await this.ctx.storage.deleteAlarm(); }
    if (r.host === seat) { const h = r.seats.findIndex(x => !x.ai && !x.left); if (h >= 0) r.host = h; }
    await this.save();
    if (r.status === 'playing') await this.schedule();
    this.broadcast();
  }

  async webSocketClose(ws) {
    const r = this.room; if (!r) return;
    const seat = this.seatOf(ws);
    if (r.seats[seat] && !this.ctx.getWebSockets(String(seat)).some(x => x !== ws)) r.seats[seat].offAt = Date.now();
    await this.save();
    this.broadcast(ws);
    if (r.status === 'playing') await this.schedule();
  }
  async webSocketError(ws) { await this.webSocketClose(ws); }
}
