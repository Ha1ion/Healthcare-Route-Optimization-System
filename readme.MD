# 🏥 2025 ISA 6120 ADB 期末專案：醫療保健系統 (Healthcare System)

## 大家記得每次都要先 pull
```bash
git pull origin main
```
## 現在有兩個docker compose
一般的是 step by step
test是一鍵啟動

## One-Click Quick Start
這是最快速的啟動方式，會自動打包並啟動所有服務 (Frontend, Backend, Database)。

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

## Manual Setup (Step-by-Step)

跟大家說一下 大家要抓下來測試的話 現在分四個部分，建議開 **四個 Terminal** 分別執行，以便觀察 Log。

### 1. Database (Docker)
啟動 Postgres (GIS) 和 Neo4j (Graph) 資料庫。
```bash
docker-compose up -d --build
```
> 第一次啟動會自動執行 seeding 腳本填入假資料。

```bash
docker-compose down 
```

### 2. Frontend
```bash
cd frontend
npm install  # 第一次才需要
npm start
```
- 網址：http://localhost:3000

### 3. Backend (Main API)
負責病患管理、醫生管理、與資料庫溝通。
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python run.py
```
- 網址：http://localhost:5000/api

### 4. Route Backend (Optimization Engine)
負責路徑規劃演算法。
```bash
cd backend/route_opt
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn api:app --reload --port 8000
```
- 網址：http://localhost:8000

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
│   ├── celery_worker.py             #  Celery Worker 進入點
│   ├── run.py                       #  Flask 伺服器進入點
│   ├── Dockerfile
│   └── requirements.txt             # 【後端】Python 依賴
│
├── /frontend/
│   ├── /src/
│   │   ├── /services/
│   │   │   └── api.js               # 【前端】API spec
│   │   └── ...
│   ├── Dockerfile
│   ├── nginx.conf                   #  Nginx 反向代理設定
│   ├── package.json
│   └── db.json                      # 【前端】假後端 (Mock API) 資料
│
└── /database/                       # 【資料庫】
    ├── init_spatial.sql             #  PostGIS: 建立空間資料表
    └── init_graph.cypher            #  Neo4j: 建立圖形節點與關係
```
---

## 5. 分工

### Frontend

- 撰寫 `docker-compose.yml`、`frontend/Dockerfile`、`backend/Dockerfile`、`frontend/nginx.conf`
- 撰寫並維護 `api.js` 作為 API 契約書
- 使用 `json-server` 建立假後端（`db.json`）
- 實作 React 地圖視覺化 (FR1.3)
- 實作前端輪詢 (Polling) 處理非同步任務 (NFR1)

---

### Backend

- 負責 Flask API 開發與 Celery 串接。
- 實作所有 `api.js` 定義的路由
- 呼叫 Celery 任務 `.delay()`
- 實作 `GET /api/task-result/:task_id` 查詢進度
- 設定 `celery_worker.py` 與 Celery Beat (FR3)
- 與資料庫專家整合查詢邏輯 (FR1.1, FR2.2)

---

### Database

- https://hackmd.io/@rcu0613/H1SPw9S--l
- https://hackmd.io/@rcu0613/rJel1qYrWWl
- 設計 PostGIS 與 Neo4j 架構、查詢邏輯。
- 撰寫 `.sql` 與 `.cypher` 腳本
- 在 `/spatial/queries.py` 與 `/graph/queries.py` 中實作查詢
- 供後端與演算法模組呼叫

---

### Route Algorithm

- 撰寫 Celery 背景任務與演算法模組。
- 在 `/tasks/` 下實作：
  - `routing.py`: 最佳路徑演算法 (FR1.2)
  - `emergency.py`: 緊急調度演算法 (FR4)
  - `traffic.py`: 抓取即時路況 (FR3)
- 將演算法包裝成 Celery 任務 (`@celery.task`)
- 呼叫資料庫查詢獲取即時資料

---

## 6. API spec

