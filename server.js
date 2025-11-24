const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const config = require('./config');
const { testConnection, workerQueries, alertQueries, zoneQueries } = require('./database/db');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ port: config.WS_PORT });

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory cache for real-time updates
let workersCache = [];
let alertsCache = [];

// WebSocket connection handling
wss.on('connection', async (ws) => {
    console.log('New WebSocket connection established');
    
    // Load data from database and send initial data
    try {
        workersCache = await loadWorkersFromDB();
        alertsCache = await alertQueries.getAllAlerts(50);
        
        ws.send(JSON.stringify({
            type: 'initial',
            workers: workersCache,
            alerts: formatAlerts(alertsCache)
        }));
    } catch (error) {
        console.error('Error loading initial data:', error);
    }
    
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            handleWorkerData(data);
        } catch (error) {
            console.error('Error parsing WebSocket message:', error);
        }
    });
    
    ws.on('close', () => {
        console.log('WebSocket connection closed');
    });
});

// Broadcast to all connected clients
function broadcast(data) {
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}

// Handle incoming worker data
async function handleWorkerData(data) {
    try {
        const worker = workersCache.find(w => w.id === data.workerId);
        if (worker) {
            // Update worker vitals
            const vitals = {
                heartRate: data.heartRate,
                spo2: data.spo2,
                temperature: data.temperature,
                motion: data.motion
            };
            
            worker.vitals = vitals;
            worker.location = data.location || worker.location;
            worker.battery = data.battery || worker.battery;
            worker.last_update = new Date().toISOString();
            
            // Check for health risks
            const riskLevel = calculateHealthRisk(vitals);
            worker.status = riskLevel;
            
            // Use values from database (will be set via phpMyAdmin)
            // Default values for new entries
            const prediction = 0; // Will be set in database
            const probability = 0.0; // Will be set in database
            const hrv = 0.0; // Will be set in database
            
            // Save to database (measurements table)
            await workerQueries.insertMeasurement(
                worker.id,
                vitals.temperature,
                vitals.heartRate,
                vitals.spo2,
                prediction,
                probability,
                hrv
            );
            
            // Create alert if necessary
            if (riskLevel === 'critical' || data.fallDetected) {
                await createAlert(worker, data.fallDetected ? 'fall_detected' : 'health_risk');
            }
            
            // Broadcast update
            broadcast({
                type: 'update',
                worker: worker
            });
        }
    } catch (error) {
        console.error('Error handling worker data:', error);
    }
}

// Calculate health risk based on vitals
function calculateHealthRisk(vitals) {
    const { heartRate, spo2, temperature } = vitals;
    const thresholds = config.HEALTH_THRESHOLDS;
    
    if (
        heartRate > thresholds.heartRate.critical ||
        spo2 < thresholds.spo2.critical ||
        temperature > thresholds.temperature.critical
    ) {
        return 'critical';
    }
    
    if (
        heartRate > thresholds.heartRate.high ||
        heartRate < thresholds.heartRate.low ||
        spo2 < thresholds.spo2.low ||
        temperature > thresholds.temperature.high ||
        temperature < thresholds.temperature.low
    ) {
        return 'warning';
    }
    
    return 'normal';
}

// Create alert
async function createAlert(worker, type) {
    try {
        const message = getAlertMessage(type, worker);
        const alertId = await alertQueries.insertAlert(worker.id, worker.name, type, message);
        
        const alert = {
            id: alertId,
            worker_id: worker.id,
            worker_name: worker.name,
            type: type,
            message: message,
            timestamp: new Date().toISOString(),
            acknowledged: false
        };
        
        alertsCache.unshift(alert);
        if (alertsCache.length > 50) alertsCache.pop();
        
        broadcast({
            type: 'alert',
            alert: formatAlert(alert)
        });
    } catch (error) {
        console.error('Error creating alert:', error);
    }
}

// Get alert message
function getAlertMessage(type, worker) {
    switch(type) {
        case 'fall_detected':
            return `Fall detected for ${worker.name} in ${worker.location}`;
        case 'health_risk':
            return `Health risk detected for ${worker.name} - HR: ${worker.vitals.heartRate}, SpO2: ${worker.vitals.spo2}%`;
        case 'restricted_area':
            return `${worker.name} entered restricted area`;
        default:
            return `Alert for ${worker.name}`;
    }
}

