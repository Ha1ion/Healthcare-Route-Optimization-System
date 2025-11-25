import os

class Config:

    # Celery / Redis (default local)
    CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")
    CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/0")

    # VRP FastAPI URL
    VRP_BASE_URL = os.getenv("VRP_BASE_URL", "http://localhost:8000")
