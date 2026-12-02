import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  GraduationCap,
  Calendar,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Camera,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Send,
  Sparkles,
} from 'lucide-react';
import FaceEnrollmentModal from '../../components/FaceEnrollmentModal';

export default function StudentDashboard({ activeTab: sidebarTab = 'dashboard', setActiveTab: setSidebarTab }) {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [records, setRecords] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);

  // Correction form
  const [corrSessionId, setCorrSessionId] = useState('');
  const [corrDate, setCorrDate] = useState(new Date().toISOString().slice(0, 10));
  const [corrReason, setCorrReason] = useState('');
  const [corrSubmitted, setCorrSubmitted] = useState(false);

  useEffect(() => {
    if (sidebarTab === 'enrollment') {
      setShowEnrollModal(true);
      if (setSidebarTab) setSidebarTab('dashboard');
    } else if (sidebarTab === 'dispute') {
      setShowCorrectionModal(true);
      if (setSidebarTab) setSidebarTab('dashboard');
    }
  }, [sidebarTab, setSidebarTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [me, recList, subList, sessList, corrList] = await Promise.all([
        api.getMyStudentProfile().catch(() => null),
        api.getRecords().catch(() => []),
        api.getSubjects().catch(() => []),
        api.getSessions().catch(() => []),
        api.getCorrectionRequests().catch(() => []),
      ]);
      setStudent(me);
      setRecords(recList);
      setSubjects(subList);
      setSessions(sessList);
      setCorrections(corrList);
      if (sessList.length > 0 && !corrSessionId) {
        setCorrSessionId(sessList[0].id);
        if (sessList[0].date) setCorrDate(sessList[0].date);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleSubmitCorrection = async (e) => {
    e.preventDefault();
    try {
      await api.submitCorrectionRequest({
        student_id: student?.id || 'STU-2024-001',
        session_id: corrSessionId || 'SESS-GENERAL',
        date: corrDate,
        reason: corrReason,
      });
      setCorrSubmitted(true);
      loadData();
      setTimeout(() => {
        setShowCorrectionModal(false);
        setCorrSubmitted(false);
        setCorrReason('');
      }, 1500);
    } catch (err) {
      alert(`Error submitting request: ${err.message}`);
    }
  };

  const subjectStats = subjects.map((sub) => {
    const subRecords = records.filter((r) => r.subject_id === sub.id || r.subject_id === sub.code);
    const total = subRecords.length;
    const attended = subRecords.filter((r) => r.status === 'PRESENT').length;
    const pct = total > 0 ? Math.round((attended / total) * 1000) / 10 : (student?.overall_attendance_pct ?? 0);
    return {
      code: sub.code || sub.id,
      name: sub.name,
      attended,
      total,
      pct,
    };
  });

  const attendancePct = student?.overall_attendance_pct ?? 0;
  const isHighRisk = attendancePct < 65.0;
  const isModRisk = attendancePct < 75.0;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Student Attendance Portal</h1>
          <p className="text-xs text-slate-400">
            {student?.full_name || 'Aarav Sharma'} • ID: {student?.student_id || 'CS2401'} • 3rd Year CSE (Sec A)
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowEnrollModal(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs flex items-center space-x-1.5 shadow-lg shadow-blue-600/25 transition-all"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Update Face Biometric</span>
          </button>
        </div>
      </div>

      {/* Main KPI & Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Attendance Percentage Gauge Card */}
        <div className="glass-panel rounded-2xl border border-slate-800 p-6 flex items-center justify-between">
          <div className="space-y-2">
            <span className="text-xs text-slate-400 font-medium">Overall Attendance</span>
            <div className="flex items-baseline space-x-2">
              <span className="text-4xl font-extrabold text-slate-100 font-mono">{attendancePct.toFixed(1)}%</span>
            </div>
            <div>
              {isHighRisk ? (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Debarment Risk (&lt;65%)
                </span>
              ) : isModRisk ? (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Warning Zone (&lt;75%)
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Safe Standing (≥75%)
                </span>
              )}
            </div>
          </div>

          <div className="w-20 h-20 rounded-full border-4 border-slate-800 flex items-center justify-center relative">
            <div
              className={`absolute inset-0 rounded-full border-4 border-transparent ${
                isHighRisk ? 'border-t-red-500' : isModRisk ? 'border-t-amber-500' : 'border-t-emerald-500'
              } animate-spin`}
              style={{ animationDuration: '4s' }}
            ></div>
            <Sparkles className="w-7 h-7 text-blue-400" />
          </div>
        </div>

        {/* Biometric Status Card */}
        <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-3">
          <span className="text-xs text-slate-400 font-medium">Biometric Face Authentication</span>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-100">ArcFace 512-d Active</p>
              <p className="text-[11px] text-slate-400 font-mono">AES/Fernet Encrypted</p>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Verified with Fourier FFT anti-spoofing to prevent photo and screen replay attacks.
          </p>
        </div>

        {/* Quick Dispute / Correction Card */}
        <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-3 flex flex-col justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium">Attendance Correction</span>
            <h4 className="text-sm font-bold text-slate-100 mt-1">Dispute an Absence?</h4>
            <p className="text-xs text-slate-400 mt-1">
              If the classroom camera missed you due to angle or lighting, submit a review request to your faculty.
            </p>
          </div>
          <button
            onClick={() => setShowCorrectionModal(true)}
            className="w-full py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-blue-500/40 text-xs font-semibold text-slate-300 hover:text-white transition-all flex items-center justify-center space-x-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
            <span>Submit Dispute Request</span>
          </button>
        </div>
      </div>

      {/* Subject-Wise Attendance Breakdown */}
      <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-100">Subject-Wise Attendance Breakdown</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {subjectStats.length === 0 ? (
            <p className="text-xs text-slate-500 col-span-3">No enrolled subjects loaded yet.</p>
          ) : (
            subjectStats.map((sub) => (
              <div key={sub.code} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-blue-400">{sub.code}</span>
                  <span className="font-mono text-xs font-bold text-slate-100">{sub.pct}%</span>
                </div>
                <h5 className="font-semibold text-xs text-slate-200 truncate">{sub.name}</h5>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, sub.pct)}%` }}></div>
                </div>
                <p className="text-[10px] text-slate-500 font-mono">
                  {sub.total > 0 ? `${sub.attended} of ${sub.total} sessions attended` : 'No sessions recorded yet'}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Attendance History Log Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-100">Verification History Log</h3>
          <span className="text-xs text-slate-400 font-mono">{records.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/60 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Subject</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Verified Time</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3 text-right">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500 text-xs">
                    {loading ? 'Loading attendance logs...' : 'No verification records found yet.'}
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3 px-3 font-mono text-slate-300">{rec.date}</td>
                    <td className="py-3 px-3 font-semibold text-slate-200">
                      {rec.subject_name || rec.subject_id || 'Computer Vision'}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          rec.status === 'PRESENT'
                            ? rec.is_late
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}
                      >
                        {rec.is_late ? 'LATE' : rec.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-400">{rec.timestamp || '—'}</td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-300">
                      {rec.verification_method || 'FACE_RECOGNITION'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400">
                      {rec.confidence_score ? `${rec.confidence_score.toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* My Correction Requests */}
      {corrections.length > 0 && (
        <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-100">My Dispute Requests</h3>
          <div className="space-y-2">
            {corrections.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono text-slate-400 mr-2">{c.date || c.session_id}</span>
                  <span className="text-slate-200">{c.reason}</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    c.status === 'APPROVED'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : c.status === 'REJECTED'
                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  }`}
                >
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Face Biometric Enrollment Portal */}
      {showEnrollModal && (
        <FaceEnrollmentModal
          student={student}
          isOpen={showEnrollModal}
          onClose={() => setShowEnrollModal(false)}
          onEnrolled={() => {
            loadData();
            setShowEnrollModal(false);
          }}
        />
      )}

      {/* Attendance Dispute Modal */}
      {showCorrectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-100">Submit Attendance Dispute</h3>
            <p className="text-xs text-slate-400">
              Provide session date and explanation for your faculty to review and approve.
            </p>

            {corrSubmitted ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Dispute request submitted! Your faculty will review it shortly.</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitCorrection} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Session</label>
                  <select
                    value={corrSessionId}
                    onChange={(e) => {
                      setCorrSessionId(e.target.value);
                      const matched = sessions.find((s) => s.id === e.target.value);
                      if (matched?.date) setCorrDate(matched.date);
                    }}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500 font-mono"
                  >
                    {sessions.length === 0 ? (
                      <option value="SESS-GENERAL">General Session</option>
                    ) : (
                      sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.date} — {s.subject_name || s.subject_id}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Class Date</label>
                  <input
                    type="date"
                    required
                    value={corrDate}
                    onChange={(e) => setCorrDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Explanation / Reason</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="e.g. Attended lecture, sat in back row out of direct webcam field."
                    value={corrReason}
                    onChange={(e) => setCorrReason(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCorrectionModal(false)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs flex items-center space-x-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Dispute</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
