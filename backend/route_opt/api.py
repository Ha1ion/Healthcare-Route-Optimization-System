from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .state import state, generate_mock_patients, generate_mock_cars
from .utils import cached_distance_matrix, cached_directions, haversine_km
from .solver import solve_vrp
from .config import DEPOT_COORD
from .models import PatientBatchRequest
import time
import threading
from pydantic import BaseModel

'''
Masih pakai 1 mobil saja, mobil belum bisa bergerak
'''

app = FastAPI(title="VRP Simulator API")

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

class RebuildRequest(BaseModel):
    use_api: bool = True
    num_cars: int = 6
    num_patients: int = 12
    traffic_model: str = "best_guess"   # "best_guess" | "pessimistic" | "optimistic"

class EmergencyRequest(BaseModel):
    lat: float
    lon: float
    level: str = "critical"

# -----------------------------
# Endpoints
# -----------------------------
@app.get("/status")
def status():
    return {
        "patients": len(state['patients']),
        "cars": len(state['cars']),
        "routes_ready": state['routes'] is not None,
        "last_update": state['last_update']
    }

@app.get("/state")
def get_state():
    return state

@app.post("/rebuild_routes")
def rebuild_routes(req: RebuildRequest):
    num_cars = req.num_cars
    num_patients = req.num_patients
    use_api = req.use_api
    traffic_model = req.traffic_model

    print(
        f"🧱 Rebuilding routes — cars={num_cars}, patients={num_patients}, "
        f"use_api={use_api}, traffic_model={traffic_model}"
    )

    state['patients'] = generate_mock_patients(num_patients)
    state['cars'] = generate_mock_cars(num_cars)
    state['routes'] = None
    state['car_positions'] = []
    state['car_seq_positions'] = []
    state['car_progress'] = [0] * num_cars
    state['served_nodes'] = [set() for _ in range(num_cars)]
    state['last_update'] = time.time()
    state['traffic_model'] = traffic_model      # <--- simpan
    state['use_api'] = use_api                  # <--- simpan

    update_routes(num_cars=num_cars)
    return {"routes": state['routes'], "ok": True}

