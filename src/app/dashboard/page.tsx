'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import Dashboard from '@/components/dashboard/Dashboard';
import PatientManagement from '@/components/patients/PatientManagement';
import AppointmentScheduling from '@/components/appointments/AppointmentScheduling';
import MedicalRecords from '@/components/records/MedicalRecords';
import PrescriptionManagement from '@/components/prescriptions/PrescriptionManagement';
import { recentAppointments, criticalAlerts } from '@/lib/mockData';

type ActivePage = 'dashboard' | 'patients' | 'appointments' | 'records' | 'prescriptions';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAllAppointments, setShowAllAppointments] = useState(false);
  const [showAllAlerts, setShowAllAlerts] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === 'loading') return; // Still loading

    if (!session) {
      window.location.href = '/auth/signin';
    }
  }, [session, status, router]);

  // Show loading while checking authentication
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated
  if (!session) {
    return null;
  }

  // Navigation handlers
  const handleNavigateToPage = (page: string) => {
    setActivePage(page as ActivePage);
    setSidebarOpen(false);
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'add-patient':
        setActivePage('patients');
        break;
      case 'schedule-appointment':
        setActivePage('appointments');
        break;
      case 'create-record':
        setActivePage('records');
        break;
      case 'vital-signs':
        setActivePage('records');
        break;
      default:
        break;
    }
  };

  const renderContent = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <Dashboard 
            onQuickAction={handleQuickAction}
            onViewAllAppointments={() => setShowAllAppointments(true)}
            onViewAllAlerts={() => setShowAllAlerts(true)}
          />
        );
      case 'patients':
        return <PatientManagement />;
      case 'appointments':
        return <AppointmentScheduling />;
      case 'records':
        return <MedicalRecords />;
      case 'prescriptions':
        return <PrescriptionManagement />;
      default:
        return (
          <Dashboard 
            onQuickAction={handleQuickAction}
            onViewAllAppointments={() => setShowAllAppointments(true)}
            onViewAllAlerts={() => setShowAllAlerts(true)}
          />
        );
    }
  };

  return (
    <div className="flex h-screen bg-secondary-50">
      {/* Sidebar */}
      <Sidebar 
        activePage={activePage}
        setActivePage={handleNavigateToPage}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header 
          activePage={activePage}
          setSidebarOpen={setSidebarOpen}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {renderContent()}
              {showAllAppointments && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                  <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                    <div className="px-6 py-4 border-b flex items-center justify-between">
                      <h2 className="text-xl font-semibold text-secondary-900">All Appointments (Demo)</h2>
                      <button
                        onClick={() => setShowAllAppointments(false)}
                        className="text-secondary-500 hover:text-secondary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 rounded"
                        aria-label="Close"
                      >✕</button>
                    </div>
                    <div className="p-6 space-y-3">
                      {recentAppointments.map(a => (
                        <div key={a.id} className="flex items-center justify-between border rounded-md p-3 bg-secondary-50">
                          <div>
                            <p className="text-sm font-medium text-secondary-900">{a.patient}</p>
                            <p className="text-xs text-secondary-600">{a.type} • {a.time} • {a.status}</p>
                          </div>
                          <button
                            onClick={() => setShowAllAppointments(false)}
                            className="btn-primary text-xs"
                          >Close</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {showAllAlerts && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                  <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                    <div className="px-6 py-4 border-b flex items-center justify-between">
                      <h2 className="text-xl font-semibold text-secondary-900">All Critical Alerts (Demo)</h2>
                      <button
                        onClick={() => setShowAllAlerts(false)}
                        className="text-secondary-500 hover:text-secondary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 rounded"
                        aria-label="Close"
                      >✕</button>
                    </div>
                    <div className="p-6 space-y-3">
                      {criticalAlerts.map(al => (
                        <div key={al.id} className="border-l-4 border-error-400 bg-error-50 p-4 rounded-r-lg">
                          <p className="text-sm font-medium text-secondary-900">{al.patient}</p>
                          <p className="text-sm text-secondary-700">{al.alert}</p>
                          <p className="text-xs text-secondary-500 mt-1">{al.time}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
          </div>
        </main>
      </div>
    </div>
  );
}
