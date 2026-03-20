const EventEmitter = require('events');
const os = require('os');
const { v4: uuidv4 } = require('uuid');

class StreamManager extends EventEmitter {
    constructor() {
        super();
        this.streams = new Map();
        this.activeStreams = new Map();
        this.streamQueue = [];
        this.resourcePool = {
            cpu: os.cpus().length,
            memory: os.totalmem(),
            bandwidth: 1000 // Mbps
        };
        this.loadThresholds = {
            cpu: 80,
            memory: 75,
            bandwidth: 90
        };
        this.healthCheckInterval = null;
        this.loadCheckInterval = null;
        
        this.initialize();
    }

    initialize() {
        this.startHealthMonitoring();
        this.startLoadMonitoring();
        this.emit('initialized', { message: 'Stream Manager initialized' });
    }

    startHealthMonitoring() {
        this.healthCheckInterval = setInterval(() => {
            this.checkStreamHealth();
        }, 30000);
    }

    startLoadMonitoring() {
        this.loadCheckInterval = setInterval(() => {
            this.checkSystemLoad();
        }, 10000);
    }

    createStream(streamConfig) {
        const streamId = uuidv4();
        const stream = {
            id: streamId,
            config: streamConfig,
            status: 'created',
            priority: streamConfig.priority || 1,
            resourceUsage: {
                cpu: 0,
                memory: 0,
                bandwidth: 0
            },
            createdAt: new Date(),
            lastActive: new Date()
        };

        this.streams.set(streamId, stream);
        this.emit('streamCreated', { streamId, stream });
        
        return streamId;
    }

    startStream(streamId) {
        const stream = this.streams.get(streamId);
        if (!stream) {
            throw new Error(`Stream ${streamId} not found`);
        }

        if (this.activeStreams.size >= this.getMaxConcurrentStreams()) {
            this.addToQueue(streamId);
            return { status: 'queued', position: this.streamQueue.length };
        }

        if (this.canAllocateResources(stream)) {
            this.allocateResources(stream);
            stream.status = 'active';
            this.activeStreams.set(streamId, stream);
            this.emit('streamStarted', { streamId, stream });
            return { status: 'started', streamId };
        } else {
            this.addToQueue(streamId);
            return { status: 'queued', position: this.streamQueue.length };
        }
    }

    stopStream(streamId) {
        const stream = this.activeStreams.get(streamId);
        if (!stream) {
            throw new Error(`Stream ${streamId} not active`);
        }

        this.releaseResources(stream);
        stream.status = 'stopped';
        this.activeStreams.delete(streamId);
        
        this.emit('streamStopped', { streamId, stream });
        
        this.processQueue();
        return { status: 'stopped', streamId };
    }

    addToQueue(streamId) {
        if (!this.streamQueue.includes(streamId)) {
            this.streamQueue.push(streamId);
            this.emit('streamQueued', { streamId, position: this.streamQueue.length });
        }
    }

    processQueue() {
        if (this.streamQueue.length === 0) return;

        const sortedQueue = [...this.streamQueue].sort((a, b) => {
            const streamA = this.streams.get(a);
            const streamB = this.streams.get(b);
            return streamB.priority - streamA.priority;
        });

        for (const streamId of sortedQueue) {
            const stream = this.streams.get(streamId);
            if (this.canAllocateResources(stream)) {
                this.startStream(streamId);
                this.streamQueue = this.streamQueue.filter(id => id !== streamId);
            }
        }
    }

    canAllocateResources(stream) {
        const requiredResources = this.calculateResourceRequirements(stream);
        const availableResources = this.getAvailableResources();

        return (
            availableResources.cpu >= requiredResources.cpu &&
            availableResources.memory >= requiredResources.memory &&
            availableResources.bandwidth >= requiredResources.bandwidth
        );
    }

    allocateResources(stream) {
        const requiredResources = this.calculateResourceRequirements(stream);
        
        stream.resourceUsage = requiredResources;
        
        this.emit('resourcesAllocated', {
            streamId: stream.id,
            resources: requiredResources
        });
    }

    releaseResources(stream) {
        stream.resourceUsage = {
            cpu: 0,
            memory: 0,
            bandwidth: 0
        };
        
        this.emit('resourcesReleased', { streamId: stream.id });
    }

    calculateResourceRequirements(stream) {
        const baseRequirements = {
            cpu: 10, // %
            memory: 100 * 1024 * 1024, // 100MB
            bandwidth: 10 // Mbps
        };

        const multiplier = stream.config.quality || 1;
        
        return {
            cpu: baseRequirements.cpu * multiplier,
            memory: baseRequirements.memory * multiplier,
            bandwidth: baseRequirements.bandwidth * multiplier
        };
    }

    checkStreamHealth() {
        const unhealthyStreams = [];
        
        for (const [streamId, stream] of this.activeStreams) {
            const health = this.checkStreamHealthStatus(stream);
            if (!health.healthy) {
                unhealthyStreams.push({ streamId, health });
            }
        }

        if (unhealthyStreams.length > 0) {
            this.handleUnhealthyStreams(unhealthyStreams);
        }
    }

    checkStreamHealthStatus(stream) {
        const health = {
            healthy: true,
            timestamp: new Date(),
            metrics: {
                latency: Math.random() * 100,
                packetLoss: Math.random() * 5,
                bitrate: Math.random() * 1000
            },
            issues: []
        };

        if (health.metrics.latency > 50) {
            health.healthy = false;
            health.issues.push('High latency');
        }

        if (health.metrics.packetLoss > 2) {
            health.healthy = false;
            health.issues.push('High packet loss');
        }

        return health;
    }

