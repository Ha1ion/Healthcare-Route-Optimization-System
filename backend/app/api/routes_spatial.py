from flask import Blueprint, request, jsonify

bp = Blueprint("spatial", __name__)

@bp.route("/spatial/coverage", methods=["GET"])
def spatial_coverage():
    lat = request.args.get("lat")
    lon = request.args.get("lon")
    time = request.args.get("time")
    # TODO: call PostGIS query function with lat/lon/time
    return jsonify({"car_id":"car-001", "eta_minutes": 15})
