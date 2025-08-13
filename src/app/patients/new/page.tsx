'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { AlertCircle, Save, ArrowLeft } from 'lucide-react';

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  ssn: string;
  medicalRecordNumber: string;
  dateOfBirth: string;
  gender: string;
}

export default function NewPatientPage() {
  const { status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);
  const [form, setForm] = useState<FormState>({
    firstName: '', lastName: '', email: '', phoneNumber: '', address: '', ssn: '', medicalRecordNumber: '', dateOfBirth: '', gender: 'other'
  });

  if (status === 'unauthenticated') {
    return <div className='p-8 text-center'>You must sign in.</div>;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          allergies: [], medications: [], medicalHistory: '', insuranceProvider: '', insurancePolicyNumber: ''
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create patient');
      }
      router.push('/patients');
    } catch (err:any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='max-w-3xl mx-auto py-8'>
      <div className='flex items-center gap-4 mb-6'>
        <Link href='/patients'>
          <Button variant='outline' size='sm'><ArrowLeft className='h-4 w-4 mr-1'/>Back</Button>
        </Link>
        <h1 className='text-2xl font-bold'>Add Patient</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>New Patient</CardTitle>
          <CardDescription>All sensitive fields are encrypted at rest.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className='mb-4 flex items-center gap-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700'>
              <AlertCircle className='h-4 w-4'/> {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm font-medium mb-1'>First Name</label>
              <Input name='firstName' required value={form.firstName} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Last Name</label>
              <Input name='lastName' required value={form.lastName} onChange={handleChange}/>
            </div>
            <div className='md:col-span-2'>
              <label className='block text-sm font-medium mb-1'>Email</label>
              <Input type='email' name='email' required value={form.email} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Phone Number</label>
              <Input name='phoneNumber' required value={form.phoneNumber} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>SSN</label>
              <Input name='ssn' required value={form.ssn} onChange={handleChange} placeholder='###-##-####'/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Medical Record Number</label>
              <Input name='medicalRecordNumber' required value={form.medicalRecordNumber} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Date of Birth</label>
              <Input type='date' name='dateOfBirth' required value={form.dateOfBirth} onChange={handleChange}/>
            </div>
            <div>
              <label className='block text-sm font-medium mb-1'>Gender</label>
              <select name='gender' value={form.gender} onChange={handleChange} className='w-full h-10 rounded-md border border-gray-300 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600'>
                <option value='male'>Male</option>
                <option value='female'>Female</option>
                <option value='other'>Other</option>
                <option value='prefer-not-to-say'>Prefer not to say</option>
              </select>
            </div>
            <div className='md:col-span-2'>
              <label className='block text-sm font-medium mb-1'>Address</label>
              <Input name='address' required value={form.address} onChange={handleChange}/>
            </div>
            <div className='md:col-span-2 flex justify-end gap-3 mt-4'>
              <Link href='/patients'>
                <Button type='button' variant='outline'>Cancel</Button>
              </Link>
              <Button type='submit' loading={loading} className='flex items-center gap-2'>
                <Save className='h-4 w-4'/> Save
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
