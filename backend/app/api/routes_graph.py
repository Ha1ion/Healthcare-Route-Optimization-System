# backend/app/api/routes_graph.py
from flask import Blueprint, request, jsonify
from app.graph.queries import find_alternative_appointments, assign_patient_to_doctor

bp = Blueprint("graph", __name__)

@bp.route("/graph-alternatives", methods=["GET", "POST"])
@bp.route("/graph/alternatives", methods=["POST"])
def graph_alternatives():
    # support both GET (frontend compatibility) and POST
    payload = request.get_json() or {}
    patient_id = payload.get("patient_id") or request.args.get("patient_id")
    specialty = payload.get("specialty") or request.args.get("specialty")
    if not patient_id:
        return jsonify({"error":"Missing patient_id"}), 400
    alts = find_alternative_appointments(patient_id, required_specialty=specialty)
    return jsonify(alts), 200

@bp.route("/graph/assign", methods=["POST"])
def graph_assign():
    payload = request.get_json() or {}
    ok = assign_patient_to_doctor(payload.get("patient_id"), payload.get("doctor_id"), payload.get("time"))
    if ok:
        return jsonify({"status":"assigned"}), 201
    return jsonify({"error":"assignment failed"}), 500
