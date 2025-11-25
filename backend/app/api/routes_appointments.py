from flask import Blueprint, jsonify, request

bp = Blueprint("appointments", __name__)

@bp.route("/appointments", methods=["GET"])
def get_appointments():
    date = request.args.get("date")
    # TODO: query DB, filter by date if provided
    return jsonify([])

@bp.route("/appointments", methods=["POST"])
def create_appointment():
    payload = request.get_json()
    # TODO: insert into DB
    return jsonify({"id": 101, "status": "scheduled"}), 201
