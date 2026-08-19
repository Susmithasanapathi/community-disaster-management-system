-- Community Disaster Alert System Database Schema
-- Compatible with PostgreSQL and SQLite

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    role VARCHAR(50) NOT NULL, -- CITIZEN, VOLUNTEER, ADMIN
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Volunteer Profiles Table
CREATE TABLE IF NOT EXISTS volunteer_profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    skills TEXT NOT NULL, -- Comma-separated list of skills
    availability VARCHAR(50) NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE, BUSY, OFFLINE
    latitude FLOAT,
    longitude FLOAT,
    last_located_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Disaster Alerts Table
CREATE TABLE IF NOT EXISTS disaster_alerts (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    disaster_type VARCHAR(100) NOT NULL, -- FLOOD, CYCLONE, EARTHQUAKE, LANDSLIDE, EMERGENCY
    severity VARCHAR(50) NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    radius_km FLOAT NOT NULL,
    active BOOLEAN DEFAULT TRUE,
    created_by VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 4. Safe Shelters Table
CREATE TABLE IF NOT EXISTS shelters (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    capacity INTEGER NOT NULL,
    current_occupancy INTEGER DEFAULT 0,
    contact_phone VARCHAR(50) NOT NULL,
    active BOOLEAN DEFAULT TRUE
);

-- 5. Emergency Facilities Table (Hospitals and Police Stations)
CREATE TABLE IF NOT EXISTS emergency_facilities (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- HOSPITAL, POLICE
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    contact_phone VARCHAR(50) NOT NULL
);

-- 6. SOS Requests Table
CREATE TABLE IF NOT EXISTS sos_requests (
    id VARCHAR(36) PRIMARY KEY,
    citizen_id VARCHAR(36) NOT NULL,
    description TEXT NOT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, ASSIGNED, COMPLETED, CANCELLED
    assigned_volunteer_id VARCHAR(36), -- NULL if not assigned
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    FOREIGN KEY (citizen_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_volunteer_id) REFERENCES users(id)
);

-- 7. Missing Persons Table
CREATE TABLE IF NOT EXISTS missing_persons (
    id VARCHAR(36) PRIMARY KEY,
    reporter_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    age INTEGER,
    gender VARCHAR(50),
    last_seen_location TEXT,
    last_seen_time TIMESTAMP,
    description TEXT,
    photo_url TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'MISSING', -- MISSING, FOUND
    contact_phone VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. Damage Reports Table (AI Damage Assessment)
CREATE TABLE IF NOT EXISTS damage_reports (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    image_url TEXT NOT NULL,
    predicted_severity VARCHAR(50) NOT NULL, -- NONE, MINOR, MODERATE, SEVERE
    confidence_score FLOAT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