// Load workers from database
async function loadWorkersFromDB() {
    try {
        const dbWorkers = await workerQueries.getAllWorkers();
        return dbWorkers.map(w => {
            // Calculate status based on latest vitals from measurements
            let status = 'normal';
            const heartRate = w.pulse_rate || 0;
            const spo2 = w.spo2 || 0;
            const temp = w.body_temp || 0;
            
            // Check for critical conditions
            if (heartRate > 120 || spo2 < 90 || temp > 38) {
                status = 'critical';
            } 
            // Check for warning conditions
            else if (heartRate > 100 || heartRate < 60 || spo2 < 95 || temp > 37.2 || temp < 36.1) {
                status = 'warning';
            }
            
            return {
                id: w.id,
                name: w.name,
                helmetId: `H${String(w.id).padStart(3, '0')}`,
                zone: 'zone1',
                location: 'Assembly Area',
                status: status,
                vitals: {
                    heartRate: w.pulse_rate || 0,
                    spo2: w.spo2 || 0,
                    temperature: w.body_temp || 0,
                    motion: { x: 0, y: 0, z: 0 }
                },
                battery: 85,
                lastUpdate: w.last_update || new Date().toISOString(),
                bmi: w.bmi,
                age: w.age,
                gender: w.gender,
                prediction: w.PREDICTION,
                probability: w.Probability,
                hrv: w.HRV
            };
        });
    } catch (error) {
        console.error('Error loading workers from DB:', error);
        return [];
    }
}

// Format alert from DB format to frontend format
function formatAlert(alert) {
    return {
        id: alert.id,
        workerId: alert.worker_id,
        workerName: alert.worker_name,
        type: alert.type,
        message: alert.message,
        timestamp: alert.timestamp,
        acknowledged: alert.acknowledged
    };
}

// Format multiple alerts
function formatAlerts(alerts) {
    return alerts.map(formatAlert);
}

// SIMULATION DISABLED - Data now comes only from database
// Uncomment this section if you want to test with simulated data
/*
setInterval(async () => {
    try {
        for (const worker of workersCache) {
            // Simulate vitals variations
            worker.vitals.heartRate += Math.floor(Math.random() * 10) - 5;
            worker.vitals.heartRate = Math.max(60, Math.min(100, worker.vitals.heartRate));
            
            worker.vitals.spo2 += Math.floor(Math.random() * 3) - 1;
            worker.vitals.spo2 = Math.max(95, Math.min(100, worker.vitals.spo2));
            
            worker.vitals.temperature += (Math.random() * 0.2) - 0.1;
            worker.vitals.temperature = Math.max(36.5, Math.min(37.5, worker.vitals.temperature));
            worker.vitals.temperature = Math.round(worker.vitals.temperature * 10) / 10;
            
            worker.battery = Math.max(0, worker.battery - 0.05);
            worker.lastUpdate = new Date().toISOString();
            
            // Update status
            worker.status = calculateHealthRisk(worker.vitals);
            
            // Use default values (database will have actual values)
            const prediction = 0; // Set via database
            const probability = 0.0; // Set via database
            const hrv = 0.0; // Set via database
            
            // Save to database
            await workerQueries.insertMeasurement(
                worker.id,
                worker.vitals.temperature,
                worker.vitals.heartRate,
                worker.vitals.spo2,
                prediction,
                probability,
                hrv
            );
        }
        
        broadcast({
            type: 'update',
            workers: workersCache
        });
    } catch (error) {
        console.error('Error in simulation update:', error);
    }
}, 3000);
*/

