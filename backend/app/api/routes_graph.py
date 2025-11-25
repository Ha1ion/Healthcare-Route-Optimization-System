from flask import Blueprint, request, jsonify

bp = Blueprint("graph", __name__)

@bp.route("/graph/alternatives", methods=["POST"])
def graph_alternatives():
    payload = request.get_json()
    # TODO: call Neo4j query to find alternatives
    return jsonify([])
