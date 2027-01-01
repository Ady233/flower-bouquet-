// What the farm keeps in the save. See FEATURES.md. milk, beans and eggs are the store that the chocolate factory (and later a bakery) uses.
export const STORE_MAX = 50; // of each
const num = x => Number.isFinite(x) ? Math.min(STORE_MAX, Math.max(0, Math.floor(x))) : 0;
export const fresh = () => ({ milk: 0, beans: 0, eggs: 0 });
export const clean = raw => ({ milk: num(raw?.milk), beans: num(raw?.beans), eggs: num(raw?.eggs) });
