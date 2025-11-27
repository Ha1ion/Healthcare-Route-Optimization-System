# backend/test_db.py
import sys
import os

# 將當前目錄加入路徑，以便能 import app 模組
sys.path.append(os.getcwd())

# 設定環境變數 (對應 docker-compose 的設定)
os.environ["POSTGRES_HOST"] = "localhost"
os.environ["POSTGRES_PORT"] = "5432"
os.environ["POSTGRES_USER"] = "postgres"
os.environ["POSTGRES_PASSWORD"] = "password"
os.environ["POSTGRES_DB"] = "healthcare_db"

os.environ["NEO4J_URI"] = "bolt://localhost:7687"
os.environ["NEO4J_USER"] = "neo4j"
os.environ["NEO4J_PASSWORD"] = "password"

from app.spatial.queries import find_nearest_patrol_car, update_car_location
from app.graph.queries import find_alternative_appointments, assign_patient_to_doctor, close_driver

def test_spatial():
    print("--- Testing PostGIS (Spatial) ---")
    # 測試 1: 更新位置 (例如把 car-001 移到台中火車站附近)
    success = update_car_location('car-001', 24.137, 120.687, 'idle')
    print(f"Update car location: {'Success' if success else 'Failed'}")

    # 測試 2: 找最近的車 (查詢剛才的位置)
    # 假設有個病患在附近 (24.138, 120.688)
    results = find_nearest_patrol_car(24.138, 120.688)
    print(f"Nearest cars found: {len(results)}")
    for car in results:
        print(f" - {car['car_identifier']} (Status: {car['status']}), Dist: {car['distance_meters']:.2f}m")
    print("\n")

def test_graph():
    print("--- Testing Neo4j (Graph) ---")
    # 測試 1: 查詢替代方案 (假設病患 ID 1 想找 Cardiology 醫生)
    alternatives = find_alternative_appointments(patient_id=1, required_specialty="Cardiology")
    print(f"Alternatives found: {len(alternatives)}")
    for alt in alternatives:
        print(f" - Doctor: {alt['doctor']['name']}, Car: {alt['car']['model']}")

    # 測試 2: 指派醫生
    if alternatives:
        doc_id = alternatives[0]['doctor']['id']
        success = assign_patient_to_doctor(patient_id=1, doctor_id=doc_id, time_slot="2025-11-20T10:00:00")
        print(f"Assign patient 1 to doctor {doc_id}: {'Success' if success else 'Failed'}")
    print("\n")

if __name__ == "__main__":
    try:
        test_spatial()
        test_graph()
    finally:
        # 關閉 Neo4j 連線
        close_driver()