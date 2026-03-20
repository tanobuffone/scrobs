const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { RateLimiterMemory } = require('rate-limiter-flexible');
const WebSocket = require('ws');

class SecurityMiddleware {
    constructor(config) {
        this.config = config;
        this.initRateLimiters();
        this.initWebSocketSecurity();
    }

    initRateLimiters() {
        // API rate limiter
        this.apiLimiter = rateLimit({
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 100, // limit each IP to 100 requests per windowMs
            message: 'Too many requests from this IP, please try again later.'
        });

        // Login rate limiter
        this.loginLimiter = rateLimit({
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 5, // limit each IP to 5 login attempts
            message: 'Too many login attempts, please try again later.'
        });

        // Memory-based rate limiter for fine-grained control
        this.memoryLimiter = new RateLimiterMemory({
            points: 10, // 10 requests
            duration: 60, // per 60 seconds
        });
    }

    initWebSocketSecurity() {
        // WebSocket security configuration
        this.wssOptions = {
            port: this.config.WEBSOCKET_PORT || 8080,
            perMessageDeflate: false,
            maxPayload: 1024 * 1024, // 1MB max payload
            verifyClient: (info, callback) => {
                const token = this.extractToken(info.req);
                if (!token) {
                    callback(false, 401, 'Unauthorized');
                    return;
                }
                
                this.verifyToken(token)
                    .then(() => callback(true))
                    .catch(() => callback(false, 401, 'Invalid token'));
            }
        };
    }

    extractToken(req) {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            return authHeader.substring(7);
        }
        return null;
    }

    verifyToken(token) {
        return new Promise((resolve, reject) => {
            jwt.verify(token, this.config.JWT_SECRET, (err, decoded) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(decoded);
                }
            });
        });
    }

    authenticateToken(req, res, next) {
        const token = this.extractToken(req);
        
        if (!token) {
            return res.status(401).json({ error: 'Access token required' });
        }

        this.verifyToken(token)
            .then(decoded => {
                req.user = decoded;
                next();
            })
            .catch(err => {
                res.status(401).json({ error: 'Invalid or expired token' });
            });
    }

    requireRole(role) {
        return (req, res, next) => {
            if (!req.user || !req.user.roles.includes(role)) {
                return res.status(403).json({ error: 'Insufficient permissions' });
            }
            next();
        };
    }

    checkRateLimit(req, res, next) {
        this.memoryLimiter.consume(req.ip)
            .then(() => next())
            .catch(() => {
                res.status(429).json({ error: 'Rate limit exceeded' });
            });
    }

    createWebSocketServer() {
        const wss = new WebSocket.Server(this.wssOptions);
        
        wss.on('connection', (ws, req) => {
            console.log(`WebSocket connection established from ${req.connection.remoteAddress}`);
            
            ws.on('message', (message) => {
                console.log(`Received message => ${message}`);
                // Handle secure WebSocket messages
                ws.send('Message received securely');
            });
            
            ws.on('close', () => {
                console.log('WebSocket connection closed');
            });
            
            ws.on('error', (error) => {
                console.error('WebSocket error:', error);
            });
        });
        
        return wss;
    }

    generateToken(payload, expiresIn = '24h') {
        return jwt.sign(payload, this.config.JWT_SECRET, { expiresIn });
    }

    validateToken(token) {
        try {
            return jwt.verify(token, this.config.JWT_SECRET);
        } catch (error) {
            return null;
        }
    }

    getRateLimiters() {
        return {
            apiLimiter: this.apiLimiter,
            loginLimiter: this.loginLimiter,
            memoryLimiter: this.memoryLimiter
        };
    }
}

module.exports = SecurityMiddleware;