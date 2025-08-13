import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role, Permission, AuditAction, ResourceType, User, AuditLog, rolePermissions } from './types';

const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'your-super-secret-jwt-key-change-in-production';
const SALT_ROUNDS = 12;

// Password security utilities
export class PasswordSecurity {
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static validatePasswordStrength(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (password.length < 12) {
      errors.push('Password must be at least 12 characters long');
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    // Check for common patterns
    const commonPatterns = [
      /(.)\1{2,}/,  // Same character repeated 3+ times
      /123|234|345|456|567|678|789|890/,  // Sequential numbers
      /abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz/i  // Sequential letters
    ];

    for (const pattern of commonPatterns) {
      if (pattern.test(password)) {
        errors.push('Password contains common patterns that are not allowed');
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// Role-Based Access Control (RBAC)
export class RBAC {
  static hasPermission(userRole: Role, permission: Permission): boolean {
    const permissions = rolePermissions[userRole];
    return permissions.includes(permission);
  }

  static hasAnyPermission(userRole: Role, permissions: Permission[]): boolean {
    return permissions.some(permission => this.hasPermission(userRole, permission));
  }

  static hasAllPermissions(userRole: Role, permissions: Permission[]): boolean {
    return permissions.every(permission => this.hasPermission(userRole, permission));
  }

  static canAccessResource(userRole: Role, action: AuditAction, resourceType: ResourceType): boolean {
    // Define resource-action to permission mapping
    const actionPermissionMap: Record<string, Permission[]> = {
      [`${ResourceType.PATIENT}_${AuditAction.VIEW}`]: [Permission.VIEW_ALL_PATIENTS, Permission.VIEW_OWN_RECORDS],
      [`${ResourceType.PATIENT}_${AuditAction.CREATE}`]: [Permission.EDIT_PATIENT],
      [`${ResourceType.PATIENT}_${AuditAction.UPDATE}`]: [Permission.EDIT_PATIENT],
      [`${ResourceType.PATIENT}_${AuditAction.DELETE}`]: [Permission.DELETE_PATIENT],
      
      [`${ResourceType.MEDICAL_RECORD}_${AuditAction.VIEW}`]: [Permission.VIEW_MEDICAL_RECORDS],
      [`${ResourceType.MEDICAL_RECORD}_${AuditAction.CREATE}`]: [Permission.CREATE_MEDICAL_RECORDS],
      [`${ResourceType.MEDICAL_RECORD}_${AuditAction.UPDATE}`]: [Permission.EDIT_MEDICAL_RECORDS],
      
      [`${ResourceType.PRESCRIPTION}_${AuditAction.VIEW}`]: [Permission.VIEW_PRESCRIPTIONS],
      [`${ResourceType.PRESCRIPTION}_${AuditAction.CREATE}`]: [Permission.CREATE_PRESCRIPTIONS],
    };

    const key = `${resourceType}_${action}`;
    const requiredPermissions = actionPermissionMap[key] || [];
    
    return this.hasAnyPermission(userRole, requiredPermissions);
  }
}

// JWT Token Management
export class TokenManager {
  static generateToken(payload: any, expiresIn: string = '24h'): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn } as jwt.SignOptions);
  }

  static verifyToken(token: string): any {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  static generateRefreshToken(userId: string): string {
    return this.generateToken({ userId, type: 'refresh' }, '7d');
  }

  static generateAccessToken(user: User): string {
    return this.generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      permissions: user.permissions,
      type: 'access'
    }, '1h');
  }
}

// Session Management
export class SessionManager {
  private static activeSessions = new Map<string, any>();
  private static readonly MAX_SESSIONS_PER_USER = 5;
  private static readonly SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

  static createSession(userId: string, deviceInfo: any, ipAddress: string): string {
    const sessionId = this.generateSessionId();
    const session = {
      id: sessionId,
      userId,
      createdAt: new Date(),
      lastActivity: new Date(),
      deviceInfo,
      ipAddress,
      isValid: true
    };

    // Clean up old sessions for the user
    this.cleanupUserSessions(userId);
    
    this.activeSessions.set(sessionId, session);
    return sessionId;
  }

