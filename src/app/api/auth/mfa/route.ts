import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { MFAService, MFAAuditLogger } from '@/lib/mfa';
import { validateRequest } from '@/lib/validation';
import { z } from 'zod';

// Validation schemas
const setupMFASchema = z.object({
  email: z.string().email()
});

const verifySetupSchema = z.object({
  token: z.string().length(6, 'Token must be 6 digits'),
  secret: z.string().min(1, 'Secret is required')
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

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    switch (action) {
      case 'setup':
        return await handleMFASetup(request, session);
      case 'verify-setup':
        return await handleVerifySetup(request, session);
      case 'enable':
        return await handleEnableMFA(request, session);
      case 'disable':
        return await handleDisableMFA(request, session);
      case 'regenerate-backup':
        return await handleRegenerateBackup(request, session);
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('MFA API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleMFASetup(request: NextRequest, session: any) {
  const body = await request.json();
  const validation = validateRequest(setupMFASchema, body);
  
  if (!validation.success) {
    return NextResponse.json(
      { error: 'Invalid request data', details: validation.errors },
      { status: 400 }
    );
  }

  try {
    const mfaSetup = await MFAService.generateMFASetup(
      session.user.id,
      session.user.email
    );

    // Log MFA setup attempt
    MFAAuditLogger.logMFAEvent('setup', session.user.id, {
      email: session.user.email
    });

    return NextResponse.json({
      success: true,
      data: {
        qrCodeUrl: mfaSetup.qrCodeUrl,
        manualEntryKey: mfaSetup.manualEntryKey,
        backupCodes: mfaSetup.backupCodes,
        secret: mfaSetup.secret // Temporary for verification
      }
    });
  } catch (error) {
    console.error('MFA setup error:', error);
    return NextResponse.json(
      { error: 'Failed to setup MFA' },
      { status: 500 }
    );
  }
}

async function handleVerifySetup(request: NextRequest, session: any) {
  const body = await request.json();
  const validation = validateRequest(verifySetupSchema, body);
  
  if (!validation.success) {
    return NextResponse.json(
      { error: 'Invalid request data', details: validation.errors },
      { status: 400 }
    );
  }

  const { token, secret } = body;

  try {
    const isValid = MFAService.validateSetupToken(token, secret);

    if (isValid) {
      // Log successful setup verification
      MFAAuditLogger.logMFAEvent('verify_success', session.user.id, {
        context: 'setup_verification'
      });

      return NextResponse.json({
        success: true,
        message: 'MFA token verified successfully'
      });
    } else {
      // Log failed setup verification
      MFAAuditLogger.logMFAEvent('verify_fail', session.user.id, {
        context: 'setup_verification'
      });

      return NextResponse.json(
        { error: 'Invalid MFA token' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('MFA verification error:', error);
    return NextResponse.json(
      { error: 'Failed to verify MFA token' },
      { status: 500 }
    );
  }
}

async function handleEnableMFA(request: NextRequest, session: any) {
  const body = await request.json();
  const { secret, backupCodes } = body;

  if (!secret || !backupCodes || !Array.isArray(backupCodes)) {
    return NextResponse.json(
      { error: 'Missing required MFA data' },
      { status: 400 }
    );
  }

  try {
    // Here you would update the user's MFA data in the database
    // For now, we'll simulate this operation
    
    const userMFAData = MFAService.enableMFA(secret, backupCodes);

    // Log MFA enablement
    MFAAuditLogger.logMFAEvent('enable', session.user.id, {
      backupCodesCount: backupCodes.length
    });

    return NextResponse.json({
      success: true,
      message: 'MFA enabled successfully',
      data: {
        isEnabled: userMFAData.isEnabled,
        backupCodesCount: userMFAData.backupCodes.length
      }
    });
  } catch (error) {
    console.error('Enable MFA error:', error);
    return NextResponse.json(
      { error: 'Failed to enable MFA' },
      { status: 500 }
    );
  }
}

async function handleDisableMFA(request: NextRequest, session: any) {
  try {
    // In production, you'd verify admin permissions or require additional authentication
    const userMFAData = MFAService.disableMFA();

    // Log MFA disablement
    MFAAuditLogger.logMFAEvent('disable', session.user.id);

    return NextResponse.json({
      success: true,
      message: 'MFA disabled successfully',
      data: {
        isEnabled: userMFAData.isEnabled
      }
    });
  } catch (error) {
    console.error('Disable MFA error:', error);
    return NextResponse.json(
      { error: 'Failed to disable MFA' },
      { status: 500 }
    );
  }
}

async function handleRegenerateBackup(request: NextRequest, session: any) {
  try {
    const newBackupCodes = MFAService.regenerateBackupCodes();

    // Log backup code regeneration
    MFAAuditLogger.logMFAEvent('backup_used', session.user.id, {
      action: 'regenerated',
      newCodesCount: newBackupCodes.length
    });

    return NextResponse.json({
      success: true,
      message: 'Backup codes regenerated successfully',
      data: {
        backupCodes: newBackupCodes
      }
    });
  } catch (error) {
    console.error('Regenerate backup codes error:', error);
    return NextResponse.json(
      { error: 'Failed to regenerate backup codes' },
      { status: 500 }
    );
  }
}
