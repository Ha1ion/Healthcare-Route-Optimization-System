# 🏥 2025 ISA 6120 ADB 期末專案：醫療保健系統 (Healthcare System)

## 有兩個docker compose
一般的是 step by step
test是一鍵啟動

## One-Click Quick Start (Kubernetes/K3s)
本專案現支援 **Kubernetes (K3s)** 微服務部署，所有 Kubernetes 配置檔都統一存放於 `k8s/` 資料夾中。
這是建議的生產/叢集部署方式，包含了如何佈建資料庫 (PostGIS, Neo4j)、前後端 API 以及資料填充任務等設定。

詳情請參考 [k8s/README.md](k8s/README.md) 進行部署。

---

## Local Quick Start (Docker Compose)
若您只需在本地端快速啟動測試，會自動打包並啟動所有服務 (Frontend, Backend, Database)。

```bash
docker-compose -f docker-compose.test.yml up -d --build
```
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000/api
- **Route Engine**: http://localhost:8000/docs

若要 **暫停 (Stop)** 服務（下次可快速啟動）：
```bash
docker-compose -f docker-compose.test.yml stop
docker-compose -f docker-compose.test.yml start
```

若要 **完全移除 (Down)** 容器與網路（清除暫存）：
```bash
docker-compose -f docker-compose.test.yml down
```

---


## 1. 專案總覽 (Overview)
本專案旨在開發一個全面的醫療保健系統，以應對許多人在獲取醫療服務時面臨的地理或物理障礙。
系統將持續監測患者健康狀況，並整合**空間與圖形資料庫技術**，不僅提高患者福祉，同時也優化醫療服務提供者的營運效率。

---

## 2. 核心需求 (Requirements)

### 2.1 功能性需求 (Functional Requirements)

#### 核心功能 (Mandatory)

**FR1 - 空間資料庫 (Spatial DB):**
必須管理患者和巡邏車的地理空間數據。

- **FR1.1 (查詢)：**
  給定患者位置和時間，系統必須能識別負責該區域的巡邏車。
- **FR1.2 (路徑規劃)：**
  給定某日某區域的預約列表，系統必須能設計出最高效的拜訪路線。
- **FR1.3 (GUI)：**
  必須提供一個圖形使用者介面（地圖），以視覺化方式展示查詢結果。

**FR2 - 圖形資料庫 (Graph DB):**
必須使用圖形資料庫（如 Neo4j）來表示實體（患者、醫生、巡邏車）之間的複雜關係。

- **FR2.1 (排程)：**
  必須能根據這些關係來安排資源和預約。
- **FR2.2 (替代方案)：**
  當有新的患者請求時，系統必須能顯示所有可能的替代預約方案。

#### 即時功能 (Optional but Implemented)

- **FR3 - 即時路況：**
  必須整合即時交通數據，以優化巡邏車的行駛時間。
  系統必須能根據交通擁堵或事故動態調整路線。

- **FR4 - 緊急應變：**
  系統必須能處理緊急情況（如患者病情突變、車輛突發狀況）。
  系統在計算路線時，必須能考慮「急迫性」並優先選擇最快路線。

---

### 2.2 非功能性需求 (Non-Functional Requirements)

| 編號 | 名稱 | 描述 |
|------|------|------|
| **NFR1** | 非同步處理 (Performance) | 系統必須能在不凍結 (block) 使用者介面的情況下處理耗時任務（如路徑規劃、緊急調度）。 |
| **NFR2** | 可靠性 (Reliability) | 即時任務與背景任務必須與核心 API 分離，確保系統穩定。 |
| **NFR3** | 可維護性 (Maintainability) | 程式碼必須模組化，明確分離前端、後端、資料庫與演算法層。 |
| **NFR4** | 可移植性 (Portability) | 專案必須能以 `docker-compose up` 一鍵啟動所有服務。 |
| **NFR5** | 易用性 (Usability) | 地圖介面必須清晰、即時地反映車輛位置與交通狀況。 |

