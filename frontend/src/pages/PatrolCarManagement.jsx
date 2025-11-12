import React, { useState, useEffect } from 'react';
import * as api from '../services/api.js'; // 👈 【修正】從 'import api' 改成 'import * as api'
import './Page.css';

const PatrolCarManagement = () => {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCars = async () => {
      try {
        setLoading(true);
        const response = await api.getPatrolCars(); // 👈 現在 'api' 物件可以正確被使用
        setCars(response.data); 
        setError(null);
      } catch (err) {
        setError('無法載入巡邏車資料。');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCars();
  }, []);

  return (
    <div className="page-container">
      <h1>巡邏車管理 (Patrol Cars)</h1>
      <p>這裡是從 (假) API 載入的巡邏車即時狀態列表。</p>

      {loading && <div className="loading">載入中...</div>}
      {error && <div className="error">{error}</div>}
      
      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>狀態 (Status)</th>
              <th>目前位置 (Location)</th>
            </tr>
          </thead>
          <tbody>
            {cars.map(car => (
              <tr key={car.id}>
                <td>{car.id}</td>
                <td>
                  <span className={`status-badge status-${car.status}`}>
                    {car.status === 'idle' ? '🟢 空閒中' : '🔴 任務中'}
                  </span>
                </td>
                <td>
                  {car.location.coordinates ? 
                    `[${car.location.coordinates[0]}, ${car.location.coordinates[1]}]` : 
                    'N/A'
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default PatrolCarManagement;