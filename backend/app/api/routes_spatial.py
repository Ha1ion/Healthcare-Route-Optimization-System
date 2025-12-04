# backend/app/api/routes_spatial.py
from flask import Blueprint, request, jsonify
from app.spatial import queries as spatial_queries  # 假設你有這個模組

bp = Blueprint("spatial", __name__)

# Keep old path used in frontend (/spatial-coverage) and new RESTy path (/spatial/coverage)
@bp.route("/spatial-coverage", methods=["GET"])
@bp.route("/spatial/coverage", methods=["GET"])
def spatial_coverage():
    lat = request.args.get("lat", type=float)
    lon = request.args.get("lon", type=float)
    if lat is None or lon is None:
        return jsonify({"error": "Missing lat/lon"}), 400

    nearest = spatial_queries.find_nearest_patrol_car(lat, lon, limit=1)
    if not nearest:
        return jsonify({"message":"No cars available"}), 404
    best = nearest[0]
    eta_minutes = round((best['distance_meters'] / 1000) / 30 * 60)
    return jsonify({
        "car_id": best['car_identifier'],
        "status": best['status'],
        "distance_meters": best['distance_meters'],
        "eta_minutes": eta_minutes
    }), 200

# endpoint to update a car location (frontend may use /patrol-cars/<id>)
@bp.route("/spatial/car/<car_id>/location", methods=["POST"])
def update_car_location(car_id):
    body = request.get_json() or {}
    lat = body.get("lat")
    lon = body.get("lon")
    status = body.get("status", None)
    if lat is None or lon is None:
        return jsonify({"error":"Missing lat/lon"}), 400
    ok = spatial_queries.update_car_location(car_id, lat, lon, status)
    if ok:
        return jsonify({"status":"ok"}), 200
    return jsonify({"error":"update failed"}), 500
