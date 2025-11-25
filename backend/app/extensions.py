from celery import Celery
from flask_cors import CORS

celery = Celery(__name__)

def init_celery(app):
    celery.conf.update(
        broker_url=app.config["CELERY_BROKER_URL"],
        result_backend=app.config["CELERY_RESULT_BACKEND"],
        task_serializer="json",
        result_serializer="json",
        accept_content=["json"],
    )

def init_extensions(app):
    # Allow frontend on different port to call (dev)
    CORS(app)
    init_celery(app)
    # Later: initialize DB, Neo4j drivers here