@app.post("/set_patients_and_build_routes")
def set_patients_and_build_routes(req: PatientBatchRequest):
    """
    Dipanggil oleh backend utama:
    - Mengirim daftar pasien dalam bentuk JSON
    - Mengatur jumlah mobil
    - Mengatur pengaturan traffic (use_api + traffic_model)
    - Langsung hitung ulang rute berdasarkan pasien tersebut
    """
    try:
        num_cars = req.num_cars
        use_api = req.use_api
        traffic_model = req.traffic_model   # <--- AMBIL DARI REQUEST

        # Konversi input ke format internal state
        patients = []
        for p in req.patients:
            patients.append({
                "id": p.id,
                "location": (p.lat, p.lon),
                "emergency": p.emergency
            })

        state['patients'] = patients
        state['cars'] = generate_mock_cars(num_cars)  # sementara mobil masih dummy di depot
        state['routes'] = None
        state['car_positions'] = []
        state['car_seq_positions'] = []
        state['car_progress'] = [0] * num_cars
        state['served_nodes'] = [set() for _ in range(num_cars)]
        state['last_update'] = time.time()
        state['depot'] = DEPOT_COORD

        # 🔴 BAGIAN PENTING: simpan setting traffic ke state
        state['traffic_model'] = traffic_model    # <---
        state['use_api'] = use_api                # <---

        # Hitung rute (nanti update_routes akan baca traffic_model & use_api dari state)
        update_routes(num_cars=num_cars)

        return {
            "ok": True,
            "num_cars": num_cars,
            "num_patients": len(patients),
            "routes": state['routes']
        }
    except Exception as e:
        import traceback
        print("set_patients_and_build_routes() error:", traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/add_emergency")
def add_emergency(req: EmergencyRequest):
    new_id = len(state['patients'])
    new_patient = {
        "id": new_id,
        "location": (req.lat, req.lon),
        "emergency": req.level
    }
    state['patients'].append(new_patient)

    # cari mobil terdekat dari posisi saat ini
    from .utils import haversine_km
    car_positions = state.get("car_positions", [])
    if not car_positions:
        raise HTTPException(status_code=400, detail="No cars available")

    distances = [haversine_km(car_pos, new_patient["location"]) for car_pos in car_positions]
    nearest_car_index = distances.index(min(distances))

    # hanya update rute mobil terdekat
    update_single_car_route(nearest_car_index, new_patient)

    state['last_update'] = time.time()
    return {"added": new_id, "rerouted_car": nearest_car_index}


@app.get("/random_near_depot")
def random_near_depot():
    import random
    depot = DEPOT_COORD
    dlat = (random.random() - 0.5) * 0.03
    dlon = (random.random() - 0.5) * 0.03
    return {"lat": depot[0] + dlat, "lon": depot[1] + dlon}

# -----------------------------
# Helper to update routes & positions
# -----------------------------
def update_routes(num_cars=None):
    """
    Update rute untuk semua mobil dan bangun posisi mobil untuk animasi.
    num_cars: opsional, jumlah mobil yang ingin dipakai
    """
    try:
        cars = state['cars']
        if num_cars:
            cars = cars[:num_cars]
        
        patients = state['patients']
        locs = [DEPOT_COORD] + [p['location'] for p in patients]

        num_vehicles = len(cars)
        if num_vehicles == 0 or not locs:
            state['routes'] = []
            state['car_seq_positions'] = []
            state['car_positions'] = []
            state['car_progress'] = []
            return

        # Hitung matriks jarak
        traffic_model = state.get('traffic_model', 'best_guess')
        use_api = state.get('use_api', True)
        tmat = cached_distance_matrix(locs, locs, traffic_model=traffic_model, use_api=use_api)

        # Panggil solver VRP
        routes = solve_vrp(tmat, num_vehicles=num_vehicles)
        if not routes:
            # fallback jika solver gagal
            from .solver import solve_vrp_greedy
            routes = solve_vrp_greedy(tmat, num_vehicles=num_vehicles)
        state['routes'] = routes

        # Bangun polyline per mobil
        car_seq_positions = []
        for r in routes:
            seq = []
            for i in range(len(r)-1):
                a = locs[r[i]]
                b = locs[r[i+1]]
                seq.extend(cached_directions(a, b))
            car_seq_positions.append(seq)

        # Inisialisasi posisi & progress
        car_positions, car_progress = [], []
        for seq in car_seq_positions:
            if seq:
                car_positions.append(seq[0])
                car_progress.append(0)
            else:
                car_positions.append(DEPOT_COORD)
                car_progress.append(0)

        state['car_seq_positions'] = car_seq_positions
        state['car_positions'] = car_positions
        state['car_progress'] = car_progress
        state['last_update'] = time.time()

    except Exception as e:
        import traceback
        print("update_routes() error:", traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


def update_single_car_route(car_index, new_patient):
    """
    Tambahkan 1 pasien emergency baru ke rute mobil tertentu.

    - Menggunakan best-insertion heuristic: cari posisi sisip yang
      menambah biaya paling kecil.
    - JIKA pasien baru level 'critical', maka posisi sisip dibatasi
      hanya di bagian awal rute (misalnya 2–3 leg pertama), sehingga
      pasien critical cenderung dilayani lebih cepat.
    """
    try:
        from .config import DEPOT_COORD

        cars = state['cars']
        patients = state['patients']
        routes = state['routes']

        if not routes or car_index >= len(routes):
            return  # tidak ada rute untuk mobil ini

        # Lokasi: index 0 = depot, 1..N = pasien
        locs = [DEPOT_COORD] + [p['location'] for p in patients]

        # Setting traffic
        traffic_model = state.get('traffic_model', 'best_guess')
        use_api = state.get('use_api', True)

        # Matriks biaya
        tmat = cached_distance_matrix(locs, locs, traffic_model=traffic_model, use_api=use_api)

        # Node index emergency baru
        new_node = len(patients)

        # ----- ambil rute & pasien yang sudah dikunjungi -----
        original_route = routes[car_index]  # misal: [0, 3, 5, 2, 0]
        served_list = state.get('served_nodes') or []
        served = served_list[car_index] if car_index < len(served_list) else set()

        # Buang node yang sudah served (kecuali depot 0)
        filtered_route = [node for node in original_route if (node == 0 or node not in served)]

        # Pastikan selalu mulai & berakhir di depot
        if not filtered_route or filtered_route[0] != 0:
            filtered_route = [0] + filtered_route
        if filtered_route[-1] != 0:
            filtered_route = filtered_route + [0]

        route = filtered_route

        # ------------------------------
        #  PRIORITAS CRITICAL DI DEPAN
        # ------------------------------
        new_level = new_patient.get("emergency", "normal")
        # Boleh kamu ubah param ini kalau mau:
        WINDOW_CRITICAL = 3   # critical: hanya boleh disisip di ~3 posisi awal
        WINDOW_URGENT = 4     # urgent (kalau mau diprioritaskan sedikit)

        # Tentukan range posisi sisip yang diizinkan
        # Posisi sisip k berarti "di antara route[k-1] -> route[k]"
        max_k = len(route) - 1  # default: boleh sampai sebelum depot terakhir

        if new_level == "critical":
            max_k = min(WINDOW_CRITICAL, len(route) - 1)
        elif new_level == "urgent":
            max_k = min(WINDOW_URGENT, len(route) - 1)
        # normal: pakai full route (max_k = len(route)-1)

        candidate_positions = range(1, max_k + 1)

        # ------------------------------
        #  BEST INSERTION HEURISTIC
        # ------------------------------
        best_k = 1
        best_delta = float('inf')

        for k in candidate_positions:
            prev_node = route[k - 1]
            next_node = route[k]
            # tambahan biaya = prev→new + new→next - prev→next
            delta = (
                tmat[prev_node][new_node]
                + tmat[new_node][next_node]
                - tmat[prev_node][next_node]
            )
            if delta < best_delta:
                best_delta = delta
                best_k = k

        # Sisip node emergency di posisi terbaik (dengan batasan di atas)
        route.insert(best_k, new_node)

        # Simpan kembali rute logis ke state
        routes[car_index] = route
        state['routes'] = routes

        # ------------------------------
        #  BANGUN ULANG POLYLINE
        # ------------------------------
        car_pos = state['car_positions'][car_index]
        seq = []

        # Leg pertama: dari posisi mobil sekarang → node pertama di route (index 1)
        if len(route) > 1:
            first_target = locs[route[1]]
            seq.extend(cached_directions(car_pos, first_target))

        # Leg berikutnya: route[1] -> route[2] -> ... -> route[-1]
        for i in range(1, len(route) - 1):
            a = locs[route[i]]
            b = locs[route[i + 1]]
            seq.extend(cached_directions(a, b))

        # Update state untuk mobil ini
        state['car_seq_positions'][car_index] = seq
        state['car_progress'][car_index] = 0
        if seq:
            state['car_positions'][car_index] = seq[0]

        state['last_update'] = time.time()

        print(
            f"🚑 Car {car_index} rerouted with best insertion "
            f"for new {new_level} emergency at {new_patient['location']}"
        )

    except Exception as e:
        import traceback
        print("update_single_car_route() error:", traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Reroute error: {e}")

# -----------------------------
# Background simulation: move cars along routes
# -----------------------------

def _update_served_for_car(ci):
    """
    Cek apakah mobil ci sudah cukup dekat dengan salah satu pasien di rutenya.
    Jika iya, tandai pasien itu sebagai 'served' sehingga tidak akan dimasukkan
    lagi di rute hasil re-routing berikutnya.
    """
    try:
        routes = state.get('routes', [])
        if ci >= len(routes):
            return

        route = routes[ci]          # contoh: [0, 3, 5, 2, 0]
        patients = state['patients']
        car_pos = state['car_positions'][ci]
        served_list = state.get('served_nodes')
        if not served_list or ci >= len(served_list):
            return

        served = served_list[ci]

        # node 0 = depot, node >=1 = pasien index+1
        # threshold jarak (km) untuk menganggap "sudah sampai"
        VISIT_RADIUS_KM = 0.05  # ~50m

        for node in route:
            if node == 0:
                continue
            if node in served:
                continue

            p_loc = patients[node - 1]['location']
            d = haversine_km(car_pos, p_loc)
            if d <= VISIT_RADIUS_KM:
                served.add(node)
    except Exception as e:
        print(f"_update_served_for_car error (car {ci}):", e)

def move_cars_step():
    try:
        from .config import DEPOT_COORD

        for ci, seq in enumerate(state['car_seq_positions']):
            if not seq:
                continue

            progress = state['car_progress'][ci]
            if progress < len(seq) - 1:
                progress += 1
                state['car_positions'][ci] = seq[progress]
                state['car_progress'][ci] = progress

                # setelah update posisi, cek apakah sudah dekat pasien
                _update_served_for_car(ci)

            else:
                current_pos = state['car_positions'][ci]
                if current_pos != DEPOT_COORD:
                    new_seq = cached_directions(current_pos, DEPOT_COORD)
                    state['car_seq_positions'][ci] = new_seq
                    state['car_progress'][ci] = 0
                    if new_seq:
                        state['car_positions'][ci] = new_seq[0]
                else:
                    continue

        state['last_update'] = time.time()
    except Exception as e:
        print("move_cars_step error:", e)


def simulation_loop():
    while True:
        if state.get("running", True):
            move_cars_step()
        time.sleep(0.5)

# jalankan thread background
import threading
threading.Thread(target=simulation_loop, daemon=True).start()


# -----------------------------
# Startup event
# -----------------------------
@app.on_event("startup")
def startup():
    state['patients'] = []  # jangan terlalu banyak
    state['cars'] = generate_mock_cars(num=6)
    state['car_positions'] = [c['location'] for c in state['cars']]
    state['car_progress'] = [0] * len(state['cars'])
    state['served_nodes'] = [set() for _ in state['cars']]   # ← di sini
    state['last_update'] = time.time()
    state['running'] = True
    update_routes()

