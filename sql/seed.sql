TRUNCATE TABLE water_facilities RESTART IDENTITY;
TRUNCATE TABLE water_service_areas RESTART IDENTITY;
TRUNCATE TABLE water_infrastructure RESTART IDENTITY;

INSERT INTO water_facilities
    (name, facility_type, sector, capacity, status, geom)
VALUES
    ('Sangjani Reservoir', 'Reservoir', 'Sangjani', '12 MGD', 'Operational', ST_SetSRID(ST_MakePoint(72.9130, 33.6485), 4326)),
    ('Islamabad Treatment Plant', 'Treatment Plant', 'Sector H-8', '40 MGD', 'Operational', ST_SetSRID(ST_MakePoint(73.0420, 33.6660), 4326)),
    ('G-9 Tube Well', 'Tube Well', 'Sector G-9', '1.2 MGD', 'Operational', ST_SetSRID(ST_MakePoint(73.0305, 33.6890), 4326)),
    ('F-10 Distribution Point', 'Distribution Point', 'Sector F-10', '2.0 MGD', 'Operational', ST_SetSRID(ST_MakePoint(73.0125, 33.7020), 4326)),
    ('G-11 Reservoir', 'Reservoir', 'Sector G-11', '8 MGD', 'Operational', ST_SetSRID(ST_MakePoint(72.9850, 33.6730), 4326)),
    ('I-8 Tube Well', 'Tube Well', 'Sector I-8', '1.0 MGD', 'Maintenance', ST_SetSRID(ST_MakePoint(73.0750, 33.6715), 4326)),
    ('Blue Area Distribution Point', 'Distribution Point', 'Blue Area', '3.5 MGD', 'Operational', ST_SetSRID(ST_MakePoint(73.0650, 33.7160), 4326)),
    ('Rawal Dam Treatment Plant', 'Treatment Plant', 'Rawal Dam', '32 MGD', 'Operational', ST_SetSRID(ST_MakePoint(73.1190, 33.6940), 4326)),
    ('Bhara Kahu Tube Well', 'Tube Well', 'Bhara Kahu', '0.8 MGD', 'Operational', ST_SetSRID(ST_MakePoint(73.1590, 33.7390), 4326)),
    ('Dhok Kala Khan Reservoir', 'Reservoir', 'Dhok Kala Khan', '6 MGD', 'Operational', ST_SetSRID(ST_MakePoint(73.0750, 33.6260), 4326)),
    ('Tarnol Distribution Point', 'Distribution Point', 'Tarnol', '1.5 MGD', 'Operational', ST_SetSRID(ST_MakePoint(72.9430, 33.7490), 4326)),
    ('Korang Town Tube Well', 'Tube Well', 'Korang Town', '0.9 MGD', 'Maintenance', ST_SetSRID(ST_MakePoint(73.1390, 33.6810), 4326));

INSERT INTO water_service_areas
    (name, sector, population, geom)
VALUES
    ('North Islamabad Service Area', 'G-11 to F-10', 145000,
        ST_GeomFromText('POLYGON((72.970 33.660, 73.025 33.660, 73.025 33.725, 72.970 33.725, 72.970 33.660))', 4326)),
    ('Central Islamabad Service Area', 'G-9 to Blue Area', 210000,
        ST_GeomFromText('POLYGON((73.020 33.680, 73.080 33.680, 73.080 33.735, 73.020 33.735, 73.020 33.680))', 4326)),
    ('East Islamabad Service Area', 'I-8 to Rawal Dam', 170000,
        ST_GeomFromText('POLYGON((73.065 33.625, 73.135 33.625, 73.135 33.705, 73.065 33.705, 73.065 33.625))', 4326)),
    ('South Islamabad Service Area', 'Dhok Kala Khan', 98000,
        ST_GeomFromText('POLYGON((73.045 33.600, 73.105 33.600, 73.105 33.650, 73.045 33.650, 73.045 33.600))', 4326));

INSERT INTO water_infrastructure
    (name, network_type, diameter_mm, geom)
VALUES
    ('Sangjani Main Trunk', 'Main', 900,
        ST_GeomFromText('LINESTRING(72.913 33.6485, 72.950 33.665, 72.985 33.673)', 4326)),
    ('H-8 Main Trunk', 'Main', 750,
        ST_GeomFromText('LINESTRING(73.042 33.666, 73.055 33.690, 73.065 33.716)', 4326)),
    ('G-9 Distribution Line', 'Distribution', 300,
        ST_GeomFromText('LINESTRING(73.0305 33.689, 73.020 33.698, 73.0125 33.702)', 4326)),
    ('Rawal Dam Main Trunk', 'Main', 800,
        ST_GeomFromText('LINESTRING(73.119 33.694, 73.100 33.683, 73.075 33.6715)', 4326)),
    ('Bhara Kahu Distribution Line', 'Distribution', 250,
        ST_GeomFromText('LINESTRING(73.159 33.739, 73.145 33.718, 73.119 33.694)', 4326)),
    ('Korang Town Distribution Line', 'Distribution', 280,
        ST_GeomFromText('LINESTRING(73.139 33.681, 73.125 33.655, 73.075 33.626)', 4326));
