# backend/app/api/routes_doctors.py
from flask import Blueprint, jsonify
from app.extensions import get_neo4j_driver

bp = Blueprint("doctors", __name__)

@bp.route("/doctors", methods=["GET"])
def get_doctors():
    driver = get_neo4j_driver()
    with driver.session() as session:
        q = "MATCH (d:Doctor) OPTIONAL MATCH (d)-[:ASSIGNED_TO]->(c:PatrolCar) RETURN d {.*, assigned_car: c.id} AS doctor ORDER BY d.id ASC"
        res = session.run(q)
        doctors = [r["doctor"] for r in res]
        return jsonify(doctors), 200
