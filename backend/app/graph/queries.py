"""
Neo4j Query Interfaces.
"""

from .neo4j import get_neo4j_session

def get_alternative_appointments(patient_id: int, requested_time: str):
    cypher = """
    MATCH (p:Patient {id: $pid})-[:LIVES_IN]->(r:Region)
    MATCH (d:Doctor)-[:COVERS_REGION]->(r)
    MATCH (c:PatrolCar)-[:COVERS_REGION]->(r)
    MATCH (a:Appointment)-[:ASSIGNED_TO]->(d)
    WHERE a.status = "scheduled"
      AND abs(duration.between(a.scheduled_time, datetime($t)).minutes) <= 60
    RETURN d, c, a
    LIMIT 5
    """
    with get_neo4j_session() as session:
        result = session.run(cypher, pid=patient_id, t=requested_time)
        return [r.data() for r in result]
