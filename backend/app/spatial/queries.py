import os
import psycopg2
from psycopg2.extras import RealDictCursor
from flask import current_app

def get_db_connection():
    """建立 PostGIS 資料庫連線"""
    # 建議從環境變數或 config 讀取，這裡提供預設值
    conn = psycopg2.connect(
        host=os.getenv("POSTGRES_HOST", "localhost"),
        database=os.getenv("POSTGRES_DB", "healthcare_db"),
        user=os.getenv("POSTGRES_USER", "postgres"),
        password=os.getenv("POSTGRES_PASSWORD", "password"),
        port=os.getenv("POSTGRES_PORT", "5432")
    )
    return conn

def find_nearest_patrol_car(lat, lon, limit=1):
    """
    FR1.1: 給定位置，查詢最近的巡邏車 (KNN Query)
    使用 PostGIS 的 <-> 運算子進行高效的 KNN 排序
    """
    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # SQL 解說:
        # ST_MakePoint(lon, lat): 建立點
        # ST_SetSRID(..., 4326): 設定座標系為 WGS84
        # <-> : PostGIS 專用的距離排序運算子 (會利用空間索引)
        query = """
            SELECT 
                id, 
                car_identifier, 
                status,
                ST_X(location::geometry) as lon,
                ST_Y(location::geometry) as lat,
                ST_Distance(
                    location, 
                    ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography
                ) as distance_meters
            FROM patrol_cars
            WHERE status = 'idle'  -- 只找空閒的車 (可選)
            ORDER BY location <-> ST_SetSRID(ST_MakePoint(%s, %s), 4326)
            LIMIT %s;
        """
        cursor.execute(query, (lon, lat, lon, lat, limit))
        results = cursor.fetchall()
        return results
    except Exception as e:
        print(f"Spatial query error: {e}")
        return []
    finally:
        cursor.close()
        conn.close()

def update_car_location(car_id, lat, lon, status=None):
    """
    更新巡邏車的即時位置 (用於 FR3 即時路況或車輛追蹤)
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        if status:
            query = """
                INSERT INTO patrol_cars (car_identifier, location, status, last_updated)
                VALUES (%s, ST_SetSRID(ST_MakePoint(%s, %s), 4326), %s, NOW())
                ON CONFLICT (car_identifier) 
                DO UPDATE SET 
                    location = EXCLUDED.location,
                    status = EXCLUDED.status,
                    last_updated = NOW();
            """
            cursor.execute(query, (car_id, lon, lat, status))
        else:
            query = """
                UPDATE patrol_cars 
                SET location = ST_SetSRID(ST_MakePoint(%s, %s), 4326), last_updated = NOW()
                WHERE car_identifier = %s;
            """
            cursor.execute(query, (lon, lat, car_id))
            
        conn.commit()
        return True
    except Exception as e:
        print(f"Update location error: {e}")
        conn.rollback()
        return False
    finally:
        cursor.close()
        conn.close()