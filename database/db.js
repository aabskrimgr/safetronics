const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
    host: 'localhost',
    user: 'root',          // Default XAMPP MySQL user
    password: '',          // Default XAMPP MySQL password is empty
    database: 'safetronics',  // Changed to match your database name
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test connection
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✓ MySQL Database connected successfully');
        connection.release();
        return true;
    } catch (error) {
        console.error('✗ MySQL Connection Error:', error.message);
        console.error('Make sure XAMPP MySQL is running and database "safetronics" exists');
        return false;
    }
}

// Worker queries
const workerQueries = {
    // Get all workers with their latest measurements
    getAllWorkers: async () => {
        const [rows] = await pool.query(`
            SELECT 
                w.id,
                CONCAT(w.fname, ' ', w.lname) as name,
                w.fname,
                w.lname,
                w.gender,
                w.height_m,
                w.weight_kg,
                w.bmi,
                w.age,
                w.created_at,
                m.body_temp,
                m.pulse_rate,
                m.spo2,
                m.timestamp as last_update,
                m.PREDICTION,
                m.Probability,
                m.HRV
            FROM workers w
            LEFT JOIN (
                SELECT m1.*
                FROM measurements m1
                INNER JOIN (
                    SELECT worker_id, MAX(timestamp) as max_timestamp
                    FROM measurements
                    GROUP BY worker_id
                ) m2 ON m1.worker_id = m2.worker_id AND m1.timestamp = m2.max_timestamp
            ) m ON w.id = m.worker_id
            ORDER BY w.id
        `);
        return rows;
    },

    // Get worker by ID
    getWorkerById: async (id) => {
        const [rows] = await pool.query(`
            SELECT 
                w.id,
                CONCAT(w.fname, ' ', w.lname) as name,
                w.fname,
                w.lname,
                w.gender,
                w.height_m,
                w.weight_kg,
                w.bmi,
                w.age,
                w.created_at,
                m.body_temp,
                m.pulse_rate,
                m.spo2,
                m.timestamp as last_update,
                m.PREDICTION,
                m.Probability,
                m.HRV
            FROM workers w
            LEFT JOIN (
                SELECT * FROM measurements 
                WHERE worker_id = ? 
                ORDER BY timestamp DESC 
                LIMIT 1
            ) m ON w.id = m.worker_id
            WHERE w.id = ?
        `, [id, id]);
        return rows[0];
    },

    // Insert measurement
    insertMeasurement: async (workerId, bodyTemp, pulseRate, spo2, prediction = 0, probability = 0, hrv = 0) => {
        const [result] = await pool.query(
            'INSERT INTO measurements (worker_id, body_temp, pulse_rate, spo2, PREDICTION, Probability, HRV) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [workerId, bodyTemp, pulseRate, spo2, prediction, probability, hrv]
        );
        
        // Update health history
        await updateHealthHistory(workerId);
        
        return result.insertId;
    },

    // Get historical measurements
    getHistoricalMeasurements: async (workerId, limit = 100) => {
        const [rows] = await pool.query(
            'SELECT * FROM measurements WHERE worker_id = ? ORDER BY timestamp DESC LIMIT ?',
            [workerId, limit]
        );
        return rows;
    },

    // Get health history
    getHealthHistory: async (workerId, days = 7) => {
        const [rows] = await pool.query(
            'SELECT * FROM health_history WHERE worker_id = ? AND date >= DATE_SUB(CURDATE(), INTERVAL ? DAY) ORDER BY date DESC',
            [workerId, days]
        );
        return rows;
    }
};

// Update health history (daily aggregates)
async function updateHealthHistory(workerId) {
    await pool.query(`
        INSERT INTO health_history (
            worker_id, date, 
            min_temp, max_temp, avg_temp,
            min_pulse, max_pulse, avg_pulse,
            min_spo2, max_spo2, avg_spo2
        )
        SELECT 
            worker_id,
            DATE(timestamp) as date,
            MIN(body_temp), MAX(body_temp), AVG(body_temp),
            MIN(pulse_rate), MAX(pulse_rate), AVG(pulse_rate),
            MIN(spo2), MAX(spo2), AVG(spo2)
        FROM measurements
        WHERE worker_id = ? AND DATE(timestamp) = CURDATE()
        GROUP BY worker_id, DATE(timestamp)
        ON DUPLICATE KEY UPDATE
            min_temp = VALUES(min_temp),
            max_temp = VALUES(max_temp),
            avg_temp = VALUES(avg_temp),
            min_pulse = VALUES(min_pulse),
            max_pulse = VALUES(max_pulse),
            avg_pulse = VALUES(avg_pulse),
            min_spo2 = VALUES(min_spo2),
            max_spo2 = VALUES(max_spo2),
            avg_spo2 = VALUES(avg_spo2)
    `, [workerId]);
}

// Alert queries
const alertQueries = {
    // Get all alerts
    getAllAlerts: async (limit = 50) => {
        const [rows] = await pool.query(
            'SELECT * FROM alerts ORDER BY timestamp DESC LIMIT ?',
            [limit]
        );
        return rows;
    },

    // Insert alert
    insertAlert: async (workerId, workerName, type, message) => {
        const [result] = await pool.query(
            'INSERT INTO alerts (worker_id, worker_name, type, message) VALUES (?, ?, ?, ?)',
            [workerId, workerName, type, message]
        );
        return result.insertId;
    },

    // Acknowledge alert
    acknowledgeAlert: async (id) => {
        await pool.query('UPDATE alerts SET acknowledged = TRUE WHERE id = ?', [id]);
    },

    // Get unacknowledged alerts count
    getUnacknowledgedCount: async () => {
        const [rows] = await pool.query(
            'SELECT COUNT(*) as count FROM alerts WHERE acknowledged = FALSE'
        );
        return rows[0].count;
    }
};

// Zone queries
const zoneQueries = {
    // Get all zones (using config since zones removed from your DB)
    getAllZones: async () => {
        return [
            { id: 'zone1', name: 'Assembly Area', type: 'safe' },
            { id: 'zone2', name: 'Welding Section', type: 'moderate' },
            { id: 'zone3', name: 'Chemical Storage', type: 'restricted' },
            { id: 'zone4', name: 'Heavy Machinery', type: 'high-risk' },
            { id: 'zone5', name: 'Loading Dock', type: 'safe' }
        ];
    }
};

module.exports = {
    pool,
    testConnection,
    workerQueries,
    alertQueries,
    zoneQueries
};
