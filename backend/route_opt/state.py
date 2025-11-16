import time
from .config import DEPOT_COORD

state = {
    'patients': [],
    'cars': [],
    'routes': None,
    'car_positions': [],
    'car_seq_positions': [],
    'car_progress': [],
    'last_update': time.time(),
    'running': True,
    'traffic_model': 'best_guess',  # kalau kamu sudah tambahkan
    'use_api': True,
    'served_nodes': []              # ← list of set, per car
}



def generate_mock_patients(num=12, center=DEPOT_COORD, spread_km=8):
    import random, math
    lst = []
    for i in range(num):
        angle = random.random() * 360
        dist = random.random() * spread_km
        dlat = dist / 111.0 * math.cos(math.radians(angle))
        dlon = dist / (111.0 * abs(math.cos(math.radians(center[0]))) + 1e-6) * math.sin(math.radians(angle))
        lat = center[0] + dlat
        lon = center[1] + dlon
        emergency = random.choices(['normal','urgent','critical'], weights=[0.7,0.2,0.1])[0]
        lst.append({'id': i, 'location': (lat, lon), 'emergency': emergency})
    return lst

def generate_mock_cars(num=6, depot=DEPOT_COORD):
    lst = []
    for i in range(num):
        lst.append({'id': i, 'location': depot, 'staff': [f'Dr_{i}', f'Nurse_{i}']})
    return lst
