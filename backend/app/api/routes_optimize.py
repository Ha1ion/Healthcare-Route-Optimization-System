# backend/app/api/routes_optimize.py
from flask import Blueprint, request, jsonify
from app.extensions import celery  # 若你已建立 celery app

bp = Blueprint("optimize", __name__)

@bp.route("/optimize-route", methods=["POST", "GET"])
def optimize_route():
    # frontend expects GET returning fixed task id for testing; support both
    # 如果有 celery task: task = optimize_task.delay(args); return task.id
    # for now return stub
    return jsonify({"task_id":"stub-task-123"}), 200

@bp.route("/optimize-emergency", methods=["POST", "GET"])
def optimize_emergency():
    return jsonify({"task_id":"stub-emergency-123"}), 200

@bp.route("/task-result", methods=["GET"])
@bp.route("/task-result/<task_id>", methods=["GET"])
def task_result(task_id=None):
    # For test, always return success
    return jsonify({"task_id": task_id or "stub-task-123", "status":"SUCCESS", "result": {}}), 200
