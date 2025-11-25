from flask import Blueprint, request, jsonify
from app.tasks.routing import optimize_route_task, emergency_task
from app.extensions import celery
from celery.result import AsyncResult

bp = Blueprint("optimize", __name__)

@bp.route("/optimize/route", methods=["POST"])
def start_optimize_route():
    payload = request.get_json()
    task = optimize_route_task.delay(payload)
    return jsonify({"task_id": task.id}), 202

@bp.route("/optimize/emergency", methods=["POST"])
def start_optimization_emergency():
    payload = request.get_json()
    task = emergency_task.delay(payload)
    return jsonify({"task_id": task.id}), 202

@bp.route("/task-result/<task_id>", methods=["GET"])
def get_task_result(task_id):
    res = AsyncResult(task_id, app=celery)
    if res.state == "PENDING":
        return jsonify({"status": "PENDING"})
    elif res.state == "SUCCESS":
        return jsonify({"status": "SUCCESS", "result": res.result})
    else:
        return jsonify({"status": "FAILURE", "error": str(res.result)}), 500
