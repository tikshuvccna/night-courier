/** How the players of one room hear each other. Firebase for real rooms (the same database the older OSPF city game uses), a broadcast channel for tests on one computer. */
export interface Hello { n: string; [k: string]: unknown }
export interface Handlers { seen(id: string, d: Hello): void; event(d: Record<string, unknown>): void; left(id: string): void }
export interface Link { connect(): Promise<void>; put(d: Hello): void; send(d: Record<string, unknown>): void; now(): number; leave(): void }
export const MAX = 8;
/** The public address of the database. It is not a secret: every web page that uses Firebase shows it. */
const CONFIG = { apiKey: 'AIzaSyAd_JOfuIyAWBixt2mi6ggOt0FGYJqM9MQ', authDomain: 'ospf-gta.firebaseapp.com', databaseURL: 'https://ospf-gta-default-rtdb.firebaseio.com', projectId: 'ospf-gta', appId: '1:509020618130:web:84314e4aab385c3d96154b' };

export function localLink(room: string, id: string, h: Handlers): Link {
  const bc = new BroadcastChannel('night-courier-' + room);
  bc.onmessage = (e) => { const m = e.data; if (m.from === id) return; if (m.t === 'p') h.seen(m.from, m.d); else if (m.t === 'e') h.event(m.d); else h.left(m.from); };
  return { connect: async () => {}, put: (d) => bc.postMessage({ t: 'p', from: id, d }), send: (d) => bc.postMessage({ t: 'e', from: id, d }), now: () => Date.now(), leave: () => { bc.postMessage({ t: 'l', from: id }); bc.close(); } };
}

export async function cloudLink(room: string, id: string, h: Handlers): Promise<Link> {
  const [{ initializeApp, getApps }, db] = await Promise.all([import('firebase/app'), import('firebase/database')]);
  const D = db.getDatabase(getApps()[0] ?? initializeApp(CONFIG)); db.goOnline(D);
  const base = 'rooms/nc-' + room, players = db.ref(D, base + '/players'), events = db.ref(D, base + '/ev'), me = db.ref(D, base + '/players/' + id), off: (() => void)[] = [], mine = new Set<string>(); let skew = 0;
  const now = () => Date.now() + skew, quiet = () => { /* a lost packet is replaced by the next one */ };
  return {
    now,
    async connect() {
      off.push(db.onValue(db.ref(D, '.info/serverTimeOffset'), (s) => { skew = Number(s.val()) || 0; }));
      await new Promise<void>((ok, no) => { const t = setTimeout(() => no(new Error('אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.')), 10000); off.push(db.onValue(db.ref(D, '.info/connected'), (s) => { if (s.val() !== true) return; clearTimeout(t); void db.onDisconnect(me).remove().catch(quiet); ok(); })); });
      const old = (await db.get(players)).val() as Record<string, { ts?: number }> | null; let n = 0;
      // whoever has been silent for a minute has left without saying so
      for (const k in old ?? {}) if (now() - (old![k].ts ?? 0) > 60000) void db.remove(db.child(players, k)).catch(quiet); else n++;
      if (n >= MAX) throw new Error('החדר מלא (8 שחקנים). נסו קוד אחר.');
      const hear = (s: { key: string | null; val(): unknown }) => { const d = s.val() as Hello | null; if (s.key && s.key !== id && d) h.seen(s.key, d); };
      off.push(db.onChildAdded(players, hear), db.onChildChanged(players, hear), db.onChildRemoved(players, (s) => { if (s.key) h.left(s.key); }), db.onChildAdded(db.query(events, db.limitToLast(40)), (s) => { const d = s.val(); if (d) h.event(d); }));
    },
    put: (d) => void db.set(me, d).catch(quiet),
    send(d) { const r = db.push(events), gone = db.onDisconnect(r); mine.add(r.key!); void gone.remove().catch(quiet); void db.set(r, d).catch(quiet); setTimeout(() => { if (!mine.delete(r.key!)) return; void db.remove(r).catch(quiet); void gone.cancel().catch(quiet); }, 12000); },
    leave() { off.forEach((f) => f()); const last: Record<string, null> = { ['players/' + id]: null }; mine.forEach((k) => (last['ev/' + k] = null)); mine.clear(); void db.update(db.ref(D, base), last).catch(quiet).finally(() => db.goOffline(D)); },
  };
}
