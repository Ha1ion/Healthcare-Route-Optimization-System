from flask import Blueprint, jsonify, request

bp = Blueprint("patrolcars", __name__)

@bp.route("/patrol-cars", methods=["GET"])
def get_patrol_cars():
    # TODO: query DB
    return jsonify([{"id":"car-001","status":"idle","location":{}}])

@bp.route("/patrol-cars/<car_id>", methods=["PUT"])
def update_patrol_car(car_id):
    data = request.get_json()
    # TODO: update DB
    return jsonify({"status":"ok"})
