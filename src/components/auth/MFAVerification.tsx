'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Shield, AlertTriangle, Clock, RefreshCw } from 'lucide-react';

interface MFAVerificationProps {
  onSuccess: () => void;
  onCancel: () => void;
  allowBackupCodes?: boolean;
}

interface MFAStatus {
  isEnabled: boolean;
  isRequired: boolean;
  isLocked: boolean;
  remainingBackupCodes: number;
  lockoutRemainingTime: number;
  lastVerification?: string;
}

export default function MFAVerification({ 
  onSuccess, 
  onCancel, 
  allowBackupCodes = true 
}: MFAVerificationProps) {
  const [token, setToken] = useState('');
  const [isBackupCode, setIsBackupCode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTime, setLockoutTime] = useState(0);
  const [mfaStatus, setMfaStatus] = useState<MFAStatus | null>(null);
  
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMFAStatus();
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (lockoutTime > 0) {
      interval = setInterval(() => {
        setLockoutTime(prev => {
          if (prev <= 1) {
            setIsLocked(false);
            setError(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [lockoutTime]);

  const fetchMFAStatus = async () => {
    try {
      const response = await fetch('/api/auth/mfa/verify');
      const result = await response.json();
      
      if (result.success) {
        setMfaStatus(result.data);
        setIsLocked(result.data.isLocked);
        setLockoutTime(result.data.lockoutRemainingTime || 0);
      }
    } catch (err) {
      console.error('Failed to fetch MFA status:', err);
    }
  };

  const handleVerification = async () => {
    if (!token.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/mfa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: token.trim(),
          isBackupCode
        }),
      });

      const result = await response.json();

      if (result.success) {
        onSuccess();
      } else {
        setError(result.error || 'Invalid verification code');
        setRemainingAttempts(result.details?.remainingAttempts || null);
        
        if (response.status === 423) { // Locked
          setIsLocked(true);
          setLockoutTime(result.details?.remainingTime || 0);
        }
      }
    } catch (err) {
      setError('Network error occurred');
    } finally {
      setIsLoading(false);
      setToken('');
    }
  };

  const handleInputChange = (value: string) => {
    if (isBackupCode) {
      // Allow alphanumeric for backup codes
      setToken(value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8));
    } else {
      // Only digits for TOTP
      setToken(value.replace(/\D/g, '').slice(0, 6));
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading && !isLocked) {
      handleVerification();
    }
  };

  const formatLockoutTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-md mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-8">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Two-Factor Authentication
          </h2>
          <p className="text-gray-600">
            {isBackupCode 
              ? 'Enter one of your backup codes'
              : 'Enter the code from your authenticator app'
            }
          </p>
        </div>

        {/* Lockout Warning */}
        {isLocked && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <Clock className="w-5 h-5 text-red-600 mr-2" />
              <div>
                <p className="text-red-800 font-medium">Account Temporarily Locked</p>
                <p className="text-red-700 text-sm">
                  Too many failed attempts. Try again in {formatLockoutTime(lockoutTime)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && !isLocked && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
              <div>
                <span className="text-red-800">{error}</span>
                {remainingAttempts !== null && (
                  <p className="text-red-700 text-sm mt-1">
                    {remainingAttempts} attempt{remainingAttempts !== 1 ? 's' : ''} remaining
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MFA Input */}
        <div className="space-y-4">
          <div>
            <label htmlFor="mfa-token" className="block text-sm font-medium text-gray-700 mb-1">
              {isBackupCode ? 'Backup Code' : 'Verification Code'}
            </label>
            <input
              ref={inputRef}
              id="mfa-token"
              type="text"
              value={token}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={isBackupCode ? 'ABCD1234' : '123456'}
              disabled={isLoading || isLocked}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center text-lg font-mono disabled:bg-gray-50 disabled:cursor-not-allowed"
              maxLength={isBackupCode ? 8 : 6}
            />
          </div>

          <button
            onClick={handleVerification}
            disabled={isLoading || isLocked || !token.trim() || 
                     (isBackupCode ? token.length < 6 : token.length !== 6)}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center font-medium"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Verifying...
              </>
            ) : (
              'Verify'
            )}
          </button>
        </div>

        {/* Backup Code Toggle */}
        {allowBackupCodes && mfaStatus && (mfaStatus.remainingBackupCodes || 0) > 0 && !isLocked && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <button
              onClick={() => {
                setIsBackupCode(!isBackupCode);
                setToken('');
                setError(null);
                if (inputRef.current) {
                  setTimeout(() => inputRef.current?.focus(), 100);
                }
              }}
              className="w-full text-blue-600 hover:text-blue-700 text-sm py-2"
            >
              {isBackupCode 
                ? 'Use authenticator code instead'
                : 'Use backup code instead'
              }
            </button>
            
            {isBackupCode && mfaStatus && (
              <div className="mt-3 text-center">
                <p className="text-xs text-gray-500">
                  {mfaStatus.remainingBackupCodes || 0} backup code{(mfaStatus.remainingBackupCodes || 0) !== 1 ? 's' : ''} remaining
                </p>
              </div>
            )}
          </div>
        )}

        {/* MFA Status Info */}
        {mfaStatus && (
          <div className="mt-6 pt-6 border-t border-gray-200 text-xs text-gray-500 space-y-1">
            <div className="flex justify-between">
              <span>MFA Status:</span>
              <span className={mfaStatus.isEnabled ? 'text-green-600' : 'text-red-600'}>
                {mfaStatus.isEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            {mfaStatus.lastVerification && (
              <div className="flex justify-between">
                <span>Last verified:</span>
                <span>{new Date(mfaStatus.lastVerification).toLocaleString()}</span>
              </div>
            )}
          </div>
        )}

        {/* Cancel Button */}
        <div className="mt-6 text-center">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="text-gray-500 hover:text-gray-700 text-sm disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
