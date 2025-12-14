from flask import Flask, jsonify
from flask_cors import CORS
from .extensions import init_extensions

def create_app():
    app = Flask(__name__)
    CORS(app)  # Enable CORS for all routes
    app.config.from_object("app.config.Config")
    init_extensions(app)

    @app.route("/")
    def index():
        return jsonify({"status": "ok", "message": "Backend running"}), 200

    # register blueprints
    from .api.routes_patients import bp as patients_bp
    from .api.routes_appointments import bp as appointments_bp
    from .api.routes_patrolcars import bp as patrolcars_bp
    from .api.routes_spatial import bp as spatial_bp
    from .api.routes_graph import bp as graph_bp
    from .api.routes_optimize import bp as optimize_bp
    from .api.routes_traffic import bp as traffic_bp
    from .api.routes_doctors import bp as doctors_bp

    app.register_blueprint(patients_bp, url_prefix="/api")
    app.register_blueprint(appointments_bp, url_prefix="/api")
    app.register_blueprint(patrolcars_bp, url_prefix="/api")
    app.register_blueprint(spatial_bp, url_prefix="/api")
    app.register_blueprint(graph_bp, url_prefix="/api")
    app.register_blueprint(optimize_bp, url_prefix="/api")
    app.register_blueprint(traffic_bp, url_prefix="/api")
    app.register_blueprint(doctors_bp, url_prefix="/api")

    return app
