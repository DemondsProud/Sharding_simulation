const ctxTraffic = document.getElementById('trafficChart')?.getContext('2d');
const ctxMemory = document.getElementById('memoryChart')?.getContext('2d');
const ctxCPU = document.getElementById('cpuChart')?.getContext('2d');

const createChart = (ctx, label, color) => {
    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: label,
                data: [],
                borderColor: color,
                backgroundColor: `${color}20`,
                borderWidth: 2,
                fill: true,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { display: false },
                y: { display: false }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
};

const trafficChart = createChart(ctxTraffic, 'Traffic', '#00ffff');
const memoryChart = createChart(ctxMemory, 'Memory', '#8a2be2');
const cpuChart = createChart(ctxCPU, 'CPU', '#ff4b5c');

const ws = new WebSocket(`ws://${window.location.host}`);

const toggleBtn = document.getElementById('toggleMode');
const currentModeDisplay = document.getElementById('currentModeDisplay');
const shardGrid = document.getElementById('shardGrid');

let currentMode = 'single';

toggleBtn.onclick = () => {
    const nextMode = currentMode === 'single' ? 'sharded' : 'single';
    fetch(`/api/mode/${nextMode}`)
        .then(() => {
            currentMode = nextMode;
            toggleBtn.innerText = currentMode === 'single' ? 'Switch to Sharded' : 'Switch to Single Node';
            currentModeDisplay.innerText = `Mode: ${currentMode === 'single' ? 'Single Node' : 'Sharded Architecture'}`;
            // Clear shard displays if switching back
            if(currentMode === 'single') shardGrid.innerHTML = '<div class="card glass">Processing on a single main server...</div>';
        });
};

ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    const { mode, stats, config } = data;

    // Update Global Metrics
    const totalTraffic = (mode === 'single' ? stats.throughput : Object.values(stats.shards).reduce((acc, s) => acc + s.throughput, 0)).toLocaleString();
    document.getElementById('totalTraffic').innerText = totalTraffic;
    
    const totalMemory = (mode === 'single' ? stats.memory : stats.totalMemory).toFixed(2);
    document.getElementById('systemMemory').innerText = `${totalMemory} MB`;
    
    const totalCPU = (mode === 'single' ? stats.cpu : (Object.values(stats.shards).reduce((acc, s) => acc + s.cpu, 0) / config.shardCount)).toFixed(1);
    document.getElementById('systemCPU').innerText = `${totalCPU} %`;

    // Update Charts
    const time = new Date().toLocaleTimeString();
    [trafficChart, memoryChart, cpuChart].forEach(c => {
        if (c.data.labels.length > 20) {
            c.data.labels.shift();
            c.data.datasets[0].data.shift();
        }
        c.data.labels.push(time);
    });

    trafficChart.data.datasets[0].data.push(parseInt(totalTraffic.replace(/,/g, '')));
    memoryChart.data.datasets[0].data.push(parseFloat(totalMemory));
    cpuChart.data.datasets[0].data.push(parseFloat(totalCPU));

    [trafficChart, memoryChart, cpuChart].forEach(c => c.update('none'));

    // Update Shard Detailed View
    if (mode === 'sharded') {
        const shardItems = stats.shards.map(s => `
            <div class="shard-card glass">
                <div class="shard-id">Node ${s.id}</div>
                <div class="shard-stats" style="color: ${s.cpu > 80 ? '#ff4b5c' : '#00ffff'}">
                    ${s.cpu.toFixed(1)}% | ${s.throughput.toFixed(0)} msg/s
                </div>
                <div class="shard-mem">${s.memory.toFixed(1)} MB</div>
            </div>
        `).join('');
        shardGrid.innerHTML = shardItems;
    } else {
        shardGrid.innerHTML = `
             <div class="shard-card glass" style="width: 100%; border-color: ${totalCPU > 80 ? '#ff4b5c' : '#ffffff22'} ">
                <div class="shard-id">Main Thread Processor</div>
                <div class="shard-stats">${totalCPU}% Load</div>
                <div class="shard-mem">All ${totalMemory} MB in Single List</div>
                ${totalCPU > 90 ? '<div style="color: #ff4b5c; font-weight: 700; margin-top: 10px;">CRITICAL BOTTLENECK DETECTED</div>' : ''}
            </div>
        `;
    }
};
