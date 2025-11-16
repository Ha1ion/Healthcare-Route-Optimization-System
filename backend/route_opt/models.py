from pydantic import BaseModel
from typing import List, Tuple, Dict, Any, Optional

class Patient(BaseModel):
    id: int
    location: Tuple[float, float]
    emergency: str

class Car(BaseModel):
    id: int
    location: Tuple[float, float]
    staff: List[str]

# === BARU: schema input dari backend temanmu ===
class PatientInput(BaseModel):
    id: int
    lat: float
    lon: float
    emergency: str
    name: Optional[str] = None  # optional, kalau temanmu mau kirim nama

class PatientBatchRequest(BaseModel):
    use_api: bool = True
    num_cars: int = 6
    traffic_model: str = "best_guess"   # <--- TAMBAHAN INI
    patients: List[PatientInput]