---

## 3. 技術棧與選用理由 (Technology Stack)

| 技術 | 類別 | 理由 |
|------|------|------|
| **React** | 前端 | 提供現代化 UI，支援互動地圖與非同步資料更新。 |
| **Flask** | 後端 | 輕量快速，能與 Celery、Python 生態整合。 |
| **PostGIS** | 空間資料庫 | 處理地理查詢與路由計算的業界標準。 |
| **Neo4j** | 圖形資料庫 | 高效處理關聯查詢，支援替代預約推薦。 |
| **FastAPI** | Route Engine | 專門負責路徑規劃與緊急調度演算法，取代部分背景任務。 |
| **Celery** | 任務佇列 | 處理非同步與耗時任務（路徑規劃、緊急調度）。 |
| **Redis** | Broker / Cache | 作為 Celery 的任務代理與即時路況快取。 |
| **Docker** | Container | 打包所有服務，確保跨環境一致性。 |
| **Nginx** | Web 伺服器 | 提供前端檔案並作為反向代理。 |

---

## 4. 專案資料夾架構 (Project Structure)
```bash
/healthcare-project/
├── .gitignore
├── docker-compose.yml
│
├── /backend/
│   ├── /app/                        # Flask 應用核心
│   │   ├── __init__.py              # App Factory (create_app)
│   │   │
│   │   ├── /api/                    # 【後端】API route (Blueprints)
│   │   │   ├── routes_patients.py
│   │   │   └── routes_optimize.py
│   │   │
│   │   ├── /spatial/                # 【資料庫】空間資料庫查詢邏輯
│   │   │   └── queries.py
│   │   │
│   │   ├── /graph/                  # 【資料庫】圖形資料庫查詢邏輯
│   │   │   └── queries.py
│   │   │
│   │   ├── /tasks/                  # 【Route 優化】演算法 (Celery 任務)
│   │   │   ├── routing.py           #  (FR1.2) 最佳路徑演算法
│   │   │   ├── emergency.py         #  (FR4)   緊急調度演算法
│   │   │   └── traffic.py           #  (FR3)   即時路況抓取任務
│   │   │
│   │   ├── config.py                #  設定檔 (環境變數)
│   │   └── extensions.py            #  初始化 Celery, DB
│   │
|   ├── celery_worker.py             #  Celery Worker 進入點
│   ├── run.py                       #  Flask 伺服器進入點
│   ├── Dockerfile
│   └── requirements.txt             # 【後端】Python 依賴
│
├── /backend/route_opt/              # 【Route 優化】FastAPI VRP 引擎
│   ├── api.py                       #  FastAPI 進入點
│   ├── solver.py                    #  VRP 演算法核心
│   └── utils.py                     #  地圖與交通距離計算
│
├── /frontend/
│   ├── /src/
│   │   ├── /services/
│   │   │   └── api.js               # 【前端】API spec
│   │   └── ...
│   ├── Dockerfile
│   ├── nginx.conf                   #  Nginx 反向代理設定
│   └── package.json
│
└── /database/                       # 【資料庫】
    ├── init_spatial.sql             #  PostGIS: 建立空間資料表
    └── init_graph.cypher            #  Neo4j: 建立圖形節點與關係
```
---

## 5. API spec

本專案採用**雙後端架構**：
1. **Core Data API (Flask)**: `http://localhost:5000/api`
2. **Route Engine API (FastAPI)**: `http://localhost:8000`

**資料格式:** `application/json`

---

### 5.1 非同步任務流程 (Async Task Flow)

1. **前端** 呼叫 `POST http://localhost:8000/rebuild_routes` 通知引擎重新計算 6 台車的路線。
2. **後端引擎** 立即開始計算，並於記憶體中維護最新狀態 (`state`)。
3. **前端** 使用 `setInterval` 每秒輪詢 (Polling) `GET http://localhost:8000/state` 獲取最新路線、車輛位置與 ETA。
4. **引擎回應** 包含各車輛的 Polyline, Progress, 以及所有患者的預計抵達時間 (ETA)。

