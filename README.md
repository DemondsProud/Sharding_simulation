# Sharding_simulation

This project provides a real-time, interactive simulation of database sharding vs. a single-server architecture. It demonstrates how a single node faces critical bottlenecks when handling massive traffic (50,000+ users) and how sharding effectively distributes load across multiple nodes.

## Features
- **Real-time Metrics**: Track Memory, CPU, and Message Throughput.
- **Single Node Simulation**: Visualizes the exponential memory growth and CPU spikes of a single, non-sharded system.
- **Sharded Architecture**: Demonstrates load balancing across multiple shards.
- **Visual Dashboard**: A premium, dark-themed UI with real-time charts.

## Deployment & Running
1. **Initialize Dependencies**:
   ```bash
   npm install
   ```
2. **Start the Engine**:
   ```bash
   node server.js
   ```
3. **Access Dashboard**:
   Open `http://localhost:3000` in your browser.

## Performance Analysis
- **Bottlenecks**: In the single-server mode, you will observe critical resource utilization (CPU > 90%, Memory leaking) as the 50,000 users' traffic grows.
- **Scaling**: Switching to sharded mode distributes this load across 4 nodes, keeping the overall system stable and improving total throughput.