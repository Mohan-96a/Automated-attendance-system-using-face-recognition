import React, { useState } from 'react';
import { useAuth, DEMO_CREDENTIALS } from '../context/AuthContext';
import { Sparkles, Shield, School, GraduationCap, ArrowRight, Lock, Mail, AlertCircle, CheckCircle } from 'lucide-react';

export default function LoginPage() {
  const { login, quickLogin, loading, error } = useAuth();
  const [email, setEmail] = useState('admin@smartattend.ai');
  const [password, setPassword] = useState('admin123');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
    } catch (err) {
      // Error handled by AuthContext
    }
  };

  const handleQuickSelect = (key) => {
    const creds = DEMO_CREDENTIALS[key];
    setEmail(creds.email);
    setPassword(creds.password);
    quickLogin(key);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-950 via-slate-950 to-slate-950">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-xl shadow-blue-500/25 border border-white/10">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">SmartAttend AI</h1>
          <p className="text-xs text-slate-400 font-mono">Facial Recognition • Anti-Spoofing • Analytics</p>
        </div>

        {/* Card */}
        <div className="glass-panel bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-base font-bold text-slate-100">Sign in to your portal</h2>
            <p className="text-xs text-slate-400 mt-1">Enter your institutional credentials or use quick demo logins below.</p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@smartattend.ai"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick 1-Click Demo Accounts */}
          <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
            <span className="text-[11px] font-semibold text-slate-400 block tracking-wide uppercase">
              1-Click Demo Accounts
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickSelect('admin')}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/50 hover:bg-blue-500/5 text-left transition-all group"
              >
                <div className="flex items-center space-x-1.5 text-blue-400 font-semibold text-xs">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 truncate">Full Control</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickSelect('faculty')}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 hover:bg-emerald-500/5 text-left transition-all group"
              >
                <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold text-xs">
                  <School className="w-3.5 h-3.5" />
                  <span>Faculty</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 truncate">Live Camera</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickSelect('student')}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500/50 hover:bg-purple-500/5 text-left transition-all group"
              >
                <div className="flex items-center space-x-1.5 text-purple-400 font-semibold text-xs">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Student</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 truncate">Attendance</p>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500 font-mono">
          SmartAttend AI Platform • ArcFace Biometrics • Zero GPU Needed
        </p>
      </div>
    </div>
  );
}
