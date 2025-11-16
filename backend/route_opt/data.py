import requests

VRP_BACKEND_URL = "http://localhost:8000/set_patients_and_build_routes"

payload = {
    "use_api": True,
    "num_cars": 6,
    "patients": [
        {
            "id": 1,
            "lat": 24.1485,
            "lon": 120.6752,
            "emergency": "normal",
            "name": "Patient A"
        },
        {
            "id": 2,
            "lat": 24.1550,
            "lon": 120.6701,
            "emergency": "urgent",
            "name": "Patient B"
        },
        {
            "id": 3,
            "lat": 24.1602,
            "lon": 120.6805,
            "emergency": "critical",
            "name": "Patient C"
        }
    ]
}

resp = requests.post(VRP_BACKEND_URL, json=payload)
print(resp.status_code, resp.json())
