-- 啟用 PostGIS 擴充功能 (必須先執行)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. 建立巡邏車 (Patrol Cars) 表
-- 用於儲存車輛的即時位置與狀態
CREATE TABLE IF NOT EXISTS patrol_cars (
    id SERIAL PRIMARY KEY,
    car_identifier VARCHAR(50) UNIQUE NOT NULL, -- 例如: 'car-001'
    status VARCHAR(20) DEFAULT 'idle',          -- 'idle', 'busy', 'offline'
    location GEOMETRY(POINT, 4326),             -- WGS84 經緯度座標
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 建立空間索引以加速查詢 (FR1.1 效能關鍵)
CREATE INDEX IF NOT EXISTS idx_patrol_cars_location ON patrol_cars USING GIST (location);

-- 2. 建立病患 (Patients) 表
-- 用於儲存病患的居住地或事故地點
CREATE TABLE IF NOT EXISTS patients (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    location GEOMETRY(POINT, 4326),
    address TEXT,
    status VARCHAR(20) DEFAULT 'Normal',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_patients_location ON patients USING GIST (location);

-- 3. (Optional) 插入一些初始假資料測試用
-- 台中市中心附近的座標
INSERT INTO patrol_cars (car_identifier, status, location) VALUES
('car-001', 'idle', ST_SetSRID(ST_MakePoint(120.673, 24.147), 4326)),
('car-002', 'busy', ST_SetSRID(ST_MakePoint(120.693, 24.183), 4326)),
('car-003', 'idle', ST_SetSRID(ST_MakePoint(120.643, 24.163), 4326)),
('car-004', 'idle', ST_SetSRID(ST_MakePoint(120.680, 24.155), 4326)),
('car-005', 'idle', ST_SetSRID(ST_MakePoint(120.710, 24.170), 4326)),
('car-006', 'offline', ST_SetSRID(ST_MakePoint(120.660, 24.190), 4326))
ON CONFLICT (car_identifier) DO NOTHING;


INSERT INTO patients (name, location, address) VALUES
('王大明', ST_SetSRID(ST_MakePoint(120.662, 24.150), 4326), '台中市西區'),
('陳小美', ST_SetSRID(ST_MakePoint(120.685, 24.175), 4326), '台中市北區'),
('張三', ST_SetSRID(ST_MakePoint(120.650, 24.160), 4326), '台中市西屯區'),
('李四', ST_SetSRID(ST_MakePoint(120.700, 24.190), 4326), '台中市北屯區'),
('王五', ST_SetSRID(ST_MakePoint(120.630, 24.155), 4326), '台中市南屯區'),
('周六', ST_SetSRID(ST_MakePoint(120.750, 24.185), 4326), '台中市南屯區')
ON CONFLICT DO NOTHING;