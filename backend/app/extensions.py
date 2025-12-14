import atexit
import logging
from celery import Celery
from flask_cors import CORS
from flask import g
import psycopg2
from psycopg2 import pool
from neo4j import GraphDatabase

logger = logging.getLogger(__name__)

celery = Celery(__name__)

_pg_pool = None
_neo4j_driver = None

def init_celery(app):
    celery.conf.update(
        broker_url=app.config["CELERY_BROKER_URL"],
        result_backend=app.config["CELERY_RESULT_BACKEND"],
        task_serializer="json",
        result_serializer="json",
        accept_content=["json"],
    )
    
def init_postgres_pool(app, minconn=1, maxconn=10):
    """
    Initialize a ThreadedConnectionPool for psycopg2.
    Call this once during app startup.
    """
    global _pg_pool
    if _pg_pool is None:
        cfg = app.config
        retries = 5
        import time
        for i in range(retries):
            try:
                _pg_pool = psycopg2.pool.ThreadedConnectionPool(
                    minconn,
                    maxconn,
                    host=cfg["POSTGRES_HOST"],
                    port=cfg["POSTGRES_PORT"],
                    user=cfg["POSTGRES_USER"],
                    password=cfg["POSTGRES_PASSWORD"],
                    database=cfg["POSTGRES_DB"],
                )
                logger.info("Postgres connection pool initialized")
                break
            except Exception as e:
                if i < retries - 1:
                    wait_time = (i + 1) * 2  # Linear backoff: 2s, 4s, 6s...
                    logger.warning(f"Failed to init Postgres pool (attempt {i+1}/{retries}): {e}. Retrying in {wait_time}s...")
                    time.sleep(wait_time)
                else:
                    logger.exception("Failed to init Postgres pool after retries: %s", e)
                    raise
        
def get_pg_conn():
    """
    Acquire a connection from the pool and bind it to `flask.g` for request lifecycle.
    Use release_pg_conn() to return it.
    """
    global _pg_pool
    if _pg_pool is None:
        raise RuntimeError("Postgres pool is not initialized")
    if hasattr(g, "_pg_conn"):
        return g._pg_conn
    conn = _pg_pool.getconn()
    g._pg_conn = conn
    return conn

def release_pg_conn(exception=None):
    """
    Release connection bound to flask.g (called in teardown).
    Accepts optional exception param for compatibility with teardown callbacks.
    """
    global _pg_pool
    if hasattr(g, "_pg_conn") and _pg_pool is not None:
        try:
            _pg_pool.putconn(g._pg_conn)
        except Exception:
            logger.exception("Error returning pg connection to pool")
        finally:
            delattr(g, "_pg_conn")
            
def close_postgres_pool():
    global _pg_pool
    if _pg_pool:
        try:
            _pg_pool.closeall()
            logger.info("Postgres pool closed")
        except Exception:
            logger.exception("Error closing postgres pool")
        finally:
            _pg_pool = None
            
def init_neo4j_driver(app):
    """
    Initialize Neo4j driver. Use get_neo4j_driver() to create sessions.
    """
    global _neo4j_driver
    if _neo4j_driver is None:
        cfg = app.config
        auth_user = cfg.get("NEO4J_USER")
        auth_pass = cfg.get("NEO4J_PASSWORD")
        uri = cfg.get("NEO4J_URI")
        retries = 5
        import time
        for i in range(retries):
            try:
                _neo4j_driver = GraphDatabase.driver(uri, auth=(auth_user, auth_pass))
                # Verify connectivity
                _neo4j_driver.verify_connectivity()
                logger.info("Neo4j driver initialized")
                break
            except Exception as e:
                if i < retries - 1:
                    wait_time = (i + 1) * 2
                    logger.warning(f"Failed to init Neo4j driver (attempt {i+1}/{retries}): {e}. Retrying in {wait_time}s...")
                    time.sleep(wait_time)
                else:
                    logger.exception("Failed to init Neo4j driver after retries: %s", e)
                    raise
        
def get_neo4j_driver():
    if _neo4j_driver is None:
        raise RuntimeError("Neo4j driver not initialized")
    return _neo4j_driver

def close_neo4j_driver():
    global _neo4j_driver
    if _neo4j_driver:
        try:
            _neo4j_driver.close()
            logger.info("Neo4j driver closed")
        except Exception:
            logger.exception("Error closing neo4j driver")
        finally:
            _neo4j_driver = None
            
def _close_all():
    close_postgres_pool()
    close_neo4j_driver()

def init_extensions(app):
    # Allow frontend on different port to call (dev)
    CORS(app)
    init_celery(app)
    # Later: initialize DB, Neo4j drivers here
    
    # Init DBs
    init_postgres_pool(app)
    init_neo4j_driver(app)
    
    @app.teardown_appcontext
    def teardown_pg_conn(exception=None):
        release_pg_conn(exception)

    # Register atexit to close global drivers/pools when process exits
    atexit.register(_close_all)
