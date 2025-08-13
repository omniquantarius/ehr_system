'use client';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Save, AlertCircle } from 'lucide-react';
import { useNotifications } from '@/context/NotificationsContext';

interface PatientDetail {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  ssn: string;
  medicalRecordNumber: string;
  dateOfBirth: string;
  gender: string;
  status: string;
}

export default function EditPatientPage() {
  const params = useParams();
  const { id } = params as { id: string };
  const router = useRouter();
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string|null>(null);
  const { addNotification } = useNotifications();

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => {
    if (!patient) return;
    const { name, value } = e.target;
    setPatient(p => p ? { ...p, [name]: value } : p);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/patients/${id}` , {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: patient.firstName,
            lastName: patient.lastName,
            email: patient.email,
            phoneNumber: patient.phoneNumber,
            address: patient.address,
            ssn: patient.ssn,
            medicalRecordNumber: patient.medicalRecordNumber,
            dateOfBirth: patient.dateOfBirth,
            gender: patient.gender,
            status: patient.status
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update patient');
      addNotification({
        title: 'Patient Updated',
        message: `${patient.firstName} ${patient.lastName} saved successfully`,
        type: 'success'
      });
      router.push(`/patients/${id}`);
    } catch (e:any) {
      setError(e.message);
      addNotification({
        title: 'Update Failed',
        message: e.message || 'Unable to save patient',
        type: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className='flex items-center justify-center h-64'>Loading...</div>;
  if (error) return <div className='p-4 text-red-600 flex gap-2 items-center'><AlertCircle className='h-4 w-4'/> {error}</div>;
  if (!patient) return null;

  return (
    <div className='max-w-3xl mx-auto py-8'>
      <div className='flex items-center gap-4 mb-6'>
        <Link href={`/patients/${id}`}>
          <Button variant='outline' size='sm'><ArrowLeft className='h-4 w-4 mr-1'/>Back</Button>
        </Link>
        <h1 className='text-2xl font-bold'>Edit Patient</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{patient.firstName} {patient.lastName}</CardTitle>
          <CardDescription>Modify patient information. All changes are audited.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm font-medium mb-1'>First Name</label>
              <Input name='firstName' required value={patient.firstName} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Last Name</label>
              <Input name='lastName' required value={patient.lastName} onChange={handleChange}/>
            </div>
            <div className='md:col-span-2'>
              <label className='block text-sm font-medium mb-1'>Email</label>
              <Input type='email' name='email' required value={patient.email} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Phone Number</label>
              <Input name='phoneNumber' required value={patient.phoneNumber} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>SSN</label>
              <Input name='ssn' required value={patient.ssn} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Medical Record Number</label>
              <Input name='medicalRecordNumber' required value={patient.medicalRecordNumber} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Date of Birth</label>
              <Input type='date' name='dateOfBirth' required value={patient.dateOfBirth.substring(0,10)} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Gender</label>
              <select name='gender' value={patient.gender} onChange={handleChange} className='w-full h-10 rounded-md border border-gray-300 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600'>
                <option value='male'>Male</option>
                <option value='female'>Female</option>
                <option value='other'>Other</option>
                <option value='prefer-not-to-say'>Prefer not to say</option>
              </select>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Status</label>
              <select name='status' value={patient.status} onChange={handleChange} className='w-full h-10 rounded-md border border-gray-300 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600'>
                <option value='active'>Active</option>
                <option value='inactive'>Inactive</option>
                <option value='deceased'>Deceased</option>
              </select>
            </div>
            <div className='md:col-span-2 flex justify-end gap-3 mt-4'>
              <Link href={`/patients/${id}`}>
                <Button type='button' variant='outline'>Cancel</Button>
              </Link>
              <Button type='submit' loading={saving}><Save className='h-4 w-4 mr-1'/> Update</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
