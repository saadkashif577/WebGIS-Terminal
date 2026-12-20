require("dotenv").config();

const express = require("express");
const path = require("path");
const { Pool } = require("pg");

const app = express();
const port = Number(process.env.PORT) || 3000;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || "islamabad_water_gis",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres"
});

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

app.get("/api/db-status", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT current_database() AS database_name, PostGIS_Full_Version() AS postgis_version"
    );

    res.json({
      status: "connected",
      database: result.rows[0].database_name,
      postgis: result.rows[0].postgis_version
    });
  } catch (error) {
    console.error("Database check failed:", error.message);
    res.status(503).json({ status: "not connected", error: "PostgreSQL/PostGIS is not ready." });
  }
});

app.get("/api/facilities", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        facility_type,
        sector,
        capacity,
        status,
        ST_AsGeoJSON(geom)::json AS geometry
      FROM water_facilities
      ORDER BY id;
    `);

    const features = result.rows.map((row) => ({
      type: "Feature",
      geometry: row.geometry,
      properties: {
        id: row.id,
        name: row.name,
        facility_type: row.facility_type,
        sector: row.sector,
        capacity: row.capacity,
        status: row.status
      }
    }));

    res.json({ type: "FeatureCollection", features });
  } catch (error) {
    console.error("Facility query failed:", error.message);
    res.status(503).json({ error: "Could not load water facilities. Check the database setup." });
  }
});

app.get("/api/service-areas", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, sector, population, ST_AsGeoJSON(geom)::json AS geometry
      FROM water_service_areas
      ORDER BY id;
    `);

    res.json({
      type: "FeatureCollection",
      features: result.rows.map((row) => ({
        type: "Feature",
        geometry: row.geometry,
        properties: {
          id: row.id,
          name: row.name,
          sector: row.sector,
          population: row.population
        }
      }))
    });
  } catch (error) {
    console.error("Service area query failed:", error.message);
    res.status(503).json({ error: "Could not load service areas." });
  }
});

app.get("/api/infrastructure", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, network_type, diameter_mm, ST_AsGeoJSON(geom)::json AS geometry
      FROM water_infrastructure
      ORDER BY id;
    `);

    res.json({
      type: "FeatureCollection",
      features: result.rows.map((row) => ({
        type: "Feature",
        geometry: row.geometry,
        properties: {
          id: row.id,
          name: row.name,
          network_type: row.network_type,
          diameter_mm: row.diameter_mm
        }
      }))
    });
  } catch (error) {
    console.error("Infrastructure query failed:", error.message);
    res.status(503).json({ error: "Could not load infrastructure." });
  }
});

app.get("/api/nearest", async (req, res) => {
  const lon = Number(req.query.lon);
  const lat = Number(req.query.lat);

  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    return res.status(400).json({ error: "lon and lat must be valid numbers." });
  }

  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        facility_type,
        sector,
        capacity,
        status,
        ST_Distance(
          geom::geography,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
        ) AS distance_m,
        ST_AsGeoJSON(geom)::json AS geometry
      FROM water_facilities
      ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)
      LIMIT 1;
    `, [lon, lat]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No water facility found." });
    }

    const row = result.rows[0];
    res.json({
      type: "Feature",
      geometry: row.geometry,
      properties: {
        id: row.id,
        name: row.name,
        facility_type: row.facility_type,
        sector: row.sector,
        capacity: row.capacity,
        status: row.status,
        distance_m: Math.round(Number(row.distance_m))
      }
    });
  } catch (error) {
    console.error("Nearest facility query failed:", error.message);
    res.status(503).json({ error: "Nearest-facility query failed." });
  }
});

app.get("/api/within", async (req, res) => {
  const lon = Number(req.query.lon);
  const lat = Number(req.query.lat);
  const distance = Number(req.query.distance_m) || 3000;

  if (!Number.isFinite(lon) || !Number.isFinite(lat) || distance <= 0) {
    return res.status(400).json({ error: "lon, lat, and distance_m must be valid." });
  }

  try {
    const result = await pool.query(`
      SELECT id, name, facility_type, sector, capacity, status,
             ST_Distance(
               geom::geography,
               ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
             ) AS distance_m,
             ST_AsGeoJSON(geom)::json AS geometry
      FROM water_facilities
      WHERE ST_DWithin(
        geom::geography,
        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
        $3
      )
      ORDER BY distance_m;
    `, [lon, lat, distance]);

    res.json({
      type: "FeatureCollection",
      features: result.rows.map((row) => ({
        type: "Feature",
        geometry: row.geometry,
        properties: {
          id: row.id,
          name: row.name,
          facility_type: row.facility_type,
          sector: row.sector,
          capacity: row.capacity,
          status: row.status,
          distance_m: Math.round(Number(row.distance_m))
        }
      }))
    });
  } catch (error) {
    console.error("ST_DWithin query failed:", error.message);
    res.status(503).json({ error: "Within-distance query failed." });
  }
});

app.get("/api/intersects", async (req, res) => {
  const bbox = String(req.query.bbox || "").split(",").map(Number);
  if (bbox.length !== 4 || bbox.some((value) => !Number.isFinite(value))) {
    return res.status(400).json({ error: "bbox must be minLon,minLat,maxLon,maxLat." });
  }

  try {
    const result = await pool.query(`
      SELECT id, name, sector, population, ST_AsGeoJSON(geom)::json AS geometry
      FROM water_service_areas
      WHERE ST_Intersects(
        geom,
        ST_MakeEnvelope($1, $2, $3, $4, 4326)
      )
      ORDER BY id;
    `, bbox);

    res.json({
      type: "FeatureCollection",
      features: result.rows.map((row) => ({
        type: "Feature",
        geometry: row.geometry,
        properties: {
          id: row.id,
          name: row.name,
          sector: row.sector,
          population: row.population
        }
      }))
    });
  } catch (error) {
    console.error("ST_Intersects query failed:", error.message);
    res.status(503).json({ error: "Intersection query failed." });
  }
});

app.listen(port, () => {
  console.log(`Islamabad Water Supply app listening on port ${port}`);
});
