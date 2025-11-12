import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { 
  LuLayoutDashboard, LuMap, LuRoute, LuUsers, LuCar,
  LuSearch, LuCircleHelp, LuSettings, LuStethoscope // 【修正】匯入 LuStethoscope, 移除 LuUserPlus
} from 'react-icons/lu';
import './Sidebar.css';

const Sidebar = () => {
  return (
    <div className="sidebar">
      {/* 上方 Logo 和標題 */}
      <div className="sidebar-header">
        <div className="logo-title">
          <span className="logo">🩺</span>
          <h3>ADB 醫療系統</h3>
        </div>
        <span className="project-desc">Final Project</span>
      </div>

      {/* 核心動作按鈕 (已移除) */}
      <div className="sidebar-actions">
        {/* 【修正】"新增病患" 按鈕已從這裡移除 */}
        <div className="search-box">
          <LuSearch />
          <input type="text" placeholder="搜尋..." />
        </div>
      </div>

      {/* 導航連結 (已更新) */}
      <nav className="sidebar-nav">
        <NavLink to="/dashboard">
          <LuLayoutDashboard />
          <span>儀表板</span>
        </NavLink>
        <NavLink to="/location-overview">
          <LuMap />
          <span>空間總覽 (地圖)</span>
        </NavLink>
        <NavLink to="/patients">
          <LuUsers />
          <span>病患管理</span>
        </NavLink>
        <NavLink to="/doctors"> {/* 【新增】醫生管理 */}
          <LuStethoscope />
          <span>醫生管理</span>
        </NavLink>
        <NavLink to="/patrol-cars">
          <LuCar />
          <span>巡邏車管理</span>
        </NavLink>
        <NavLink to="/route-planner">
          <LuRoute />
          <span>路線規劃</span>
        </NavLink>
      </nav>

      {/* 底部功能和使用者資訊 */}
      <div className="sidebar-footer">
        <Link to="/support" className="footer-link">
          <LuCircleHelp />
          <span>支援</span>
        </Link>
        <Link to="/settings" className="footer-link">
          <LuSettings />
          <span>設定</span>
        </Link>

        <div className="user-profile">
          <img 
            src="https://avatar.vercel.sh/user.png" 
            alt="User Avatar" 
            className="user-avatar" 
          />
          <div className="user-info">
            <span className="user-name">Olivia Rhye</span>
            <span className="user-email">olivia@untitled-ui.com</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;