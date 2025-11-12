import React, { useState } from 'react';
import * as api from '../services/api.js';
import './Page.css';
// 【修正】我們把 LuCheckSquare 改成 LuSquareCheck
import { LuSquareCheck, LuSquare } from 'react-icons/lu';

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const RoutePlanner = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [routeResult, setRouteResult] = useState(null);
  
  const [useTraffic, setUseTraffic] = useState(true);
  const [isUrgent, setIsUrgent] = useState(false);

  const handleStartOptimization = async () => {
    setLoading(true);
    setError(null);
    setRouteResult(null);

    try {
      console.log('1. [啟動] 請求規劃路線...');
      const appointmentIds = [101, 102, 103];
      const carId = 'car-001';
      
      const startResponse = await api.requestRouteOptimization(appointmentIds, carId);
      const taskId = startResponse.data.task_id;
      
      if (!taskId) throw new Error('後端沒有回傳 task_id');

      console.log(`2. [啟動成功] 拿到 Task ID: ${taskId}。開始輪詢...`);

      let taskComplete = false;
      while (!taskComplete) {
        const resultResponse = await api.getTaskResult(taskId);
        const taskStatus = resultResponse.data.status;

        if (taskStatus === 'SUCCESS') {
          console.log('3. [輪詢成功] 任務完成！');
          setRouteResult(resultResponse.data.result);
          taskComplete = true;
        } else if (taskStatus === 'FAILURE') {
          console.error('3. [輪詢失敗] 任務失敗', resultResponse.data.error);
          setError('路線規劃任務失敗');
          taskComplete = true;
        } else {
          console.log('3. [輪詢中] 狀態: PENDING... 2 秒後重試');
          await sleep(2000);
        }
      }

    } catch (err) {
      setError('執行非同步任務時發生錯誤。');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  
  const handleFindAlternatives = () => {
    alert('(FR2.2 查詢)\n正在呼叫 api.getGraphAlternatives()...\n(檢查你的 console)');
    api.getGraphAlternatives(1, '14:00')
      .then(response => console.log('替代方案 (來自 Graph DB):', response.data))
      .catch(err => console.error(err));
  };

  return (
    <div className="page-container">
      <h1>路線規劃 (Route Planner)</h1>
      
      <div className="feature-section">
        <h3>1. 規劃最佳路徑 (FR1.2)</h3>
        <p>演示非同步任務流程。按下按鈕後，它會呼叫 API 並開始輪詢結果。</p>
        
        <div className="checkbox-group" onClick={() => setUseTraffic(!useTraffic)}>
          {/* 【修正】這裡也同步修改 */}
          {useTraffic ? <LuSquareCheck /> : <LuSquare />}
          <span>整合即時路況 (FR3)</span>
        </div>
        <div className="checkbox-group" onClick={() => setIsUrgent(!isUrgent)}>
          {isUrgent ? <LuSquareCheck /> : <LuSquare />}
          <span>設為緊急 (FR4)</span>
        </div>
        
        <button onClick={handleStartOptimization} disabled={loading} style={{marginTop: '10px'}}>
          {loading ? '規劃中...' : '開始規劃最佳路線'}
        </button>
        
        {error && <div className="error">{error}</div>}
        {routeResult && (
          <div className="result-box">
            <h3>規劃完成！</h3>
            <pre>{JSON.stringify(routeResult, null, 2)}</pre>
          </div>
        )}
      </div>

      <div className="feature-section">
        <h3>2. 查詢替代方案 (FR2.2)</h3>
        <p>演示圖形資料庫查詢。按下按鈕以查詢可用的替代預約方案。</p>
        <button onClick={handleFindAlternatives} className="btn-secondary">
          查詢替代方案
        </button>
      </div>
    </div>
  );
};

export default RoutePlanner;