from flask import Blueprint, jsonify

bp = Blueprint("traffic", __name__)

@bp.route("/traffic", methods=["GET"])
def get_traffic():
    # TODO: integrate traffic provider or cache
    return jsonify({"segments": []})
