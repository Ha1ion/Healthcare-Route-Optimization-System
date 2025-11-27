from flask import Blueprint, jsonify
bp = Blueprint("doctors", __name__)

DOCTORS = [
    { "id": 1, "name": "李醫師", "specialty": "心臟科", "status": "available" },
    { "id": 2, "name": "林醫師", "specialty": "內科", "status": "busy" },
    { "id": 3, "name": "王醫師", "specialty": "外科", "status": "available" },
]

@bp.route("/doctors", methods=["GET"])
def get_doctors():
    return jsonify(DOCTORS), 200
