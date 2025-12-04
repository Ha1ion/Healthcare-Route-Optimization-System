# backend/app/api/routes_traffic.py
from flask import Blueprint, jsonify

bp = Blueprint("traffic", __name__)

@bp.route("/traffic", methods=["GET"])
def get_traffic():
    # stub sample — 若你有實際 traffic feed，改為取 DB / external API
    sample = {"status":"ok","congestion_level":"moderate","updated_at":None}
    return jsonify(sample), 200
