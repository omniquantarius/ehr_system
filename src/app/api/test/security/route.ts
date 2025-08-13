import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { EncryptionService } from '@/lib/encryption';
import { MFAService } from '@/lib/mfa';

export async function POST(request: NextRequest) {
  try {
    // Allow non-interactive smoke tests via signed header
    const smokeKey = request.headers.get('x-security-smoke') || '';
    const allowNoAuth = (
      (process.env.NODE_ENV !== 'production' && smokeKey === 'dev-smoke') ||
      (!!process.env.SECURITY_SMOKE_KEY && smokeKey === process.env.SECURITY_SMOKE_KEY)
    );

    const session = await getServerSession(authOptions);
    const isAuthed = !!session?.user?.email;

    if (!isAuthed && !allowNoAuth) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

  const { action } = await request.json();

    switch (action) {
      case 'test-encryption':
        return testEncryption();
      case 'test-mfa':
        return testMFA();
      case 'test-patient-encryption':
        return testPatientDataEncryption();
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Security test API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

function testEncryption() {
  const testData = 'Sensitive Patient Information: John Doe, SSN: 123-45-6789';
  
  console.log('🔒 Testing Encryption Service...');
  
  // Test basic encryption/decryption
  const encrypted = EncryptionService.encrypt(testData);
  console.log('Encrypted data:', encrypted);
  
  const decrypted = EncryptionService.decrypt(encrypted);
  console.log('Decrypted data:', decrypted);
  
  const isValid = EncryptionService.validateEncryption(testData, encrypted);
  console.log('Validation successful:', isValid);
  
  // Test searchable hash
  const searchHash = EncryptionService.createSearchableHash('John Doe', 'firstName');
  console.log('Searchable hash:', searchHash);
  
  const hashVerification = EncryptionService.verifySearchableHash('John Doe', 'firstName', searchHash.hash);
  console.log('Hash verification:', hashVerification);
  
  return NextResponse.json({
    success: true,
    message: 'Encryption test completed',
    results: {
      originalData: testData,
      encrypted: encrypted,
      decrypted: decrypted,
      validationPassed: isValid,
      searchableHash: searchHash,
      hashVerificationPassed: hashVerification
    }
  });
}

async function testMFA() {
  console.log('🔐 Testing MFA Service...');
  
  // Test MFA setup generation
  const mfaSetup = await MFAService.generateMFASetup('test-user-123', 'test@medflow.com');
  console.log('MFA Setup generated:', {
    hasSecret: !!mfaSetup.secret,
    hasQRCode: !!mfaSetup.qrCodeUrl,
    backupCodesCount: mfaSetup.backupCodes.length
  });
  
  // Test MFA data management
  const userMFAData = MFAService.enableMFA(mfaSetup.secret, mfaSetup.backupCodes);
  console.log('MFA enabled:', userMFAData.isEnabled);
  
  const isMFARequired = MFAService.isMFARequired(userMFAData);
  console.log('MFA required:', isMFARequired);
  
  const remainingBackupCodes = MFAService.getRemainingBackupCodes(userMFAData);
  console.log('Remaining backup codes:', remainingBackupCodes);
  
  return NextResponse.json({
    success: true,
    message: 'MFA test completed',
    results: {
      setupGenerated: true,
      secretLength: mfaSetup.secret.length,
      qrCodeGenerated: !!mfaSetup.qrCodeUrl,
      backupCodesCount: mfaSetup.backupCodes.length,
      mfaEnabled: userMFAData.isEnabled,
      mfaRequired: isMFARequired,
      remainingBackupCodes: remainingBackupCodes
    }
  });
}

function testPatientDataEncryption() {
  console.log('🏥 Testing Patient Data Encryption...');
  
  const patientData = {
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
    medicalHistory: 'Hypertension, Diabetes Type 2',
    allergies: 'Penicillin, Shellfish'
  };
  
  // Encrypt patient data
  const encryptedPatient = EncryptionService.encryptPatientData(patientData);
  console.log('Patient data encrypted:', Object.keys(encryptedPatient));
  
  // Decrypt patient data
  const decryptedPatient = EncryptionService.decryptPatientData(encryptedPatient);
  console.log('Patient data decrypted:', Object.keys(decryptedPatient));
  
  // Test search functionality
  const searchResults = EncryptionService.searchPatients(
    [encryptedPatient], 
    'John', 
    'firstName'
  );
  console.log('Search results found:', searchResults.length);
  
  return NextResponse.json({
    success: true,
    message: 'Patient data encryption test completed',
    results: {
      originalFields: Object.keys(patientData),
      encryptedFields: Object.keys(encryptedPatient).filter(k => k.includes('_encrypted')),
      hashFields: Object.keys(encryptedPatient).filter(k => k.includes('_hash')),
      decryptionSuccessful: JSON.stringify(patientData) === JSON.stringify(decryptedPatient),
      searchWorking: searchResults.length === 1
    }
  });
}

export async function GET() {
  return NextResponse.json({
    message: 'Security Test API',
    availableActions: [
      'test-encryption',
      'test-mfa',
      'test-patient-encryption'
    ]
  });
}
