import polyline, googlemaps
from cachetools import TTLCache, cached
from math import radians, cos, sin, asin, sqrt
from .config import GOOGLE_MAPS_API_KEY

gmaps = googlemaps.Client(key=GOOGLE_MAPS_API_KEY) if GOOGLE_MAPS_API_KEY else None
DM_CACHE = TTLCache(maxsize=512, ttl=3600)
DIR_CACHE = TTLCache(maxsize=1024, ttl=3600)

def haversine_km(a, b):
    lat1, lon1 = a
    lat2, lon2 = b
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    dlon = lon2 - lon1
    dlat = lat2 - lat1
    a_v = sin(dlat/2)**2 + cos(lat1)*cos(lat2)*sin(dlon/2)**2
    return 6367 * 2 * asin(sqrt(a_v))

def cached_distance_matrix(origins, destinations, traffic_model="best_guess", use_api=True):
    """
    Bangun matriks biaya berbasis waktu tempuh (detik),
    menggunakan Google Distance Matrix dengan duration_in_traffic jika tersedia.
    Jika use_api=False atau gmaps tidak tersedia, fallback ke jarak geodesik (meter).
    """
    key = (tuple(origins), tuple(destinations), traffic_model, use_api)
    if key in DM_CACHE:
        return DM_CACHE[key]

    n, m = len(origins), len(destinations)
    matrix = [[0]*m for _ in range(n)]

    if gmaps and use_api:
        try:
            res = gmaps.distance_matrix(
                origins,
                destinations,
                mode='driving',
                departure_time='now',         # penting untuk realtime
                traffic_model=traffic_model   # best_guess / pessimistic / optimistic
            )
            for i in range(n):
                for j in range(m):
                    el = res['rows'][i]['elements'][j]
                    # Prioritas: duration_in_traffic (detik), fallback ke duration biasa
                    if 'duration_in_traffic' in el:
                        matrix[i][j] = el['duration_in_traffic']['value']
                    else:
                        matrix[i][j] = el['duration']['value']
        except Exception:
            # fallback ke jarak geodesik (meter) kalau API error
            for i in range(n):
                for j in range(m):
                    matrix[i][j] = haversine_km(origins[i], destinations[j]) * 1000.0
    else:
        # kalau tidak ada gmaps client atau use_api=False → pakai jarak geodesik
        for i in range(n):
            for j in range(m):
                matrix[i][j] = haversine_km(origins[i], destinations[j]) * 1000.0

    DM_CACHE[key] = matrix
    return matrix

@cached(DIR_CACHE)
def cached_directions(a, b):
    if not gmaps:
        return [a, b]
    try:
        r = gmaps.directions(a, b, mode='driving', departure_time="now")
        pts = r[0]['overview_polyline']['points']
        return polyline.decode(pts)
    except:
        return [a, b]
