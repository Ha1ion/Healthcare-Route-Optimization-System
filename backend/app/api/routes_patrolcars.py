# backend/app/api/routes_patrolcars.py
from flask import Blueprint, request, jsonify
from app.extensions import get_pg_conn, release_pg_conn
from psycopg2.extras import RealDictCursor

bp = Blueprint("patrolcars", __name__)

@bp.route("/patrol-cars", methods=["GET"])
def list_cars():
    conn = get_pg_conn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT car_identifier AS id, status, ST_X(location) AS lon, ST_Y(location) AS lat FROM patrol_cars ORDER BY car_identifier")
            rows = cur.fetchall()
            return jsonify(rows), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        release_pg_conn()

@bp.route("/patrol-cars/<string:car_id>", methods=["PUT", "PATCH"])
def update_car(car_id):
    data = request.get_json() or {}
    status = data.get("status")
    lat = data.get("lat")
    lon = data.get("lon")
    if lat is None or lon is None:
        return jsonify({"error":"missing lat/lon"}), 400

    conn = get_pg_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO patrol_cars (car_identifier, status, location)
                VALUES (%s, %s, ST_SetSRID(ST_MakePoint(%s, %s), 4326))
                ON CONFLICT (car_identifier) DO UPDATE SET status = EXCLUDED.status, location = EXCLUDED.location
            """, (car_id, status or 'idle', lon, lat))
            conn.commit()
            return jsonify({"status":"ok"}), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        release_pg_conn()
