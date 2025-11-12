import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// --- CSS 匯入 (順序很重要) ---
import 'leaflet/dist/leaflet.css';
import './App.css';
import './pages/Page.css';
import './pages/Dashboard.css';
import './pages/MapQuery.css'; // 【新增】匯入地圖查詢框的 CSS

// --- 頁面與元件匯入 ---
import Sidebar from './components/Sidebar.jsx';
import MapPage from './pages/MapPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import PatientManagement from './pages/PatientManagement.jsx';
import PatrolCarManagement from './pages/PatrolCarManagement.jsx';
import RoutePlanner from './pages/RoutePlanner.jsx';
import DoctorManagement from './pages/DoctorManagement.jsx'; // 【新增】

function App() {
  return (
    <BrowserRouter>
      <div className="app-container">
        <Sidebar />
        <div className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/location-overview" element={<MapPage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/patients" element={<PatientManagement />} />
            <Route path="/doctors" element={<DoctorManagement />} /> {/* 【新增】 */}
            <Route path="/patrol-cars" element={<PatrolCarManagement />} />
            <Route path="/route-planner" element={<RoutePlanner />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;