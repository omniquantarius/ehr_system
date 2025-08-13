'use client';

import React, { useState } from 'react';
import { useNotifications } from '@/context/NotificationsContext';
import { Shield, Lock, Key, Database, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import MFASetup from '@/components/auth/MFASetup';
import MFAVerification from '@/components/auth/MFAVerification';

interface TestResult {
  success: boolean;
  message: string;
  results?: any;
  error?: string;
}

export default function SecurityTestPage() {
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({});
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [showMFASetup, setShowMFASetup] = useState(false);
  const [showMFAVerification, setShowMFAVerification] = useState(false);
  const { addNotification } = useNotifications();

  const runTest = async (testName: string, action: string) => {
    setIsLoading(testName);
    try {
      const response = await fetch('/api/test/security', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action }),
      });

      const result = await response.json();
      setTestResults(prev => ({
        ...prev,
        [testName]: result
      }));
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        [testName]: {
          success: false,
          message: 'Test failed',
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      }));
    } finally {
      setIsLoading(null);
    }
  };

  const TestCard = ({ 
    title, 
    description, 
    icon: Icon, 
    testKey, 
    action,
    color = 'blue' 
  }: {
    title: string;
    description: string;
    icon: any;
    testKey: string;
    action: string;
    color?: string;
  }) => {
    const result = testResults[testKey];
    const loading = isLoading === testKey;
    
    return (
      <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center">
            <div className={`inline-flex items-center justify-center w-10 h-10 bg-${color}-100 rounded-lg mr-3`}>
              <Icon className={`w-5 h-5 text-${color}-600`} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              <p className="text-sm text-gray-600">{description}</p>
            </div>
          </div>
          
          {result && (
            <div className="flex items-center">
              {result.success ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-600" />
              )}
            </div>
          )}
        </div>

        <button
          onClick={() => runTest(testKey, action)}
          disabled={loading}
          className={`w-full bg-${color}-600 text-white py-2 px-4 rounded-lg hover:bg-${color}-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center mb-4`}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Running Test...
            </>
          ) : (
            `Test ${title}`
          )}
        </button>

        {result && (
          <div className={`p-4 rounded-lg ${result.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <p className={`font-medium ${result.success ? 'text-green-800' : 'text-red-800'}`}>
              {result.message}
            </p>
            
            {result.results && (
              <div className="mt-3">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Test Results:</h4>
                <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                  {JSON.stringify(result.results, null, 2)}
                </pre>
              </div>
            )}
            
            {result.error && (
              <p className="text-red-700 text-sm mt-2">Error: {result.error}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  if (showMFASetup) {
    return (
      <MFASetup
        onComplete={() => {
          setShowMFASetup(false);
          addNotification({
            title: 'MFA Setup',
            message: 'MFA setup completed successfully.',
            type: 'success'
          });
        }}
        onCancel={() => setShowMFASetup(false)}
      />
    );
  }

  if (showMFAVerification) {
    return (
      <MFAVerification
        onSuccess={() => {
          setShowMFAVerification(false);
          addNotification({
            title: 'MFA Verification',
            message: 'MFA verification successful.',
            type: 'success'
          });
        }}
        onCancel={() => setShowMFAVerification(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            MedFlow EHR Security Test Suite
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Test and validate the encryption, MFA, and security features implemented in the EHR system.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Lock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <h3 className="text-lg font-semibold text-gray-900">AES-256 Encryption</h3>
            <p className="text-gray-600">PHI data protection at rest</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Key className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <h3 className="text-lg font-semibold text-gray-900">TOTP MFA</h3>
            <p className="text-gray-600">Time-based authentication codes</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Database className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <h3 className="text-lg font-semibold text-gray-900">Searchable Encryption</h3>
            <p className="text-gray-600">HMAC-based search hashes</p>
          </div>
        </div>

        {/* Test Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <TestCard
            title="Encryption Service"
            description="Test AES-256 encryption, decryption, and searchable hashes"
            icon={Lock}
            testKey="encryption"
            action="test-encryption"
            color="blue"
          />

          <TestCard
            title="MFA Service"
            description="Test TOTP generation, backup codes, and MFA management"
            icon={Key}
            testKey="mfa"
            action="test-mfa"
            color="green"
          />

          <TestCard
            title="Patient Data Encryption"
            description="Test complete patient data encryption workflow"
            icon={Database}
            testKey="patient"
            action="test-patient-encryption"
            color="purple"
          />
        </div>

        {/* MFA UI Demo */}
        <div className="bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">MFA User Interface Demo</h2>
          <p className="text-gray-600 mb-6">
            Test the complete MFA setup and verification user interface flows.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => setShowMFASetup(true)}
              className="bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 flex items-center justify-center"
            >
              <Key className="w-5 h-5 mr-2" />
              Demo MFA Setup
            </button>
            
            <button
              onClick={() => setShowMFAVerification(true)}
              className="bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 flex items-center justify-center"
            >
              <Shield className="w-5 h-5 mr-2" />
              Demo MFA Verification
            </button>
          </div>
        </div>

        {/* Implementation Status */}
        <div className="mt-12 bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Implementation Status</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">✅ Completed Features</h3>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                  AES-256 Encryption Service
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                  TOTP Multi-Factor Authentication
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                  Database Models with Encryption
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                  MFA Setup & Verification UI
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                  Searchable Hash System
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                  Backup Code Management
                </li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">🚧 Next Steps</h3>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-center">
                  <div className="w-4 h-4 bg-yellow-500 rounded-full mr-2"></div>
                  Database Integration (MongoDB)
                </li>
                <li className="flex items-center">
                  <div className="w-4 h-4 bg-yellow-500 rounded-full mr-2"></div>
                  API Rate Limiting Enhancement
                </li>
                <li className="flex items-center">
                  <div className="w-4 h-4 bg-yellow-500 rounded-full mr-2"></div>
                  Key Management System
                </li>
                <li className="flex items-center">
                  <div className="w-4 h-4 bg-yellow-500 rounded-full mr-2"></div>
                  Production Security Headers
                </li>
                <li className="flex items-center">
                  <div className="w-4 h-4 bg-yellow-500 rounded-full mr-2"></div>
                  HIPAA Audit Trail Enhancement
                </li>
                <li className="flex items-center">
                  <div className="w-4 h-4 bg-yellow-500 rounded-full mr-2"></div>
                  Session Management Integration
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
