const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;

// Simulation State
let config = {
    mode: 'single', // 'single' or 'sharded'
    totalUsers: 50000,
    activeUsers: 0,
    trafficRate: 0,
    shardCount: 4,
    memoryLimit: 1024 // Simulated MB
};

// Simulated Shards (In-memory storage)
let shards = [];
const initializeShards = (count) => {
    shards = Array.from({ length: count }, (_, i) => ({
        id: i,
        messages: [],
        cpu: 0,
        memory: 0, // MB
        throughput: 0
    }));
};
initializeShards(config.shardCount);

// Simulated "Single Node" State
let singleNode = {
    messages: [],
    cpu: 0,
    memory: 0,
    throughput: 0
};

// Simulation Loop
setInterval(() => {
    // Dynamically adjust active users simulated traffic
    config.activeUsers = Math.floor(Math.random() * 5000 + 45000); // Between 45k and 50k
    config.trafficRate = Math.floor(config.activeUsers * 0.1); // messages per second avg

    if (config.mode === 'single') {
        const batchSize = Math.floor(config.trafficRate / 10); // per 100ms
        for (let i = 0; i < batchSize; i++) {
            singleNode.messages.push({ t: Date.now(), msg: "..." });
        }
        
        // Memory leak simulation
        singleNode.memory += (batchSize * 0.001); // 1KB per msg approx
        singleNode.cpu = Math.min(100, singleNode.cpu + (batchSize / 100)); // CPU increases with load
        singleNode.throughput = batchSize * 10;
        
        // Cleanup old messages to avoid real crash
        if (singleNode.messages.length > 100000) {
            singleNode.messages.splice(0, 1000); 
        }
    } else {
        const batchSize = Math.floor(config.trafficRate / 10);
        for (let i = 0; i < batchSize; i++) {
            const shardId = Math.floor(Math.random() * config.shardCount); // Simple hashing
            shards[shardId].messages.push({ t: Date.now(), msg: "..." });
            shards[shardId].memory += (1 / config.shardCount) * (batchSize * 0.001);
            shards[shardId].cpu = Math.min(100, (batchSize / config.shardCount) / 10); 
            shards[shardId].throughput = (batchSize / config.shardCount) * 10;
        }
        
        shards.forEach(s => {
           if (s.messages.length > 25000) s.messages.splice(0, 250);
        });
    }

    // Broadcast Snapshot
    const snapshot = {
        mode: config.mode,
        stats: config.mode === 'single' ? singleNode : { shards, totalMemory: shards.reduce((acc, s) => acc + s.memory, 0) },
        config
    };
    
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(snapshot));
        }
    });
}, 100);

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/mode/:mode', (req, res) => {
    config.mode = req.params.mode;
    // Reset simulation data on mode change
    singleNode = { messages: [], cpu: 0, memory: 0, throughput: 0 };
    initializeShards(config.shardCount);
    res.json({ status: 'ok', mode: config.mode });
});

server.listen(PORT, () => {
    console.log(`Sharding Simulation running at http://localhost:${PORT}`);
});
