const NodeCache = require("node-cache");

/**
 * Global Caching Utility
 * stdTTL: Standard Time To Live (60 seconds)
 * checkperiod: Period in seconds to check and delete expired keys (120 seconds)
 */
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

console.log("🚀 Server-side Cache Initialized (node-cache)");

module.exports = cache;
