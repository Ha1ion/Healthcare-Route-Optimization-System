import React, { useState, useEffect } from 'react';
import * as api from '../services/api.js';

import { LuUserPlus } from 'react-icons/lu'; // 匯入圖示

const DoctorManagement = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoading(true);
        const response = await api.getDoctors(); // 呼叫新的 API
        setDoctors(response.data);
        setError(null);
      } catch (err) {
        setError('無法載入醫生資料。');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">醫生管理 (Doctor Management)</h1>
          <p className="text-gray-500 mt-1">管理所有醫生的排班、專長和聯絡資訊。</p>
        </div>
        <button className="bg-brand-600 hover:bg-brand-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-sm">
          <LuUserPlus className="w-5 h-5" /> 新增醫生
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
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">專長 (Specialty)</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">狀態 (Status)</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">操作 (Actions)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {doctors.map(doc => (
                <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">{doc.id}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{doc.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{doc.specialty}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${doc.status === 'available' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                      {doc.status === 'available' ? '🟢 可排班' : '🔴 忙碌中'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-brand-600 hover:text-brand-800 text-sm font-medium hover:underline">查看班表</button>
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

export default DoctorManagement;