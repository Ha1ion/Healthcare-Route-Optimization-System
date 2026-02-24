import React, { useState, useEffect, useMemo } from 'react';
import * as api from '../services/api.js';
import {
  LuCar, LuUsers, LuRoute, LuTriangleAlert,
  LuActivity, LuClock
} from 'react-icons/lu';
import {
  PieChart, Pie, Cell, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [vrpState, setVrpState] = useState(null);

  // Fake Logs for "Activity Feed" simulation
  const [logs, setLogs] = useState([]);

  // --- 1. Polling Logic ---
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.vrpGetState();
        setVrpState(response.data);
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 2000); // Poll every 2s for live feel
    return () => clearInterval(interval);
  }, []);

  // --- 2. Derived Stats Calculation ---
  const stats = useMemo(() => {
    if (!vrpState) return null;

    const cars = vrpState.cars || [];
    const patients = vrpState.patients || [];
    const routes = vrpState.routes || [];
    const served_nodes = vrpState.served_nodes || [];

    // Online Cars
    const onlineCars = cars.length;

    // Available (Idle) Cars
    let availableCars = 0;
    const carsLoad = []; // For BarChart

    // Calculate load per car
    routes.forEach((route, index) => {
      const servedSet = served_nodes[index] ? new Set(served_nodes[index]) : new Set();
      // Count pending visits (excluding depot 0)
      const pendingNodes = route.filter(n => n !== 0 && !servedSet.has(n));

      const load = pendingNodes.length;
      carsLoad.push({ name: `Car ${index}`, load });

      if (load === 0) availableCars++;
    });
    // Handle unrouted cars
    if (onlineCars > routes.length) {
      const diff = onlineCars - routes.length;
      availableCars += diff;
      for (let i = 0; i < diff; i++) {
        carsLoad.push({ name: `Car ${routes.length + i}`, load: 0 });
      }
    }

    // Pending vs Served Patients
    const totalPatients = patients.length;
    let totalServed = 0;
    served_nodes.forEach(set => totalServed += new Set(set).size);
    const pendingPatients = totalPatients - totalServed;

    // Emergency Distribution (Critical / Urgent / Normal) & Active Emergencies
    let critical = 0, urgent = 0, normal = 0;
    let activeEmergencies = 0; // Only unserved critical/urgent

    patients.forEach((p, idx) => {
      const nodeId = idx + 1;
      // Check if served
      let isServed = false;
      served_nodes.forEach(set => {
        if (set.includes(nodeId)) isServed = true;
      });

      const level = (p.emergency || 'normal').toLowerCase();
      if (level === 'critical') critical++;
      else if (level === 'urgent') urgent++;
      else normal++;

      if (!isServed && (level === 'critical' || level === 'urgent')) {
        activeEmergencies++;
      }
    });

    const completionRate = totalPatients > 0
      ? Math.round((totalServed / totalPatients) * 100)
      : 0;

    return {
      onlineCars,
      availableCars,
      pendingPatients,
      activeEmergencies,
      completionRate,
      carsLoad,
      emergencyData: [
        { name: 'Critical', value: critical, color: '#ef4444' }, // red-500
        { name: 'Urgent', value: urgent, color: '#f97316' },   // orange-500
        { name: 'Normal', value: normal, color: '#22c55e' },   // green-500
      ]
    };

  }, [vrpState]);

  // --- 3. Live Log Simulation ---
  // Simple effect to add a fake log when stats change significantly (or random)
  // For demo, we just generate random logs if the list is empty, then valid ones based on state changes?
  // Simply: Every few seconds, push a "System check" or detect change
  useEffect(() => {
    if (!stats) return;

    // Detect new critical patients? (Just simulation for now)
    const possibleActions = [
      "System health check: OK",
      "Route optimization task finished",
      "Traffic data updated",
      "Car 2 position updated",
      "New patient data synced"
    ];

    const randomAction = possibleActions[Math.floor(Math.random() * possibleActions.length)];
    const time = new Date().toLocaleTimeString('zh-TW');

    // Only add log occasionally to avoid spam
    if (Math.random() > 0.7) {
      setLogs(prev => [{ time, message: randomAction }, ...prev].slice(0, 8));
    }

    // If stats.activeEmergencies changed, log it? (Would need `usePrevious` hook, skipping for simplicity)

  }, [stats]);


  // --- Render Helpers ---
  const StatCard = ({ icon: Icon, label, value, subValue, colorClass, bgClass }) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-start justify-between hover:shadow-md transition-shadow">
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

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">

      {/* HEADER */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Command Center</h1>
        <p className="text-gray-500 mt-1">即時醫療調度監控與數據分析</p>
      </div>

      {/* 4 MAIN STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={LuCar}
          label="巡邏車狀態"
          value={`${stats.availableCars} / ${stats.onlineCars}`}
          subValue="Idle / Total"
          colorClass="text-blue-600"
          bgClass="bg-blue-50"
        />
        <StatCard
          icon={LuUsers}
          label="待處理病患"
          value={stats.pendingPatients}
          subValue="Pending Visits"
          colorClass="text-purple-600"
          bgClass="bg-purple-50"
        />
        <StatCard
          icon={LuTriangleAlert}
          label="即時緊急事件"
          value={stats.activeEmergencies}
          subValue="Critical & Urgent (Unserved)"
          colorClass="text-red-600"
          bgClass="bg-red-50"
        />
        <StatCard
          icon={LuRoute}
          label="今日完成率"
          value={`${stats.completionRate}%`}
          subValue="Served / Total"
          colorClass="text-green-600"
          bgClass="bg-green-50"
        />
      </div>

      {/* MIDDLE SECTION: CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* CHART 1: Emergency Distribution */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 lg:col-span-1">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-brand-500 rounded-sm"></span>
            病患等級分佈
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.emergencyData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.emergencyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 2: Vehicle Load */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 lg:col-span-2">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-2 h-6 bg-blue-500 rounded-sm"></span>
            車輛負載監控 (Pending Tasks)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.carsLoad} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <RechartsTooltip
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="load" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* BOTTOM SECTION: ACTIVITY FEED */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <LuActivity className="text-gray-400" />
          最近活動紀錄 (Live Feed)
        </h3>
        <div className="space-y-4">
          {logs.length === 0 ? (
            <p className="text-gray-400 text-sm italic">Waiting for system events...</p>
          ) : (
            logs.map((log, i) => (
              <div key={i} className="flex items-center gap-4 text-sm border-b border-gray-50 pb-2 last:border-0 last:pb-0 animate-fadeIn">
                <div className="flex items-center gap-1 text-gray-400 min-w-[100px]">
                  <LuClock className="w-3 h-3" />
                  <span>{log.time}</span>
                </div>
                <div className="text-gray-700 font-medium">
                  {log.message}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default Dashboard;