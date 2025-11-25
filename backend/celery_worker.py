from app import create_app
from app.extensions import celery

app = create_app()
app.app_context().push()

# start with:
# celery -A app.extensions.celery worker --loglevel=info
