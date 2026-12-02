import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import AdminDashboard from './pages/admin/AdminDashboard';
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import AnalyticsDashboard from './pages/analytics/AnalyticsDashboard';

function MainApp() {
  const { isAuthenticated, role, isAdmin, isFaculty, isStudent } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderContent = () => {
    if (activeTab === 'analytics') {
      return <AnalyticsDashboard />;
    }

    if (isAdmin) {
      return <AdminDashboard activeTab={activeTab} setActiveTab={setActiveTab} />;
    }

    if (isFaculty) {
      return <FacultyDashboard activeTab={activeTab} setActiveTab={setActiveTab} />;
    }

    if (isStudent) {
      return <StudentDashboard activeTab={activeTab} setActiveTab={setActiveTab} />;
    }

    return <AdminDashboard activeTab={activeTab} setActiveTab={setActiveTab} />;
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
