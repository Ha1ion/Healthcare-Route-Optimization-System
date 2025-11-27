import requests
from app.extensions import celery
from flask import current_app

@celery.task(bind=True)
def set_and_build_task(self, payload):
    try:
        VRP_BASE = current_app.config["VRP_BASE_URL"]
        r = requests.post(f"{VRP_BASE}/set_patients_and_build_routes", json=payload, timeout=120)
        r.raise_for_status()
        return r.json()
    except Exception as e:
        raise
