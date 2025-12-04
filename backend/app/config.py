from dotenv import load_dotenv
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]  # project root
env_path = BASE_DIR / ".env"
load_dotenv(dotenv_path=env_path)

class Config:
    # Flask
    SECRET_KEY = os.getenv("SECRET_KEY", "change_me_to_a_random_secret")
    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = os.getenv("FLASK_DEBUG", "0") in ("1", "true", "True")

    # Celery / Redis (default local)
    CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")
    CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/0")
    
    # VRP FastAPI URL
    VRP_BASE_URL = os.getenv("VRP_BASE_URL", "http://localhost:8000")

    # Postgres / PostGIS
    POSTGRES_HOST = os.getenv("POSTGRES_HOST", "localhost")
    POSTGRES_PORT = int(os.getenv("POSTGRES_PORT", 5432))
    POSTGRES_USER = os.getenv("POSTGRES_USER", "postgres")
    POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "password")
    POSTGRES_DB = os.getenv("POSTGRES_DB", "healthcare_db")
    # Optional SQLAlchemy URI (if you use SQLAlchemy elsewhere)
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "SQLALCHEMY_DATABASE_URI",
        f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}"
    )

    # Neo4j
    NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
    NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
    NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", os.getenv("NEO4J_AUTH", "").split("/", 1)[-1] or "password")
    # Also support docker-compose style NEO4J_AUTH=neo4j/password
    NEO4J_AUTH = os.getenv("NEO4J_AUTH", f"{NEO4J_USER}/{NEO4J_PASSWORD}")

    # DB init toggle (useful for test compose)
    DB_INIT = os.getenv("DB_INIT", "false").lower() in ("1", "true", "yes")
