'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Shield, Heart, Users, FileText, Calendar, Pill } from 'lucide-react';

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return; // Still loading

    if (session) {
      // User is authenticated, redirect to dashboard
      window.location.href = '/dashboard';
    } else {
      // User is not authenticated, redirect to login
      window.location.href = '/auth/signin';
    }
  }, [session, status, router]);

  // Show loading state while redirecting
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading MedFlow...</p>
        </div>
      </div>
    );
  }

  // Show welcome page briefly before redirect
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="mx-auto h-16 w-16 bg-blue-600 rounded-lg flex items-center justify-center mb-8">
            <Shield className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Welcome to MedFlow
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Modern, secure, and user-friendly Electronic Health Records system 
            designed for healthcare professionals.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Heart className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Patient Care</h3>
            <p className="text-gray-600">Comprehensive patient management and care coordination.</p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Users className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Team Collaboration</h3>
            <p className="text-gray-600">Seamless communication between healthcare professionals.</p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <FileText className="h-12 w-12 text-blue-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Medical Records</h3>
            <p className="text-gray-600">Secure and organized digital health records.</p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Calendar className="h-12 w-12 text-purple-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Scheduling</h3>
            <p className="text-gray-600">Efficient appointment and resource management.</p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Pill className="h-12 w-12 text-orange-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Prescriptions</h3>
            <p className="text-gray-600">Digital prescription management and tracking.</p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Shield className="h-12 w-12 text-indigo-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">HIPAA Compliant</h3>
            <p className="text-gray-600">Enterprise-grade security and privacy protection.</p>
          </div>
        </div>

        {/* Redirecting message */}
        <div className="text-center">
          <div className="inline-flex items-center text-gray-600">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
            Redirecting...
          </div>
        </div>
      </div>
    </div>
  );
}
