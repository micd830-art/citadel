// 진입점: 정적 파일(게임 화면)은 assets가 바로 내보내고, /api/rooms 요청만 여기서 방(Durable Object)으로 보낸다.
export { Room } from './room.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => { const b = new Uint8Array(5); crypto.getRandomValues(b); return [...b].map(x => CODE_CHARS[x % CODE_CHARS.length]).join(''); };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function body(req) {
  const text = await req.text();
  if (text.length > 4000) throw new Error('too large');
  return text ? JSON.parse(text) : {};
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const sameOrigin = () => { const o = req.headers.get('Origin'); return !o || o === url.origin; };
    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      if (!sameOrigin()) return json({ error: 'origin' }, 403);
      let data; try { data = await body(req); } catch { return json({ error: '잘못된 요청' }, 400); }
      for (let k = 0; k < 6; k++) {
        const code = newCode();
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const res = await stub.fetch('https://room/create', { method: 'POST', body: JSON.stringify({ ...data, code }) });
        if (res.status !== 409) return res;
      }
      return json({ error: '방을 만들지 못했습니다. 다시 시도하세요.' }, 503);
    }
    const m = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]{5})\/(join|ws)$/);
    if (m) {
      if (!sameOrigin()) return json({ error: 'origin' }, 403);
      const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
      if (m[2] === 'join') {
        if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
        let data; try { data = await body(req); } catch { return json({ error: '잘못된 요청' }, 400); }
        return stub.fetch('https://room/join', { method: 'POST', body: JSON.stringify(data) });
      }
      return stub.fetch(new Request(`https://room/ws?token=${encodeURIComponent(url.searchParams.get('token') ?? '')}`, req));
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(req);
  },
};
