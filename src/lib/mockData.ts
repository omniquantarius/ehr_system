// Mock data for the EHR system - in a real application, this would come from an API

export interface Appointment {
  id: number;
  patient: string;
  time: string;
  type: string;
  status: 'confirmed' | 'in-progress' | 'pending' | 'completed' | 'cancelled';
}

export interface Alert {
  id: number;
  patient: string;
  alert: string;
  severity: 'high' | 'medium' | 'low';
  time: string;
}

export interface Patient {
  id: number;
  name: string;
  age: number;
  gender: string;
  phone: string;
  email: string;
  address: string;
  lastVisit: string;
  nextAppointment?: string;
  status: 'active' | 'inactive' | 'critical';
  insurance: string;
}

export interface MedicalRecord {
  id: number;
  patientName: string;
  recordType: string;
  date: string;
  provider: string;
  diagnosis: string;
  status: 'draft' | 'completed' | 'reviewed';
}

export interface Prescription {
  id: number;
  patientName: string;
  medication: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  status: 'active' | 'completed' | 'cancelled' | 'refill-needed';
  prescriber: string;
  notes?: string;
}

export const recentAppointments: Appointment[] = [
  {
    id: 1,
    patient: 'Emily Chen',
    time: '9:00 AM',
    type: 'Routine Checkup',
    status: 'confirmed',
  },
  {
    id: 2,
    patient: 'Michael Rodriguez',
    time: '10:30 AM',
    type: 'Follow-up',
    status: 'in-progress',
  },
  {
    id: 3,
    patient: 'Sarah Williams',
    time: '2:00 PM',
    type: 'Consultation',
    status: 'pending',
  },
  {
    id: 4,
    patient: 'David Kim',
    time: '3:30 PM',
    type: 'Lab Results Review',
    status: 'confirmed',
  },
];

export const criticalAlerts: Alert[] = [
  {
    id: 1,
    patient: 'John Smith',
    alert: 'High Blood Pressure Reading',
    severity: 'high',
    time: '2 hours ago',
  },
  {
    id: 2,
    patient: 'Mary Johnson',
    alert: 'Medication Interaction',
    severity: 'medium',
    time: '4 hours ago',
  },
  {
    id: 3,
    patient: 'Robert Davis',
    alert: 'Overdue Lab Work',
    severity: 'low',
    time: '1 day ago',
  },
];

export const mockPatients: Patient[] = [
  {
    id: 1,
    name: 'Emily Chen',
    age: 34,
    gender: 'Female',
    phone: '(555) 123-4567',
    email: 'emily.chen@email.com',
    address: '123 Main St, City, ST 12345',
    lastVisit: '2024-07-15',
    nextAppointment: '2024-08-01',
    status: 'active',
    insurance: 'Blue Cross Blue Shield',
  },
  {
    id: 2,
    name: 'Michael Rodriguez',
    age: 45,
    gender: 'Male',
    phone: '(555) 234-5678',
    email: 'michael.r@email.com',
    address: '456 Oak Ave, City, ST 12345',
    lastVisit: '2024-07-20',
    status: 'critical',
    insurance: 'Aetna',
  },
  {
    id: 3,
    name: 'Sarah Williams',
    age: 28,
    gender: 'Female',
    phone: '(555) 345-6789',
    email: 'sarah.w@email.com',
    address: '789 Pine St, City, ST 12345',
    lastVisit: '2024-07-10',
    nextAppointment: '2024-08-05',
    status: 'active',
    insurance: 'United Healthcare',
  },
  {
    id: 4,
    name: 'David Kim',
    age: 52,
    gender: 'Male',
    phone: '(555) 456-7890',
    email: 'david.kim@email.com',
    address: '321 Elm St, City, ST 12345',
    lastVisit: '2024-06-30',
    status: 'inactive',
    insurance: 'Cigna',
  },
];

export const mockRecords: MedicalRecord[] = [
  {
    id: 1,
    patientName: 'Emily Chen',
    recordType: 'Progress Note',
    date: '2024-07-15',
    provider: 'Dr. Sarah Johnson',
    diagnosis: 'Annual Physical Exam - Normal',
    status: 'completed',
  },
  {
    id: 2,
    patientName: 'Michael Rodriguez',
    recordType: 'Lab Results',
    date: '2024-07-20',
    provider: 'Dr. Sarah Johnson',
    diagnosis: 'Blood Panel - Elevated Cholesterol',
    status: 'reviewed',
  },
  {
    id: 3,
    patientName: 'Sarah Williams',
    recordType: 'Consultation Note',
    date: '2024-07-10',
    provider: 'Dr. Sarah Johnson',
    diagnosis: 'Migraine Assessment',
    status: 'draft',
  },
];

export const mockPrescriptions: Prescription[] = [
  {
    id: 1,
    patientName: 'Emily Chen',
    medication: 'Lisinopril',
    dosage: '10mg',
    frequency: 'Once daily',
    startDate: '2024-06-01',
    status: 'active',
    prescriber: 'Dr. Sarah Johnson',
    notes: 'Monitor blood pressure',
  },
  {
    id: 2,
    patientName: 'Michael Rodriguez',
    medication: 'Metformin',
    dosage: '500mg',
    frequency: 'Twice daily',
    startDate: '2024-05-15',
    status: 'refill-needed',
    prescriber: 'Dr. Sarah Johnson',
    notes: 'Take with meals',
  },
  {
    id: 3,
    patientName: 'Sarah Williams',
    medication: 'Sumatriptan',
    dosage: '50mg',
    frequency: 'As needed',
    startDate: '2024-07-01',
    endDate: '2024-08-01',
    status: 'active',
    prescriber: 'Dr. Sarah Johnson',
    notes: 'For migraine episodes only',
  },
];
