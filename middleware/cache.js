// ============================================================
//  middleware/cache.js
//  Task 8: Server-side in-memory caching for fast GET responses
// ============================================================

const cache = new Map();

// cache(seconds) — returns middleware that caches GET response
module.exports = function cacheMiddleware(seconds = 30) {
  return (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') return next();

    const key = `${req.originalUrl}|${req.user?.id || 'anon'}`;
    const hit  = cache.get(key);

    if (hit && Date.now() - hit.timestamp < seconds * 1000) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(hit.data);
    }

    // Override res.json to capture and cache the response
    const originalJson = res.json.bind(res);
    res.json = (data) => {
      if (res.statusCode === 200 && data.success) {
        cache.set(key, { data, timestamp: Date.now() });
        // Auto-evict after 2× the TTL to prevent stale memory
        setTimeout(() => cache.delete(key), seconds * 2 * 1000);
      }
      res.setHeader('X-Cache', 'MISS');
      return originalJson(data);
    };

    next();
  };
};

// Expose cache stats for /api/status
module.exports.stats  = () => ({ size: cache.size, keys: [...cache.keys()] });
module.exports.flush  = () => cache.clear();
