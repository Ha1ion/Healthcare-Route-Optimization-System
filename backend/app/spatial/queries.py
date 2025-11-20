"""
All PostGIS spatial query interfaces for backend & algorithms.
"""

from .db import get_pg_conn

def get_patients():
    sql = "SELECT id, name, condition, ST_AsGeoJSON(geom) FROM patients;"
    conn = get_pg_conn()
    with conn.cursor() as cur:
        cur.execute(sql)
        rows = cur.fetchall()
    return rows


def get_patrol_cars():
    sql = "SELECT id, name, status, ST_AsGeoJSON(geom) FROM patrol_cars;"
    conn = get_pg_conn()
    with conn.cursor() as cur:
        cur.execute(sql)
        rows = cur.fetchall()
    return rows


def get_responsible_car(lat: float, lon: float, when) -> dict | None:
    sql = """
    SELECT c.id, c.name, c.status
    FROM patrol_cars c
    JOIN regions r ON c.region_id = r.id
    WHERE ST_Contains(r.geom, ST_SetSRID(ST_MakePoint(%s, %s), 4326))
      AND c.status = 'idle'
    ORDER BY c.id
    LIMIT 1;
    """
    conn = get_pg_conn()
    with conn.cursor() as cur:
        cur.execute(sql, (lon, lat))
        row = cur.fetchone()
    if not row:
        return None
    return {"id": row[0], "name": row[1], "status": row[2]}
