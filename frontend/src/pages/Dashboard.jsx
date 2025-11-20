import React, { useState, useEffect } from 'react';
import * as api from '../services/api.js';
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

  const StatCard = ({ icon: Icon, label, value, subValue, colorClass, bgClass }) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-start justify-between transition-all hover:shadow-md">
      <div>
        <p className="text-sm font-medium text-gray-500 mb-1">{label}</p>
        <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
        {subValue && <p className="text-xs text-gray-400 mt-1">{subValue}</p>}
      </div>
      <div className={`p-3 rounded-lg ${bgClass}`}>
        <Icon className={`w-6 h-6 ${colorClass}`} />
      </div>
    </div>
  );

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">儀表板 (Dashboard)</h1>
        <p className="text-gray-500 mt-1">整個醫療系統的即時狀態總覽。</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={LuCar}
            label="巡邏車可調度"
            value={`${stats.availableCars} / ${stats.onlineCars}`}
            colorClass="text-blue-600"
            bgClass="bg-blue-50"
          />

          <StatCard
            icon={LuUsers}
            label="待處理預約"
            value={stats.pendingPatients}
            colorClass="text-purple-600"
            bgClass="bg-purple-50"
          />

          <StatCard
            icon={LuTriangleAlert}
            label="即時緊急事件"
            value={stats.activeEmergencies}
            colorClass="text-red-600"
            bgClass="bg-red-50"
          />

          <StatCard
            icon={LuRoute}
            label="路線完成率"
            value="85%"
            subValue="今日"
            colorClass="text-green-600"
            bgClass="bg-green-50"
          />
        </div>
      )}
    </div>
  );
};

export default Dashboard;