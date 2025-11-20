import React, { useState, useEffect } from 'react';
import * as api from '../services/api.js';

import { LuUserPlus } from 'react-icons/lu';

const PatientManagement = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        setLoading(true);
        const response = await api.getPatients();
        setPatients(response.data);
        setError(null);
      } catch (err) {
        setError('無法載入病患資料。請確認假後端 (Mock API) 是否已啟動？');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPatients();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto">

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">病患管理 (Patient Management)</h1>
          <p className="text-gray-500 mt-1">這裡是從 (假) API 載入的病患列表。</p>
        </div>
        <button className="bg-brand-600 hover:bg-brand-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-sm">
          <LuUserPlus className="w-5 h-5" /> 新增病患
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">姓名 (Name)</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">地理位置 (Location)</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">操作 (Actions)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {patients.map(patient => (
                <tr key={patient.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">{patient.id}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{patient.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                    {patient.location.coordinates ?
                      `[${patient.location.coordinates[0]}, ${patient.location.coordinates[1]}]` :
                      'N/A'
                    }
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-brand-600 hover:text-brand-800 text-sm font-medium hover:underline">指派/排程</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PatientManagement;