const cache = require("../config/cache");

/**
 * Performance Monitoring Middleware
 * Logs request details and tracks cache hits/misses.
 */
const monitoringMiddleware = (req, res, next) => {
    const start = Date.now();
    
    // Capture the original send to log the response
    const oldSend = res.send;
    res.send = function(data) {
        const duration = Date.now() - start;
        const url = req.originalUrl;
        const method = req.method;
        const status = res.statusCode;
        
        // Parse data to check for source (cache vs database)
        let source = "database";
        try {
            const parsed = JSON.parse(data);
            if (parsed.source === "cache") source = "cache";
        } catch (e) {}

        console.log(`[PERF] ${method} ${url} ${status} - ${duration}ms - Source: ${source.toUpperCase()}`);
        
        res.send = oldSend;
        return res.send.apply(res, arguments);
    };

    next();
};

module.exports = monitoringMiddleware;
