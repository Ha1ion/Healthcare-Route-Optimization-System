
import os
import time
from app import create_app
from app.extensions import get_pg_conn, get_neo4j_driver, release_pg_conn

def read_file(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def seed_postgres(app):
    print("Seeding Postgres...")
    sql_path = os.path.join(app.root_path, '../../database/init_spatial.sql')
    try:
        sql = read_file(sql_path)
    except FileNotFoundError:
        print(f"Error: Could not find {sql_path}")
        return

    with app.app_context():
        conn = get_pg_conn()
        try:
            with conn.cursor() as cur:
                # Clear existing data to prevent duplicates
                cur.execute("TRUNCATE TABLE patients, patrol_cars RESTART IDENTITY CASCADE;")
                # Split commands roughly if needed, or just execute block
                cur.execute(sql)
                conn.commit()
            print("Postgres seeded successfully.")
        except Exception as e:
            conn.rollback()
            print(f"Error seeding Postgres: {e}")
        finally:
            release_pg_conn()

def seed_neo4j(app):
    print("Seeding Neo4j...")
    
    driver = get_neo4j_driver()
    with driver.session() as session:
        # Clear existing data to prevent duplicates
        session.run("MATCH (n) DETACH DELETE n")
        
        # We manually list the commands here because parsing the .cypher file 
        # (which has comments/multiline) is error-prone without a proper parser.
        # These match init_graph.cypher
        commands = [
            # Doctor constraints
            "CREATE CONSTRAINT doctor_id_unique IF NOT EXISTS FOR (d:Doctor) REQUIRE d.id IS UNIQUE",
            "CREATE CONSTRAINT patient_id_unique IF NOT EXISTS FOR (p:Patient) REQUIRE p.id IS UNIQUE",
            "CREATE CONSTRAINT car_id_unique IF NOT EXISTS FOR (c:PatrolCar) REQUIRE c.id IS UNIQUE",
            
            # Data - Doctors (6 Doctors)
            'MERGE (dr1:Doctor {id: 1}) SET dr1.name="李醫師", dr1.specialty="Cardiology", dr1.status="available"',
            'MERGE (dr2:Doctor {id: 2}) SET dr2.name="林醫師", dr2.specialty="Internal Medicine", dr2.status="busy"',
            'MERGE (dr3:Doctor {id: 3}) SET dr3.name="王醫師", dr3.specialty="Surgery", dr3.status="available"',
            'MERGE (dr4:Doctor {id: 4}) SET dr4.name="陳醫師", dr4.specialty="Pediatrics", dr4.status="available"',
            'MERGE (dr5:Doctor {id: 5}) SET dr5.name="Dr. Lee", dr5.specialty="General", dr5.status="available"',
            'MERGE (dr6:Doctor {id: 6}) SET dr6.name="張醫師", dr6.specialty="Neurology", dr6.status="off_duty"',
            
            # Data - PatrolCars (6 Cars)
            'MERGE (car1:PatrolCar {id: "car-001"}) SET car1.model="Ambulance Type A"',
            'MERGE (car2:PatrolCar {id: "car-002"}) SET car2.model="Ambulance Type B"',
            'MERGE (car3:PatrolCar {id: "car-003"}) SET car3.model="Ambulance Type A"',
            'MERGE (car4:PatrolCar {id: "car-004"}) SET car4.model="Standard"',
            'MERGE (car5:PatrolCar {id: "car-005"}) SET car5.model="Standard"',
            'MERGE (car6:PatrolCar {id: "car-006"}) SET car6.model="Van"',
            
            # Data - Patients
            'MERGE (p1:Patient {id: 1}) SET p1.name="王大明", p1.triage="normal"',
            'MERGE (p2:Patient {id: 2}) SET p2.name="陳小美", p2.triage="urgent"',
            
            # Relationships - Assign Doctors to Cars
            'MATCH (dr1:Doctor {id:1}), (car1:PatrolCar {id:"car-001"}) MERGE (dr1)-[:ASSIGNED_TO]->(car1)',
            'MATCH (dr2:Doctor {id:2}), (car2:PatrolCar {id:"car-002"}) MERGE (dr2)-[:ASSIGNED_TO]->(car2)',
            'MATCH (dr3:Doctor {id:3}), (car3:PatrolCar {id:"car-003"}) MERGE (dr3)-[:ASSIGNED_TO]->(car3)',
            'MATCH (dr4:Doctor {id:4}), (car4:PatrolCar {id:"car-004"}) MERGE (dr4)-[:ASSIGNED_TO]->(car4)',
            'MATCH (dr5:Doctor {id:5}), (car5:PatrolCar {id:"car-005"}) MERGE (dr5)-[:ASSIGNED_TO]->(car5)',
            'MATCH (dr6:Doctor {id:6}), (car6:PatrolCar {id:"car-006"}) MERGE (dr6)-[:ASSIGNED_TO]->(car6)',
            
            # Relationships - Appointments
            'MATCH (p1:Patient {id:1}), (dr1:Doctor {id:1}) MERGE (p1)-[:HAS_APPOINTMENT {time: "2025-11-12T14:00:00Z"}]->(dr1)',
            
            # Specialties
            'MERGE (s1:Specialty {name: "Cardiology"})',
            'MERGE (s2:Specialty {name: "General"})',
            'MATCH (dr1:Doctor {id:1}), (s1:Specialty {name: "Cardiology"}) MERGE (dr1)-[:HAS_SPECIALTY]->(s1)',
            'MATCH (dr5:Doctor {id:5}), (s2:Specialty {name: "General"}) MERGE (dr5)-[:HAS_SPECIALTY]->(s2)',
        ]
        
        for cmd in commands:
            try:
                session.run(cmd)
            except Exception as e:
                print(f"Error running cypher: {cmd[:50]}... -> {e}")

    print("Neo4j seeded successfully.")

if __name__ == "__main__":
    max_retries = 10
    for i in range(max_retries):
        try:
            print(f"Attempting to connect to databases (Try {i+1}/{max_retries})...")
            # Try connecting / creating app
            app = create_app()
            
            # If successful, enter context and seed
            with app.app_context():
                print("App created. Seeding...")
                seed_postgres(app)
                seed_neo4j(app)
                print("All seeding completed successfully.")
                break
        except Exception as e:
            print(f"Connection/Seeding failed: {e}")
            if i < max_retries - 1:
                print("Waiting 5 seconds before retrying...")
                time.sleep(5)
            else:
                print("Max retries reached. Seeding failed.")


