#!/usr/bin/env python3
"""Parfyum Shop — umumiy ma'lumotlar API serveri"""
from flask import Flask, request, jsonify
import json, os, threading

app = Flask(__name__)
DATA_FILE = '/var/www/parfyum/data.json'
lock = threading.Lock()

DEMO = {
    "products": [
        {"id":"p01","name":"Chanel No. 5","brand":"Chanel","type":"parfyum","volume":100,"costPrice":580000,"sellPrice":950000,"stock":8,"minStock":3,"createdAt":1700000000000},
        {"id":"p02","name":"Dior Sauvage","brand":"Dior","type":"edt","volume":100,"costPrice":420000,"sellPrice":680000,"stock":15,"minStock":5,"createdAt":1700000001000},
        {"id":"p03","name":"YSL Black Opium","brand":"YSL","type":"parfyum","volume":90,"costPrice":390000,"sellPrice":620000,"stock":10,"minStock":3,"createdAt":1700000002000},
        {"id":"p04","name":"Gucci Bloom","brand":"Gucci","type":"edt","volume":100,"costPrice":350000,"sellPrice":560000,"stock":7,"minStock":3,"createdAt":1700000003000},
        {"id":"p05","name":"Lancôme La Vie Est Belle","brand":"Lancôme","type":"parfyum","volume":75,"costPrice":480000,"sellPrice":750000,"stock":5,"minStock":2,"createdAt":1700000004000},
        {"id":"p06","name":"Versace Eros","brand":"Versace","type":"edt","volume":100,"costPrice":280000,"sellPrice":450000,"stock":12,"minStock":5,"createdAt":1700000005000},
        {"id":"p07","name":"Viktor&Rolf Flowerbomb","brand":"Viktor&Rolf","type":"parfyum","volume":50,"costPrice":520000,"sellPrice":820000,"stock":4,"minStock":2,"createdAt":1700000006000},
        {"id":"p08","name":"Carolina Herrera Good Girl","brand":"Carolina Herrera","type":"parfyum","volume":80,"costPrice":460000,"sellPrice":720000,"stock":6,"minStock":3,"createdAt":1700000007000},
        {"id":"p09","name":"Narciso Rodriguez For Her","brand":"Narciso Rodriguez","type":"edt","volume":100,"costPrice":310000,"sellPrice":490000,"stock":9,"minStock":3,"createdAt":1700000008000},
        {"id":"p10","name":"Paco Rabanne 1 Million","brand":"Paco Rabanne","type":"edt","volume":100,"costPrice":340000,"sellPrice":540000,"stock":7,"minStock":3,"createdAt":1700000009000},
        {"id":"p11","name":"Hugo Boss Bottled","brand":"Hugo Boss","type":"edt","volume":100,"costPrice":220000,"sellPrice":360000,"stock":11,"minStock":5,"createdAt":1700000010000},
        {"id":"p12","name":"Burberry Her","brand":"Burberry","type":"edt","volume":100,"costPrice":380000,"sellPrice":600000,"stock":2,"minStock":3,"createdAt":1700000011000},
        {"id":"p13","name":"Nivea Intensive Body Lotion","brand":"Nivea","type":"losyon","volume":400,"costPrice":28000,"sellPrice":48000,"stock":20,"minStock":8,"createdAt":1700000012000},
        {"id":"p14","name":"L'Occitane Shea Butter","brand":"L'Occitane","type":"krem","volume":150,"costPrice":180000,"sellPrice":290000,"stock":8,"minStock":3,"createdAt":1700000013000},
        {"id":"p15","name":"Dove Nourishing Body Cream","brand":"Dove","type":"krem","volume":300,"costPrice":38000,"sellPrice":62000,"stock":15,"minStock":6,"createdAt":1700000014000},
    ],
    "sales": [],
    "stockins": [],
    "expenses": [],
    "customers": [],
    "payments": []
}

def load():
    with lock:
        if not os.path.exists(DATA_FILE):
            with open(DATA_FILE, 'w') as f:
                json.dump(DEMO, f, ensure_ascii=False, indent=2)
            return DEMO.copy()
        with open(DATA_FILE) as f:
            return json.load(f)

def save(data):
    with lock:
        with open(DATA_FILE, 'w') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

@app.route('/api/data', methods=['GET'])
def get_data():
    return jsonify(load())

@app.route('/api/data', methods=['POST'])
def set_data():
    save(request.get_json(force=True))
    return jsonify({'ok': True})

@app.route('/api/health')
def health():
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5050, debug=False)
