// -------------------- Map Setup --------------------
let map = L.map('map', {
    fullscreenControl: true
}).setView([20, 0], 2);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: 'Map data © OpenStreetMap contributors'
}).addTo(map);

// Layers
let earthquakeLayer = L.layerGroup().addTo(map);
let heatLayer = null;
let allEarthquakes = [];

// -------------------- Fetch Earthquakes --------------------
async function fetchEarthquakes() {
    try {
        const response = await fetch('/api/earthquakes');
        const data = await response.json();
        allEarthquakes = data;
        plotEarthquakes(allEarthquakes);
        updateMagnitudeChart(allEarthquakes);
        updateTimeChart(allEarthquakes);
    } catch (err) {
        console.error("Error fetching earthquakes:", err);
    }
}

// -------------------- Plot Earthquakes --------------------
function plotEarthquakes(data) {
    earthquakeLayer.clearLayers();
    if (heatLayer) map.removeLayer(heatLayer);

    data.forEach(eq => {
        if (!eq.lat || !eq.lon) return;

        let color = eq.magnitude >= 5 ? 'red' : eq.magnitude >= 3 ? 'orange' : 'yellow';
        let radius = eq.magnitude * 5000;

        let circle = L.circle([eq.lat, eq.lon], {
            color: color,
            fillColor: color,
            fillOpacity: 0.5,
            radius: radius
        }).bindPopup(`
            <b>${eq.place}</b><br>
            Magnitude: ${eq.magnitude}<br>
            Depth: ${eq.depth} km<br>
            Time: ${new Date(eq.time).toLocaleString()}
        `);

        earthquakeLayer.addLayer(circle);
    });
}

// -------------------- Filters --------------------
document.getElementById('applyFilters').onclick = () => {
    const minMag = parseFloat(document.getElementById('minMag').value) || 0;
    const maxMag = parseFloat(document.getElementById('maxMag').value) || 10;

    const filtered = allEarthquakes.filter(eq =>
        eq.magnitude >= minMag && eq.magnitude <= maxMag
    );

    plotEarthquakes(filtered);
    updateMagnitudeChart(filtered);
    updateTimeChart(filtered);
};

// -------------------- Heatmap Toggle --------------------
function toggleHeatmap() {
    if (heatLayer) {
        map.removeLayer(heatLayer);
        heatLayer = null;
    } else {
        const heatData = allEarthquakes.map(eq => [eq.lat, eq.lon, eq.magnitude]);
        heatLayer = L.heatLayer(heatData, { radius: 25, blur: 15, maxZoom: 7 }).addTo(map);
    }
}

// -------------------- Geolocation --------------------
document.getElementById('locateMe').onclick = () => {
    map.locate({ setView: true, maxZoom: 6 });
};

map.on('locationfound', e => {
    L.marker(e.latlng).addTo(map)
        .bindPopup("📍 You are here").openPopup();
});

// -------------------- Charts --------------------
let magChart = null;
let timeChart = null;

function updateMagnitudeChart(data) {
    const counts = [0, 0, 0, 0, 0];
    data.forEach(eq => {
        const m = eq.magnitude;
        if (m < 3) counts[0]++;
        else if (m < 4) counts[1]++;
        else if (m < 5) counts[2]++;
        else if (m < 6) counts[3]++;
        else counts[4]++;
    });

    const ctx = document.getElementById('magnitudeChart').getContext('2d');
    if (magChart) magChart.destroy();
    magChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['<3', '3-4', '4-5', '5-6', '>6'],
            datasets: [{
                label: 'Earthquakes',
                data: counts,
                backgroundColor: 'rgba(255,99,132,0.5)'
            }]
        },
        options: { responsive: true, plugins: { legend: { display: false } } }
    });
}

function updateTimeChart(data) {
    const grouped = {};
    data.forEach(eq => {
        const date = new Date(eq.time).toLocaleDateString();
        grouped[date] = (grouped[date] || 0) + 1;
    });

    const labels = Object.keys(grouped);
    const values = Object.values(grouped);

    const ctx = document.getElementById('timeChart').getContext('2d');
    if (timeChart) timeChart.destroy();
    timeChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Quakes per Day',
                data: values,
                borderColor: 'blue',
                backgroundColor: 'rgba(0,123,255,0.3)',
                fill: true
            }]
        },
        options: { responsive: true }
    });
}

// -------------------- Initial Fetch & Refresh --------------------
fetchEarthquakes();
setInterval(fetchEarthquakes, 300000); // refresh every 5 minutes
