import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { MFAService, MFAAuditLogger } from '@/lib/mfa';
import { validateRequest } from '@/lib/validation';
import { z } from 'zod';

// Validation schema
const verifyMFASchema = z.object({
  token: z.string().min(6, 'Token must be at least 6 characters'),
  isBackupCode: z.boolean().optional().default(false)
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = validateRequest(verifyMFASchema, body);
    
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.errors },
        { status: 400 }
      );
    }

    const { token, isBackupCode } = body;
    const clientIP = request.headers.get('x-forwarded-for') || 
                    request.headers.get('x-real-ip') || 
                    'unknown';

    // In production, you would fetch the user's MFA data from the database
    // For demo purposes, we'll simulate MFA data
    const userMFAData = {
      secret: 'DEMO_SECRET_FOR_TESTING', // This would come from the database
      isEnabled: true,
      backupCodes: ['BACKUP01', 'BACKUP02', 'BACKUP03'],
      failedAttempts: 0,
      lockedUntil: undefined,
      lastUsedBackupCode: undefined,
      lastVerification: undefined
    };

    // Verify MFA token
    const verification = MFAService.verifyMFAToken(
      token,
      userMFAData,
      isBackupCode
    );

    if (verification.isValid) {
      // Log successful MFA verification
      MFAAuditLogger.logMFAEvent('verify_success', session.user.id, {
        isBackupCode,
        ip: clientIP,
        remainingAttempts: verification.remainingAttempts
      });

      // Update user's MFA data (reset failed attempts, update last verification)
      const updatedMFAData = MFAService.updateFailedAttempts(userMFAData, verification);
      
      if (isBackupCode) {
        // Mark backup code as used
        MFAService.markBackupCodeUsed(updatedMFAData, token);
        
        MFAAuditLogger.logMFAEvent('backup_used', session.user.id, {
          usedCode: token.substring(0, 2) + '****', // Log partial code for security
          remainingCodes: MFAService.getRemainingBackupCodes(updatedMFAData)
        });
      }

      return NextResponse.json({
        success: true,
        message: 'MFA verification successful',
        data: {
          verified: true,
          remainingAttempts: verification.remainingAttempts,
          isBackupCodeUsed: isBackupCode,
          remainingBackupCodes: isBackupCode ? 
            MFAService.getRemainingBackupCodes(updatedMFAData) : undefined
        }
      });
    } else {
      // Log failed MFA verification
      MFAAuditLogger.logMFAEvent('verify_fail', session.user.id, {
        isBackupCode,
        ip: clientIP,
        remainingAttempts: verification.remainingAttempts,
        lockedUntil: verification.lockedUntil
      });

      // Update failed attempts
      const updatedMFAData = MFAService.updateFailedAttempts(userMFAData, verification);

      // Check if account is now locked
      if (verification.lockedUntil) {
        MFAAuditLogger.logMFAEvent('lockout', session.user.id, {
          lockedUntil: verification.lockedUntil,
          lockoutDuration: MFAService.getLockoutRemainingTime(updatedMFAData)
        });

        return NextResponse.json({
          error: 'Account temporarily locked due to too many failed attempts',
          details: {
            lockedUntil: verification.lockedUntil,
            remainingTime: MFAService.getLockoutRemainingTime(updatedMFAData)
          }
        }, { status: 423 }); // 423 Locked
      }

      return NextResponse.json({
        error: 'Invalid MFA token',
        details: {
          remainingAttempts: verification.remainingAttempts
        }
      }, { status: 400 });
    }
  } catch (error) {
    console.error('MFA verification API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // In production, fetch user's MFA status from database
    const userMFAData = {
      secret: 'DEMO_SECRET_FOR_TESTING',
      isEnabled: true,
      backupCodes: ['BACKUP01', 'BACKUP02', 'BACKUP03'],
      failedAttempts: 0,
      lockedUntil: undefined,
      lastUsedBackupCode: undefined,
      lastVerification: new Date()
    };

    return NextResponse.json({
      success: true,
      data: {
        isEnabled: userMFAData.isEnabled,
        isRequired: MFAService.isMFARequired(userMFAData),
        isLocked: MFAService.isAccountLocked(userMFAData),
        remainingBackupCodes: MFAService.getRemainingBackupCodes(userMFAData),
        lockoutRemainingTime: MFAService.getLockoutRemainingTime(userMFAData),
        lastVerification: userMFAData.lastVerification
      }
    });
  } catch (error) {
    console.error('MFA status API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
