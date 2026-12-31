// Decorating the shop: what is saved, and the rules. No drawing in here, so it can be tested without a browser.
export const fresh = () => ({});
// raw comes from a save or a backup code, so nothing in it is trusted. Always gives back something valid.
export const clean = raw => fresh();
