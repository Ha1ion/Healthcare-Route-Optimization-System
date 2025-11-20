CREATE EXTENSION IF NOT EXISTS postgis;

-- ==============
-- REGION TABLE
-- ==============
CREATE TABLE regions (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    geom GEOMETRY(POLYGON, 4326) NOT NULL
);
CREATE INDEX idx_regions_geom ON regions USING GIST (geom);

-- ==============
-- PATIENT TABLE
-- ==============
CREATE TABLE patients (
    id SERIAL PRIMARY KEY,
    name TEXT,
    condition TEXT,
    geom GEOMETRY(POINT, 4326) NOT NULL,
    region_id INTEGER REFERENCES regions(id)
);
CREATE INDEX idx_patients_geom ON patients USING GIST (geom);

-- ==============
-- DOCTOR TABLE
-- ==============
CREATE TABLE doctors (
    id SERIAL PRIMARY KEY,
    name TEXT,
    specialty TEXT,
    region_id INTEGER REFERENCES regions(id)
);

-- ==============
-- PATROL CAR TABLE
-- ==============
CREATE TABLE patrol_cars (
    id SERIAL PRIMARY KEY,
    name TEXT,
    status TEXT DEFAULT 'idle',
    geom GEOMETRY(POINT, 4326) NOT NULL,
    region_id INTEGER REFERENCES regions(id)
);
CREATE INDEX idx_patrol_geom ON patrol_cars USING GIST (geom);

-- ==============
-- APPOINTMENTS
-- ==============
CREATE TABLE appointments (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER REFERENCES patients(id),
    doctor_id INTEGER REFERENCES doctors(id),
    region_id INTEGER REFERENCES regions(id),
    scheduled_time TIMESTAMPTZ NOT NULL,
    status TEXT DEFAULT 'scheduled'
);

