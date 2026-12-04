import axios from "axios";

// Every data provider needs the same GET /api/user-data/get-data on load. Share one
// request (and its result for a few seconds) instead of sending one per provider,
// and drop the cache whenever anything is saved so later reads are never stale.
const TTL_MS = 5000;
let cache = null;

axios.interceptors.request.use((config) => {
    if (config.method?.toLowerCase() !== "get" && String(config.url || "").startsWith("/api/user-data/")) cache = null;
    return config;
});

/** The signed-in user's saved data, de-duplicated across callers. */
export function getUserData() {
    const auth = axios.defaults.headers.common.Authorization || "";
    if (cache && cache.auth === auth && Date.now() - cache.at < TTL_MS) return cache.promise;
    const promise = axios.get("/api/user-data/get-data").then((res) => res.data || {});
    const entry = { auth, at: Date.now(), promise };
    cache = entry;
    promise.catch(() => {
        if (cache === entry) cache = null;
    });
    return promise;
}
