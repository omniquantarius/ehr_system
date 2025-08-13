'use client';

import { useState } from 'react';
import { useNotifications } from '@/context/NotificationsContext';
import { Pill, Search, Plus, Filter, AlertTriangle, CheckCircle } from 'lucide-react';
import { mockPrescriptions, type Prescription } from '@/lib/mockData';

export default function PrescriptionManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const { addNotification } = useNotifications();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-success-100 text-success-800';
      case 'completed':
        return 'bg-secondary-100 text-secondary-800';
      case 'cancelled':
        return 'bg-error-100 text-error-800';
      case 'refill-needed':
        return 'bg-warning-100 text-warning-800';
      default:
        return 'bg-secondary-100 text-secondary-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4" />;
      case 'refill-needed':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold text-secondary-900">Prescription Management</h2>
        <button 
          onClick={() => {
            addNotification({
              title: 'New Prescription',
              message: 'Opening new prescription form (demo).',
              type: 'info'
            });
          }}
          className="btn-primary mt-4 sm:mt-0"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Prescription
        </button>
      </div>

      <div className="card p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-secondary-400" />
              <input
                type="text"
                placeholder="Search prescriptions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
          <button className="btn-secondary">
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </button>
        </div>
      </div>

      <div className="grid gap-6">
        {mockPrescriptions.map((prescription) => (
          <div key={prescription.id} className="card p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                    <Pill className="h-6 w-6 text-primary-600" />
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-semibold text-secondary-900">
                      {prescription.medication}
                    </h3>
                    <span className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(prescription.status)}`}>
                      {getStatusIcon(prescription.status)}
                      <span className="ml-1">{prescription.status}</span>
                    </span>
                  </div>
                  <p className="text-sm text-secondary-600 mt-1">
                    Patient: {prescription.patientName}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-secondary-700">Dosage:</span>
                      <span className="ml-1 text-secondary-600">{prescription.dosage}</span>
                    </div>
                    <div>
                      <span className="font-medium text-secondary-700">Frequency:</span>
                      <span className="ml-1 text-secondary-600">{prescription.frequency}</span>
                    </div>
                    <div>
                      <span className="font-medium text-secondary-700">Start Date:</span>
                      <span className="ml-1 text-secondary-600">
                        {new Date(prescription.startDate).toLocaleDateString()}
                      </span>
                    </div>
                    {prescription.endDate && (
                      <div>
                        <span className="font-medium text-secondary-700">End Date:</span>
                        <span className="ml-1 text-secondary-600">
                          {new Date(prescription.endDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                  {prescription.notes && (
                    <div className="mt-2">
                      <span className="font-medium text-secondary-700 text-sm">Notes:</span>
                      <p className="text-sm text-secondary-600 mt-1">{prescription.notes}</p>
                    </div>
                  )}
                  <p className="text-xs text-secondary-500 mt-2">
                    Prescribed by: {prescription.prescriber}
                  </p>
                </div>
              </div>
              <div className="flex space-x-2">
                {prescription.status === 'refill-needed' && (
                  <button 
                    onClick={() => {
                      addNotification({
                        title: 'Refill Processing',
                        message: `${prescription.medication} for ${prescription.patientName}`,
                        type: 'success'
                      });
                    }}
                    className="btn-warning text-sm"
                  >
                    Process Refill
                  </button>
                )}
                <button 
                  onClick={() => {
                    addNotification({
                      title: 'Edit Prescription',
                      message: `Editing ${prescription.medication} for ${prescription.patientName}`,
                      type: 'info'
                    });
                  }}
                  className="btn-secondary text-sm"
                >
                  Edit
                </button>
                <button 
                  onClick={() => {
                    addNotification({
                      title: 'Print Prescription',
                      message: `Preparing print for ${prescription.medication} (${prescription.patientName})`,
                      type: 'info'
                    });
                  }}
                  className="btn-secondary text-sm"
                >
                  Print
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
