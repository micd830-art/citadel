// node test/view.test.mjs — 숨김 정보 누출 검사
import C from '../src/engine.js';
import { viewFor } from '../src/view.js';
let checked = 0, fails = 0;
const fail = (m) => { if (fails++ < 10) console.log('FAIL', m); };
for (let k = 0; k < 300; k++) {
  const count = 2 + k % 7;
  const roleIds = C.roleGroups.map(ids => { const ok = ids.filter(id => (id !== 15 || count >= 5) && (id !== 27 || count >= 3)); return ok[k % ok.length]; });
  let g = C.create({ count, goal: 8, goalMode: 'edition2016', seconds: 0, level: 'normal', extra: false, roleMode: k % 2 ? 'custom' : 'classic', roleIds, districtMode: k % 3 ? 'random' : 'classic', districtIds: [...C.classicUniqueIds], name: 'P', seed: k + 1 });
  for (let n = 0; n < 4000 && g.phase !== 'finished'; n++) {
    for (let seat = 0; seat < count; seat++) {
      const v = viewFor(g, seat), json = JSON.stringify(v);
      checked++;
      // 1) 덱 카드와 남의 손패 카드 uid가 보이면 안 된다 (공개된 곳: 도시, 반응 중 카드, 내 검사 카드, 내가 뽑은 카드)
      const visible = new Set([...g.players.flatMap(p => p.city.map(c => c.uid)), ...g.players[seat].hand.map(c => c.uid), ...(g.reaction?.card ? [g.reaction.card.uid] : []), ...(g.inspection?.viewer === seat ? g.inspection.cards.map(c => c.uid) : []), ...(g.active === seat ? (g.draw ?? []).map(c => c.uid) : [])]);
      const secret = [...g.deck, ...g.players.flatMap((p, i) => i === seat ? [] : p.hand), ...(g.active === seat ? [] : g.draw ?? [])].map(c => c.uid).filter(u => !visible.has(u));
      for (const u of secret) if (json.includes(`"uid":${u},`) || json.includes(`"uid":${u}}`)) { fail(`uid ${u} leaked to seat ${seat} phase ${g.phase}`); break; }
      // 2) 남의 공개 안 된 직업
      g.players.forEach((p, i) => { if (i === seat) return; v.players[i].roles.forEach(r => { if (r && !p.revealed.includes(r)) fail(`role ${r} of ${i} leaked to ${seat}`); }); });
      // 3) 드래프트 더미와 비공개 제외 카드
      if (v.pool.length && !(g.active === seat)) fail('pool leaked');
      if ('hidden' in v || 'rng' in v || 'random' in v || 'aiRandom' in v || 'warrants' in v || 'threats' in v) fail('secret field present');
      // 4) 영장·협박: 진짜 표식은 주인만
      for (const m of ['warrants', 'threats']) { const mv = v.markers[m]; if (mv && 'signed' in mv && g[m].owner !== seat) fail(`${m} signed leaked`); }
      if (v.legal.length && g.active !== seat) fail('legal leaked');
    }
    g = C.step(g, C.ai(g));
  }
}
console.log(`views checked: ${checked}, fails: ${fails}`);
process.exit(fails ? 1 : 0);
