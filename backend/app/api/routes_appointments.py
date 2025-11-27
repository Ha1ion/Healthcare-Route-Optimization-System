# backend/app/api/routes_appointments.py
from flask import Blueprint, jsonify, request
from datetime import datetime

bp = Blueprint("appointments", __name__)

APPTS = [
    {"id": 101, "patient_id": 1, "doctor_id": 5, "time": "2025-11-12T14:00:00Z", "status": "scheduled"},
    {"id": 102, "patient_id": 2, "doctor_id": 3, "time": "2025-11-12T15:00:00Z", "status": "scheduled"},
]

def _next_id():
    return max(a["id"] for a in APPTS) + 1 if APPTS else 1

@bp.route("/appointments", methods=["GET"])
def get_appointments():
    date = request.args.get("date")  # expects YYYY-MM-DD
    if date:
        try:
            # filter by date part of ISO timestamp (UTC)
            def same_date(iso_ts):
                return iso_ts.startswith(date)
            filtered = [a for a in APPTS if a["time"].startswith(date)]
            return jsonify(filtered), 200
        except Exception:
            return jsonify({"error": "bad date format, use YYYY-MM-DD"}), 400
    return jsonify(APPTS), 200

@bp.route("/appointments", methods=["POST"])
def create_appointment():
    payload = request.get_json()
    new = {"id": _next_id(), **payload}
    APPTS.append(new)
    return jsonify(new), 201
