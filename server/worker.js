// 남은 손은 서버에만 둔다. Durable Object 하나가 모든 도전을 순서대로 처리한다.
import { DurableObject } from 'cloudflare:workers';
import game from '../game.js';

const LOCK_MS = 60 * 60 * 1000; // 한 번 겨룬 사람은 남은 손을 아니까, 손이 바뀌기 전 1시간은 다시 못 낸다
const ORIGINS = /^(https:\/\/oddz\.click|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const view = (s, who) => ({ streak: s.streak, best: s.best, log: s.log, locked: Date.now() - (s.seen[who] ?? 0) < LOCK_MS });

export class Chain extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.s = await ctx.storage.get('s');
      if (this.s) return;
      this.s = { champ: 'rsp'[crypto.getRandomValues(new Uint8Array(1))[0] % 3], streak: 0, best: 0, turn: 0, log: [], seen: {}, salt: crypto.randomUUID() };
      await ctx.storage.put('s', this.s);
    });
  }
  async who(ip) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.s.salt + ip));
    return btoa(String.fromCharCode(...new Uint8Array(hash)));
  }
  async state(ip) {
    return view(this.s, await this.who(ip));
  }
  async challenge(ip, hand) {
    const who = await this.who(ip);
    // 여기부터 상태를 다 바꿀 때까지 await를 넣지 않는다. 넣으면 동시에 온 도전이 섞인다.
    const s = this.s;
    if (view(s, who).locked) return view(s, who);
    const old = s.champ, next = game.play(s, hand);
    s.turn += 1;
    // ponytail: seen은 손이 바뀔 때만 비운다. 한 손이 수만 명을 이기면 값 크기 한도에 닿으니 그때 SQL 테이블로 옮긴다
    if (next.result === 'new') s.seen = {};
    s.seen[who] = Date.now();
    s.champ = next.champ;
    s.streak = next.streak;
    s.best = Math.max(s.best, next.streak);
    s.log = [game.line(s.turn, next), ...s.log].slice(0, 4);
    const out = { ...view(s, who), old, result: next.result };
    await this.ctx.storage.put('s', s);
    return out;
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    const headers = ORIGINS.test(origin)
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' } : {};
    const reply = (body, status = 200) => Response.json(body, { status, headers });
    if (request.method === 'OPTIONS') return new Response(null, { headers });
    const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
    const chain = env.CHAIN.getByName('main');
    const path = new URL(request.url).pathname;
    if (request.method === 'GET' && path === '/state') return reply(await chain.state(ip));
    if (request.method === 'POST' && path === '/play') {
      if (!ORIGINS.test(origin)) return reply({ error: 'origin' }, 403);
      const hand = (await request.json().catch(() => null))?.hand;
      if (!['r', 's', 'p'].includes(hand)) return reply({ error: 'hand' }, 400);
      return reply(await chain.challenge(ip, hand));
    }
    return reply({ error: 'not found' }, 404);
  },
};
