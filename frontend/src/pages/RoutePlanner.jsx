import React, { useState } from 'react';
import * as api from '../services/api.js';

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
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">路線規劃 (Route Planner)</h1>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">1. 規劃最佳路徑 (FR1.2)</h3>
        <p className="text-gray-500 text-sm mb-6">演示非同步任務流程。按下按鈕後，它會呼叫 API 並開始輪詢結果。</p>

        <div className="space-y-3 mb-6">
          <div
            className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${useTraffic ? 'bg-brand-50 border-brand-200' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
            onClick={() => setUseTraffic(!useTraffic)}
          >
            {useTraffic ? <LuSquareCheck className="text-brand-600 w-5 h-5" /> : <LuSquare className="text-gray-400 w-5 h-5" />}
            <span className={`text-sm font-medium ${useTraffic ? 'text-brand-700' : 'text-gray-600'}`}>整合即時路況 (FR3)</span>
          </div>

          <div
            className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${isUrgent ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
            onClick={() => setIsUrgent(!isUrgent)}
          >
            {isUrgent ? <LuSquareCheck className="text-red-600 w-5 h-5" /> : <LuSquare className="text-gray-400 w-5 h-5" />}
            <span className={`text-sm font-medium ${isUrgent ? 'text-red-700' : 'text-gray-600'}`}>設為緊急 (FR4)</span>
          </div>
        </div>

        <button
          onClick={handleStartOptimization}
          disabled={loading}
          className="w-full bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white font-medium py-2.5 px-4 rounded-lg transition-colors shadow-sm"
        >
          {loading ? '規劃中...' : '開始規劃最佳路線'}
        </button>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {routeResult && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">規劃完成！</h3>
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto shadow-inner">
              <pre className="text-xs font-mono">{JSON.stringify(routeResult, null, 2)}</pre>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">2. 查詢替代方案 (FR2.2)</h3>
        <p className="text-gray-500 text-sm mb-6">演示圖形資料庫查詢。按下按鈕以查詢可用的替代預約方案。</p>
        <button
          onClick={handleFindAlternatives}
          className="w-full bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium py-2.5 px-4 rounded-lg transition-colors"
        >
          查詢替代方案
        </button>
      </div>
    </div>
  );
};

export default RoutePlanner;