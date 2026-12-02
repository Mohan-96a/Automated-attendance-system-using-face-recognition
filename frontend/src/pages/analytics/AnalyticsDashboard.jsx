import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  FileSpreadsheet,
  FileText,
  Activity,
  UserX,
  Target,
  ArrowUpRight,
  RefreshCw,
  Zap,
} from 'lucide-react';

export default function AnalyticsDashboard() {
  const [atRiskList, setAtRiskList] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [overview, setOverview] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [risk, anom, ov, sess] = await Promise.all([
        api.getAtRiskStudents().catch(() => []),
        api.getAnomalies().catch(() => []),
        api.getAnalyticsOverview().catch(() => null),
        api.getSessions().catch(() => []),
      ]);
      setAtRiskList(risk);
      setAnomalies(anom);
      setOverview(ov);
      setSessions(sess);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold text-slate-100">Smart Analytics &amp; Machine Learning Hub</h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1 font-mono">
              <Zap className="w-3 h-3" /> Scikit-Learn Model
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Absenteeism forecasting, debarment prediction, and multi-factor proxy fraud detection
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors self-start sm:self-auto flex items-center space-x-1 text-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Analytics</span>
        </button>
      </div>

      {/* Model Insight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between text-red-400">
            <span className="text-xs font-semibold text-slate-400">At-Risk Students (&lt; 75%)</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-3xl font-black text-red-400">{atRiskList.length}</p>
          <p className="text-xs text-slate-400">
            Projected to be debarred from end-semester examinations without intervention.
          </p>
        </div>

        <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between text-amber-400">
            <span className="text-xs font-semibold text-slate-400">Fraud &amp; Proxy Anomalies</span>
            <ShieldAlert className="w-4 h-4" />
          </div>
          <p className="text-3xl font-black text-amber-400">{anomalies.length}</p>
          <p className="text-xs text-slate-400">
            Flagged impossible travel velocity, rapid multi-student device punching, or spoof bursts.
          </p>
        </div>

        <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between text-blue-400">
            <span className="text-xs font-semibold text-slate-400">Institutional Avg Attendance</span>
            <Target className="w-4 h-4" />
          </div>
          <p className="text-3xl font-black text-blue-400">{overview?.average_attendance_pct ?? 0}%</p>
          <p className="text-xs text-slate-400 font-mono">
            Across {overview?.total_sessions ?? 0} sessions and {overview?.total_attendance_records ?? 0} records.
          </p>
        </div>
      </div>

      {/* Predictive Absenteeism Risk Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <UserX className="w-4 h-4 text-red-400" />
              <span>Absenteeism &amp; Debarment Risk Projections</span>
            </h3>
            <p className="text-xs text-slate-400">
              Students falling below the mandatory 75% attendance threshold with recovery requirements
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/60 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Current %</th>
                <th className="py-2.5 px-3">Projected %</th>
                <th className="py-2.5 px-3">Risk Score</th>
                <th className="py-2.5 px-3">Streak</th>
                <th className="py-2.5 px-3">Needed for 75%</th>
                <th className="py-2.5 px-3">Actionable Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {atRiskList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500 text-xs">
                    {loading ? 'Running ML attendance risk projections...' : 'No students currently projected at risk (< 75%).'}
                  </td>
                </tr>
              ) : (
                atRiskList.map((item) => (
                  <tr key={item.student_id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-200">{item.student_name}</span>
                      <span className="block text-[10px] text-slate-500 font-mono">{item.student_id}</span>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-red-400">{item.current_attendance_pct}%</td>
                    <td className="py-3 px-3 font-mono font-bold text-amber-400">{item.projected_final_pct}%</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          item.risk_score >= 60
                            ? 'bg-red-500/10 text-red-400 border-red-500/20'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}
                      >
                        {item.risk_score} / 100
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {item.consecutive_absences} missed
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-emerald-400 font-bold">
                        +{item.classes_needed_for_75_pct} classes
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-slate-300 max-w-xs">{item.recommended_action}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Proxy & Anomaly Alert Feed */}
      <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          <span>Biometric &amp; Attendance Anomaly Logs</span>
        </h3>

        {anomalies.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-center py-8 text-slate-400 text-xs">
            <p>No active security or proxy anomalies detected.</p>
            <p className="text-[11px] text-slate-500 mt-1">
              Engine actively monitors for buddy-punching, impossible geographic velocities, and screen replays.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {anomalies.map((anom) => (
              <div
                key={anom.anomaly_id}
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-500/10 text-red-400 border border-red-500/20">
                      {anom.anomaly_type}
                    </span>
                    <span className="font-semibold text-xs text-slate-200">{anom.student_name}</span>
                  </div>
                  <p className="text-xs text-slate-300">{anom.description}</p>
                </div>
                <span className="text-[10px] font-mono text-slate-500 flex-shrink-0">
                  Confidence: {Math.round((anom.confidence_score || 0.9) * 100)}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Session Reports Quick Export */}
      {sessions.length > 0 && (
        <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-100">Automated Session Report Exports</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sessions.slice(0, 4).map((sess) => (
              <div key={sess.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-200 truncate">{sess.subject_name || sess.subject_id}</p>
                  <p className="text-[10px] font-mono text-slate-400">{sess.date} • {sess.present_count ?? 0}/{sess.total_enrolled ?? 0} present</p>
                </div>
                <div className="flex items-center space-x-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => api.downloadReportFile(sess.id, 'excel')}
                    className="px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white text-[11px] flex items-center gap-1"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>XLSX</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => api.downloadReportFile(sess.id, 'pdf')}
                    className="px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white text-[11px] flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