### API 基礎路徑 (Base Path)
**資料格式:** `application/json`

---

### 6.1 非同步任務流程 (Async Task Flow)

1. **前端** 呼叫 `POST /api/optimize/route`
2. **後端** 立即丟給 Celery，回傳 `task_id`（<1 秒）
3. **前端** 顯示「計算中...」畫面
4. **前端** 使用 `task_id` 輪詢 `GET /api/task-result/{task_id}`
5. **後端回應：**
   - `{"status": "PENDING"}`
   - `{"status": "SUCCESS", "result": {...}}`
   - `{"status": "FAILURE", "error": "..."}`

---

### 6.2 API Endpoints

#### 🩺 A. 核心資料 (Core Data)

| 方法 | 路徑 | 描述 | Request Body | 回傳範例 |
|------|------|------|---------------|-----------|
| **GET** | `/api/patients` | 獲取所有病患列表 (FR1) | None | `[{"id":1,"name":"...","location":{...}},...]` |
| **GET** | `/api/patients/{id}` | 獲取單一病患資料 | None | `{"id":1,"name":"...","appointments":[...]}` |
| **POST** | `/api/patients` | 新增病患 | `{"name":"...","location":{...}}` | `{"id":2,"name":"..."}` |
| **GET** | `/api/patrol-cars` | 獲取所有巡邏車狀態 | None | `[{"id":"car-001","status":"idle","location":{...}}]` |
| **GET** | `/api/appointments` | 獲取預約清單 (可依日期) | `(Query Params)``?date=YYYY-MM-DD` | `[{"id":101,"time":"..."}]` |
| **POST** | `/api/appointments` | 新增預約 | `{"patient_id":1,"doctor_id":5,"time":"..."}` | `{"id":102,"status":"scheduled"}` |

---

#### 📍 B. 資料庫查詢 API (DB Query APIs)

| 方法 | 路徑 | 描述 | Request Body | 回傳範例 |
|------|------|------|---------------|-----------|
| **GET** | `/api/spatial/coverage` | 查詢特定地點/時間的負責車輛 | `(Query Params)``?lat=...&lon=...&time=...` | `{"car_id":"car-002","eta_minutes":15}` |
| **POST** | `/api/graph/alternatives` | 查詢替代預約方案 | `{"patient_id":1,"requested_time":"..."}` | `[{"doctor":{...},"car":{...},"slot":"..."}]` |

---

#### ⚙️ C. 非同步任務 API (Async Task APIs)

| 方法 | 路徑 | 描述 | Request Body | 回傳範例 |
|------|------|------|---------------|-----------|
| **POST** | `/api/optimize/route` | 啟動路線優化任務 | `{"appointments":[101,102],"car_id":"car-001"}` | `{"task_id":"xyz-123-abc"}` |
| **POST** | `/api/optimize/emergency` | 處理緊急調度 | `{"patient_id":2,"urgency":"critical"}` | `{"task_id":"def-456-ghi"}` |
| **GET** | `/api/task-result/{task_id}` | 查詢任務結果 | None | `(計算中) {"status": "PENDING"}（已完成） {"status": "SUCCESS", "result": { ...GeoJSON LineString... }}（失敗） {"status": "FAILURE", "error": "..."}` |

---

#### 🚦 D. 即時數據 API (Real-Time Data APIs)

| 方法 | 路徑 | 描述 | Request Body | 回傳範例 |
|------|------|------|---------------|-----------|
| **GET** | `/api/traffic` | 獲取即時路況 | None | `{"segments":[{"path":[...],"status":"HEAVY_TRAFFIC"}]}` |
| **PUT** | `/api/patrol-cars/{car_id}/status` | 更新巡邏車狀態 | `{"status":"unavailable","reason":"..."}` | `{"status":"ok"}` |
| **PUT** | `/api/patients/{id}/condition` | 病患回報緊急狀況 | `{"condition":"critical"}` | `{"status":"emergency_task_created"}` |

---
