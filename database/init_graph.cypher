// 1. 建立約束 (Constraints) 以確保 ID 唯一
CREATE CONSTRAINT doctor_id_unique IF NOT EXISTS FOR (d:Doctor) REQUIRE d.id IS UNIQUE;
CREATE CONSTRAINT patient_id_unique IF NOT EXISTS FOR (p:Patient) REQUIRE p.id IS UNIQUE;
CREATE CONSTRAINT car_id_unique IF NOT EXISTS FOR (c:PatrolCar) REQUIRE c.id IS UNIQUE;

// 2. 清除舊資料 (僅在測試環境使用，小心使用!)
// MATCH (n) DETACH DELETE n;

// 3. 建立初始資料

// --- 醫生 (Doctors) ---
CREATE (dr1:Doctor {id: 1, name: "李醫師", specialty: "Cardiology", status: "available"})
CREATE (dr2:Doctor {id: 2, name: "林醫師", specialty: "Internal Medicine", status: "busy"})
CREATE (dr3:Doctor {id: 3, name: "王醫師", specialty: "Surgery", status: "available"})
CREATE (dr4:Doctor {id: 5, name: "Dr. Lee", specialty: "General", status: "available"})

// --- 巡邏車 (PatrolCars) ---
CREATE (car1:PatrolCar {id: "car-001", model: "Ambulance Type A"})
CREATE (car2:PatrolCar {id: "car-002", model: "Ambulance Type B"})

// --- 病患 (Patients) ---
CREATE (p1:Patient {id: 1, name: "王大明", triage: "normal"})
CREATE (p2:Patient {id: 2, name: "陳小美", triage: "urgent"})

// 4. 建立關係 (Relationships)

// 醫生隸屬於特定巡邏車 (排班邏輯)
CREATE (dr1)-[:ASSIGNED_TO]->(car1)
CREATE (dr4)-[:ASSIGNED_TO]->(car1)
CREATE (dr2)-[:ASSIGNED_TO]->(car2)

// 病患目前的預約 (FR2.1)
// 王大明 預約了 李醫師
CREATE (p1)-[:HAS_APPOINTMENT {time: "2025-11-12T14:00:00Z"}]->(dr1)

// 醫生具備的專長 (用於搜尋替代方案)
CREATE (s1:Specialty {name: "Cardiology"})
CREATE (s2:Specialty {name: "General"})
CREATE (dr1)-[:HAS_SPECIALTY]->(s1)
CREATE (dr4)-[:HAS_SPECIALTY]->(s2)