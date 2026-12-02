// 플레이어별로 보여도 되는 정보만 담은 화면 상태를 만든다.
// 원칙: 남의 손패·덱 순서·비공개 직업·드래프트 카드·난수 상태는 절대 보내지 않는다.
import C from './engine.js';

const PUBLIC_TOP = ['round', 'crown', 'phase', 'active', 'role', 'roles', 'faceup', 'draftOrder', 'draftIndex', 'killed', 'robbed', 'thief', 'bishop', 'used', 'built', 'decorated', 'first', 'message', 'version', 'turns', 'tax', 'advisorDone', 'pickMode', 'paidBuild'];

export function viewFor(g, seat) {
  const v = {};
  for (const k of PUBLIC_TOP) if (k in g) v[k] = structuredClone(g[k]);
  const s = g.settings;
  v.settings = { count: s.count, goal: s.goal, goalMode: s.goalMode, seconds: s.seconds, level: s.level, extra: s.extra, roleMode: s.roleMode, roleIds: s.roleIds, districtMode: s.districtMode, districtIds: s.districtIds };
  const drafting = g.phase === 'draft' || g.phase === 'discard';
  v.players = g.players.map((p, i) => ({
    name: p.name, ai: p.ai, level: p.level, gold: p.gold,
    city: structuredClone(p.city), revealed: [...p.revealed],
    roles: i === seat ? [...p.roles] : p.roles.map(r => (!drafting && p.revealed.includes(r)) ? r : 0),
    hand: i === seat ? structuredClone(p.hand) : [], handCount: p.hand.length,
  }));
  v.deck = []; v.deckCount = g.deck.length;
  v.pool = drafting && g.active === seat ? [...g.pool] : []; v.poolCount = g.pool.length;
  v.draw = g.active === seat ? structuredClone(g.draw ?? []) : []; v.drawCount = (g.draw ?? []).length;
  if (g.witch) v.witch = { owner: g.witch.owner, target: g.witch.target, resumed: g.witch.resumed };
  if (g.inspection && g.inspection.viewer === seat) v.inspection = structuredClone(g.inspection);
  if (g.pending) v.pending = { kind: g.pending.kind, targets: [...(g.pending.targets ?? [])] };
  if (g.reaction) v.reaction = { kind: g.reaction.kind, actor: g.reaction.actor, ...(g.reaction.card ? { card: { ...g.reaction.card } } : {}) };
  if (g.museum) v.museum = Object.fromEntries(Object.entries(g.museum).map(([k, xs]) => [k, xs.length]));
  v.markers = C.markerView(g, seat);
  v.legal = g.active === seat && g.phase !== 'finished' ? C.legal(g) : [];
  if (g.phase === 'finished') v.scores = C.scores(g);
  return v;
}

// 다른 사람에게 알려도 되는 행동 값만 남긴다 (드래프트 선택, 영장·협박 대상, 고른 카드 등은 숨김).
const PUBLIC_VALUE = new Set(['build', 'destroy', 'seize', 'assassinate', 'steal', 'bewitch', 'swap', 'crownGold', 'crownCard', 'crownNone', 'decorate', 'exchange', 'spy', 'wizardLook', 'abbotGift', 'armory', 'sacrificeBuild', 'abbotIncome', 'wizardBuild']);
export function publicAction(a, actorSeat, viewerSeat) {
  if (!a) return null;
  if (actorSeat === viewerSeat) return { type: a.type, value: a.value, ...(a.ids ? { ids: [...a.ids] } : {}) };
  return { type: a.type, ...(PUBLIC_VALUE.has(a.type) ? { value: a.value } : {}), ...(a.ids ? { ids: a.ids.map(() => 0) } : {}) };
}
