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
    """
    Reset semua data dan bangun ulang pasien + mobil sesuai parameter dari frontend.
    """
    num_cars = req.num_cars
    num_patients = req.num_patients
    use_api = req.use_api

    print(f"🧱 Rebuilding routes — cars={num_cars}, patients={num_patients}, use_api={use_api}")

    state['patients'] = generate_mock_patients(num_patients)
    state['cars'] = generate_mock_cars(num_cars)
    state['routes'] = None
    state['car_positions'] = []
    state['car_seq_positions'] = []
    state['car_progress'] = [0] * num_cars
    state['last_update'] = time.time()

    update_routes(num_cars=num_cars)
    return {"routes": state['routes'], "ok": True}

@app.post("/set_patients_and_build_routes")
def set_patients_and_build_routes(req: PatientBatchRequest):
    """
    Dipanggil oleh backend utama:
    - Mengirim daftar pasien dalam bentuk JSON
    - Mengatur jumlah mobil
    - Langsung hitung ulang rute berdasarkan pasien tersebut
    """
    try:
        num_cars = req.num_cars
        use_api = req.use_api  # saat ini belum dipakai, tapi bisa dipakai untuk switch gmaps/haversine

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
        state['last_update'] = time.time()
        state['depot'] = DEPOT_COORD

        # Hitung rute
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
        tmat = cached_distance_matrix(locs, locs)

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
    Mobil terdekat akan melakukan detour (belok sementara) ke pasien emergency,
    lalu melanjutkan rutenya semula.
    """
    try:
        cars = state['cars']
        patients = state['patients']
        routes = state['routes']
        locs = [DEPOT_COORD] + [p['location'] for p in patients]
        tmat = cached_distance_matrix(locs, locs)

        # posisi saat ini mobil
        car_pos = state['car_positions'][car_index]
        current_seq = state['car_seq_positions'][car_index]
        current_route = routes[car_index]

        # node baru = id pasien terakhir (index sesuai daftar patients)
        new_node = len(patients) - 1
        emergency_loc = new_patient["location"]

        # cari waypoint berikutnya yang belum dilewati
        progress = state['car_progress'][car_index]
        if progress < len(current_seq):
            next_target = current_seq[-1]  # default tujuan akhir
            # cari waypoint terdekat di sisa rute
            min_d = float('inf')
            for wp in current_seq[progress:]:
                d = haversine_km(car_pos, wp)
                if d < min_d:
                    min_d = d
                    next_target = wp
        else:
            next_target = DEPOT_COORD

        # buat rute baru sementara: posisi sekarang -> emergency -> next_target
        seq_detour = cached_directions(car_pos, emergency_loc)
        seq_detour += cached_directions(emergency_loc, next_target)

        # lalu sambungkan dengan sisa rute lama dari titik itu ke akhir
        detour_end_seq = []
        try:
            next_index = current_seq.index(next_target)
            detour_end_seq = current_seq[next_index+1:]
        except ValueError:
            pass

        new_seq = seq_detour + detour_end_seq

        # update state hanya untuk mobil ini
        state['car_seq_positions'][car_index] = new_seq
        state['car_progress'][car_index] = 0  # mulai detour dari awal seq baru

        # update rute logis (untuk backend tracking)
        # tambahkan node emergency setelah posisi sekarang di route
        route = current_route.copy()
        if new_node not in route:
            route.insert(1, new_node)
        routes[car_index] = route

        state['routes'] = routes
        state['last_update'] = time.time()

        print(f"🚑 Car {car_index} rerouted to new emergency at {emergency_loc}")

    except Exception as e:
        import traceback
        print("update_single_car_route() error:", traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Reroute error: {e}")



# -----------------------------
# Background simulation: move cars along routes
# -----------------------------
def move_cars_step():
    """
    Gerakkan setiap mobil satu langkah di sepanjang rutenya.
    Jika sudah sampai tujuan, lanjut ke segmen berikutnya atau balik ke depot.
    """
    try:
        for ci, seq in enumerate(state['car_seq_positions']):
            if not seq:
                continue

            progress = state['car_progress'][ci]
            if progress < len(seq) - 1:
                # maju satu langkah
                progress += 1
                state['car_positions'][ci] = seq[progress]
                state['car_progress'][ci] = progress
            else:
                # mobil sudah di ujung polyline, lanjut ke pasien berikutnya
                routes = state.get('routes', [])
                if ci < len(routes):
                    car_route = routes[ci]
                    # kalau rute sudah selesai, balik ke depot atau idle
                    if len(car_route) <= 2:
                        continue  # hanya depot-pulang-depot
                    else:
                        # kalau sudah di pasien terakhir, balik ke depot
                        if state['car_positions'][ci] == (state['patients'][car_route[-2]-1]['location']
                                                          if len(car_route) > 1 else DEPOT_COORD):
                            state['car_seq_positions'][ci] = cached_directions(seq[-1], DEPOT_COORD)
                            state['car_progress'][ci] = 0
                        else:
                            # selesai rute, idle di tempat terakhir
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
    state['last_update'] = time.time()
    state['running'] = True
    state['depot'] = DEPOT_COORD   # <--- tambah ini
    update_routes()
