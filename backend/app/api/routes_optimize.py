from flask import Blueprint, request, jsonify
from app.tasks.routing import set_and_build_task
from app.extensions import celery
from celery.result import AsyncResult

bp = Blueprint("optimize", __name__)

@bp.route("/set_patients", methods=["POST"])
def set_patients():
    payload = request.get_json(force=True)
    task = set_and_build_task.delay(payload)
    return jsonify({"task_id": task.id, "status": "PENDING"}), 202

# -------------------------------
# Query task result
# -------------------------------
@bp.route("/task-result/<task_id>", methods=["GET"])
def get_task_result(task_id):
    res = AsyncResult(task_id, app=celery)

    if res.state == "PENDING":
        return jsonify({"status": "PENDING"})

    elif res.state == "SUCCESS":
        return jsonify({"status": "SUCCESS", "result": res.result})

    else:
        return jsonify({"status": "FAILURE", "error": str(res.result)}), 500