// REST API Endpoints
app.get('/api/stats', async (req, res) => {
    try {
        const db = require('./database/db');
        const pool = db.pool;
        
        // Get total unique workers based on id from workers table
        const [totalResult] = await pool.query('SELECT COUNT(DISTINCT id) as total FROM workers');
        const totalWorkers = totalResult[0].total;
        
        // Get active workers (all unique worker_ids available in measurements table)
        const [activeResult] = await pool.query(`
            SELECT COUNT(DISTINCT worker_id) as active 
            FROM measurements
        `);
        const activeWorkers = activeResult[0].active;
        
        // Disable caching
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        
        res.json({
            totalWorkers,
            activeWorkers
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

app.get('/api/workers', async (req, res) => {
    try {
        const workers = await loadWorkersFromDB();
        res.json(workers);
    } catch (error) {
        console.error('Error fetching workers:', error);
        res.status(500).json({ error: 'Failed to fetch workers' });
    }
});

app.get('/api/workers/:id', async (req, res) => {
    try {
        const dbWorker = await workerQueries.getWorkerById(req.params.id);
        if (dbWorker) {
            let status = 'normal';
            if (dbWorker.bmi > 30 || dbWorker.bmi < 18.5) status = 'warning';
            if (dbWorker.pulse_rate > 100 || dbWorker.spo2 < 95) status = 'warning';
            if (dbWorker.pulse_rate > 120 || dbWorker.spo2 < 90) status = 'critical';
            
            const worker = {
                id: dbWorker.id,
                name: dbWorker.name,
                helmetId: `H${String(dbWorker.id).padStart(3, '0')}`,
                zone: 'zone1',
                location: 'Assembly Area',
                status: status,
                vitals: {
                    heartRate: dbWorker.pulse_rate || 0,
                    spo2: dbWorker.spo2 || 0,
                    temperature: dbWorker.body_temp || 0,
                    motion: { x: 0, y: 0, z: 0 }
                },
                battery: 85,
                lastUpdate: dbWorker.last_update || new Date().toISOString(),
                bmi: dbWorker.bmi,
                age: dbWorker.age,
                gender: dbWorker.gender,
                prediction: dbWorker.PREDICTION,
                probability: dbWorker.Probability,
                hrv: dbWorker.HRV
            };
            res.json(worker);
        } else {
            res.status(404).json({ error: 'Worker not found' });
        }
    } catch (error) {
        console.error('Error fetching worker:', error);
        res.status(500).json({ error: 'Failed to fetch worker' });
    }
});

app.get('/api/alerts', async (req, res) => {
    try {
        const alerts = await alertQueries.getAllAlerts(50);
        res.json(formatAlerts(alerts));
    } catch (error) {
        console.error('Error fetching alerts:', error);
        res.status(500).json({ error: 'Failed to fetch alerts' });
    }
});

app.post('/api/alerts/:id/acknowledge', async (req, res) => {
    try {
        await alertQueries.acknowledgeAlert(parseInt(req.params.id));
        const alert = alertsCache.find(a => a.id === parseInt(req.params.id));
        if (alert) {
            alert.acknowledged = true;
        }
        broadcast({
            type: 'alert_acknowledged',
            alertId: parseInt(req.params.id)
        });
        res.json({ success: true, id: req.params.id });
    } catch (error) {
        console.error('Error acknowledging alert:', error);
        res.status(500).json({ error: 'Failed to acknowledge alert' });
    }
});

app.get('/api/historical/:workerId', async (req, res) => {
    try {
        const healthHistory = await workerQueries.getHealthHistory(req.params.workerId, 30); // Last 30 days
        res.json({ history: healthHistory });
    } catch (error) {
        console.error('Error fetching historical data:', error);
        res.status(500).json({ error: 'Failed to fetch historical data' });
    }
});

app.get('/api/history-chart/:workerId/:days', async (req, res) => {
    try {
        const days = parseInt(req.params.days) || 7;
        const healthHistory = await workerQueries.getHealthHistory(req.params.workerId, days);
        res.json({ data: healthHistory });
    } catch (error) {
        console.error('Error fetching chart data:', error);
        res.status(500).json({ error: 'Failed to fetch chart data' });
    }
});

// Get individual worker details
app.get('/api/worker/:workerId', async (req, res) => {
    try {
        const [workers] = await pool.query(
            'SELECT * FROM workers WHERE id = ?',
            [req.params.workerId]
        );
        
        if (workers.length > 0) {
            res.json(workers[0]);
        } else {
            res.status(404).json({ error: 'Worker not found' });
        }
    } catch (error) {
        console.error('Error fetching worker details:', error);
        res.status(500).json({ error: 'Failed to fetch worker details' });
    }
});

app.get('/api/zones', async (req, res) => {
    try {
        const zones = await zoneQueries.getAllZones();
        res.json(zones);
    } catch (error) {
        console.error('Error fetching zones:', error);
        res.status(500).json({ error: 'Failed to fetch zones' });
    }
});

// Start server
async function startServer() {
    // Test database connection
    const dbConnected = await testConnection();
    if (!dbConnected) {
        console.error('\n⚠️  WARNING: Database not connected!');
        console.error('Please make sure:');
        console.error('1. XAMPP MySQL is running');
        console.error('2. Database "safetronics" exists');
        console.error('3. Run the schema.sql file in phpMyAdmin\n');
    }
    
    // Load initial data
    workersCache = await loadWorkersFromDB();
    alertsCache = await alertQueries.getAllAlerts(50);
    
    server.listen(config.PORT, () => {
        console.log(`\n✓ SafeTonics Dashboard Server running on http://localhost:${config.PORT}`);
        console.log(`✓ WebSocket server running on ws://localhost:${config.WS_PORT}`);
        console.log(`✓ Workers loaded: ${workersCache.length}`);
        console.log(`✓ Alerts loaded: ${alertsCache.length}\n`);
    });
}

startServer();
