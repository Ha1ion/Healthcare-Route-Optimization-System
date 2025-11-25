from app.extensions import celery
from app import create_app
import requests

# Load config from Flask app (optional)
app = create_app()
VRP_BASE = app.config.get("VRP_BASE_URL", "http://localhost:8000")

@celery.task(bind=True)
def optimize_route_task(self, payload):
    try:
        r = requests.post(f"{VRP_BASE}/rebuild_routes", json=payload, timeout=120)
        r.raise_for_status()
        return r.json()
    except Exception as e:
        # Propagate exception to Celery (it becomes FAILURE)
        raise

@celery.task(bind=True)
def emergency_task(self, payload):
    try:
        r = requests.post(f"{VRP_BASE}/add_emergency", json=payload, timeout=60)
        r.raise_for_status()
        return r.json()
    except Exception as e:
        raise
