import React, { useState, useEffect } from 'react';
import * as api from '../services/api.js';
import './Page.css';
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
    <div className="page-container">
      
      <div className="page-header">
        <h1>病患管理 (Patient Management)</h1>
        <button className="btn-primary">
          <LuUserPlus /> 新增病患
        </button>
      </div>
      <p>這裡是從 (假) API 載入的病患列表。</p>

      {loading && <div className="loading">載入中...</div>}
      {error && <div className="error">{error}</div>}
      
      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>姓名 (Name)</th>
              <th>地理位置 (Location)</th>
              <th>操作 (Actions)</th> {/* 👈 【修正】這裡的註解已被移除 */}
            </tr>
          </thead>
          <tbody>
            {patients.map(patient => (
              <tr key={patient.id}>
                <td>{patient.id}</td>
                <td>{patient.name}</td>
                <td>
                  {patient.location.coordinates ? 
                    `[${patient.location.coordinates[0]}, ${patient.location.coordinates[1]}]` : 
                    'N/A'
                  }
                </td>
                <td>
                  <button className="btn-secondary btn-sm">指派/排程</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default PatientManagement;