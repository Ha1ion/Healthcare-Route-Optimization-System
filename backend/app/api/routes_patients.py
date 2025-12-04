# backend/app/api/routes_patients.py
from flask import Blueprint, request, jsonify
from app.extensions import get_pg_conn, release_pg_conn
from psycopg2.extras import RealDictCursor

bp = Blueprint("patients", __name__)

@bp.route("/patients", methods=["GET"])
def get_patients():
    conn = get_pg_conn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT id, name, ST_X(location) AS lon, ST_Y(location) AS lat FROM patients ORDER BY id")
            rows = cur.fetchall()
            return jsonify(rows), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        release_pg_conn()

@bp.route("/patients/<int:pid>", methods=["GET"])
def get_patient(pid):
    conn = get_pg_conn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT id, name, ST_X(location) AS lon, ST_Y(location) AS lat FROM patients WHERE id=%s", (pid,))
            row = cur.fetchone()
            if not row:
                return jsonify({"error": "not found"}), 404
            return jsonify(row), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        release_pg_conn()

@bp.route("/patients", methods=["POST"])
def create_patient():
    data = request.get_json() or {}
    name = data.get("name")
    lat = data.get("location", {}).get("coordinates", [None, None])[1] if isinstance(data.get("location"), dict) else data.get("lat")
    lon = data.get("location", {}).get("coordinates", [None, None])[0] if isinstance(data.get("location"), dict) else data.get("lon")
    if not name or lat is None or lon is None:
        return jsonify({"error":"missing name/lat/lon"}), 400

    conn = get_pg_conn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
                INSERT INTO patients (name, location)
                VALUES (%s, ST_SetSRID(ST_MakePoint(%s, %s), 4326))
                RETURNING id, name, ST_X(location) AS lon, ST_Y(location) AS lat
            """, (name, lon, lat))
            conn.commit()
            new = cur.fetchone()
            return jsonify(new), 201
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        release_pg_conn()

@bp.route("/patients/<int:pid>", methods=["PATCH"])
def update_patient(pid):
    data = request.get_json() or {}
    # Example: support name and partial location update
    name = data.get("name")
    lat = data.get("lat")
    lon = data.get("lon")

    if name is None and (lat is None or lon is None):
        return jsonify({"error":"nothing to update"}), 400

    conn = get_pg_conn()
    try:
        with conn.cursor() as cur:
            if name:
                cur.execute("UPDATE patients SET name=%s WHERE id=%s", (name, pid))
            if lat is not None and lon is not None:
                cur.execute("UPDATE patients SET location=ST_SetSRID(ST_MakePoint(%s, %s), 4326) WHERE id=%s", (lon, lat, pid))
            conn.commit()
            return jsonify({"status":"ok"}), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        release_pg_conn()
