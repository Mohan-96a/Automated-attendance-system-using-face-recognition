import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Calendar,
  Play,
  StopCircle,
  FileSpreadsheet,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  UserCheck,
  AlertCircle,
  RefreshCw,
  Plus,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import CameraStream from '../../components/CameraStream';

export default function FacultyDashboard() {
  const [activeSession, setActiveSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('live'); // 'live', 'history', 'corrections'

  // New session modal/form state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSubject, setNewSubject] = useState('SUB-CS301');
  const [newClassroom, setNewClassroom] = useState('CR-101');

  const loadData = async () => {
    setLoading(true);
    try {
      const [sessList, corrList] = await Promise.all([
        api.getSessions().catch(() => []),
        api.getCorrectionRequests().catch(() => []),
      ]);
      setSessions(sessList);
      setCorrections(corrList);

      // Check if any session is currently ACTIVE
      const active = sessList.find((s) => s.status === 'ACTIVE');
      if (active) {
        setActiveSession(active);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartSession = async (sess) => {
    try {
      const started = await api.startSession(sess.id);
      setActiveSession(started);
      loadData();
    } catch (err) {
      alert(`Could not start session: ${err.message}`);
    }
  };

  const handleStopSession = async () => {
    if (!activeSession) return;
    try {
      await api.stopSession(activeSession.id);
      setActiveSession(null);
      loadData();
    } catch (err) {
      alert(`Could not stop session: ${err.message}`);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    try {
      const created = await api.createSession({
        subject_id: newSubject,
        classroom_id: newClassroom,
        faculty_id: 'FAC-101',
      });
      setShowCreateModal(false);
      handleStartSession(created);
    } catch (err) {
      alert(`Error creating session: ${err.message}`);
    }
  };

  const handleReviewCorrection = async (id, status) => {
    try {
      await api.reviewCorrectionRequest(id, status, `Reviewed by Dr. Ramesh Kumar`);
      loadData();
    } catch (err) {
      alert(`Error updating request: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Faculty Attendance Portal</h1>
          <p className="text-xs text-slate-400">Dr. Ramesh Kumar • Computer Science &amp; Engineering</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs flex items-center space-x-1.5 shadow-lg shadow-blue-600/25 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Attendance Session</span>
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('live')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all ${
            activeTab === 'live'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Live Session Controller</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          Session History &amp; Reports
        </button>

        <button
          onClick={() => setActiveTab('corrections')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all ${
            activeTab === 'corrections'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <span>Correction Requests</span>
          {corrections.filter((c) => c.status === 'PENDING').length > 0 && (
            <span className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] flex items-center justify-center">
              {corrections.filter((c) => c.status === 'PENDING').length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: Live Attendance Stream */}
      {activeTab === 'live' && (
        <div className="space-y-6">
          {activeSession ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl glass-panel bg-slate-900/90 border border-emerald-500/30 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping"></div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">
                      Active: {activeSession.subject_name || 'Computer Vision (CS301)'}
                    </h3>
                    <p className="text-xs text-slate-400 font-mono">
                      Classroom: {activeSession.classroom_id || 'CR-101'} • Started at: {activeSession.start_time || '09:00'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={handleStopSession}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center space-x-1.5 shadow-lg shadow-red-600/30 transition-all"
                  >
                    <StopCircle className="w-4 h-4" />
                    <span>End Attendance Session</span>
                  </button>
                </div>
              </div>

              {/* Embedded Real-Time AI Camera */}
              <CameraStream
                sessionId={activeSession.id}
                sessionTitle={activeSession.subject_name}
                onStudentMarked={() => loadData()}
              />
            </div>
          ) : (
            <div className="glass-panel rounded-2xl border border-slate-800 p-8 text-center space-y-4 max-w-lg mx-auto">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                <Play className="w-8 h-8 ml-1" />
              </div>
              <h3 className="text-base font-bold text-slate-100">No Active Attendance Session</h3>
              <p className="text-xs text-slate-400">
                Select one of your scheduled classes below or click Start New Session to open the camera face recognition stream.
              </p>

              <div className="pt-2">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs inline-flex items-center space-x-2 shadow-lg shadow-blue-600/25 transition-all"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Launch Computer Vision Session</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Past Sessions & Reports */}
      {activeTab === 'history' && (
        <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100">Attendance Session History</h3>
            <span className="text-xs text-slate-400 font-mono">{sessions.length} sessions recorded</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/60 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Classroom</th>
                  <th className="py-2.5 px-3">Enrolled</th>
                  <th className="py-2.5 px-3">Present</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Export Reports</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {sessions.map((sess) => {
                  const enrolled = sess.total_enrolled || 5;
                  const present = sess.present_count || 4;
                  const rate = Math.round((present / max1(enrolled)) * 100);

                  return (
                    <tr key={sess.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-3 px-3 font-mono text-slate-300">{sess.date || 'Today'}</td>
                      <td className="py-3 px-3 font-semibold text-slate-200">{sess.subject_name || sess.subject_id}</td>
                      <td className="py-3 px-3 text-slate-400 font-mono">{sess.classroom_id || 'CR-101'}</td>
                      <td className="py-3 px-3 font-mono text-slate-300">{enrolled}</td>
                      <td className="py-3 px-3">
                        <span className="font-mono text-emerald-400 font-bold">{present}</span>
                        <span className="text-[10px] text-slate-500 font-mono ml-1">({rate}%)</span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            sess.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          {sess.status || 'COMPLETED'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center space-x-1.5">
                          <a
                            href={api.downloadReportExcel(sess.id)}
                            download
                            className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all text-[11px] flex items-center space-x-1"
                            title="Download Excel (.xlsx)"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>Excel</span>
                          </a>
                          <a
                            href={api.downloadReportPdf(sess.id)}
                            download
                            className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-all text-[11px] flex items-center space-x-1"
                            title="Download PDF (.pdf)"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Correction Requests */}
      {activeTab === 'corrections' && (
        <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-100">Student Attendance Dispute Requests</h3>
          {corrections.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">No pending correction requests.</div>
          ) : (
            <div className="space-y-3">
              {corrections.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-slate-200">{c.student_name || 'Student'}</span>
                      <span className="text-[10px] font-mono text-slate-400">({c.student_id})</span>
                      <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded">
                        {c.date || '2026-11-20'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 italic">"{c.reason || 'Camera did not register during entry'}"</p>
                  </div>

                  <div className="flex items-center space-x-2">
                    {c.status === 'PENDING' ? (
                      <>
                        <button
                          onClick={() => handleReviewCorrection(c.id, 'APPROVED')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center space-x-1 transition-all"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => handleReviewCorrection(c.id, 'REJECTED')}
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-medium text-xs flex items-center space-x-1 transition-all"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    ) : (
                      <span className="text-xs font-mono font-semibold text-slate-400">{c.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Session Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-2xl">
            <h3 className="text-base font-bold text-slate-100">Launch New Attendance Session</h3>
            <form onSubmit={handleCreateSession} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Subject</label>
                <select
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500 font-mono"
                >
                  <option value="SUB-CS301">CS301 — Computer Vision &amp; Biometrics</option>
                  <option value="SUB-CS302">CS302 — Machine Learning &amp; Deep Learning</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Classroom</label>
                <select
                  value={newClassroom}
                  onChange={(e) => setNewClassroom(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500 font-mono"
                >
                  <option value="CR-101">Lecture Hall 101 (Academic Block A)</option>
                  <option value="CR-LAB">AI &amp; Computer Vision Lab 3</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs flex items-center space-x-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Live Session</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function max1(val) {
  return val > 0 ? val : 1;
}