    handleUnhealthyStreams(unhealthyStreams) {
        for (const { streamId, health } of unhealthyStreams) {
            this.emit('streamUnhealthy', { streamId, health });
            
            if (health.issues.includes('High packet loss')) {
                this.restartStream(streamId);
            }
        }
    }

    restartStream(streamId) {
        this.stopStream(streamId);
        setTimeout(() => {
            this.startStream(streamId);
        }, 5000);
    }

    checkSystemLoad() {
        const load = this.getSystemLoad();
        
        this.emit('systemLoadChecked', { load });
        
        if (this.shouldScaleUp(load)) {
            this.scaleUp();
        } else if (this.shouldScaleDown(load)) {
            this.scaleDown();
        }
    }

    getSystemLoad() {
        const load = {
            cpu: os.loadavg()[0] * 100,
            memory: (1 - os.freemem() / os.totalmem()) * 100,
            bandwidth: this.calculateBandwidthUsage()
        };

        return load;
    }

    calculateBandwidthUsage() {
        let totalBandwidth = 0;
        for (const stream of this.activeStreams.values()) {
            totalBandwidth += stream.resourceUsage.bandwidth;
        }
        return totalBandwidth;
    }

    shouldScaleUp(load) {
        return (
            load.cpu > this.loadThresholds.cpu ||
            load.memory > this.loadThresholds.memory ||
            load.bandwidth > this.loadThresholds.bandwidth
        );
    }

    shouldScaleDown(load) {
        return (
            load.cpu < this.loadThresholds.cpu * 0.7 &&
            load.memory < this.loadThresholds.memory * 0.7 &&
            load.bandwidth < this.loadThresholds.bandwidth * 0.7
        );
    }

    scaleUp() {
        this.emit('scalingUp', { message: 'System load high, scaling up' });
        
        const streamsToPrioritize = this.getPriorityStreams();
        for (const streamId of streamsToPrioritize) {
            const stream = this.streams.get(streamId);
            if (stream && stream.status === 'queued') {
                this.startStream(streamId);
            }
        }
    }

    scaleDown() {
        this.emit('scalingDown', { message: 'System load low, scaling down' });
        
        const streamsToStop = this.getLowestPriorityStreams();
        for (const streamId of streamsToStop) {
            if (this.activeStreams.has(streamId)) {
                this.stopStream(streamId);
            }
        }
    }

    getPriorityStreams() {
        const activeStreamIds = Array.from(this.activeStreams.keys());
        const queuedStreamIds = this.streamQueue;
        
        const allStreams = [...activeStreamIds, ...queuedStreamIds]
            .map(id => this.streams.get(id))
            .filter(stream => stream)
            .sort((a, b) => b.priority - a.priority);

        return allStreams.map(stream => stream.id);
    }

    getLowestPriorityStreams() {
        const activeStreamIds = Array.from(this.activeStreams.keys());
        const activeStreams = activeStreamIds
            .map(id => this.streams.get(id))
            .filter(stream => stream)
            .sort((a, b) => a.priority - b.priority);

        return activeStreams.slice(0, Math.floor(activeStreams.length / 2)).map(stream => stream.id);
    }

    getAvailableResources() {
        let totalCpu = this.resourcePool.cpu;
        let totalMemory = this.resourcePool.memory;
        let totalBandwidth = this.resourcePool.bandwidth;

        for (const stream of this.activeStreams.values()) {
            totalCpu -= stream.resourceUsage.cpu;
            totalMemory -= stream.resourceUsage.memory;
            totalBandwidth -= stream.resourceUsage.bandwidth;
        }

        return {
            cpu: totalCpu,
            memory: totalMemory,
            bandwidth: totalBandwidth
        };
    }

    getMaxConcurrentStreams() {
        const availableResources = this.getAvailableResources();
        const streamRequirements = this.calculateResourceRequirements({ config: { quality: 1 } });
        
        const maxByCpu = Math.floor(availableResources.cpu / streamRequirements.cpu);
        const maxByMemory = Math.floor(availableResources.memory / streamRequirements.memory);
        const maxByBandwidth = Math.floor(availableResources.bandwidth / streamRequirements.bandwidth);
        
        return Math.min(maxByCpu, maxByMemory, maxByBandwidth, 10);
    }

    getStreamStatus(streamId) {
        const stream = this.streams.get(streamId);
        if (!stream) {
            throw new Error(`Stream ${streamId} not found`);
        }

        return {
            ...stream,
            isActive: this.activeStreams.has(streamId),
            queuePosition: this.streamQueue.indexOf(streamId) + 1,
            availableResources: this.getAvailableResources()
        };
    }

    getAllStreams() {
        return Array.from(this.streams.values());
    }

    getActiveStreams() {
        return Array.from(this.activeStreams.values());
    }

    shutdown() {
        clearInterval(this.healthCheckInterval);
        clearInterval(this.loadCheckInterval);
        
        for (const streamId of this.activeStreams.keys()) {
            this.stopStream(streamId);
        }
        
        this.emit('shutdown', { message: 'Stream Manager shutdown complete' });
    }
}

module.exports = StreamManager;