import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Users,
  GraduationCap,
  School,
  Building,
  Sliders,
  AlertTriangle,
  CheckCircle2,
  Search,
  Plus,
  RefreshCw,
  Camera,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import FaceEnrollmentModal from '../../components/FaceEnrollmentModal';

export default function AdminDashboard({ activeTab: sidebarTab = 'dashboard', setActiveTab: setSidebarTab }) {
  const mapSidebarToLocal = (t) => (t === 'dashboard' ? 'overview' : t);
  const [activeTab, setLocalTab] = useState(mapSidebarToLocal(sidebarTab));
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [enrollStudent, setEnrollStudent] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState(null);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudent, setNewStudent] = useState({
    student_id: '',
    full_name: '',
    email: '',
    department_id: 'DEP-CS',
    year: 3,
    section: 'A',
  });

  // System settings state
  const [settings, setSettings] = useState({
    recognition_threshold: 0.982,
    liveness_threshold: 0.58,
    late_grace_minutes: 10,
    email_alerts_enabled: false,
    require_liveness: true,
    geofencing_enabled: true,
  });

  useEffect(() => {
    setLocalTab(mapSidebarToLocal(sidebarTab));
  }, [sidebarTab]);

  const handleTabChange = (tab) => {
    setLocalTab(tab);
    if (setSidebarTab) {
      setSidebarTab(tab === 'overview' ? 'dashboard' : tab);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [ov, stu, fac, dep, cr, sub, sett, logs] = await Promise.all([
        api.getAnalyticsOverview().catch(() => null),
        api.getStudents().catch(() => []),
        api.getFaculty().catch(() => []),
        api.getDepartments().catch(() => []),
        api.getClassrooms().catch(() => []),
        api.getSubjects().catch(() => []),
        api.getSettings().catch(() => null),
        api.getAuditLogs(15).catch(() => []),
      ]);
      setStats(ov);
      setStudents(stu);
      setFaculty(fac);
      setDepartments(dep);
      setClassrooms(cr);
      setSubjects(sub);
      if (sett) setSettings((prev) => ({ ...prev, ...sett }));
      setAuditLogs(logs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const updated = await api.updateSettings(settings);
      setSettings((prev) => ({ ...prev, ...updated }));
      setSettingsMsg({ type: 'success', text: 'System biometric & policy settings saved.' });
    } catch (err) {
      setSettingsMsg({ type: 'error', text: err.message || 'Failed to save settings.' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    try {
      await api.createStudent({
        ...newStudent,
        year: Number(newStudent.year),
      });
      setShowAddStudentModal(false);
      setNewStudent({ student_id: '', full_name: '', email: '', department_id: 'DEP-CS', year: 3, section: 'A' });
      loadData();
    } catch (err) {
      alert(`Could not create student: ${err.message}`);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredStudents = students.filter(
    (s) =>
      s.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.student_id?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Administrator Control Center</h1>
          <p className="text-xs text-slate-400">Institutional overview, biometric enrollment, and security policies</p>
        </div>
        <button
          onClick={loadData}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors self-start sm:self-auto flex items-center space-x-1 text-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl glass-card border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-blue-400">
            <span className="text-xs font-medium text-slate-400">Total Students</span>
            <GraduationCap className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-slate-100">{stats?.total_students ?? students.length}</p>
          <p className="text-[10px] text-emerald-400 flex items-center gap-1">
            <span>✓ {students.filter((s) => s.face_enrolled).length} Biometric Enrolled</span>
          </p>
        </div>

        <div className="p-4 rounded-2xl glass-card border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-emerald-400">
            <span className="text-xs font-medium text-slate-400">Faculty Members</span>
            <School className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-slate-100">{stats?.total_faculty ?? faculty.length}</p>
          <p className="text-[10px] text-slate-400">Active professors</p>
        </div>

        <div className="p-4 rounded-2xl glass-card border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-purple-400">
            <span className="text-xs font-medium text-slate-400">Classrooms</span>
            <Building className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-slate-100">{stats?.total_classrooms ?? classrooms.length}</p>
          <p className="text-[10px] text-purple-400 flex items-center gap-0.5">
            <MapPin className="w-3 h-3" /> Geofenced
          </p>
        </div>

        <div className="p-4 rounded-2xl glass-card border border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-blue-400">
            <span className="text-xs font-medium text-slate-400">Average Attendance</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-slate-100">{stats?.average_attendance_pct ?? 0}%</p>
          <p className="text-[10px] text-slate-400 font-mono">{stats?.total_sessions ?? 0} sessions</p>
        </div>

        <div className="p-4 rounded-2xl glass-card border border-slate-800/80 space-y-2 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-red-400">
            <span className="text-xs font-medium text-slate-400">At-Risk Debarment</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-red-400">{stats?.at_risk_students_count ?? 0}</p>
          <p className="text-[10px] text-red-400/80">&lt; 75% attendance criteria</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 overflow-x-auto">
        {['overview', 'students', 'faculty', 'academics', 'settings'].map((tab) => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
              activeTab === tab
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab: Students Directory */}
      {(activeTab === 'overview' || activeTab === 'students') && (
        <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-100">Student Directory &amp; Biometric Status</h3>
              <p className="text-xs text-slate-400">Registered students with ArcFace facial template encryption status</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
              <button
                onClick={() => setShowAddStudentModal(true)}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Student</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/60 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Roll ID</th>
                  <th className="py-2.5 px-3">Dept</th>
                  <th className="py-2.5 px-3">Attendance</th>
                  <th className="py-2.5 px-3">Risk Status</th>
                  <th className="py-2.5 px-3">Biometrics</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredStudents.map((s) => {
                  const pct = s.overall_attendance_pct ?? 85.0;
                  const isHighRisk = pct < 65 || s.risk_status === 'HIGH_RISK';
                  const isModRisk = pct < 75 || s.risk_status === 'MODERATE_RISK';

                  return (
                    <tr key={s.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-200">{s.full_name}</div>
                        <div className="text-[10px] text-slate-500">{s.email}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-300">{s.student_id || s.id}</td>
                      <td className="py-3 px-3 text-slate-400 font-mono">{s.department_id || 'CSE'}</td>
                      <td className="py-3 px-3">
                        <span className="font-mono font-bold text-slate-100">{pct.toFixed(1)}%</span>
                      </td>
                      <td className="py-3 px-3">
                        {isHighRisk ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">
                            HIGH RISK
                          </span>
                        ) : isModRisk ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            WARNING
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            SAFE
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {s.face_enrolled ? (
                          <span className="flex items-center space-x-1 text-emerald-400 font-medium text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Enrolled</span>
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => setEnrollStudent(s)}
                          className="px-2.5 py-1 rounded-lg bg-blue-600/10 border border-blue-500/30 text-blue-400 hover:bg-blue-600 hover:text-white transition-all text-[11px] font-medium inline-flex items-center space-x-1"
                        >
                          <Camera className="w-3 h-3" />
                          <span>{s.face_enrolled ? 'Re-enroll' : 'Enroll Face'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Faculty */}
      {activeTab === 'faculty' && (
        <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-100">Faculty Profiles</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faculty.map((f) => (
              <div key={f.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-100">{f.full_name}</h4>
                  <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20">
                    {f.designation || 'Professor'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{f.email}</p>
                <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between font-mono">
                  <span>Assigned: {(f.assigned_subjects || []).join(', ') || 'None'}</span>
                  <span>Classes: {(f.assigned_classes || []).join(', ') || 'None'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Academics */}
      {activeTab === 'academics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-100">Classrooms &amp; GPS Geofencing</h3>
            <div className="space-y-2.5">
              {classrooms.map((cr) => (
                <div key={cr.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <div>
                    <h5 className="font-semibold text-xs text-slate-200">{cr.name}</h5>
                    <p className="text-[10px] text-slate-500">{cr.block || 'Academic Block'} • Capacity: {cr.capacity}</p>
                  </div>
                  <span className="text-[10px] font-mono bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded border border-purple-500/20 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> radius: {cr.geofence?.radius_meters || 50}m
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-100">Departments &amp; Subjects</h3>
            <div className="space-y-2.5">
              {subjects.map((sub) => (
                <div key={sub.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <div>
                    <h5 className="font-semibold text-xs text-slate-200">{sub.name}</h5>
                    <p className="text-[10px] text-slate-500 font-mono">{sub.code} • Sem {sub.semester} • Credits {sub.credits}</p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                    {sub.department_id || 'CSE'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Settings */}
      {activeTab === 'settings' && (
        <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-6 max-w-2xl">
          <div>
            <h3 className="text-base font-bold text-slate-100">Biometric &amp; Attendance Policies</h3>
            <p className="text-xs text-slate-400">Configure global computer vision thresholds and liveness requirements</p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                <span>ArcFace Cosine Similarity Threshold</span>
                <span className="font-mono text-blue-400">{settings.recognition_threshold}</span>
              </div>
              <input
                type="range"
                min="0.80"
                max="0.99"
                step="0.005"
                value={settings.recognition_threshold}
                onChange={(e) => setSettings({ ...settings, recognition_threshold: parseFloat(e.target.value) })}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <p className="text-[10px] text-slate-500">Higher values reduce False Acceptance Rate (FAR) to 0.00%.</p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                <span>Anti-Spoofing Liveness Cutoff</span>
                <span className="font-mono text-emerald-400">{settings.liveness_threshold}</span>
              </div>
              <input
                type="range"
                min="0.40"
                max="0.80"
                step="0.02"
                value={settings.liveness_threshold}
                onChange={(e) => setSettings({ ...settings, liveness_threshold: parseFloat(e.target.value) })}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <p className="text-[10px] text-slate-500">Fourier FFT &amp; high-frequency texture analysis sensitivity.</p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                <span>Late Arrival Grace Period</span>
                <span className="font-mono text-amber-400">{settings.late_grace_minutes} minutes</span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                step="1"
                value={settings.late_grace_minutes}
                onChange={(e) => setSettings({ ...settings, late_grace_minutes: parseInt(e.target.value, 10) })}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 cursor-pointer">
                <span>Require Anti-Spoofing Liveness</span>
                <input
                  type="checkbox"
                  checked={!!settings.require_liveness}
                  onChange={(e) => setSettings({ ...settings, require_liveness: e.target.checked })}
                  className="accent-blue-600"
                />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 cursor-pointer">
                <span>Enforce GPS Geofencing</span>
                <input
                  type="checkbox"
                  checked={!!settings.geofencing_enabled}
                  onChange={(e) => setSettings({ ...settings, geofencing_enabled: e.target.checked })}
                  className="accent-blue-600"
                />
              </label>
            </div>

            {settingsMsg && (
              <div
                className={`p-3 rounded-xl text-xs border ${
                  settingsMsg.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/20 text-red-400'
                }`}
              >
                {settingsMsg.text}
              </div>
            )}

            <div className="pt-2">
              <button
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-all disabled:opacity-50"
              >
                {savingSettings ? 'Saving Policies...' : 'Save Policy Settings'}
              </button>
            </div>
          </div>

          {auditLogs.length > 0 && (
            <div className="pt-4 border-t border-slate-800 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Recent Security Audit Trail</h4>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-blue-400 font-semibold">{log.action}</span>
                    <span className="text-slate-400 truncate mx-2">{log.user_email || log.entity_id || 'System'}</span>
                    <span className="font-mono text-slate-500 shrink-0">{log.entity_type}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Student Modal */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-100">Register New Student</h3>
            <form onSubmit={handleCreateStudent} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Roll Number (e.g. CS2406)"
                value={newStudent.student_id}
                onChange={(e) => setNewStudent({ ...newStudent, student_id: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 font-mono"
              />
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newStudent.full_name}
                onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={newStudent.email}
                onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 font-mono"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newStudent.department_id}
                  onChange={(e) => setNewStudent({ ...newStudent, department_id: e.target.value })}
                  className="px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 font-mono"
                >
                  {(departments.length > 0 ? departments : [{ id: 'DEP-CS', code: 'CSE' }]).map((d) => (
                    <option key={d.id} value={d.id}>{d.code || d.id}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  max="4"
                  value={newStudent.year}
                  onChange={(e) => setNewStudent({ ...newStudent, year: e.target.value })}
                  className="px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 font-mono"
                />
                <input
                  type="text"
                  maxLength={2}
                  value={newStudent.section}
                  onChange={(e) => setNewStudent({ ...newStudent, section: e.target.value })}
                  className="px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs"
                >
                  Register Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Face Biometric Enrollment Modal */}
      {enrollStudent && (
        <FaceEnrollmentModal
          student={enrollStudent}
          isOpen={!!enrollStudent}
          onClose={() => setEnrollStudent(null)}
          onEnrolled={() => {
            loadData();
            setEnrollStudent(null);
          }}
        />
      )}
    </div>
  );
}
