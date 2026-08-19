-- Seed Data for Community Disaster Alert System
-- Compatible with PostgreSQL and SQLite

-- 1. Insert Default Admin User
-- Email: admin@disasteralert.com, Password: admin123 (hashed using bcrypt)
INSERT INTO users (id, email, password_hash, full_name, phone, role, created_at)
VALUES (
    'admin-uuid-1111-2222-333333333333',
    'admin@disasteralert.com',
    '$2b$12$0K4wT.WbA094m4F8k.kRmeq3m6/6x1tHh8k9X55pA5/5V9h9U5h9u', -- Hashed bcrypt value for 'admin123'
    'System Admin',
    '+1234567890',
    'ADMIN',
    CURRENT_TIMESTAMP
) ON CONFLICT(email) DO NOTHING;

-- 2. Insert Default Safe Shelters (Bengaluru Coordinates area for testing)
INSERT INTO shelters (id, name, address, latitude, longitude, capacity, current_occupancy, contact_phone, active)
VALUES 
(
    'shelter-uuid-1',
    'Central Community Center Shelter',
    '12, MG Road, Bengaluru, Karnataka 560001',
    12.9716,
    77.5946,
    500,
    0,
    '+91-9876543210',
    1
),
(
    'shelter-uuid-2',
    'North Safe Haven School',
    '45, Hebbal Main Road, Bengaluru, Karnataka 560024',
    13.0354,
    77.5988,
    300,
    0,
    '+91-9876543211',
    1
),
(
    'shelter-uuid-3',
    'East Side Evacuation Arena',
    '88, Whitefield Main Road, Bengaluru, Karnataka 560066',
    12.9698,
    77.7500,
    800,
    0,
    '+91-9876543212',
    1
);

-- 3. Insert Emergency Facilities (Hospitals and Police Stations)
INSERT INTO emergency_facilities (id, name, type, latitude, longitude, contact_phone)
VALUES
(
    'facility-uuid-1',
    'City General Hospital',
    'HOSPITAL',
    12.9750,
    77.5900,
    '+91-9999911111'
),
(
    'facility-uuid-2',
    'Apollo Emergency Care',
    'HOSPITAL',
    12.9600,
    77.6000,
    '+91-9999911112'
),
(
    'facility-uuid-3',
    'Central Police Headquarters',
    'POLICE',
    12.9700,
    77.5930,
    '+91-9999911113'
),
(
    'facility-uuid-4',
    'Hebbal Police Station',
    'POLICE',
    13.0370,
    77.5990,
    '+91-9999911114'
),
(
    'facility-uuid-5',
    'Bengaluru Central Relief & Supply Depot',
    'RELIEF',
    12.9800,
    77.6100,
    '+91-9999911115'
);
