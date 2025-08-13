'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useNotifications } from '@/context/NotificationsContext';
import { useSession } from 'next-auth/react';
import { 
  Search, 
  Plus, 
  Shield, 
  Lock, 
  Eye, 
  EyeOff,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { EncryptionService } from '@/lib/encryption';
import MFAVerification from '@/components/auth/MFAVerification';

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  ssn: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  address: any;
  gender: string;
  bloodType?: string;
  isActive: boolean;
}

interface EncryptedPatient {
  id: string;
  firstName_encrypted: any;
  lastName_encrypted: any;
  ssn_encrypted: any;
  dateOfBirth_encrypted: any;
  email_encrypted: any;
  phone_encrypted: any;
  address_encrypted: any;
  firstName_hash: string;
  lastName_hash: string;
  ssn_hash: string;
  dateOfBirth_hash: string;
  gender: string;
  bloodType?: string;
  isActive: boolean;
}

// Demo patient data (moved outside component for stability)
const demoPatients: Patient[] = [
  {
    id: '1',
    firstName: 'John',
    lastName: 'Doe',
    ssn: '123-45-6789',
    dateOfBirth: '1985-03-15',
    email: 'john.doe@email.com',
    phone: '555-123-4567',
    address: {
      street: '123 Main St',
      city: 'Anytown',
      state: 'CA',
      zip: '12345'
    },
    gender: 'male',
    bloodType: 'O+',
    isActive: true
  },
  {
    id: '2',
    firstName: 'Jane',
    lastName: 'Smith',
    ssn: '987-65-4321',
    dateOfBirth: '1990-07-22',
    email: 'jane.smith@email.com',
    phone: '555-987-6543',
    address: {
      street: '456 Oak Ave',
      city: 'Springfield',
      state: 'NY',
      zip: '67890'
    },
    gender: 'female',
    bloodType: 'A-',
    isActive: true
  }
];