---

### 5.2 API Endpoints

#### 🩺 A. 核心資料 (Core Data - Flask Port 5000)

| 方法 | 路徑 | 描述 | Request Body | 回傳範例 |
|------|------|------|---------------|-----------|
| **GET** | `/api/patients` | 獲取所有病患列表 (FR1) | None | `[{"id":1,"name":"...","location":{...}},...]` |
| **GET** | `/api/patients/{id}` | 獲取單一病患資料 | None | `{"id":1,"name":"...","status":"..."}` |
| **POST** | `/api/patients` | 新增病患 | `{"name":"...","location":{...}}` | `{"id":2,"name":"..."}` |
| **GET** | `/api/patrol-cars` | 獲取所有巡邏車狀態 | None | `[{"id":"car-001","status":"idle","location":{...}}]` |
| **GET** | `/api/doctors` | 獲取所有醫生列表 | None | `[{"id":1,"name":"Dr. Smith","specialty":"..."}]` |
| **GET** | `/api/appointments` | 獲取預約清單 (可依日期) | `(Query Params)``?date=YYYY-MM-DD` | `[{"id":101,"time":"..."}]` |
| **POST** | `/api/appointments` | 新增預約 | `{"patient_id":1,"doctor_id":5,"time":"..."}` | `{"id":102,"status":"scheduled"}` |

---

#### 📍 B. 資料庫查詢 API (DB Query APIs - Flask Port 5000)

| 方法 | 路徑 | 描述 | Request Body | 回傳範例 |
|------|------|------|---------------|-----------|
| **GET** | `/api/spatial/coverage` | 查詢特定地點/時間的負責車輛 | `(Query Params)``?lat=...&lon=...&time=...` | `{"car_id":"car-002","eta_minutes":15}` |
| **POST** | `/api/graph/alternatives` | 查詢替代預約方案 | `{"patient_id":1,"requested_time":"..."}` | `[{"doctor":{...},"car":{...},"slot":"..."}]` |

---

#### ⚙️ C. 路徑優化引擎 (Route Engine - FastAPI Port 8000)

| 方法 | 路徑 | 描述 | Request Body | 回傳範例 |
|------|------|------|---------------|-----------|
| **GET** | `/state` | 獲取當前所有車輛位置、路線、進度與 ETA | None | `{"patients": [...], "routes": [...], "car_positions": [...], "etas": {...}}` |
| **POST** | `/rebuild_routes` | 強制重新計算所有路線 | `{"num_cars": 6, "use_api": true, "traffic_model": "best_guess"}` | `{"ok": true, "routes_built": true, "routes": [...]}` |
| **POST** | `/add_emergency` | 新增緊急病患並即時插入適合巡邏車路線 | `{"lat": ..., "lon": ..., "level": "critical", "name": "..."}` | `{"added": 12, "rerouted_car": 3}` |
| **POST** | `/reset_simulation` | 重置模擬器狀態 | None | `{"ok": true}` |

---

#### 🚦 D. 即時數據 API (Real-Time Data APIs - Flask Port 5000)

| 方法 | 路徑 | 描述 | Request Body | 回傳範例 |
|------|------|------|---------------|-----------|
| **GET** | `/api/traffic` | 獲取即時路況 | None | `{"segments":[{"path":[...],"status":"HEAVY_TRAFFIC"}]}` |
| **PUT** | `/api/patrol-cars/{car_id}/status` | 更新巡邏車狀態 | `{"status":"unavailable","reason":"..."}` | `{"status":"ok"}` |
| **PATCH** | `/api/patients/{id}` | 更新病患狀態 | `{"status":"critical"}` | `{"status":"ok"}` |

---
