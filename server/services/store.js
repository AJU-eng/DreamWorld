import {createClient} from "redis";

function memoryStore() {
  const values = new Map(), hashes = new Map(), lists = new Map();
  const hash = key => {
    if (!hashes.has(key)) hashes.set(key, new Map());
    return hashes.get(key);
  };
  return {
    async get(k) { return values.get(k) ?? null; },
    async set(k, v, options = {}) {
      if (options.NX && values.has(k)) return null;
      values.set(k, v); return "OK";
    },
    async hSet(k, field, value) { hash(k).set(field, value); },
    async hGet(k, field) { return hash(k).get(field) ?? null; },
    async hGetAll(k) { return Object.fromEntries(hash(k)); },
    async hDel(k, field) { hash(k).delete(field); },
    async rPush(k, value) {
      if (!lists.has(k)) lists.set(k, []);
      lists.get(k).push(value);
    },
    async lRange(k) { return lists.get(k) ?? []; },
    async lTrim(k, start) { if (lists.has(k)) lists.set(k, lists.get(k).slice(start)); },
    async expire() {},
  };
}

let storePromise;
export function getStore() {
  if (!storePromise) storePromise = (async () => {
    if (!process.env.REDIS_URL) {
      if (process.env.VERCEL) throw new Error("REDIS_URL is required for Vercel meetings.");
      return memoryStore();
    }
    const client = createClient({url: process.env.REDIS_URL});
    client.on("error", error => console.error("Meeting storage:", error.message));
    await client.connect();
    return client;
  })().catch(error => { storePromise = null; throw error; });
  return storePromise;
}
