'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Shield, Key, Download, RefreshCw, AlertTriangle, CheckCircle, Eye, EyeOff } from 'lucide-react';

interface MFASetupProps {
  onComplete: () => void;
  onCancel: () => void;
}

interface MFASetupData {
  qrCodeUrl: string;
  manualEntryKey: string;
  backupCodes: string[];
  secret: string;
}

export default function MFASetup({ onComplete, onCancel }: MFASetupProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [setupData, setSetupData] = useState<MFASetupData | null>(null);
  const [verificationToken, setVerificationToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [backupCodesDownloaded, setBackupCodesDownloaded] = useState(false);

  // Step 1: Generate MFA setup
  const generateMFASetup = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/mfa?action=setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'user@example.com' // This would come from session
        }),
      });

      const result = await response.json();

      if (result.success) {
        setSetupData(result.data);
        setCurrentStep(2);
      } else {
        setError(result.error || 'Failed to setup MFA');
      }
    } catch (err) {
      setError('Network error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify setup token
  const verifySetupToken = async () => {
    if (!verificationToken || !setupData) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/mfa?action=verify-setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: verificationToken,
          secret: setupData.secret
        }),
      });

      const result = await response.json();

      if (result.success) {
        setCurrentStep(3);
      } else {
        setError(result.error || 'Invalid verification code');
      }
    } catch (err) {
      setError('Network error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Enable MFA
  const enableMFA = async () => {
    if (!setupData || !backupCodesDownloaded) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/mfa?action=enable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          secret: setupData.secret,
          backupCodes: setupData.backupCodes
        }),
      });

      const result = await response.json();

      if (result.success) {
        onComplete();
      } else {
        setError(result.error || 'Failed to enable MFA');
      }
    } catch (err) {
      setError('Network error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadBackupCodes = () => {
    if (!setupData) return;

    const content = `MedFlow EHR - MFA Backup Codes
Generated: ${new Date().toLocaleString()}

IMPORTANT: Store these backup codes in a safe place.
Each code can only be used once.

${setupData.backupCodes.map((code, index) => `${index + 1}. ${code}`).join('\n')}

If you lose access to your authenticator app, you can use these codes to sign in.
After using a backup code, it will no longer be valid.`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medflow-backup-codes-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    
    setBackupCodesDownloaded(true);
  };

  useEffect(() => {
    if (currentStep === 1) {
      generateMFASetup();
    }
  }, [currentStep]);

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Enable Two-Factor Authentication
          </h2>
          <p className="text-gray-600">
            Secure your account with an additional layer of protection
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          {[1, 2, 3].map((step) => (
            <React.Fragment key={step}>
              <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                currentStep >= step
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {currentStep > step ? <CheckCircle className="w-5 h-5" /> : step}
              </div>
              {step < 3 && (
                <div className={`h-1 w-16 mx-2 ${
                  currentStep > step ? 'bg-blue-600' : 'bg-gray-200'
                }`} />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}

        {/* Step Content */}
        {currentStep === 1 && (
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Setting up your authenticator...</p>
          </div>
        )}

        {currentStep === 2 && setupData && (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-4">Scan QR Code</h3>
              <div className="inline-block p-4 bg-white border border-gray-200 rounded-lg">
                <Image 
                  src={setupData.qrCodeUrl} 
                  alt="MFA QR Code"
                  className="w-48 h-48"
                  width={192}
                  height={192}
                />
              </div>
            </div>

            <div className="text-center">
              <p className="text-sm text-gray-600 mb-2">Or enter this code manually:</p>
              <div className="bg-gray-50 p-3 rounded border font-mono text-sm break-all">
                {setupData.manualEntryKey}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="verification-token" className="block text-sm font-medium text-gray-700 mb-1">
                  Enter verification code from your authenticator app:
                </label>
                <input
                  id="verification-token"
                  type="text"
                  value={verificationToken}
                  onChange={(e) => setVerificationToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center text-lg font-mono"
                  maxLength={6}
                />
              </div>

              <button
                onClick={verifySetupToken}
                disabled={isLoading || verificationToken.length !== 6}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Verifying...
                  </>
                ) : (
                  'Verify & Continue'
                )}
              </button>
            </div>
          </div>
        )}

        {currentStep === 3 && setupData && (
          <div className="space-y-6">
            <div className="text-center">
              <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Almost Done!</h3>
              <p className="text-gray-600">
                Download your backup codes before completing setup
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 mr-2 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-amber-800">Important: Save Your Backup Codes</h4>
                  <p className="text-sm text-amber-700 mt-1">
                    These codes will allow you to access your account if you lose your authenticator device.
                    Each code can only be used once.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">Backup Codes</h4>
                  <button
                    onClick={() => setShowBackupCodes(!showBackupCodes)}
                    className="text-blue-600 hover:text-blue-700 flex items-center text-sm"
                  >
                    {showBackupCodes ? (
                      <>
                        <EyeOff className="w-4 h-4 mr-1" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 mr-1" />
                        Show
                      </>
                    )}
                  </button>
                </div>
                
                {showBackupCodes && (
                  <div className="grid grid-cols-2 gap-2 text-sm font-mono">
                    {setupData.backupCodes.map((code, index) => (
                      <div key={index} className="bg-gray-50 p-2 rounded border">
                        {index + 1}. {code}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={downloadBackupCodes}
                className="w-full bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 flex items-center justify-center"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Backup Codes
              </button>

              <button
                onClick={enableMFA}
                disabled={isLoading || !backupCodesDownloaded}
                className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Enabling MFA...
                  </>
                ) : (
                  'Complete Setup'
                )}
              </button>
            </div>
          </div>
        )}

        {/* Cancel Button */}
        <div className="mt-8 text-center">
          <button
            onClick={onCancel}
            className="text-gray-500 hover:text-gray-700 text-sm"
          >
            Cancel Setup
          </button>
        </div>
      </div>
    </div>
  );
}
