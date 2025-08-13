import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

export interface MFASetup {
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
  manualEntryKey: string;
}

export interface MFAVerification {
  isValid: boolean;
  remainingAttempts?: number;
  lockedUntil?: Date;
}

export interface UserMFAData {
  secret?: string;
  isEnabled: boolean;
  backupCodes: string[];
  lastUsedBackupCode?: string;
  failedAttempts: number;
  lockedUntil?: Date;
  lastVerification?: Date;
}

export class MFAService {
  private static readonly APP_NAME = 'MedFlow EHR';
  private static readonly MAX_FAILED_ATTEMPTS = 3;
  private static readonly LOCKOUT_DURATION = 30 * 60 * 1000; // 30 minutes
  private static readonly BACKUP_CODE_COUNT = 10;

  /**
   * Generate MFA setup for a new user
   */
  static async generateMFASetup(userId: string, userEmail: string): Promise<MFASetup> {
    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `${this.APP_NAME} (${userEmail})`,
      issuer: this.APP_NAME,
      length: 32
    });

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!);

    // Generate backup codes
    const backupCodes = this.generateBackupCodes();

    return {
      secret: secret.base32,
      qrCodeUrl,
      backupCodes,
      manualEntryKey: secret.base32
    };
  }

  /**
   * Verify MFA token (TOTP or backup code)
   */
  static verifyMFAToken(
    token: string,
    userMFAData: UserMFAData,
    isBackupCode = false
  ): MFAVerification {
    // Check if user is locked out
    if (userMFAData.lockedUntil && new Date() < userMFAData.lockedUntil) {
      const remainingTime = Math.ceil((userMFAData.lockedUntil.getTime() - Date.now()) / 60000);
      return {
        isValid: false,
        remainingAttempts: 0,
        lockedUntil: userMFAData.lockedUntil
      };
    }

    let isValid = false;

    if (isBackupCode) {
      isValid = this.verifyBackupCode(token, userMFAData);
    } else {
      isValid = this.verifyTOTP(token, userMFAData.secret!);
    }

    if (isValid) {
      // Reset failed attempts on successful verification
      return {
        isValid: true,
        remainingAttempts: this.MAX_FAILED_ATTEMPTS
      };
    } else {
      // Increment failed attempts
      const newFailedAttempts = (userMFAData.failedAttempts || 0) + 1;
      const remainingAttempts = this.MAX_FAILED_ATTEMPTS - newFailedAttempts;

      // Lock account if max attempts reached
      let lockedUntil: Date | undefined;
      if (newFailedAttempts >= this.MAX_FAILED_ATTEMPTS) {
        lockedUntil = new Date(Date.now() + this.LOCKOUT_DURATION);
      }

      return {
        isValid: false,
        remainingAttempts: Math.max(0, remainingAttempts),
        lockedUntil
      };
    }
  }

  /**
   * Verify TOTP token
   */
  private static verifyTOTP(token: string, secret: string): boolean {
    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2 // Allow 2 time steps before/after current time
    });
  }

  /**
   * Verify backup code
   */
  private static verifyBackupCode(code: string, userMFAData: UserMFAData): boolean {
    const normalizedCode = code.replace(/\s/g, '').toLowerCase();
    const normalizedBackupCodes = userMFAData.backupCodes.map(c => c.toLowerCase());
    
    // Check if code exists and hasn't been used
    return normalizedBackupCodes.includes(normalizedCode) && 
           userMFAData.lastUsedBackupCode !== normalizedCode;
  }

  /**
   * Generate backup codes
   */
  private static generateBackupCodes(): string[] {
    const codes: string[] = [];
    
    for (let i = 0; i < this.BACKUP_CODE_COUNT; i++) {
      // Generate 8-character alphanumeric code
      const code = Math.random().toString(36).substr(2, 8).toUpperCase();
      codes.push(code);
    }
    
    return codes;
  }

  /**
   * Regenerate backup codes
   */
  static regenerateBackupCodes(): string[] {
    return this.generateBackupCodes();
  }

  /**
   * Enable MFA for user
   */
  static enableMFA(secret: string, backupCodes: string[]): UserMFAData {
    return {
      secret,
      isEnabled: true,
      backupCodes,
      failedAttempts: 0,
      lastVerification: new Date()
    };
  }

  /**
   * Disable MFA for user
   */
  static disableMFA(): UserMFAData {
    return {
      isEnabled: false,
      backupCodes: [],
      failedAttempts: 0
    };
  }

  /**
   * Update failed attempts and lockout status
   */
  static updateFailedAttempts(userMFAData: UserMFAData, verification: MFAVerification): UserMFAData {
    return {
      ...userMFAData,
      failedAttempts: verification.isValid ? 0 : (userMFAData.failedAttempts || 0) + 1,
      lockedUntil: verification.lockedUntil,
      lastVerification: verification.isValid ? new Date() : userMFAData.lastVerification
    };
  }

  /**
   * Mark backup code as used
   */
  static markBackupCodeUsed(userMFAData: UserMFAData, usedCode: string): UserMFAData {
    return {
      ...userMFAData,
      lastUsedBackupCode: usedCode.replace(/\s/g, '').toLowerCase(),
      lastVerification: new Date()
    };
  }

  /**
   * Check if MFA is required for user
   */
  static isMFARequired(userMFAData: UserMFAData): boolean {
    return userMFAData.isEnabled && !!userMFAData.secret;
  }

  /**
   * Get remaining backup codes count
   */
  static getRemainingBackupCodes(userMFAData: UserMFAData): number {
    if (!userMFAData.lastUsedBackupCode) {
      return userMFAData.backupCodes.length;
    }
    
    const usedCodes = userMFAData.lastUsedBackupCode ? 1 : 0;
    return Math.max(0, userMFAData.backupCodes.length - usedCodes);
  }

  /**
   * Check if account is currently locked
   */
  static isAccountLocked(userMFAData: UserMFAData): boolean {
    return !!(userMFAData.lockedUntil && new Date() < userMFAData.lockedUntil);
  }

  /**
   * Get lockout remaining time in minutes
   */
  static getLockoutRemainingTime(userMFAData: UserMFAData): number {
    if (!userMFAData.lockedUntil || new Date() >= userMFAData.lockedUntil) {
      return 0;
    }
    
    return Math.ceil((userMFAData.lockedUntil.getTime() - Date.now()) / 60000);
  }

  /**
   * Validate MFA setup token during initial setup
   */
  static validateSetupToken(token: string, secret: string): boolean {
    return this.verifyTOTP(token, secret);
  }

  /**
   * Generate emergency access code (for admin override)
   */
  static generateEmergencyCode(): string {
    return Math.random().toString(36).substr(2, 12).toUpperCase();
  }
}

// Audit logging for MFA operations
export class MFAAuditLogger {
  static logMFAEvent(
    event: 'setup' | 'enable' | 'disable' | 'verify_success' | 'verify_fail' | 'lockout' | 'backup_used',
    userId: string,
    details?: any
  ) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      event,
      userId,
      details: details || {},
      ip: 'tracked_separately' // Would be populated from request
    };
    
    console.log('MFA AUDIT:', JSON.stringify(logEntry));
    
    // In production, this would write to secure audit log
    // and possibly trigger alerts for suspicious activity
  }
}

// Export singleton instance
export const mfaService = new MFAService();
