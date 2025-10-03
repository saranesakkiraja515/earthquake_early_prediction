from flask import Flask, jsonify, render_template, send_from_directory
from flask_cors import CORS
import requests
import pandas as pd
from datetime import datetime
import json
import os

app = Flask(__name__)
CORS(app)

# -------------------- Load Local Data --------------------
# Historical data
historical_path = os.path.join("data", "earthquake_historical.csv")
historical_data = pd.read_csv(historical_path) if os.path.exists(historical_path) else None

# High-risk zones GeoJSON
high_risk_path = os.path.join("data", "high_risk_zones.geojson")
high_risk_zones = None
if os.path.exists(high_risk_path):
    with open(high_risk_path) as f:
        try:
            high_risk_zones = json.load(f)
        except json.JSONDecodeError:
            high_risk_zones = None

# -------------------- API: Real-Time Earthquakes --------------------
@app.route('/api/earthquakes')
def get_earthquakes():
    """
    Fetches real-time earthquake data from USGS (past day).
    """
    url = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson'
    response = requests.get(url)
    data = response.json()
    
    earthquakes = []
    for feature in data.get('features', []):
        prop = feature['properties']
        geom = feature['geometry']
        earthquakes.append({
            'place': prop.get('place', 'Unknown'),
            'magnitude': prop.get('mag', 0),
            'time': datetime.utcfromtimestamp(prop['time'] / 1000).strftime('%Y-%m-%d %H:%M:%S'),
            'lat': geom['coordinates'][1],
            'lon': geom['coordinates'][0],
            'depth': geom['coordinates'][2]
        })
    
    return jsonify(earthquakes)

# -------------------- API: Historical Earthquakes --------------------
@app.route('/api/historical')
def get_historical():
    """
    Serves earthquake historical dataset (CSV).
    """
    if historical_data is not None:
        records = historical_data.to_dict(orient="records")
        return jsonify(records)
    return jsonify([])

# -------------------- Serve High-Risk Zones --------------------
@app.route('/data/<path:filename>')
def serve_data(filename):
    """
    Serves geojson files (like high_risk_zones.geojson).
    """
    return send_from_directory("data", filename)

# -------------------- Frontend --------------------
@app.route('/')
def index():
    return render_template('index.html')

# -------------------- Run --------------------
if __name__ == '__main__':
    app.run(debug=True)
