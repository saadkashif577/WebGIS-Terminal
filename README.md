# Group 14: Islamabad Water Supply and Distribution Web GIS

A PostGIS, Express, and Leaflet application for visualizing Islamabad water infrastructure,
service areas, and distribution networks.

## Project structure

- `.env.example` - local PostgreSQL settings template
- `server.js` - Express server and REST API
- `public/` - Leaflet map, controls, and styles
- `data/islamabad_water_supply.geojson` - demonstration facility points
- `sql/schema.sql` - PostGIS tables and spatial indexes
- `sql/seed.sql` - synthetic facility, service-area, and network data
- `documents/` - project reports and guides

For a detailed explanation of the architecture, database, APIs, setup, execution,
testing, and troubleshooting, see
[FA23-BRG-014_Project_Guide.md](documents/FA23-BRG-014_Project_Guide.md).

## Spatial queries

The API demonstrates:

- `ST_Distance` - calculate distance to a selected map point
- `ST_DWithin` - find facilities within 3 km
- `ST_Intersects` - find service areas intersecting the current map view

## Setup

1. Copy `.env.example` to `.env` and set the local PostgreSQL password.
2. Create a database named `islamabad_water_gis`.
3. Run `sql/schema.sql`, then `sql/seed.sql`, in the database query tool.
4. Run `npm install`.
5. Run `npm start`.
6. Open `http://localhost:3000`.

The data is synthetic demonstration data and is not an official utility inventory.
