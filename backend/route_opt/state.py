import time
from config import DEPOT_COORD

state = {
    'patients': [],
    'cars': [],
    'routes': None,
    'car_positions': [],
    'car_seq_positions': [],
    'car_progress': [],
    'last_update': time.time(),
    'running': True,
    'sim_time': time.time(),
    'time_scale': 120.0,
    'car_wait_until': [],      # kapan boleh jalan lagi (habis 20 menit di pasien)
    'served_nodes': [],        # set node index yang sudah dikunjungi per mobil
    'plan_start_times': [],    # waktu mulai RENCANA rute per mobil
    'etas': {},   
    'eta_base_speed_kmh': 10.0,    # kecepatan rata-rata utk perhitungan ETA
    'eta_safety_factor': 1.8,   
    'eta_stop_buffer_sec': 5 * 60,   # semua waktu perjalanan dikali 1.3 biar agak aman
    'service_time_sec': 20 * 60, 
    'max_critical_per_car' : 5,
    'crit_distance_penalty_km':3.0, # 20 menit per pasien, kalau mau diubah gampang             # ETA rencana per mobil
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