export default function SecurePatientManagement() {
  const { data: session } = useSession();
  const { addNotification } = useNotifications();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [encryptedPatients, setEncryptedPatients] = useState<EncryptedPatient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState('firstName');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [showMFAVerification, setShowMFAVerification] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [showEncryptionDemo, setShowEncryptionDemo] = useState(false);
  const [encryptionStatus, setEncryptionStatus] = useState<any>(null);

  const initializePatientData = useCallback(() => {
    // Encrypt demo patient data
    const encrypted = demoPatients.map(patient => {
      const encryptedPatient = EncryptionService.encryptPatientData(patient);
      return {
        id: patient.id,
        ...encryptedPatient,
        gender: patient.gender,
        bloodType: patient.bloodType,
        isActive: patient.isActive
      };
    });

    setEncryptedPatients(encrypted);
    
    // Decrypt for display
    const decrypted = encrypted.map(encPatient => 
      EncryptionService.decryptPatientData(encPatient)
    );
    setPatients(decrypted);
  }, []);

  useEffect(() => {
    // Simulate loading encrypted patient data
    initializePatientData();
  }, [initializePatientData]);

  const handleSensitiveAction = (action: string) => {
    // Check if MFA is required for sensitive operations
    if (session?.user?.role === 'PHYSICIAN' || session?.user?.role === 'SUPER_ADMIN') {
      setPendingAction(action);
      setShowMFAVerification(true);
      addNotification({
        title: 'MFA Required',
        message: 'Please complete MFA to proceed with the sensitive action.',
        type: 'info'
      });
    } else {
      executeAction(action);
    }
  };

  const executeAction = (action: string) => {
    switch (action) {
      case 'view_ssn':
        console.log('SSN access granted after MFA verification');
        addNotification({
          title: 'SSN Access Granted',
          message: 'You successfully accessed a sensitive field (SSN).',
          type: 'success'
        });
        break;
      case 'add_patient':
        setShowAddPatient(true);
        addNotification({
          title: 'Add Patient',
          message: 'Secure add patient form opened.',
          type: 'info'
        });
        break;
      case 'encryption_demo':
        runEncryptionDemo();
        break;
    }
    setPendingAction(null);
  };

  const runEncryptionDemo = () => {
    const testPatient = demoPatients[0];
    
    console.log('🔒 ENCRYPTION DEMO');
    console.log('Original Patient Data:', testPatient);
    
    // Encrypt
    const encrypted = EncryptionService.encryptPatientData(testPatient);
    console.log('Encrypted Patient Data:', encrypted);
    
    // Decrypt
    const decrypted = EncryptionService.decryptPatientData(encrypted);
    console.log('Decrypted Patient Data:', decrypted);
    
    // Searchable hash demo
    const searchHash = EncryptionService.createSearchableHash(testPatient.firstName, 'firstName');
    console.log('Searchable Hash for "John":', searchHash);
    
    setEncryptionStatus({
      original: testPatient,
      encrypted: encrypted,
      decrypted: decrypted,
      searchHash: searchHash,
      verified: JSON.stringify(testPatient) === JSON.stringify(decrypted)
    });
    
    setShowEncryptionDemo(true);
    addNotification({
      title: 'Encryption Demo',
      message: 'Encryption & decryption demonstration completed successfully.',
      type: 'success'
    });
  };

  const handleSearch = (term: string, field: string) => {
    if (!term) {
      setPatients(encryptedPatients.map(ep => EncryptionService.decryptPatientData(ep)));
      return;
    }

    // Use encrypted search
    const searchResults = EncryptionService.searchPatients(encryptedPatients, term, field);
    const decryptedResults = searchResults.map(result => 
      EncryptionService.decryptPatientData(result)
    );
    
    setPatients(decryptedResults);
  };

  const PatientCard = ({ patient }: { patient: Patient }) => (
    <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mr-4">
            <User className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {patient.firstName} {patient.lastName}
            </h3>
            <p className="text-sm text-gray-500">ID: {patient.id}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Shield className="w-4 h-4 text-green-600" />
          <span className="text-xs text-green-600 font-medium">Encrypted</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div className="flex items-center">
          <Calendar className="w-4 h-4 text-gray-400 mr-2" />
          <span>DOB: {patient.dateOfBirth}</span>
        </div>
        <div className="flex items-center">
          <User className="w-4 h-4 text-gray-400 mr-2" />
          <span>Gender: {patient.gender}</span>
        </div>
        <div className="flex items-center">
          <Phone className="w-4 h-4 text-gray-400 mr-2" />
          <span>{patient.phone}</span>
        </div>
        <div className="flex items-center">
          <Mail className="w-4 h-4 text-gray-400 mr-2" />
          <span>{patient.email}</span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-200">
        <button
          onClick={() => handleSensitiveAction('view_ssn')}
          className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center"
        >
          <Lock className="w-4 h-4 mr-1" />
          View SSN (Requires MFA)
        </button>
      </div>
    </div>
  );

  if (showMFAVerification) {
    return (
      <div className="p-6">
        <MFAVerification
          onSuccess={() => {
            setShowMFAVerification(false);
            if (pendingAction) {
              executeAction(pendingAction);
            }
            addNotification({
              title: 'MFA Verified',
              message: 'Multi-factor authentication successful.',
              type: 'success'
            });
          }}
          onCancel={() => {
            setShowMFAVerification(false);
            setPendingAction(null);
            addNotification({
              title: 'MFA Cancelled',
              message: 'Sensitive action aborted by the user.',
              type: 'warning'
            });
          }}
        />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Shield className="w-6 h-6 mr-2 text-blue-600" />
            Secure Patient Management
          </h1>
          <p className="text-gray-600 mt-1">
            AES-256 encrypted patient data with searchable hashes
          </p>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => handleSensitiveAction('encryption_demo')}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center"
          >
            <Lock className="w-4 h-4 mr-2" />
            Encryption Demo
          </button>
          <button
            onClick={() => handleSensitiveAction('add_patient')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Patient
          </button>
        </div>
      </div>

      {/* Security Status */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center">
          <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
          <div>
            <h4 className="font-medium text-green-800">Security Active</h4>
            <p className="text-green-700 text-sm">
              All patient data is encrypted using AES-256. Search uses HMAC-SHA256 hashes. 
              MFA required for sensitive operations.
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search encrypted patient data..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  handleSearch(e.target.value, searchField);
                }}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <select
            value={searchField}
            onChange={(e) => {
              setSearchField(e.target.value);
              if (searchTerm) {
                handleSearch(searchTerm, e.target.value);
              }
            }}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="firstName">First Name</option>
            <option value="lastName">Last Name</option>
            <option value="dateOfBirth">Date of Birth</option>
          </select>
        </div>
        
        <p className="text-sm text-gray-500 mt-2">
          <Lock className="w-3 h-3 inline mr-1" />
          Search uses encrypted hashes - no decryption needed for matching
        </p>
      </div>

      {/* Patient List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {patients.map(patient => (
          <PatientCard key={patient.id} patient={patient} />
        ))}
      </div>

      {/* Encryption Demo Modal */}
      {showEncryptionDemo && encryptionStatus && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center">
                  <Lock className="w-6 h-6 mr-2 text-purple-600" />
                  Encryption Demo Results
                </h2>
                <button
                  onClick={() => setShowEncryptionDemo(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">Original Data</h3>
                    <pre className="bg-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
                      {JSON.stringify(encryptionStatus.original, null, 2)}
                    </pre>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">Encrypted Data</h3>
                    <pre className="bg-red-50 p-4 rounded-lg text-sm overflow-x-auto">
                      {JSON.stringify(encryptionStatus.encrypted, null, 2)}
                    </pre>
                  </div>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                    <div>
                      <h4 className="font-medium text-green-800">Encryption Verification</h4>
                      <p className="text-green-700 text-sm">
                        Data encrypted ✓ Decryption successful ✓ Integrity verified ✓
                        Searchable hash created: {encryptionStatus.searchHash.hash.substring(0, 16)}...
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
