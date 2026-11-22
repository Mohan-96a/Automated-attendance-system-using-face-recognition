import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  School,
  Camera,
  LineChart,
  Sliders,
  FileText,
  HelpCircle,
  Shield,
  Layers,
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const { role, isAdmin, isFaculty, isStudent } = useAuth();

  const getNavItems = () => {
    if (isAdmin) {
      return [
        { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
        { id: 'students', label: 'Student Directory', icon: GraduationCap },
        { id: 'faculty', label: 'Faculty Directory', icon: School },
        { id: 'academics', label: 'Classrooms & Depts', icon: Layers },
        { id: 'analytics', label: 'Smart Analytics & ML', icon: LineChart },
        { id: 'settings', label: 'System Settings', icon: Sliders },
      ];
    }
    if (isFaculty) {
      return [
        { id: 'dashboard', label: 'Live Camera Session', icon: Camera },
        { id: 'history', label: 'Past Sessions & Reports', icon: FileText },
        { id: 'corrections', label: 'Dispute Approvals', icon: HelpCircle },
        { id: 'analytics', label: 'Student Risk Analytics', icon: LineChart },
      ];
    }
    // Student
    return [
      { id: 'dashboard', label: 'My Attendance', icon: LayoutDashboard },
      { id: 'history', label: 'Verification Logs', icon: FileText },
      { id: 'enrollment', label: 'Face Biometric', icon: Camera },
      { id: 'dispute', label: 'Dispute Absence', icon: HelpCircle },
    ];
  };

  const navItems = getNavItems();

  return (
    <aside className="w-64 glass-panel border-r border-slate-800 bg-slate-950/70 p-4 flex flex-col justify-between hidden md:flex shrink-0">
      <div className="space-y-6">
        <div className="space-y-1">
          <span className="text-[10px] font-bold tracking-wider uppercase text-slate-500 px-3">
            Navigation ({role?.toUpperCase() || 'PORTAL'})
          </span>
          <nav className="space-y-1 mt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Backend Status Indicator */}
      <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-xs font-semibold text-slate-200">System Online</span>
        </div>
        <p className="text-[10px] text-slate-400 font-mono">
          Engine: ArcFace + Liveness
        </p>
        <p className="text-[10px] text-slate-500 font-mono">
          DB: Resilient Fallback Engine
        </p>
      </div>
    </aside>
  );
}
