# SafeTronics - Smart Helmet Monitoring Dashboard

A comprehensive web-based dashboard for real-time monitoring of industrial worker safety through smart helmet IoT devices. This system integrates multiple sensors (pulse oximeter, temperature, motion sensors) with database-driven health tracking to ensure worker safety in industrial environments.

![SafeTonics Dashboard](https://img.shields.io/badge/Status-Active-success)
![Node.js](https://img.shields.io/badge/Node.js-v18+-green)
![License](https://img.shields.io/badge/License-MIT-blue)

## 🎯 Project Overview

SafeTonics addresses critical safety gaps in industrial workplaces by providing:
- **Real-time Health Monitoring**: Continuous tracking of heart rate, SpO2, and body temperature
- **Fall Detection**: Automatic SOS alerts via motion sensor analysis
- **Database-Driven Tracking**: Health metrics stored and retrieved from MySQL database
- **Live Dashboard**: Web-based interface for supervisors with color-coded alerts
- **Historical Analysis**: View trends and patterns in worker health data

## ✨ Features

### 🔴 Real-Time Monitoring
- Live worker vitals display with automatic updates
- Color-coded status indicators (Green/Yellow/Red)
- WebSocket-based real-time data streaming
- Individual worker detail views

### 📊 Analytics & Insights
- Historical data visualization with Chart.js
- Heart rate, SpO2, and temperature trends
- Alert distribution analysis
- Predictive health risk indicators

### 🚨 Alert System
- Automated fall detection alerts
- Health threshold breach notifications
- Restricted area entry warnings
- Low battery alerts
- Desktop notifications support

### 🗺️ Database Management
- MySQL database integration with XAMPP
- Worker profiles with BMI and demographic data
- Measurements table with vitals and health metrics
- Health history tracking with daily aggregates
- Alerts storage with acknowledgement status

## 🛠️ Technical Specifications

### Hardware Components
| Component | Model | Price (USD) |
|-----------|-------|-------------|
| Microcontroller | ESP-32 / Node-MCU | $10.00 |
| Motion Sensor | MPU-9250 | $10.00 |
| Pulse Oximeter | Max-30102 | $5.00 |
| Temperature Sensor | MLX-90614 | $6.75 |
| Battery | 3.7v Pouch (2000mah) | $3.00 |
| Charging Module | TP-4056 | $1.00 |
| Miscellaneous | - | $10.00 |
| **Total Cost** | - | **$45.75** |

### Software Stack
- **Backend**: Node.js, Express.js
- **Real-time Communication**: WebSocket (ws)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Data Visualization**: Chart.js
- **Database**: MySQL (XAMPP), MySQL2 driver
- **Communication Protocol**: Bluetooth Low Energy (BLE)

## 📋 Prerequisites

- **Node.js** (v18 or higher)
- **npm** (v9 or higher)
- **XAMPP** (for MySQL database)
- **Git** (optional)

## 🚀 Installation & Setup

### 1. Clone or Download the Project

```powershell
cd C:\Users\Admin\Desktop\safetonics
```

### 2. Install Node.js Dependencies

```powershell
npm install
```

This will install:
- express
- ws (WebSocket)
- cors
- body-parser
- mysql2

### 3. Setup MySQL Database

1. Start XAMPP and ensure MySQL is running
2. Open phpMyAdmin (http://localhost/phpmyadmin)
3. Create database named `safetronics`
4. Import the schema from `database/schema.sql`

Or run via command line:
```powershell
mysql -u root -e "CREATE DATABASE IF NOT EXISTS safetronics;"
mysql -u root safetronics < database/schema.sql
```

## 🎮 Running the Dashboard

### Start the Server

```powershell
npm start
```

Or for development with auto-reload:

```powershell
npm run dev
```

The dashboard will be available at:
- **Web Interface**: http://localhost:3000
- **WebSocket Server**: ws://localhost:8080

### Access the Dashboard

1. Open your web browser
2. Navigate to http://localhost:3000
3. The dashboard will automatically connect to the WebSocket server
4. Real-time data will start streaming immediately

## 📱 Dashboard Features Guide

### 1. Main Dashboard
- **Stats Cards**: Overview of total workers, active status, warnings, and critical alerts
- **Worker Cards**: Real-time vitals for each worker with color-coded status
- **Recent Alerts**: Latest 5 alerts with timestamps

### 2. Workers Section
- Complete list of all workers in table format
- Search functionality
- Filter by status (Normal/Warning/Critical)
- Quick access to worker details

### 3. Alerts Section
- Complete alert history
- Alert acknowledgment system
- Filter by alert type
- Time-stamped notifications

### 4. Zones Section
- Visual representation of factory zones
- Worker distribution per zone
- Zone type indicators (Safe/Moderate/Restricted/High-Risk)

### 5. Analytics Section
- Real-time charts for:
  - Heart Rate Trends
  - SpO2 Levels
  - Temperature Monitoring
  - Alert Distribution
- Time range selection (1h, 24h, 7d, 30d)

### 6. Settings Section
- Customizable health thresholds
- Alert configuration
- System preferences

## 🔌 API Endpoints

### REST API

```javascript
GET    /api/workers              // Get all workers
GET    /api/workers/:id          // Get specific worker
GET    /api/alerts               // Get all alerts
POST   /api/alerts/:id/acknowledge  // Acknowledge an alert
GET    /api/historical/:workerId // Get historical data
GET    /api/zones                // Get zone information
```

### WebSocket Messages

**Client → Server:**
```json
{
  "workerId": "W001",
  "heartRate": 75,
  "spo2": 98,
  "temperature": 36.8,
  "motion": {"x": 0, "y": 0, "z": 0},
  "location": "Assembly Area",
  "battery": 85,
  "fallDetected": false
}
```

**Server → Client:**
```json
{
  "type": "update",
  "worker": { /* worker data */ }
}
```

## 📊 Health Thresholds

### Default Values

| Metric | Low | Normal | High | Critical |
|--------|-----|--------|------|----------|
| Heart Rate (bpm) | <60 | 60-100 | 100-120 | >120 |
| SpO2 (%) | - | 95-100 | - | <90 |
| Temperature (°C) | <36.1 | 36.1-37.2 | 37.2-38.0 | >38.0 |

## 🔐 Safety & Compliance

- All electronic components are properly insulated
- Li-Po battery with TP4056 protection circuit
- Low voltage operation (3.7V) - no electrical risk
- Intrinsically safe design for industrial use

## 📈 Scalability

- **BLE Range**: 50 meters (sufficient for most industrial settings)
- **Architecture**: Multiple slave devices per master (zone-based)
- **Alternative**: LoRa WAN for longer range applications
- **Cost**: Under $50 per helmet unit

## 🛠️ Project Structure

```
safetonics/
├── ai/                          # AI/ML module
│   ├── health_predictor.py     # ML model for health prediction
│   ├── requirements.txt        # Python dependencies
│   └── models/                 # Trained models (generated)
├── public/                      # Frontend files
│   ├── index.html              # Main dashboard HTML
│   ├── css/
│   │   └── styles.css          # Dashboard styling
│   └── js/
│       └── app.js              # Frontend JavaScript
├── config.js                    # Configuration file
├── server.js                    # Express server & WebSocket
├── package.json                 # Node.js dependencies
└── README.md                    # This file
```

## 🎨 Customization

### Changing Health Thresholds

Edit `config.js`:

```javascript
HEALTH_THRESHOLDS: {
    heartRate: {
        low: 60,
        high: 100,
        critical: 120
    },
    // ... modify as needed
}
```

### Adding New Zones

Edit `config.js`:

```javascript
ZONES: [
    { id: 'zone6', name: 'New Zone', type: 'moderate' },
    // ...
]
```

### Styling

Modify `public/css/styles.css` - CSS variables at the top:

```css
:root {
    --primary-color: #2196f3;
    --success-color: #4caf50;
    --warning-color: #ff9800;
    --danger-color: #f44336;
    /* ... */
}
```

## 🐛 Troubleshooting

### WebSocket Connection Issues
- Ensure port 8080 is not blocked by firewall
- Check that the server is running
- Verify WebSocket URL in `public/js/app.js`

### No Data Displaying
- Check browser console for errors
- Verify server is running on port 3000
- Ensure demo data is initialized in `server.js`

### AI Model Errors
- Install Python dependencies: `pip install -r ai/requirements.txt`
- Run model training: `python ai/health_predictor.py`

## 📝 Future Enhancements

- [ ] MongoDB integration for persistent storage
- [ ] User authentication and role-based access
- [ ] Email/SMS alert notifications
- [ ] Mobile app (React Native)
- [ ] Advanced ML models (LSTM for time series)
- [ ] Integration with physical ESP32 devices
- [ ] Multi-language support
- [ ] Export reports (PDF/CSV)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 👥 Team

**SafeTonics Team** - Industrial IoT Safety Solutions

## 📞 Support

For questions or support, please open an issue in the repository.

## 🙏 Acknowledgments

- Chart.js for data visualization
- Font Awesome for icons
- scikit-learn for ML capabilities
- Node.js and Express.js communities

---

**Built with ❤️ for Worker Safety**

*Saving lives through technology - One helmet at a time.*
