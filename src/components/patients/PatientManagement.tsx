'use client';

import { useState } from 'react';
import { useNotifications } from '@/context/NotificationsContext';
import { 
  Search, 
  Plus, 
  Filter, 
  Edit3, 
  Phone, 
  Mail, 
  MapPin,
  Calendar,
  User,
  FileText
} from 'lucide-react';
import { mockPatients, type Patient } from '@/lib/mockData';

export default function PatientManagement() {
  const { addNotification } = useNotifications();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: '',
    age: '',
    gender: '',
    phone: '',
    email: '',
    address: '',
    insurance: ''
  });

  const filteredPatients = mockPatients.filter(patient =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.phone.includes(searchTerm)
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-success-100 text-success-800';
      case 'critical':
        return 'bg-error-100 text-error-800';
      case 'inactive':
        return 'bg-secondary-100 text-secondary-800';
      default:
        return 'bg-secondary-100 text-secondary-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold text-secondary-900">Patient Management</h2>
        <button 
          onClick={() => {
            setShowAddPatient(true);
            addNotification({
              title: 'Add Patient',
              message: 'Fill out the form to add a new patient record.',
              type: 'info'
            });
          }}
          className="btn-primary mt-4 sm:mt-0"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add New Patient
        </button>
      </div>

      {/* Search and Filters */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-secondary-400" />
              </div>
              <input
                type="text"
                placeholder="Search patients by name, email, or phone..."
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

      {/* Patient List */}
      <div className="card">
        <div className="px-6 py-4 border-b border-secondary-200">
          <h3 className="text-lg font-semibold text-secondary-900">
            Patients ({filteredPatients.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-secondary-200">
            <thead className="bg-secondary-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 uppercase tracking-wider">
                  Contact Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 uppercase tracking-wider">
                  Last Visit
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-secondary-200">
              {filteredPatients.map((patient) => (
                <tr key={patient.id} className="hover:bg-secondary-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                          <User className="h-5 w-5 text-primary-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-secondary-900">
                          {patient.name}
                        </div>
                        <div className="text-sm text-secondary-500">
                          {patient.age} years • {patient.gender}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-secondary-900">
                      <div className="flex items-center mb-1">
                        <Phone className="h-4 w-4 mr-1 text-secondary-400" />
                        {patient.phone}
                      </div>
                      <div className="flex items-center">
                        <Mail className="h-4 w-4 mr-1 text-secondary-400" />
                        {patient.email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-secondary-900">
                      {new Date(patient.lastVisit).toLocaleDateString()}
                    </div>
                    {patient.nextAppointment && (
                      <div className="text-sm text-secondary-500">
                        Next: {new Date(patient.nextAppointment).toLocaleDateString()}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(patient.status)}`}>
                      {patient.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => {
                          setSelectedPatient(patient);
                          addNotification({
                            title: 'Patient Selected',
                            message: `Viewing details for ${patient.name}`,
                            type: 'info'
                          });
                        }}
                        className="text-primary-600 hover:text-primary-900 transition-colors duration-200"
                        title="Edit Patient"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => {
                          addNotification({
                            title: 'Medical Records',
                            message: `Opened medical records for ${patient.name}`,
                            type: 'success'
                          });
                        }}
                        className="text-primary-600 hover:text-primary-900 transition-colors duration-200"
                        title="Medical Records"
                      >
                        <FileText className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => {
                          addNotification({
                            title: 'Schedule Appointment',
                            message: `Initiated appointment scheduling for ${patient.name}`,
                            type: 'info'
                          });
                        }}
                        className="text-primary-600 hover:text-primary-900 transition-colors duration-200"
                        title="Schedule Appointment"
                      >
                        <Calendar className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Patient Details Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-secondary-500 bg-opacity-75 transition-opacity" onClick={() => setSelectedPatient(null)} />
            
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-secondary-900 mb-4">
                      Patient Details
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-secondary-700">Name</label>
                        <p className="mt-1 text-sm text-secondary-900">{selectedPatient.name}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-secondary-700">Age</label>
                          <p className="mt-1 text-sm text-secondary-900">{selectedPatient.age}</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary-700">Gender</label>
                          <p className="mt-1 text-sm text-secondary-900">{selectedPatient.gender}</p>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-secondary-700">Phone</label>
                        <p className="mt-1 text-sm text-secondary-900">{selectedPatient.phone}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-secondary-700">Email</label>
                        <p className="mt-1 text-sm text-secondary-900">{selectedPatient.email}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-secondary-700">Address</label>
                        <p className="mt-1 text-sm text-secondary-900">{selectedPatient.address}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-secondary-700">Insurance</label>
                        <p className="mt-1 text-sm text-secondary-900">{selectedPatient.insurance}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-secondary-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  className="btn-primary ml-3"
                  onClick={() => setSelectedPatient(null)}
                >
                  Edit Patient
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setSelectedPatient(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Add New Patient Form Modal */}
      {showAddPatient && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-secondary-500 bg-opacity-75 transition-opacity" onClick={() => setShowAddPatient(false)} />
            
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-secondary-900 mb-4">
                      Add New Patient
                    </h3>
                    <form className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          value={newPatient.name}
                          onChange={(e) => setNewPatient({...newPatient, name: e.target.value})}
                          placeholder="Enter patient's full name"
                          className="input"
                          required
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-secondary-700 mb-1">
                            Age *
                          </label>
                          <input
                            type="number"
                            value={newPatient.age}
                            onChange={(e) => setNewPatient({...newPatient, age: e.target.value})}
                            placeholder="Age"
                            className="input"
                            min="0"
                            max="150"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary-700 mb-1">
                            Gender *
                          </label>
                          <select
                            value={newPatient.gender}
                            onChange={(e) => setNewPatient({...newPatient, gender: e.target.value})}
                            className="input"
                            required
                          >
                            <option value="">Select gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                            <option value="Prefer not to say">Prefer not to say</option>
                          </select>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-secondary-700 mb-1">
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            value={newPatient.phone}
                            onChange={(e) => setNewPatient({...newPatient, phone: e.target.value})}
                            placeholder="(555) 123-4567"
                            className="input"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-secondary-700 mb-1">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            value={newPatient.email}
                            onChange={(e) => setNewPatient({...newPatient, email: e.target.value})}
                            placeholder="patient@email.com"
                            className="input"
                            required
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-1">
                          Address *
                        </label>
                        <textarea
                          value={newPatient.address}
                          onChange={(e) => setNewPatient({...newPatient, address: e.target.value})}
                          placeholder="Enter complete address"
                          className="input"
                          rows={3}
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-1">
                          Insurance Provider *
                        </label>
                        <select
                          value={newPatient.insurance}
                          onChange={(e) => setNewPatient({...newPatient, insurance: e.target.value})}
                          className="input"
                          required
                        >
                          <option value="">Select insurance provider</option>
                          <option value="Blue Cross Blue Shield">Blue Cross Blue Shield</option>
                          <option value="Aetna">Aetna</option>
                          <option value="United Healthcare">United Healthcare</option>
                          <option value="Cigna">Cigna</option>
                          <option value="Kaiser Permanente">Kaiser Permanente</option>
                          <option value="Medicare">Medicare</option>
                          <option value="Medicaid">Medicaid</option>
                          <option value="Self-Pay">Self-Pay</option>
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
                    // Validate all required fields
                    if (newPatient.name && newPatient.age && newPatient.gender && 
                        newPatient.phone && newPatient.email && newPatient.address && newPatient.insurance) {
                      addNotification({
                        title: 'Patient Added',
                        message: `${newPatient.name} was added successfully.`,
                        type: 'success'
                      });
                      setShowAddPatient(false);
                      // Reset form
                      setNewPatient({
                        name: '',
                        age: '',
                        gender: '',
                        phone: '',
                        email: '',
                        address: '',
                        insurance: ''
                      });
                    } else {
                      addNotification({
                        title: 'Missing Fields',
                        message: 'Please fill in all required fields (marked with *).',
                        type: 'warning'
                      });
                    }
                  }}
                  className="btn-primary ml-3"
                >
                  Add Patient
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAddPatient(false)}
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