  static validateSession(sessionId: string): boolean {
    const session = this.activeSessions.get(sessionId);
    if (!session || !session.isValid) {
      return false;
    }

    // Check if session has timed out
    const now = new Date().getTime();
    const lastActivity = new Date(session.lastActivity).getTime();
    
    if (now - lastActivity > this.SESSION_TIMEOUT) {
      this.invalidateSession(sessionId);
      return false;
    }

    // Update last activity
    session.lastActivity = new Date();
    return true;
  }

  static invalidateSession(sessionId: string): void {
    const session = this.activeSessions.get(sessionId);
    if (session) {
      session.isValid = false;
    }
  }

  static invalidateAllUserSessions(userId: string): void {
    for (const [sessionId, session] of this.activeSessions.entries()) {
      if (session.userId === userId) {
        this.invalidateSession(sessionId);
      }
    }
  }

  private static generateSessionId(): string {
    return require('crypto').randomBytes(32).toString('hex');
  }

  private static cleanupUserSessions(userId: string): void {
    const userSessions = Array.from(this.activeSessions.entries())
      .filter(([_, session]) => session.userId === userId && session.isValid)
      .sort(([_, a], [__, b]) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());

    // Keep only the most recent sessions
    if (userSessions.length >= this.MAX_SESSIONS_PER_USER) {
      const sessionsToRemove = userSessions.slice(this.MAX_SESSIONS_PER_USER - 1);
      sessionsToRemove.forEach(([sessionId]) => this.invalidateSession(sessionId));
    }
  }
}

// Audit Logging
export class AuditLogger {
  private static logs: AuditLog[] = [];

  static async log(
    userId: string,
    userRole: Role,
    action: AuditAction,
    resourceType: ResourceType,
    resourceId: string,
    ipAddress: string,
    userAgent: string,
    details: Record<string, any> = {},
    success: boolean = true,
    errorMessage?: string
  ): Promise<void> {
    const auditLog: AuditLog = {
      id: require('crypto').randomUUID(),
      timestamp: new Date(),
      userId,
      userRole,
      action,
      resourceType,
      resourceId,
      ipAddress,
      userAgent,
      details: this.sanitizeDetails(details),
      success,
      errorMessage
    };

    this.logs.push(auditLog);
    
    // In production, this would be saved to a secure database
    console.log('AUDIT LOG:', JSON.stringify(auditLog, null, 2));
  }

  static getLogs(filter?: Partial<AuditLog>): AuditLog[] {
    if (!filter) return this.logs;
    
    return this.logs.filter(log => {
      return Object.entries(filter).every(([key, value]) => {
        if (key === 'timestamp' && value) {
          // Handle date range filtering if needed
          return true;
        }
        return log[key as keyof AuditLog] === value;
      });
    });
  }

  private static sanitizeDetails(details: Record<string, any>): Record<string, any> {
    const sanitized = { ...details };
    
    // Remove sensitive information from audit logs
    const sensitiveFields = ['password', 'ssn', 'creditCard', 'token'];
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    });

    return sanitized;
  }
}

// Account lockout management
export class AccountSecurity {
  private static readonly MAX_FAILED_ATTEMPTS = 5;
  private static readonly LOCKOUT_DURATION = 30 * 60 * 1000; // 30 minutes

  static shouldLockAccount(failedAttempts: number): boolean {
    return failedAttempts >= this.MAX_FAILED_ATTEMPTS;
  }

  static isAccountLocked(user: User): boolean {
    if (!user.lockedUntil) return false;
    
    const now = new Date().getTime();
    const lockoutEnd = new Date(user.lockedUntil).getTime();
    
    return now < lockoutEnd;
  }

  static getLockoutEndTime(failedAttempts: number): Date {
    const now = new Date();
    return new Date(now.getTime() + this.LOCKOUT_DURATION);
  }

  static resetFailedAttempts(user: User): Partial<User> {
    return {
      failedLoginAttempts: 0,
      lockedUntil: undefined
    };
  }
}
