'use client';

import { 
  Users, 
  Calendar, 
  FileText, 
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle,
  Heart
} from 'lucide-react';
import { recentAppointments, criticalAlerts } from '@/lib/mockData';

// Mock data for demonstration
const stats = [
  {
    name: 'Total Patients',
    value: '2,847',
    change: '+12%',
    changeType: 'positive',
    icon: Users,
  },
  {
    name: 'Today\'s Appointments',
    value: '23',
    change: '+3',
    changeType: 'positive',
    icon: Calendar,
  },
  {
    name: 'Pending Reviews',
    value: '8',
    change: '-2',
    changeType: 'negative',
    icon: FileText,
  },
  {
    name: 'Critical Alerts',
    value: '3',
    change: '+1',
    changeType: 'critical',
    icon: AlertTriangle,
  },
];

interface DashboardProps {
  onViewAllAppointments: () => void;
  onViewAllAlerts: () => void;
  onQuickAction: (action: string) => void;
}

export default function Dashboard({ onViewAllAppointments, onViewAllAlerts, onQuickAction }: DashboardProps) {
  return (
    <div className="space-y-6">
      {/* Welcome section */}
      <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg shadow-sm">
        <div className="px-6 py-8 text-white">
          <h2 className="text-2xl font-bold">Good morning, Dr. Johnson!</h2>
          <p className="mt-2 text-primary-100">
            You have 23 appointments today and 8 pending reviews.
          </p>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.name} className="card p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className={`
                  p-3 rounded-md
                  ${stat.changeType === 'critical' 
                    ? 'bg-error-100' 
                    : stat.changeType === 'positive' 
                    ? 'bg-success-100' 
                    : 'bg-warning-100'
                  }
                `}>
                  <stat.icon className={`
                    h-6 w-6
                    ${stat.changeType === 'critical' 
                      ? 'text-error-600' 
                      : stat.changeType === 'positive' 
                      ? 'text-success-600' 
                      : 'text-warning-600'
                    }
                  `} />
                </div>
              </div>
              <div className="ml-4 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-secondary-500 truncate">
                    {stat.name}
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-secondary-900">
                      {stat.value}
                    </div>
                    <div className={`
                      ml-2 flex items-baseline text-sm font-semibold
                      ${stat.changeType === 'critical' 
                        ? 'text-error-600' 
                        : stat.changeType === 'positive' 
                        ? 'text-success-600' 
                        : 'text-warning-600'
                      }
                    `}>
                      {stat.change}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Today's Appointments */}
        <div className="card">
          <div className="px-6 py-4 border-b border-secondary-200">
            <h3 className="text-lg font-semibold text-secondary-900 flex items-center">
              <Calendar className="h-5 w-5 mr-2 text-primary-600" />
              Today's Appointments
            </h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {recentAppointments.map((appointment) => (
                <div key={appointment.id} className="flex items-center justify-between p-4 bg-secondary-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                        <span className="text-sm font-medium text-primary-600">
                          {appointment.patient.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-secondary-900">{appointment.patient}</p>
                      <p className="text-sm text-secondary-500">{appointment.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-secondary-900">{appointment.time}</p>
                    <div className="flex items-center mt-1">
                      <span className={`
                        inline-flex items-center px-2 py-1 rounded-full text-xs font-medium
                        ${appointment.status === 'confirmed' 
                          ? 'bg-success-100 text-success-800' 
                          : appointment.status === 'in-progress'
                          ? 'bg-primary-100 text-primary-800'
                          : 'bg-warning-100 text-warning-800'
                        }
                      `}>
                        {appointment.status === 'confirmed' && <CheckCircle className="h-3 w-3 mr-1" />}
                        {appointment.status === 'in-progress' && <Clock className="h-3 w-3 mr-1" />}
                        {appointment.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <button 
                onClick={onViewAllAppointments}
                className="w-full text-center text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors duration-200"
              >
                View all appointments →
              </button>
            </div>
          </div>
        </div>

        {/* Critical Alerts */}
        <div className="card">
          <div className="px-6 py-4 border-b border-secondary-200">
            <h3 className="text-lg font-semibold text-secondary-900 flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-error-600" />
              Critical Alerts
            </h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {criticalAlerts.map((alert) => (
                <div key={alert.id} className="border-l-4 border-error-400 bg-error-50 p-4 rounded-r-lg">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <AlertTriangle className={`
                        h-5 w-5
                        ${alert.severity === 'high' 
                          ? 'text-error-600' 
                          : alert.severity === 'medium' 
                          ? 'text-warning-600' 
                          : 'text-secondary-600'
                        }
                      `} />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-secondary-900">
                        {alert.patient}
                      </p>
                      <p className="text-sm text-secondary-700">{alert.alert}</p>
                      <p className="text-xs text-secondary-500 mt-1">{alert.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <button 
                onClick={onViewAllAlerts}
                className="w-full text-center text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors duration-200"
              >
                View all alerts →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-secondary-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <button 
            onClick={() => onQuickAction('add-patient')}
            className="btn-primary p-4 text-center transition-all duration-200 hover:scale-105"
          >
            <Users className="h-6 w-6 mx-auto mb-2" />
            <span className="text-sm">Add Patient</span>
          </button>
          <button 
            onClick={() => onQuickAction('schedule-appointment')}
            className="btn-secondary p-4 text-center transition-all duration-200 hover:scale-105"
          >
            <Calendar className="h-6 w-6 mx-auto mb-2" />
            <span className="text-sm">Schedule Appointment</span>
          </button>
          <button 
            onClick={() => onQuickAction('create-record')}
            className="btn-secondary p-4 text-center transition-all duration-200 hover:scale-105"
          >
            <FileText className="h-6 w-6 mx-auto mb-2" />
            <span className="text-sm">Create Record</span>
          </button>
          <button 
            onClick={() => onQuickAction('vital-signs')}
            className="btn-secondary p-4 text-center transition-all duration-200 hover:scale-105"
          >
            <Heart className="h-6 w-6 mx-auto mb-2" />
            <span className="text-sm">Vital Signs</span>
          </button>
        </div>
      </div>
    </div>
  );
}
