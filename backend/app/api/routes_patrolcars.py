from flask import Blueprint, jsonify, request

bp = Blueprint("patrolcars", __name__)

PATROLS = [
    {"id": "car-001 Uray測試API", "status": "idle", "location": {"type": "Point", "coordinates": [120.673, 24.147]}},
    {"id": "car-002", "status": "busy", "location": {"type": "Point", "coordinates": [120.693, 24.183]}},
]


@bp.route("/patrol-cars", methods=["GET"])
def get_patrol_cars():
    # TODO: query DB
    return jsonify(PATROLS), 200

@bp.route("/patrol-cars/<car_id>", methods=["PUT"])
def update_patrol_car(car_id):
    data = request.get_json()
    # TODO: update DB
    data = request.get_json()
    car = next((c for c in PATROLS if c["id"] == car_id), None)
    if not car:
        return jsonify({"error": "not found"}), 404
    car.update(data)
    return jsonify(car), 200
