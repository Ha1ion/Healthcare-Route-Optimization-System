import React, { useState, useEffect } from 'react';
import * as api from '../services/api.js';
import './Page.css';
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
    <div className="page-container">
      <div className="page-header">
        <h1>醫生管理 (Doctor Management)</h1>
        <button className="btn-primary">
          <LuUserPlus /> 新增醫生
        </button>
      </div>
      <p>管理所有醫生的排班、專長和聯絡資訊。</p>

      {loading && <div className="loading">載入中...</div>}
      {error && <div className="error">{error}</div>}
      
      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>姓名 (Name)</th>
              <th>專長 (Specialty)</th>
              <th>狀態 (Status)</th>
              <th>操作 (Actions)</th>
            </tr>
          </thead>
          <tbody>
            {doctors.map(doc => (
              <tr key={doc.id}>
                <td>{doc.id}</td>
                <td>{doc.name}</td>
                <td>{doc.specialty}</td>
                <td>
                  <span className={`status-badge status-${doc.status}`}>
                    {doc.status === 'available' ? '🟢 可排班' : '🔴 忙碌中'}
                  </span>
                </td>
                <td>
                  <button className="btn-secondary btn-sm">查看班表</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default DoctorManagement;