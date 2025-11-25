from flask import Blueprint, jsonify, request

bp = Blueprint("patients", __name__)

@bp.route("/patients", methods=["GET"])
def get_patients():
    # TODO: replace with DB query
    return jsonify([{"id": 1, "name": "John Doe"}, {"id": 2, "name": "Mary Yu"}])

@bp.route("/patients/<int:pid>", methods=["GET"])
def get_patient(pid):
    # TODO: query DB
    return jsonify({"id": pid, "name": "John Doe", "appointments": []})

@bp.route("/patients", methods=["POST"])
def create_patient():
    data = request.get_json()
    # TODO: insert into DB
    created = {"id": 123, **data}
    return jsonify(created), 201

@bp.route("/patients/<int:pid>", methods=["PATCH"])
def update_patient(pid):
    data = request.get_json()
    # TODO: update DB
    return jsonify({"status": "ok"})
