import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LuLayoutDashboard, LuMap, LuRoute, LuUsers, LuCar,
  LuSearch, LuSettings, LuStethoscope, LuLogOut
} from 'react-icons/lu';
import nthuLogo from '../images/nthu-logo.png';

const Sidebar = () => {
  const navItems = [
    { to: "/dashboard", icon: LuLayoutDashboard, label: "儀表板" },
    { to: "/location-overview", icon: LuMap, label: "空間總覽" },
    { to: "/patients", icon: LuUsers, label: "病患管理" },
    { to: "/doctors", icon: LuStethoscope, label: "醫生管理" },
    { to: "/patrol-cars", icon: LuCar, label: "巡邏車管理" },
    { to: "/route-planner", icon: LuRoute, label: "車輛追蹤" },
  ];

  return (
    <div className="w-20 h-full bg-white border-r border-gray-200 flex flex-col items-center py-6 shadow-sm z-20 flex-shrink-0">
      {/* Logo */}
      <div className="mb-8 flex items-center justify-center">
        <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center shadow-sm">
          <span className="text-2xl">🩺</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col gap-4 w-full px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `
              group relative flex items-center justify-center w-12 h-12 rounded-xl transition-all duration-200
              ${isActive
                ? 'bg-blue-500 text-white shadow-md shadow-blue-200 scale-105'
                : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50 hover:scale-110'
              }
            `}
          >
            <item.icon className="w-6 h-6 transition-transform" />

            {/* Glassmorphism Tooltip */}
            <span className="absolute left-16 bg-white/95 backdrop-blur-md text-gray-800 text-sm font-medium px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap pointer-events-none z-50 border border-gray-200 shadow-xl">
              {item.label}
            </span>
          </NavLink>
        ))}
      </nav>

      {/* Footer Actions */}
      <div className="mt-auto flex flex-col gap-4 w-full px-3">
        <Link
          to="/settings"
          className="group relative flex items-center justify-center w-12 h-12 rounded-xl text-gray-400 hover:text-blue-500 hover:bg-blue-50 hover:scale-110 transition-all duration-200"
        >
          <LuSettings className="w-6 h-6" />
          <span className="absolute left-16 bg-white/95 backdrop-blur-md text-gray-800 text-sm font-medium px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap pointer-events-none z-50 border border-gray-200 shadow-xl">
            設定
          </span>
        </Link>

        {/* NTHU Logo */}
        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-gray-200 cursor-pointer hover:border-blue-500 hover:scale-110 transition-all duration-200">
          <img
            src={nthuLogo}
            alt="NTHU Logo"
            className="w-full h-full object-cover bg-white p-1"
          />
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
