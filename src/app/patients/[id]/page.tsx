'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react';

interface PatientDetail {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  ssn: string;
  medicalRecordNumber: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  allergies: string[];
  medications: string[];
  medicalHistory: string;
  insuranceProvider: string;
  insurancePolicyNumber: string;
  notes: string;
  dateOfBirth: string;
  gender: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  lastAccessedAt: string;
}

export default function PatientDetailPage() {
  const params = useParams();
  const { id } = params as { id: string };
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await fetch(`/api/patients/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load patient');
        setPatient(data.patient);
      } catch (e:any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return <div className='flex items-center justify-center h-64'><Loader2 className='h-6 w-6 animate-spin'/></div>;
  }
  if (error) {
    return <div className='max-w-3xl mx-auto p-4'><div className='flex items-center gap-2 text-red-600'><AlertCircle className='h-5 w-5'/> {error}</div></div>;
  }
  if (!patient) return null;

  const infoRows: [string, any][] = [
    ['Email', patient.email],
    ['Phone', patient.phoneNumber],
    ['DOB', new Date(patient.dateOfBirth).toLocaleDateString()],
    ['Gender', patient.gender],
    ['MRN', patient.medicalRecordNumber],
    ['SSN', patient.ssn],
    ['Address', patient.address],
    ['Emergency Contact', `${patient.emergencyContactName} (${patient.emergencyContactPhone})`],
    ['Insurance', `${patient.insuranceProvider} / ${patient.insurancePolicyNumber}`],
  ];

  return (
    <div className='max-w-5xl mx-auto py-8'>
      <div className='flex items-center gap-4 mb-6'>
        <Link href='/patients'>
          <Button variant='outline' size='sm'><ArrowLeft className='h-4 w-4 mr-1'/>Back</Button>
        </Link>
        <h1 className='text-2xl font-bold'>Patient Detail</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{patient.firstName} {patient.lastName}</CardTitle>
          <CardDescription>Decrypted view of sensitive patient data (authorized users only)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className='grid md:grid-cols-2 gap-4'>
            {infoRows.map(([label, value]) => (
              <div key={label} className='text-sm'>
                <div className='font-medium text-gray-700'>{label}</div>
                <div className='text-gray-900'>{value || '—'}</div>
              </div>
            ))}
            <div className='md:col-span-2'>
              <div className='font-medium text-gray-700 mb-1'>Allergies</div>
              <div className='text-gray-900'>{patient.allergies?.length ? patient.allergies.join(', ') : 'None recorded'}</div>
            </div>
            <div className='md:col-span-2'>
              <div className='font-medium text-gray-700 mb-1'>Medications</div>
              <div className='text-gray-900'>{patient.medications?.length ? patient.medications.join(', ') : 'None recorded'}</div>
            </div>
            <div className='md:col-span-2'>
              <div className='font-medium text-gray-700 mb-1'>Medical History</div>
              <div className='text-gray-900 whitespace-pre-wrap'>{patient.medicalHistory || 'No history provided.'}</div>
            </div>
            <div className='md:col-span-2'>
              <div className='font-medium text-gray-700 mb-1'>Notes</div>
              <div className='text-gray-900 whitespace-pre-wrap'>{patient.notes || 'No notes.'}</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
