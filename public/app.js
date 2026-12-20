const map = L.map("map").setView([33.6844, 73.0479], 12);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);
L.control.scale({ imperial: false }).addTo(map);

const status = document.getElementById("status");
const queryStatus = document.getElementById("query-status");
const queryButtons = document.querySelectorAll(".actions button:not(#clear-button)");
const queryLayer = L.featureGroup().addTo(map);
let selectedPoint = L.latLng(33.6844, 73.0479);
let selectedMarker = null;

function setStatus(text, state) {
  status.textContent = text;
  status.dataset.state = state;
}

function setResult(text, isError = false) {
  queryStatus.textContent = text;
  queryStatus.classList.toggle("error", isError);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function facilityColor(type) {
  if (type === "Reservoir") return "#2667ff";
  if (type === "Treatment Plant") return "#00a878";
  if (type === "Tube Well") return "#f59e0b";
  return "#c026d3";
}

function popupHtml(properties) {
  const distance = properties.distance_m
    ? `<br>Distance: ${escapeHtml(properties.distance_m)} m`
    : "";

  return `
    <strong>${escapeHtml(properties.name)}</strong><br>
    Type: ${escapeHtml(properties.facility_type)}<br>
    Sector: ${escapeHtml(properties.sector)}<br>
    Capacity: ${escapeHtml(properties.capacity)}<br>
    Status: ${escapeHtml(properties.status)}${distance}
  `;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "The request failed.");
  }
  return response.json();
}

async function runQuery(button, task) {
  button.classList.add("busy");
  button.disabled = true;
  try {
    await task();
  } catch (error) {
    setResult(error.message, true);
  } finally {
    button.classList.remove("busy");
    button.disabled = false;
  }
}

async function loadMapData() {
  try {
    const [facilities, areas, infrastructure] = await Promise.all([
      fetchJson("/api/facilities"),
      fetchJson("/api/service-areas"),
      fetchJson("/api/infrastructure")
    ]);

    const areaLayer = L.geoJSON(areas, {
      style: {
        color: "#6d28d9",
        fillColor: "#8b5cf6",
        fillOpacity: 0.16,
        weight: 2
      },
      onEachFeature: (feature, layer) => {
        const area = feature.properties;
        layer.bindPopup(`
          <strong>${escapeHtml(area.name)}</strong><br>
          Sector: ${escapeHtml(area.sector)}<br>
          Population: ${escapeHtml(area.population)}
        `);
        layer.on({
          mouseover: () => layer.setStyle({ fillOpacity: 0.3 }),
          mouseout: () => layer.setStyle({ fillOpacity: 0.16 })
        });
      }
    }).addTo(map);

    const pipeLayer = L.geoJSON(infrastructure, {
      style: (feature) => ({
        color: feature.properties.network_type === "Main" ? "#176b87" : "#38bdf8",
        weight: feature.properties.network_type === "Main" ? 5 : 3
      }),
      onEachFeature: (feature, layer) => {
        const line = feature.properties;
        layer.bindPopup(`
          <strong>${escapeHtml(line.name)}</strong><br>
          Network: ${escapeHtml(line.network_type)}<br>
          Diameter: ${escapeHtml(line.diameter_mm)} mm
        `);
      }
    }).addTo(map);

    const facilityLayer = L.geoJSON(facilities, {
      pointToLayer: (feature, latlng) => L.circleMarker(latlng, {
        radius: 8,
        color: "#ffffff",
        weight: 2,
        fillColor: facilityColor(feature.properties.facility_type),
        fillOpacity: 0.95
      }),
      onEachFeature: (feature, layer) => layer.bindPopup(popupHtml(feature.properties))
    }).addTo(map);

    L.control.layers(null, {
      "Facilities": facilityLayer,
      "Service areas": areaLayer,
      "Pipelines": pipeLayer
    }).addTo(map);

    map.fitBounds(facilityLayer.getBounds(), { padding: [20, 20] });
    queryButtons.forEach((button) => (button.disabled = false));
    setStatus(`${facilities.features.length} facilities loaded from PostGIS`, "ok");
  } catch (error) {
    console.error(error);
    setStatus("Database unavailable. Check the setup and .env file.", "error");
  }
}

function setSelectedPoint(latlng) {
  selectedPoint = latlng;
  if (selectedMarker) map.removeLayer(selectedMarker);
  selectedMarker = L.marker(latlng).addTo(map);
  setResult(`Selected point: ${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}.`);
}

function clearQueryResults() {
  queryLayer.clearLayers();
  if (selectedMarker) {
    map.removeLayer(selectedMarker);
    selectedMarker = null;
  }
  setResult("Results cleared.");
}

function showFacilities(data, radius) {
  queryLayer.clearLayers();
  const layer = L.geoJSON(data, {
    pointToLayer: (feature, latlng) => L.circleMarker(latlng, {
      radius,
      color: "#ffffff",
      fillColor: facilityColor(feature.properties?.facility_type),
      fillOpacity: 0.9
    }),
    onEachFeature: (feature, item) => item.bindPopup(popupHtml(feature.properties))
  }).addTo(queryLayer);
  return layer;
}

async function findNearest() {
  const feature = await fetchJson(
    `/api/nearest?lon=${selectedPoint.lng}&lat=${selectedPoint.lat}`
  );
  queryLayer.clearLayers();
  L.geoJSON(feature, {
    pointToLayer: (item, latlng) => L.circleMarker(latlng, {
      radius: 11,
      color: "#111827",
      fillColor: "#facc15",
      fillOpacity: 1
    }),
    onEachFeature: (item, layer) => layer.bindPopup(popupHtml(item.properties))
  }).addTo(queryLayer);
  setResult(`Nearest facility: ${feature.properties.name} (${feature.properties.distance_m} m).`);
}

async function findWithin() {
  const data = await fetchJson(
    `/api/within?lon=${selectedPoint.lng}&lat=${selectedPoint.lat}&distance_m=3000`
  );
  showFacilities(data, 9);
  L.circle(selectedPoint, {
    radius: 3000,
    color: "#176b87",
    weight: 1,
    dashArray: "6",
    fillOpacity: 0.05
  }).addTo(queryLayer);
  setResult(`ST_DWithin found ${data.features.length} facility(s) within 3 km.`);
}

async function findIntersections() {
  const bounds = map.getBounds();
  const bbox = [
    bounds.getWest(),
    bounds.getSouth(),
    bounds.getEast(),
    bounds.getNorth()
  ].join(",");

  const data = await fetchJson(`/api/intersects?bbox=${bbox}`);
  queryLayer.clearLayers();
  L.geoJSON(data, {
    style: {
      color: "#dc2626",
      fillColor: "#fb7185",
      fillOpacity: 0.25,
      weight: 3
    }
  }).addTo(queryLayer);
  setResult(`ST_Intersects found ${data.features.length} service area(s) in the current view.`);
}

map.on("click", (event) => setSelectedPoint(event.latlng));

[
  ["nearest-button", findNearest],
  ["within-button", findWithin],
  ["intersects-button", findIntersections]
].forEach(([id, task]) => {
  const button = document.getElementById(id);
  button.addEventListener("click", () => runQuery(button, task));
});
document.getElementById("clear-button").addEventListener("click", clearQueryResults);

loadMapData();
