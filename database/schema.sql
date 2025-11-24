-- SafeTonics Database Schema
-- Run this in phpMyAdmin SQL tab

-- Create database
CREATE DATABASE IF NOT EXISTS safetronics;
USE safetronics;

-- Workers table (matches your existing structure)
CREATE TABLE IF NOT EXISTS workers (
    id INT(11) PRIMARY KEY AUTO_INCREMENT,
    fname VARCHAR(50) DEFAULT NULL,
    lname VARCHAR(50) DEFAULT NULL,
    gender ENUM('Male', 'Female', 'other') DEFAULT NULL,
    height_m FLOAT DEFAULT NULL,
    weight_kg FLOAT DEFAULT NULL,
    bmi FLOAT DEFAULT NULL,
    age INT(11) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Measurements table (stores real-time vitals)
CREATE TABLE IF NOT EXISTS measurements (
    id BIGINT(20) PRIMARY KEY AUTO_INCREMENT,
    worker_id INT(11) NOT NULL,
    body_temp FLOAT DEFAULT NULL,
    pulse_rate INT(11) DEFAULT NULL,
    spo2 INT(11) DEFAULT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    PREDICTION FLOAT DEFAULT NULL,
    Probability FLOAT NOT NULL,
    HRV FLOAT NOT NULL,
    INDEX idx_worker_id (worker_id),
    INDEX idx_timestamp (timestamp)
);

-- Health history table (stores daily aggregated data)
CREATE TABLE IF NOT EXISTS health_history (
    ID INT(11) PRIMARY KEY AUTO_INCREMENT,
    worker_id INT(11) NOT NULL,
    date DATE NOT NULL,
    min_temp FLOAT DEFAULT NULL,
    max_temp FLOAT DEFAULT NULL,
    avg_temp FLOAT DEFAULT NULL,
    min_pulse INT(11) DEFAULT NULL,
    max_pulse INT(11) DEFAULT NULL,
    avg_pulse FLOAT DEFAULT NULL,
    min_spo2 FLOAT DEFAULT NULL,
    max_spo2 FLOAT DEFAULT NULL,
    avg_spo2 FLOAT DEFAULT NULL,
    UNIQUE KEY unique_worker_date (worker_id, date),
    INDEX idx_worker_id (worker_id)
);

-- Alerts table (for safety alerts)
CREATE TABLE IF NOT EXISTS alerts (
    id INT(11) PRIMARY KEY AUTO_INCREMENT,
    worker_id INT(11) NOT NULL,
    worker_name VARCHAR(200) NOT NULL,
    type ENUM('fall_detected', 'health_risk', 'restricted_area', 'low_battery', 'sensor_malfunction') NOT NULL,
    message TEXT NOT NULL,
    acknowledged TINYINT(1) DEFAULT 0,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_worker_id (worker_id),
    INDEX idx_acknowledged (acknowledged),
    INDEX idx_timestamp (timestamp)
);
