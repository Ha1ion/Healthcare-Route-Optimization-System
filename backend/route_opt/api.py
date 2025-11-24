from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from state import state, generate_mock_patients, generate_mock_cars
from utils import cached_distance_matrix, cached_directions, haversine_km
from solver import solve_vrp
from config import DEPOT_COORD
from models import PatientBatchRequest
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
def rebuild_routes(body: dict = Body(default={})):
    """
    Build (or rebuild) routes using the current patients in state.

    This endpoint is intentionally very tolerant:
    - accepts any JSON object
    - reads num_cars, use_api, traffic_model if present
    - falls back to safe defaults otherwise
    """
    # Ambil nilai dari body, kalau tidak ada pakai default
    use_api = body.get("use_api", True)
    num_cars = body.get("num_cars", 6)
    traffic_model = body.get("traffic_model", "best_guess")

    # Paksa ke tipe yang aman
    try:
        num_cars = int(num_cars)
    except Exception:
        num_cars = 6

    if traffic_model not in ("best_guess", "pessimistic", "optimistic"):
        traffic_model = "best_guess"

    use_api = bool(use_api)

    print(f"🧱 Rebuilding routes — cars={num_cars}, use_api={use_api}, traffic_model={traffic_model}")

    state['use_api'] = use_api
    state['traffic_model'] = traffic_model

    # (Re)create cars at the depot
    state['cars'] = generate_mock_cars(num_cars)
    state['car_positions'] = [c['location'] for c in state['cars']]
    state['car_seq_positions'] = [[] for _ in range(num_cars)]
    state['car_progress'] = [0] * num_cars
    state['served_nodes'] = [set() for _ in range(num_cars)]
    state['etas'] = {}
    state['last_update'] = time.time()

    if not state['patients']:
        return {
            "ok": True,
            "routes_built": False,
            "reason": "no patients set"
        }

    update_routes(num_cars=num_cars)

    return {"ok": True, "routes_built": True, "routes": state['routes']}

