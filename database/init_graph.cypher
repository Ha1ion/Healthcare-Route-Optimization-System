// constraints (no duplicate nodes based on id)
CREATE CONSTRAINT patient_id IF NOT EXISTS
FOR (p:Patient) REQUIRE p.id IS UNIQUE;

CREATE CONSTRAINT doctor_id IF NOT EXISTS
FOR (d:Doctor) REQUIRE d.id IS UNIQUE;

CREATE CONSTRAINT car_id IF NOT EXISTS
FOR (c:PatrolCar) REQUIRE c.id IS UNIQUE;

CREATE CONSTRAINT region_id IF NOT EXISTS
FOR (r:Region) REQUIRE r.id IS UNIQUE;

CREATE CONSTRAINT appt_id IF NOT EXISTS
FOR (a:Appointment) REQUIRE a.id IS UNIQUE;

// Sample region
MERGE (r1:Region {id: 1, name: "Region A"});

// Sample doctor
MERGE (d1:Doctor {id: 1, name: "Dr. Chen", specialty: "Cardio"})
MERGE (d1)-[:COVERS_REGION]->(r1);

// Sample patient
MERGE (p1:Patient {id: 1, name: "Alice", condition: "Heart"})
MERGE (p1)-[:LIVES_IN]->(r1);

// Sample patrol car
MERGE (c1:PatrolCar {id: 1, name: "Car-001"})
MERGE (c1)-[:COVERS_REGION]->(r1);

// Sample appointment
MERGE (a1:Appointment {
    id: 101,
    scheduled_time: datetime("2025-11-21T10:00:00"),
    status: "scheduled"
})
MERGE (p1)-[:HAS_APPOINTMENT]->(a1)
MERGE (d1)-[:ASSIGNED_TO]->(a1)
MERGE (c1)-[:SERVES_APPOINTMENT]->(a1);
