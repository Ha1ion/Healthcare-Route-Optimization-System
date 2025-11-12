import React, { useState, useEffect } from 'react';
import * as api from '../services/api.js'; // 👈 【修正】從 'import api' 改成 'import * as api'
import './Page.css';
import './Dashboard.css';
import { LuCar, LuUsers, LuRoute, LuTriangleAlert } from 'react-icons/lu';

const Dashboard = () => {
  const [stats, setStats] = useState({
    onlineCars: 0,
    availableCars: 0,
    pendingPatients: 0,
    activeEmergencies: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 模擬 API 呼叫
    const fetchStats = async () => {
      setLoading(true);
      
      // 暫時用假資料
      setStats({
        onlineCars: 8,
        availableCars: 5,
        pendingPatients: 22,
        activeEmergencies: 1
      });
      setLoading(false);
    };

    fetchStats();
  }, []);

  return (
    <div className="page-container">
      <h1>儀表板 (Dashboard)</h1>
      <p>整個醫療系統的即時狀態總覽。</p>
      
      {loading ? (
        <div className="loading">載入統計資料中...</div>
      ) : (
        <div className="dashboard-grid">
          <div className="stat-card">
            <div className="stat-icon car">
              <LuCar />
            </div>
            <div className="stat-info">
              <span className="stat-value">{stats.availableCars} / {stats.onlineCars}</span>
              <span className="stat-label">巡邏車可調度</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon patient">
              <LuUsers />
            </div>
            <div className="stat-info">
              <span className="stat-value">{stats.pendingPatients}</span>
              <span className="stat-label">待處理預約</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon emergency">
              <LuTriangleAlert />
            </div>
            <div className="stat-info">
              <span className="stat-value">{stats.activeEmergencies}</span>
              <span className="stat-label">即時緊急事件</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon route">
              <LuRoute />
            </div>
            <div className="stat-info">
              <span className="stat-value">85%</span>
              <span className="stat-label">路線完成率 (今日)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;