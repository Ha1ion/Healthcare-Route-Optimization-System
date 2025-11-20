import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  LuLayoutDashboard, LuMap, LuRoute, LuUsers, LuCar,
  LuSearch, LuCircleHelp, LuSettings, LuStethoscope
} from 'react-icons/lu';

const Sidebar = () => {
  const navItems = [
    { to: "/dashboard", icon: LuLayoutDashboard, label: "儀表板" },
    { to: "/location-overview", icon: LuMap, label: "空間總覽" },
    { to: "/patients", icon: LuUsers, label: "病患管理" },
    { to: "/doctors", icon: LuStethoscope, label: "醫生管理" },
    { to: "/patrol-cars", icon: LuCar, label: "巡邏車管理" },
    { to: "/route-planner", icon: LuRoute, label: "路線規劃" },
  ];

  return (
    <div className="w-[280px] h-full bg-white border-r border-gray-200 flex flex-col shadow-sm z-10">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center gap-3 mb-1">
          <span className="text-2xl">🩺</span>
          <h3 className="font-bold text-xl text-gray-800">ADB 醫療系統</h3>
        </div>
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider ml-10">Final Project</span>
      </div>

      {/* Search */}
      <div className="px-4 py-4">
        <div className="relative">
          <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜尋..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
          />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
              ${isActive
                ? 'bg-brand-50 text-brand-700 shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }
            `}
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-100 space-y-1">
        <Link to="/settings" className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-50 transition-colors">
          <LuSettings className="w-5 h-5" />
          <span>設定</span>
        </Link>

        <div className="mt-4 flex items-center gap-3 px-3 py-2">
          <img
            src="https://avatar.vercel.sh/user.png"
            alt="User Avatar"
            className="w-10 h-10 rounded-full border border-gray-200"
          />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-gray-900">Gen Chovy</span>
            <span className="text-xs text-gray-500">adb@final.project</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;