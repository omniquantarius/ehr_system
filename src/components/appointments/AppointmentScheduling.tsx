'use client';

import { useState } from 'react';
import { useNotifications } from '@/context/NotificationsContext';
import { Calendar, Clock, User, Plus, Filter } from 'lucide-react';

interface Appointment {
  id: number;
  patientName: string;
  date: string;
  time: string;
  type: string;
  status: 'scheduled' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled';
  provider: string;
  duration: number;
}

const mockAppointments: Appointment[] = [
  {
    id: 1,
    patientName: 'Emily Chen',
    date: '2024-08-01',
    time: '09:00',
    type: 'Routine Checkup',
    status: 'confirmed',
    provider: 'Dr. Sarah Johnson',
    duration: 30,
  },
  {
    id: 2,
    patientName: 'Michael Rodriguez',
    date: '2024-08-01',
    time: '10:30',
    type: 'Follow-up',
    status: 'in-progress',
    provider: 'Dr. Sarah Johnson',
    duration: 20,
  },
  {
    id: 3,
    patientName: 'Sarah Williams',
    date: '2024-08-01',
    time: '14:00',
    type: 'Consultation',
    status: 'scheduled',
    provider: 'Dr. Sarah Johnson',
    duration: 45,
  },
];

export default function AppointmentScheduling() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showNewAppointment, setShowNewAppointment] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [newAppointment, setNewAppointment] = useState({
    patientName: '',
    date: new Date().toISOString().split('T')[0],
    time: '',
    type: '',
    provider: 'Dr. Sarah Johnson'
  });
  const { addNotification } = useNotifications();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-success-100 text-success-800';
      case 'in-progress':
        return 'bg-primary-100 text-primary-800';
      case 'scheduled':
        return 'bg-warning-100 text-warning-800';
      case 'completed':
        return 'bg-secondary-100 text-secondary-800';
      case 'cancelled':
        return 'bg-error-100 text-error-800';
      default:
        return 'bg-secondary-100 text-secondary-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold text-secondary-900">Appointment Scheduling</h2>
        <button 
          onClick={() => {
            setShowNewAppointment(true);
            addNotification({
              title: 'Schedule Appointment',
              message: 'Fill in the form to schedule a new appointment.',
              type: 'info'
            });
          }}
          className="btn-primary mt-4 sm:mt-0"
        >
          <Plus className="h-4 w-4 mr-2" />
          Schedule Appointment
        </button>
      </div>

      {/* Date Selector and Filters */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">
              Select Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-secondary-700 mb-2">
              Filter by Status
            </label>
            <button className="btn-secondary">
              <Filter className="h-4 w-4 mr-2" />
              All Appointments
            </button>
          </div>
        </div>
      </div>

      {/* Appointments List */}
      <div className="card">
        <div className="px-6 py-4 border-b border-secondary-200">
          <h3 className="text-lg font-semibold text-secondary-900 flex items-center">
            <Calendar className="h-5 w-5 mr-2 text-primary-600" />
            Appointments for {new Date(selectedDate).toLocaleDateString()}
          </h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {mockAppointments.map((appointment) => (
              <div key={appointment.id} className="border border-secondary-200 rounded-lg p-4 hover:bg-secondary-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                        <User className="h-6 w-6 text-primary-600" />
                      </div>
                    </div>
                    <div>
                      <h4 className="text-lg font-medium text-secondary-900">{appointment.patientName}</h4>
                      <p className="text-sm text-secondary-600">{appointment.type}</p>
                      <div className="flex items-center mt-1 text-sm text-secondary-500">
                        <Clock className="h-4 w-4 mr-1" />
                        {appointment.time} ({appointment.duration} minutes)
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(appointment.status)}`}>
                      {appointment.status}
                    </span>
                    <p className="text-sm text-secondary-500 mt-2">{appointment.provider}</p>
                  </div>
                </div>
                <div className="mt-4 flex space-x-2">
                  <button 
                    onClick={() => {
                      setSelectedAppointment(appointment);
                      addNotification({
                        title: 'Appointment Started',
                        message: `Session started with ${appointment.patientName}`,
                        type: 'success'
                      });
                    }}
                    className="btn-primary text-sm"
                  >
                    Start Appointment
                  </button>
                  <button 
                    onClick={() => {
                      addNotification({
                        title: 'Reschedule Requested',
                        message: `Opening reschedule flow for ${appointment.patientName}`,
                        type: 'info'
                      });
                    }}
                    className="btn-secondary text-sm"
                  >
                    Reschedule
                  </button>
                  <button 
                    onClick={() => {
                      if (confirm(`Cancel appointment with ${appointment.patientName}?`)) {
                        addNotification({
                          title: 'Appointment Cancelled',
                          message: `${appointment.patientName}'s appointment was cancelled`,
                          type: 'warning'
                        });
                      }
                    }}
                    className="btn-secondary text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* New Appointment Form Modal */}
      {showNewAppointment && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-secondary-500 bg-opacity-75 transition-opacity" onClick={() => setShowNewAppointment(false)} />
            
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-secondary-900 mb-4">
                      Schedule New Appointment
                    </h3>
                    <form className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-1">
                          Patient Name
                        </label>
                        <input
                          type="text"
                          value={newAppointment.patientName}
                          onChange={(e) => setNewAppointment({...newAppointment, patientName: e.target.value})}
                          placeholder="Enter patient name"
                          className="input"
                          required
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-secondary-700 mb-1">
                            Date
                          </label>
                          <input
                            type="date"
                            value={newAppointment.date}
                            onChange={(e) => setNewAppointment({...newAppointment, date: e.target.value})}
                            className="input"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary-700 mb-1">
                            Time
                          </label>
                          <input
                            type="time"
                            value={newAppointment.time}
                            onChange={(e) => setNewAppointment({...newAppointment, time: e.target.value})}
                            className="input"
                            required
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-1">
                          Appointment Type
                        </label>
                        <select
                          value={newAppointment.type}
                          onChange={(e) => setNewAppointment({...newAppointment, type: e.target.value})}
                          className="input"
                          required
                        >
                          <option value="">Select type</option>
                          <option value="Routine Checkup">Routine Checkup</option>
                          <option value="Follow-up">Follow-up</option>
                          <option value="Consultation">Consultation</option>
                          <option value="Lab Results Review">Lab Results Review</option>
                          <option value="Emergency">Emergency</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-1">
                          Provider
                        </label>
                        <select
                          value={newAppointment.provider}
                          onChange={(e) => setNewAppointment({...newAppointment, provider: e.target.value})}
                          className="input"
                        >
                          <option value="Dr. Sarah Johnson">Dr. Sarah Johnson</option>
                          <option value="Dr. Michael Chen">Dr. Michael Chen</option>
                          <option value="Dr. Emily Rodriguez">Dr. Emily Rodriguez</option>
                          <option value="Dr. David Kim">Dr. David Kim</option>
                        </select>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
              <div className="bg-secondary-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={() => {
                    if (newAppointment.patientName && newAppointment.date && newAppointment.time && newAppointment.type) {
                      addNotification({
                        title: 'Appointment Scheduled',
                        message: `${newAppointment.patientName} on ${new Date(newAppointment.date).toLocaleDateString()} at ${newAppointment.time}`,
                        type: 'success'
                      });
                      setShowNewAppointment(false);
                      setNewAppointment({
                        patientName: '',
                        date: new Date().toISOString().split('T')[0],
                        time: '',
                        type: '',
                        provider: 'Dr. Sarah Johnson'
                      });
                    } else {
                      addNotification({
                        title: 'Missing Fields',
                        message: 'Please fill in all required fields.',
                        type: 'warning'
                      });
                    }
                  }}
                  className="btn-primary ml-3"
                >
                  Schedule Appointment
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowNewAppointment(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
