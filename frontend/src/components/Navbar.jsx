import React from 'react';
import { useAuth, DEMO_CREDENTIALS } from '../context/AuthContext';
import { LogOut, User, Shield, GraduationCap, School, Sparkles } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, role, logout, quickLogin, isAdmin, isFaculty, isStudent } = useAuth();

  const getRoleIcon = () => {
    if (isAdmin) return <Shield className="w-4 h-4 text-blue-400" />;
    if (isFaculty) return <School className="w-4 h-4 text-emerald-400" />;
    return <GraduationCap className="w-4 h-4 text-purple-400" />;
  };

  const getRoleBadgeClass = () => {
    if (isAdmin) return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    if (isFaculty) return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-blue-300 bg-clip-text text-transparent">
                SmartAttend
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                AI 2.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono tracking-wide">ArcFace • Liveness • Real-Time</p>
          </div>
        </div>

        {/* Center: Quick Role Switcher (For seamless testing & evaluation) */}
        <div className="hidden md:flex items-center space-x-1.5 p-1 bg-slate-900/90 rounded-xl border border-slate-800">
          <span className="text-[11px] text-slate-400 px-2 font-medium">Switch Demo:</span>
          {Object.keys(DEMO_CREDENTIALS).map((key) => {
            const isActive = role === key;
            return (
              <button
                key={key}
                onClick={async () => {
                  await quickLogin(key);
                  setActiveTab('dashboard');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {DEMO_CREDENTIALS[key].label}
              </button>
            );
          })}
        </div>

        {/* User Info & Logout */}
        <div className="flex items-center space-x-3">
          <div className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${getRoleBadgeClass()}`}>
            {getRoleIcon()}
            <span className="capitalize">{role || 'User'}</span>
          </div>

          <div className="hidden sm:block text-right">
            <p className="text-xs font-medium text-slate-200">{user?.full_name || user?.email || 'User'}</p>
            <p className="text-[10px] text-slate-400">{user?.email}</p>
          </div>

          <button
            onClick={logout}
            title="Logout"
            className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
