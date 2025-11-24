module.exports = {
    // Server Configuration
    PORT: process.env.PORT || 3000,
    WS_PORT: process.env.WS_PORT || 8080,
    
    // Database Configuration
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/safetonics',
    
    // Health Risk Thresholds
    HEALTH_THRESHOLDS: {
        heartRate: {
            low: 60,
            high: 100,
            critical: 120
        },
        spo2: {
            low: 95,
            critical: 90
        },
        temperature: {
            low: 36.1,
            high: 37.2,
            critical: 38.0
        }
    },
    
    // Alert Configuration
    ALERT_TYPES: {
        FALL_DETECTED: 'fall_detected',
        HEALTH_RISK: 'health_risk',
        RESTRICTED_AREA: 'restricted_area',
        LOW_BATTERY: 'low_battery',
        SENSOR_MALFUNCTION: 'sensor_malfunction'
    },
    
    // Zone Configuration
    ZONES: [
        { id: 'zone1', name: 'Assembly Area', type: 'safe' },
        { id: 'zone2', name: 'Welding Section', type: 'moderate' },
        { id: 'zone3', name: 'Chemical Storage', type: 'restricted' },
        { id: 'zone4', name: 'Heavy Machinery', type: 'high-risk' },
        { id: 'zone5', name: 'Loading Dock', type: 'safe' }
    ]
};
