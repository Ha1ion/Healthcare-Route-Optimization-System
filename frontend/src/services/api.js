import axios from 'axios';
// 1. 建立一個共用的 Axios "Client"
//const apiClient = axios.create({
/**
 * 這是 API 的基礎路徑
 * * 我們會啟動 json-server 在 3001 port，所以我們指向它。
 * 當後端同學準備好後，我們再把它改成 Vite 的代理路徑 '/api'
 */
//  baseURL: 'http://localhost:3001',
//  headers: {
//    'Content-Type': 'application/json',
//  },
//});

//   baseURL: 'http://localhost:5000/api',

const apiClient = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});


// aaaaaaaaaa
const vrpClient = axios.create({
  baseURL: 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
});

export const vrpGetState = () => vrpClient.get('/state');

export const vrpStatus = () => vrpClient.get('/status');

export const vrpRebuildRoutes = (
  numCars = 6,
  useApi = true,
  trafficModel = "best_guess"
) =>
  vrpClient.post('/rebuild_routes', {
    num_cars: numCars,
    use_api: useApi,
    traffic_model: trafficModel,
  });



export const vrpSetPatientsAndBuildRoutes = (payload) =>
  vrpClient.post('/set_patients_and_build_routes', payload);

export const vrpAddEmergency = (lat, lon, level = 'critical', name = "Emergency Patient", db_id = -1) =>
  vrpClient.post('/add_emergency', { lat, lon, level, name, db_id });

export const vrpRandomNearDepot = () => vrpClient.get('/random_near_depot');

export const vrpResetSimulation = () =>
  vrpClient.post('/reset_simulation');

// aaaaaaaaaa
export const getPatients = () => apiClient.get('/patients');

export const getPatientById = (id) => apiClient.get(`/patients/${id}`);

export const createPatient = (patientData) => apiClient.post('/patients', patientData);

export const deletePatient = (id) => apiClient.delete(`/patients/${id}`);

export const getPatrolCars = () => apiClient.get('/patrol-cars');

export const getDoctors = () => apiClient.get('/doctors');

export const getAppointments = (date) => {
  if (date) {
    return apiClient.get('/appointments', { params: { date } });
  }
  return apiClient.get('/appointments');
};

export const createAppointment = (appointmentData) => apiClient.post('/appointments', appointmentData);

/**
 * 📍 B. 資料庫查詢 API (DB Query APIs)
 */
export const getSpatialCoverage = (lat, lon, time) => {
  // json-server 不太會處理 query params，所以我們直接抓固定的假資料
  return apiClient.get('/spatial-coverage');
};
//apiClient.get('/spatial/coverage', { params: { lat, lon, time } });

export const getGraphAlternatives = (patientId, requestedTime) => {
  // json-server 不太會處理 POST，所以我們用 GET 抓固定的假資料
  return apiClient.get('/graph-alternatives');
};
//apiClient.post('/graph/alternatives', { patient_id: patientId, requested_time: requestedTime });

/**
 * ⚙️ C. 非同步任務 API (Async Task APIs)
 */
export const requestRouteOptimization = (appointmentIds, carId) => {
  // json-server 不會真的執行 Celery，所以我們用 GET 抓固定的假 task_id
  return apiClient.get('/optimize-route');
};
//apiClient.post('/optimize/route', { appointments: appointmentIds, car_id: carId });

export const requestEmergencyOptimization = (patientId, urgency) => {
  return apiClient.get('/optimize-emergency');
};
//apiClient.post('/optimize/emergency', { patient_id: patientId, urgency });

export const getTaskResult = (taskId) => {
  // 我們總是回傳固定的 "SUCCESS" 結果，用於測試
  return apiClient.get('/task-result');
};
//apiClient.get(`/task-result/${taskId}`);

/**
 * 🚦 D. 即時數據 API (Real-Time Data APIs)
 */
export const getTraffic = () => apiClient.get('/traffic');

export const updatePatrolCarStatus = (carId, statusData) => apiClient.put(`/patrol-cars/${carId}`, statusData);

export const reportPatientCondition = (patientId, conditionData) => {
  // 這裡我們用 PATCH 來更新病患的部分資料
  return apiClient.patch(`/patients/${patientId}`, conditionData);
};