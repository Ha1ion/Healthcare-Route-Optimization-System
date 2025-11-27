from flask import Blueprint, jsonify, request, current_app
bp = Blueprint("patients", __name__)

PATIENTS = [
    {"id": 1, "name": "Uray 測試API", "location": {"type": "Point", "coordinates": [120.643, 24.163]}},
    {"id": 2, "name": "陳小美", "location": {"type": "Point", "coordinates": [120.643, 24.137]}}
]

def _next_id():
    return max(p["id"] for p in PATIENTS) + 1 if PATIENTS else 1

@bp.route("/patients", methods=["GET"])
def get_patients():
    # TODO: replace with DB query
    return jsonify(PATIENTS), 200

@bp.route("/patients/<int:pid>", methods=["GET"])
def get_patient(pid):
    # TODO: query DB
    p = next((x for x in PATIENTS if x["id"] == pid), None)
    if not p:
        return jsonify({"error": "not found"}), 404
    return jsonify(p), 200

@bp.route("/patients", methods=["POST"])
def create_patient():
    data = request.get_json()
    # TODO: insert into DB
    new = {"id": _next_id(), **data}
    PATIENTS.append(new)
    return jsonify(new), 201

@bp.route("/patients/<int:pid>", methods=["PATCH"])
def update_patient(pid):
    data = request.get_json()
    # TODO: update DB
    return jsonify({"status": "ok"})
