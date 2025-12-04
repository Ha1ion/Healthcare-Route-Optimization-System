# backend/app/api/routes_appointments.py
from flask import Blueprint, request, jsonify
from app.extensions import get_pg_conn, release_pg_conn
from psycopg2.extras import RealDictCursor

bp = Blueprint("appointments", __name__)

@bp.route("/appointments", methods=["GET"])
def get_appointments():
    date = request.args.get("date")
    conn = get_pg_conn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            if date:
                cur.execute("SELECT id, patient_id, doctor_id, scheduled_at FROM appointments WHERE DATE(scheduled_at)=%s ORDER BY scheduled_at", (date,))
            else:
                cur.execute("SELECT id, patient_id, doctor_id, scheduled_at FROM appointments ORDER BY scheduled_at LIMIT 200")
            rows = cur.fetchall()
            return jsonify(rows), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        release_pg_conn()

@bp.route("/appointments", methods=["POST"])
def create_appointment():
    data = request.get_json() or {}
    patient_id = data.get("patient_id")
    doctor_id = data.get("doctor_id")
    scheduled_at = data.get("scheduled_at")
    if not patient_id or not doctor_id or not scheduled_at:
        return jsonify({"error":"missing fields"}), 400

    conn = get_pg_conn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("INSERT INTO appointments (patient_id, doctor_id, scheduled_at) VALUES (%s, %s, %s) RETURNING id, patient_id, doctor_id, scheduled_at", (patient_id, doctor_id, scheduled_at))
            conn.commit()
            new = cur.fetchone()
            return jsonify(new), 201
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        release_pg_conn()
