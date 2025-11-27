import os
from neo4j import GraphDatabase

# Neo4j 連線設定 (建議移至 Config)
NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "password")

driver = None

def get_driver():
    global driver
    if not driver:
        driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
    return driver

def close_driver():
    if driver:
        driver.close()

def find_alternative_appointments(patient_id, required_specialty=None):
    """
    FR2.2: 查詢替代方案
    邏輯：找出具備相同專長(Specialty)或同科別，且目前狀態為 'available' 的醫生，
    並回傳該醫生所屬的巡邏車資訊。
    """
    driver = get_driver()
    
    # Cypher 查詢語句
    query = """
    MATCH (p:Patient {id: $patient_id})
    // 這裡可以根據病患的需求找到對應專長的醫生
    // 假設我們尋找所有 'available' 的醫生，且他們有指派車輛
    MATCH (d:Doctor)-[:ASSIGNED_TO]->(c:PatrolCar)
    WHERE d.status = 'available'
    
    // (Optional) 如果有指定專長，過濾專長
    // MATCH (d)-[:HAS_SPECIALTY]->(s:Specialty)
    // WHERE s.name = $specialty OR $specialty IS NULL
    
    RETURN 
        d.id as doctor_id, 
        d.name as doctor_name, 
        d.specialty as specialty,
        c.id as car_id,
        c.model as car_model
    LIMIT 5
    """
    
    with driver.session() as session:
        result = session.run(query, patient_id=patient_id, specialty=required_specialty)
        alternatives = []
        for record in result:
            alternatives.append({
                "doctor": {
                    "id": record["doctor_id"],
                    "name": record["doctor_name"],
                    "specialty": record["specialty"]
                },
                "car": {
                    "id": record["car_id"],
                    "model": record["car_model"]
                },
                "available_slot": "Now" # 簡化邏輯，若 available 則代表現在可約
            })
        return alternatives

def assign_patient_to_doctor(patient_id, doctor_id, time_slot):
    """
    FR2.1: 進行排程 (建立關係)
    """
    driver = get_driver()
    
    query = """
    MATCH (p:Patient {id: $patient_id})
    MATCH (d:Doctor {id: $doctor_id})
    CREATE (p)-[r:HAS_APPOINTMENT {time: $time, created_at: datetime()}]->(d)
    RETURN p, d, r
    """
    
    try:
        with driver.session() as session:
            session.run(query, patient_id=patient_id, doctor_id=doctor_id, time=time_slot)
        return True
    except Exception as e:
        print(f"Graph assignment error: {e}")
        return False