@app.post("/set_patients_and_build_routes")
def set_patients_and_build_routes(req: PatientBatchRequest):
    """
    Receive patients from the main backend and store them in the VRP state.

    NOTE:
    Despite the old name, this endpoint no longer builds routes automatically.
    Routes will only be generated when /rebuild_routes is called
    from the frontend (e.g., when the user clicks "Generate routes").
    """
    try:
        num_cars = req.num_cars
        use_api = req.use_api
        traffic_model = req.traffic_model

        # Convert input to internal format
        patients = []
        for p in req.patients:
            patients.append({
                "id": p.id,
                "location": (p.lat, p.lon),
                "emergency": p.emergency
            })

        # Store patients
        state['patients'] = patients

        # Store traffic settings, but DO NOT build routes yet
        state['traffic_model'] = traffic_model
        state['use_api'] = use_api

        # Reset all routing-related state
        state['cars'] = []
        state['routes'] = None
        state['car_positions'] = []
        state['car_seq_positions'] = []
        state['car_progress'] = []
        state['served_nodes'] = []
        state['etas'] = {}
        state['car_wait_until'] = []
        state['plan_start_times'] = []
        state['depot'] = DEPOT_COORD
        state['last_update'] = time.time()

        return {
            "ok": True,
            "num_cars": num_cars,
            "num_patients": len(patients),
            "routes_built": False
        }
    except Exception as e:
        import traceback
        print("set_patients_and_build_routes() error:", traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/add_emergency")
def add_emergency(req: EmergencyRequest):
    """
    Tambah 1 pasien emergency baru dan assign ke mobil.

    - Tetap mempertimbangkan jarak (mobil yang dekat).
    - Untuk 'critical':
        * Hindari menumpuk terlalu banyak critical di 1 mobil.
        * Kalau mobil sedang on-the-way ke critical lain, kita kasih penalti besar
          supaya mobil lain bisa ambil emergency baru.
        * Kalau ada mobil idle / hanya punya pasien normal → diprioritaskan.
    """
    from utils import haversine_km

    new_id = len(state['patients'])
    new_patient = {
        "id": new_id,
        "location": (req.lat, req.lon),
        "emergency": req.level
    }
    state['patients'].append(new_patient)

    car_positions = state.get("car_positions", [])
    routes = state.get("routes") or []
    served_list = state.get("served_nodes") or []

    if not car_positions:
        raise HTTPException(status_code=400, detail="No cars available")

    emergency_level = new_patient["emergency"]

    # parameter balancing (bisa kamu tune di state kalau mau)
    MAX_CRITICAL_PER_CAR = state.get('max_critical_per_car', 2)
    CRIT_DIST_PENALTY_KM = state.get('crit_distance_penalty_km', 3.0)
    NEXT_CRIT_PENALTY_KM = state.get('next_crit_penalty_km', 5.0)
    IDLE_BONUS_FACTOR = state.get('idle_bonus_factor', 0.7)  # skor jarak dikali 0.7 utk mobil idle

    # Hitung jumlah pasien critical aktif & status "next stop" per mobil
    crit_counts = []
    next_is_critical = []
    is_idle = []

    for ci, route in enumerate(routes):
        served = served_list[ci] if ci < len(served_list) else set()

        # hitung critical yang belum dikunjungi
        cnt = 0
        remaining_nodes = []
        for node in route:
            if node == 0:
                continue
            if node in served:
                continue
            remaining_nodes.append(node)
            p = state['patients'][node - 1]
            if p.get('emergency') == 'critical':
                cnt += 1
        crit_counts.append(cnt)

        # apakah mobil ini idle?
        is_idle.append(len(remaining_nodes) == 0)

        # apakah next stop-nya critical?
        if remaining_nodes:
            first_node = remaining_nodes[0]
            p_first = state['patients'][first_node - 1]
            next_is_critical.append(p_first.get('emergency') == 'critical')
        else:
            next_is_critical.append(False)

    # Skor pemilihan mobil
    scores = []

    for ci, car_pos in enumerate(car_positions):
        d_km = haversine_km(car_pos, new_patient["location"])
        ccrit = crit_counts[ci] if ci < len(crit_counts) else 0
        nextcrit = next_is_critical[ci]
        idle = is_idle[ci]

        score = d_km

        if emergency_level == "critical":
            # 1) Kalau mobil idle, kasih "bonus" (skor lebih kecil)
            if idle:
                score *= IDLE_BONUS_FACTOR  # misal 0.7 → lebih diutamakan

            # 2) Kalau mobil ini next stop-nya already critical,
            #    kita tambahkan penalti supaya critical baru dialihkan
            #    ke mobil lain kalau bisa.
            if nextcrit:
                score += NEXT_CRIT_PENALTY_KM

            # 3) Kalau mobil ini sudah pegang banyak critical,
            #    tambahkan penalti tambahan.
            if ccrit >= MAX_CRITICAL_PER_CAR:
                # semakin banyak lewat batas, semakin besar penalti
                over = ccrit - MAX_CRITICAL_PER_CAR + 1
                score += over * CRIT_DIST_PENALTY_KM

        # Untuk urgent/normal, cukup skor jarak biasa
        scores.append(score)

    # Pilih mobil
    if emergency_level == "critical":
        # Cari mobil yang paling "layak": yang belum overload critical
        eligible = [ci for ci, c in enumerate(crit_counts) if c < MAX_CRITICAL_PER_CAR]
        if eligible:
            best_idx = min(eligible, key=lambda ci: scores[ci])
        else:
            # semua sudah di atas batas → pilih skor terkecil global
            best_idx = min(range(len(car_positions)), key=lambda ci: scores[ci])
    else:
        best_idx = min(range(len(car_positions)), key=lambda ci: scores[ci])

    # Update rute mobil terpilih saja (local reroute)
    update_single_car_route(best_idx, new_patient)
    state['last_update'] = time.time()

    print(
        f"⚠️ Emergency {emergency_level} added at {new_patient['location']} → assigned to car {best_idx} "
        f"(dist-based + load balancing)"
    )

    return {"added": new_id, "rerouted_car": best_idx}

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
    Hitung rute VRP untuk semua mobil dan bangun polyline + jadwal (ETA).
    """
    try:
        from config import DEPOT_COORD
        from utils import cached_distance_matrix, cached_directions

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
            state['served_nodes'] = []
            state['car_wait_until'] = []
            state['plan_start_times'] = []
            state['etas'] = {}
            state['last_update'] = time.time()
            return

        # Setting traffic / jarak
        traffic_model = state.get('traffic_model', 'best_guess')
        use_api = state.get('use_api', True)
        tmat = cached_distance_matrix(locs, locs, traffic_model=traffic_model, use_api=use_api)

        # Panggil solver VRP
        routes = solve_vrp(tmat, num_vehicles=num_vehicles)
        if not routes:
            from solver import solve_vrp_greedy
            routes = solve_vrp_greedy(tmat, num_vehicles=num_vehicles)

        state['routes'] = routes

        # Bangun polyline per mobil
        car_seq_positions = []
        for r in routes:
            seq = []
            for i in range(len(r) - 1):
                a = locs[r[i]]
                b = locs[r[i + 1]]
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

        # Inisialisasi served_nodes (node index 1..N yg sudah dikunjungi)
        num_vehicles = len(routes)
        state['served_nodes'] = [set() for _ in range(num_vehicles)]

        # Inisialisasi / resize car_wait_until & plan_start_times
        sim_time = state.get('sim_time', time.time())
        car_wait_until = state.get('car_wait_until') or [0.0] * num_vehicles
        if len(car_wait_until) < num_vehicles:
            car_wait_until = car_wait_until + [0.0] * (num_vehicles - len(car_wait_until))
        state['car_wait_until'] = car_wait_until

        plan_start_times = []
        for ci in range(num_vehicles):
            start_t = max(sim_time, car_wait_until[ci])
            plan_start_times.append(start_t)
        state['plan_start_times'] = plan_start_times

        state['last_update'] = time.time()

        # Hitung ETA awal (jadwal rencana)
        recompute_all_etas()

    except Exception as e:
        import traceback
        print("update_routes() error:", traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


def update_single_car_route(car_index, new_patient):
    """
    Tambahkan 1 pasien emergency baru ke rute mobil tertentu.

    - Critical: disisip di posisi paling depan yang masuk akal (setelah posisi sekarang).
    - Urgent/normal: pakai best-insertion heuristic dengan sedikit batasan window.
    - Tidak menghapus node yang belum dikunjungi, hanya menambah node baru.
    """
    try:
        from config import DEPOT_COORD
        from utils import cached_distance_matrix, cached_directions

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
        tmat = cached_distance_matrix(locs, locs, traffic_model=traffic_model, use_api=use_api)

        # node index emergency baru (pasien baru di-append sehingga index = len(patients)-1)
        new_node = len(patients)  # karena locs = [DEPOT] + patients[0..N-1], pasien terakhir = index N

        # Ambil rute lama & served_nodes
        original_route = routes[car_index]            # contoh: [0, 3, 5, 2, 0]
        served_list = state.get('served_nodes') or []
        served = served_list[car_index] if car_index < len(served_list) else set()

        # Buang node yang sudah served (kecuali depot 0) supaya tidak balik lagi
        filtered_route = [node for node in original_route if (node == 0 or node not in served)]

        # Pastikan selalu mulai & berakhir di depot (0)
        if not filtered_route or filtered_route[0] != 0:
            filtered_route = [0] + filtered_route
        if filtered_route[-1] != 0:
            filtered_route = filtered_route + [0]

        route = filtered_route

        # Jangan dobel-insert kalau entah gimana sudah ada node-nya
        if new_node in route:
            # sudah ada di rute, tidak perlu sisip ulang
            routes[car_index] = route
            state['routes'] = routes
        else:
            # ------------------------------
            #  PRIORITAS BERDASARKAN EMERGENCY
            # ------------------------------
            new_level = new_patient.get("emergency", "normal")

            if new_level == "critical":
                # Critical → langsung di depan (setelah posisi sekarang)
                best_k = 1
            else:
                # Urgent / normal → best insertion dengan window
                WINDOW_URGENT = 4

                max_k = len(route) - 1  # default s/d sebelum depot terakhir
                if new_level == "urgent":
                    max_k = min(WINDOW_URGENT, len(route) - 1)

                candidate_positions = range(1, max_k + 1)

                best_k = 1
                best_delta = float('inf')

                for k in candidate_positions:
                    prev_node = route[k - 1]
                    next_node = route[k]
                    delta = (
                        tmat[prev_node][new_node]
                        + tmat[new_node][next_node]
                        - tmat[prev_node][next_node]
                    )
                    if delta < best_delta:
                        best_delta = delta
                        best_k = k

            # Sisip node emergency di posisi yang sudah ditentukan
            route.insert(best_k, new_node)
            routes[car_index] = route
            state['routes'] = routes

        # ------------------------------
        #  BANGUN ULANG POLYLINE UNTUK MOBIL INI
        # ------------------------------
        car_pos = state['car_positions'][car_index]
        seq = []

        if len(route) > 1:
            # leg pertama: posisi sekarang → node pertama di route[1]
            first_loc = locs[route[1]]
            seq.extend(cached_directions(car_pos, first_loc))

        # leg berikutnya mengikuti rute logis
        for i in range(1, len(route) - 1):
            a = locs[route[i]]
            b = locs[route[i + 1]]
            seq.extend(cached_directions(a, b))

        state['car_seq_positions'][car_index] = seq
        state['car_progress'][car_index] = 0
        if seq:
            state['car_positions'][car_index] = seq[0]

        # ------------------------------
        #  UPDATE PLAN_START_TIMES + ETA
        # ------------------------------
        sim_time = state.get('sim_time', time.time())
        car_wait_until = state.get('car_wait_until') or []
        start_t = sim_time
        if car_index < len(car_wait_until):
            start_t = max(sim_time, car_wait_until[car_index])

        plan_start_times = state.get('plan_start_times') or []
        if len(plan_start_times) <= car_index:
            plan_start_times += [sim_time] * (car_index + 1 - len(plan_start_times))
        plan_start_times[car_index] = start_t
        state['plan_start_times'] = plan_start_times

        state['last_update'] = time.time()

        # Hitung ulang semua ETA (boleh dioptimalkan kalau mau hanya satu mobil)
        recompute_all_etas()

        print(
            f"🚑 Car {car_index} rerouted for new {new_patient.get('emergency','normal')} "
            f"emergency at {new_patient['location']}"
        )

    except Exception as e:
        import traceback
        print("update_single_car_route() error:", traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Reroute error: {e}")

# -----------------------------
# Background simulation: move cars along routes
# -----------------------------

def _update_served_for_car(ci, SERVICE_TIME_SEC=20*60):
    """
    Cek apakah mobil ci sudah cukup dekat dengan salah satu pasien di rutenya.
    Jika iya dan pasien itu baru pertama kali dikunjungi:
      - tandai sebagai 'served'
      - set car_wait_until[ci] = sim_time + SERVICE_TIME_SEC
    """
    try:
        routes = state.get('routes', [])
        if ci >= len(routes):
            return

        route = routes[ci]
        patients = state['patients']
        car_pos = state['car_positions'][ci]
        served_list = state.get('served_nodes')
        if not served_list or ci >= len(served_list):
            return

        served = served_list[ci]
        sim_time = state.get('sim_time', time.time())

        # node 0 = depot, node >=1 = pasien index+1
        VISIT_RADIUS_KM = 0.05  # ~50m

        newly_served = False

        for node in route:
            if node == 0:
                continue
            if node in served:
                continue

            p_loc = patients[node - 1]['location']
            d = haversine_km(car_pos, p_loc)
            if d <= VISIT_RADIUS_KM:
                served.add(node)
                newly_served = True

        if newly_served:
            # set waktu tunggu 20 menit simulasi
            wait_until = sim_time + SERVICE_TIME_SEC
            if len(state.get('car_wait_until', [])) <= ci:
                # in case belum terinisialisasi
                state.setdefault('car_wait_until', [])
                while len(state['car_wait_until']) <= ci:
                    state['car_wait_until'].append(0.0)
            state['car_wait_until'][ci] = wait_until

    except Exception as e:
        print(f"_update_served_for_car error (car {ci}):", e)

def recompute_all_etas(base_speed_kmh=None, service_time_sec=None):
    """
    Hitung ETA rencana (bukan realtime) untuk setiap mobil & pasien yang belum dikunjungi.

    - Menggunakan routes + served_nodes + plan_start_times.
    - Tidak di-update setiap tick simulation_loop, hanya saat:
        * update_routes()
        * update_single_car_route()
    - Menggunakan:
        * eta_base_speed_kmh  (dari state, default 20 km/h)
        * eta_safety_factor   (dari state, default 1.3)
        * service_time_sec    (default 20 menit)
    """
    try:
        from config import DEPOT_COORD
        from utils import cached_distance_matrix, haversine_km

        routes = state.get('routes') or []
        patients = state.get('patients') or []
        sim_time = state.get('sim_time', time.time())
        served_list = state.get('served_nodes') or []
        plan_start_times = state.get('plan_start_times') or []

        if not routes or not patients:
            state['etas'] = {}
            return

        # ambil parameter dari state (bisa kamu tuning kapan saja)
        if base_speed_kmh is None:
            base_speed_kmh = state.get('eta_base_speed_kmh', 20.0)
        if service_time_sec is None:
            service_time_sec = state.get('service_time_sec', 20 * 60)
        safety_factor = state.get('eta_safety_factor', 1.3)
        stop_buffer_sec = state.get('eta_stop_buffer_sec', 5 * 60)


        # Lokasi index 0..N
        locs = [DEPOT_COORD] + [p['location'] for p in patients]

        traffic_model = state.get('traffic_model', 'best_guess')
        use_api = state.get('use_api', True)
        tmat_m = cached_distance_matrix(locs, locs, traffic_model=traffic_model, use_api=use_api)

        v_ms = base_speed_kmh * 1000.0 / 3600.0 if base_speed_kmh > 0 else 1.0

        all_etas = {}

        for ci, route in enumerate(routes):
            if not route:
                continue

            served = served_list[ci] if ci < len(served_list) else set()

            # node >=1 yang belum dikunjungi
            remaining_nodes = []
            for node in route:
                if node == 0:
                    continue
                if node in served:
                    continue
                remaining_nodes.append(node)

            if not remaining_nodes:
                all_etas[ci] = []
                continue

            # Waktu start rencana untuk mobil ini
            start_t = plan_start_times[ci] if ci < len(plan_start_times) else sim_time

            # Posisi start = posisi mobil saat planning ini dihitung
            if ci < len(state.get('car_positions', [])):
                car_pos = state['car_positions'][ci]
            else:
                car_pos = DEPOT_COORD

            current_t = start_t
            car_etas = []

            # 1) Ke pasien pertama
            first_node = remaining_nodes[0]
            first_loc = patients[first_node - 1]['location']
            dist0 = haversine_km(car_pos, first_loc) * 1000.0
            travel0_sec = (dist0 / v_ms) * safety_factor
            current_t += travel0_sec
            car_etas.append({"patient_id": first_node, "eta": current_t})
            current_t += service_time_sec + stop_buffer_sec

            # 2) Pasien berikutnya sesuai urutan remaining_nodes
            for idx in range(1, len(remaining_nodes)):
                a = remaining_nodes[idx - 1]
                b = remaining_nodes[idx]
                dist_ab = tmat_m[a][b]  # meter
                travel_ab_sec = (dist_ab / v_ms) * safety_factor
                current_t += travel_ab_sec
                car_etas.append({"patient_id": b, "eta": current_t})
                current_t += service_time_sec + stop_buffer_sec

            all_etas[ci] = car_etas

        state['etas'] = all_etas

    except Exception as e:
        print("recompute_all_etas error:", e)


def move_cars_step():
    """
    Gerakkan setiap mobil satu langkah di sepanjang rutenya.
    Kalau mobil sedang dalam masa tunggu (pemeriksaan pasien ~20 menit simulasi),
    maka mobil tidak bergerak.
    Jika sudah sampai ujung rute dan belum di depot, pulang ke depot.
    Jika sudah di depot, idle.
    """
    try:
        from config import DEPOT_COORD

        sim_time = state.get('sim_time', time.time())
        car_wait_until = state.get('car_wait_until', [])

        for ci, seq in enumerate(state['car_seq_positions']):
            if not seq:
                continue

            # jika masih dalam masa tunggu, jangan jalan
            if ci < len(car_wait_until) and sim_time < car_wait_until[ci]:
                continue

            progress = state['car_progress'][ci]
            if progress < len(seq) - 1:
                # maju satu langkah
                progress += 1
                state['car_positions'][ci] = seq[progress]
                state['car_progress'][ci] = progress

                # setelah bergerak, cek apakah dekat pasien & perlu mulai tunggu
                _update_served_for_car(ci)

            else:
                # sudah di ujung polyline
                current_pos = state['car_positions'][ci]
                if current_pos != DEPOT_COORD:
                    new_seq = cached_directions(current_pos, DEPOT_COORD)
                    state['car_seq_positions'][ci] = new_seq
                    state['car_progress'][ci] = 0
                    if new_seq:
                        state['car_positions'][ci] = new_seq[0]
                else:
                    # sudah di depot → idle
                    continue

        state['last_update'] = time.time()

    except Exception as e:
        print("move_cars_step error:", e)

@app.post("/reset_simulation")
def reset_simulation():
    """
    Reset routing state back to "just after patients are loaded":
    - KEEP patients
    - Clear cars, routes, ETAs, simulation timing
    - Do NOT rebuild routes here.
    Routes will be generated only when /rebuild_routes is called.
    """
    # 🚫 JANGAN sentuh state['patients'] di sini!
    # state['patients'] tetap apa adanya dari /set_patients_and_build_routes

    state['cars'] = []
    state['routes'] = None
    state['car_positions'] = []
    state['car_seq_positions'] = []
    state['car_progress'] = []
    state['served_nodes'] = []
    state['etas'] = {}
    state['car_wait_until'] = []
    state['plan_start_times'] = []

    # reset simulasi waktu
    now = time.time()
    state['sim_time'] = now
    state['last_update'] = now
    state['running'] = True

    return {"ok": True}



def simulation_loop():
    TICK_REAL = 0.5  # detik real per loop

    while True:
        if state.get("running", True):
            # update sim_time berdasarkan time_scale
            scale = state.get('time_scale', 120.0)
            state['sim_time'] += TICK_REAL * scale

            move_cars_step()

        time.sleep(TICK_REAL)

# jalankan thread background
import threading
threading.Thread(target=simulation_loop, daemon=True).start()


# -----------------------------
# Startup event
# -----------------------------

@app.on_event("startup")
def startup():

    state['patients'] = []
    state['cars'] = []
    state['routes'] = None
    state['car_positions'] = []
    state['car_seq_positions'] = []
    state['car_progress'] = []
    state['served_nodes'] = []
    state['etas'] = {}
    state['car_wait_until'] = []
    state['sim_time'] = time.time()
    state['last_update'] = time.time()
    state['running'] = True
