import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

export default function DashboardLayout({ title, subtitle, navItems, activeTab, onTabChange, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-[calc(100vh-110px)] bg-slate-50">
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        {/* Mobile Sidebar Toggle */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div>
            <h1 className="text-base font-bold text-navy-900">{title}</h1>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } w-full shrink-0 border-b border-slate-200 bg-white p-4 lg:block lg:w-64 lg:border-b-0 lg:border-r lg:min-h-[calc(100vh-110px)]`}
        >
          <div className="mb-6 hidden lg:block">
            <h2 className="text-lg font-bold text-navy-900">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-navy-800 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {Icon && <Icon className={`h-4 w-4 ${isActive ? 'text-teal-300' : 'text-slate-500'}`} />}
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        isActive ? 'bg-teal-500 text-white' : 'bg-teal-100 text-teal-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Panel */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
