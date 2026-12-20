CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS water_facilities (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    facility_type VARCHAR(40) NOT NULL CHECK (
        facility_type IN ('Reservoir', 'Treatment Plant', 'Tube Well', 'Distribution Point')
    ),
    sector TEXT NOT NULL,
    capacity TEXT NOT NULL,
    status VARCHAR(30) NOT NULL,
    geom GEOMETRY(Point, 4326) NOT NULL
);

CREATE TABLE IF NOT EXISTS water_service_areas (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    sector TEXT NOT NULL,
    population INTEGER NOT NULL,
    geom GEOMETRY(Polygon, 4326) NOT NULL
);

CREATE TABLE IF NOT EXISTS water_infrastructure (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    network_type VARCHAR(40) NOT NULL,
    diameter_mm INTEGER NOT NULL,
    geom GEOMETRY(LineString, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_water_facilities_geom
    ON water_facilities USING GIST (geom);

CREATE INDEX IF NOT EXISTS idx_water_service_areas_geom
    ON water_service_areas USING GIST (geom);

CREATE INDEX IF NOT EXISTS idx_water_infrastructure_geom
    ON water_infrastructure USING GIST (geom);
