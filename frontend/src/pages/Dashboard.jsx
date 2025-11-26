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
    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await api.vrpGetState();
        const state = response.data;

        // 1. Online Cars: Total cars in the system
        const onlineCars = state.cars ? state.cars.length : 0;

        // 2. Available Cars: Cars that are idle (not currently serving a route or finished)
        // Logic: Check if the car has any remaining nodes to visit in its route
        let availableCars = 0;
        if (state.routes && state.served_nodes) {
          state.routes.forEach((route, index) => {
            const served = state.served_nodes[index] ? new Set(state.served_nodes[index]) : new Set();
            // A car is available if it has no unserved nodes (excluding depot 0)
            const unservedNodes = route.filter(node => node !== 0 && !served.has(node));
            if (unservedNodes.length === 0) {
              availableCars++;
            }
          });
          // If there are more cars than routes (e.g. initialized but not routed), they are also available
          if (onlineCars > state.routes.length) {
            availableCars += (onlineCars - state.routes.length);
          }
        } else {
          // If no routes yet, all cars are theoretically available if they exist
          availableCars = onlineCars;
        }


        // 3. Pending Patients: Total patients - Served patients
        const totalPatients = state.patients ? state.patients.length : 0;
        let totalServedCount = 0;
        if (state.served_nodes) {
          const allServed = new Set();
          state.served_nodes.forEach(servedSet => {
            servedSet.forEach(nodeId => allServed.add(nodeId));
          });
          totalServedCount = allServed.size;
        }
        const pendingPatients = totalPatients - totalServedCount;

        // 4. Active Emergencies: Unserved patients with emergency level != 'normal'
        let activeEmergencies = 0;
        if (state.patients) {
          state.patients.forEach((p, index) => {
            // Patient ID is index + 1 (usually, based on how backend works, let's verify logic)
            // Backend: node index 1..N corresponds to patients[0..N-1]
            const nodeId = index + 1;

            // Check if served
            let isServed = false;
            if (state.served_nodes) {
              for (const servedSet of state.served_nodes) {
                if (servedSet.includes(nodeId)) {
                  isServed = true;
                  break;
                }
              }
            }

            if (!isServed && p.emergency && p.emergency !== 'normal') {
              activeEmergencies++;
            }
          });
        }

        // 5. Completion Rate
        const completionRate = totalPatients > 0
          ? Math.round((totalServedCount / totalPatients) * 100)
          : 0;

        setStats({
          onlineCars,
          availableCars,
          pendingPatients,
          activeEmergencies,
          completionRate // Add this to state if needed, or just use it directly
        });
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
        // Fallback or error state could be handled here
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    // Poll every 5 seconds to keep data fresh
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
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
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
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
            value={`${stats.completionRate || 0}%`}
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