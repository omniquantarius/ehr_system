// filepath: src/lib/audit.ts
import { connectDB } from './db';
import mongoose, { Document, Schema } from 'mongoose';

export interface IAuditLog extends Document {
  userId: string;
  userEmail?: string;
  action: string;
  resource?: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
  success: boolean;
  errorMessage?: string;
  metadata?: Record<string, any>;
  risk: 'low' | 'medium' | 'high' | 'critical';
  sessionId?: string;
}

const AuditLogSchema = new Schema<IAuditLog>({
  userId: { type: String, required: true, index: true },
  userEmail: { type: String, index: true },
  action: { type: String, required: true, index: true },
  resource: { type: String, index: true },
  resourceId: { type: String, index: true },
  ipAddress: { type: String, index: true },
  userAgent: { type: String },
  timestamp: { type: Date, default: Date.now },
  success: { type: Boolean, required: true, index: true },
  errorMessage: { type: String },
  metadata: { type: Schema.Types.Mixed },
  risk: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'critical'], 
    default: 'low',
    index: true 
  },
  sessionId: { type: String, index: true },
}, {
  timestamps: true,
  collection: 'audit_logs'
});

// Compound indexes for efficient querying
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });
AuditLogSchema.index({ risk: 1, timestamp: -1 });
AuditLogSchema.index({ success: 1, timestamp: -1 });

// TTL index to automatically remove old logs (keep for 7 years for HIPAA compliance)
AuditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 * 7 });

export const AuditLog = (mongoose.models.AuditLog as mongoose.Model<IAuditLog>) || 
  mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);

export class AuditLogger {
  private static instance: AuditLogger;

  public static getInstance(): AuditLogger {
    if (!AuditLogger.instance) {
      AuditLogger.instance = new AuditLogger();
    }
    return AuditLogger.instance;
  }

  /**
   * Log a security event for audit trail
   */
  public async logSecurityEvent(
    userId: string,
    action: string,
    request?: Request,
    metadata?: Record<string, any>,
    options?: {
      resource?: string;
      resourceId?: string;
      success?: boolean;
      errorMessage?: string;
      risk?: 'low' | 'medium' | 'high' | 'critical';
      userEmail?: string;
    }
  ): Promise<void> {
    try {
      await connectDB();

      // Extract request information
      const ipAddress = this.extractIpAddress(request);
      const userAgent = request?.headers.get('user-agent') || undefined;
      
      // Determine risk level based on action
      const risk = options?.risk || this.determineRiskLevel(action);
      
      const auditEntry = new AuditLog({
        userId,
        userEmail: options?.userEmail,
        action,
        resource: options?.resource,
        resourceId: options?.resourceId,
        ipAddress,
        userAgent,
        success: options?.success ?? true,
        errorMessage: options?.errorMessage,
        metadata: this.sanitizeMetadata(metadata),
        risk,
        sessionId: this.extractSessionId(request),
      });

      await auditEntry.save();

      // Log to console for development (in production, this might go to external logging service)
      console.log(`[AUDIT] ${action} by ${userId} - ${risk.toUpperCase()} risk`);

      // For critical events, you might want to send alerts
      if (risk === 'critical') {
        await this.handleCriticalEvent(auditEntry);
      }

    } catch (error) {
      // Never let audit logging failures break the main application flow
      console.error('Failed to log audit event:', error);
    }
  }

  /**
   * Log authentication events
   */
  public async logAuthEvent(
    userId: string,
    action: 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGOUT' | 'PASSWORD_CHANGE' | 'ACCOUNT_LOCKED',
    request?: Request,
    metadata?: Record<string, any>
  ): Promise<void> {
    const risk = action === 'LOGIN_FAILED' || action === 'ACCOUNT_LOCKED' ? 'medium' : 'low';
    const success = !action.includes('FAILED') && action !== 'ACCOUNT_LOCKED';

    await this.logSecurityEvent(
      userId,
      action,
      request,
      metadata,
      { risk, success, resource: 'authentication' }
    );
  }

  /**
   * Log data access events
   */
  public async logDataAccess(
    userId: string,
    action: 'DATA_READ' | 'DATA_WRITE' | 'DATA_DELETE',
    resourceType: string,
    resourceId: string,
    request?: Request,
    metadata?: Record<string, any>
  ): Promise<void> {
    const risk = action === 'DATA_DELETE' ? 'high' : 'medium';

    await this.logSecurityEvent(
      userId,
      action,
      request,
      metadata,
      { 
        risk, 
        resource: resourceType, 
        resourceId,
        success: true 
      }
    );
  }

  /**
   * Get audit logs for a specific user
   */
  public async getUserAuditLogs(
    userId: string,
    limit: number = 100,
    startDate?: Date,
    endDate?: Date
  ): Promise<IAuditLog[]> {
    try {
      await connectDB();

      const query: any = { userId };
      
      if (startDate || endDate) {
        query.timestamp = {};
        if (startDate) query.timestamp.$gte = startDate;
        if (endDate) query.timestamp.$lte = endDate;
      }

      return await AuditLog.find(query)
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();
    } catch (error) {
      console.error('Failed to retrieve audit logs:', error);
      return [];
    }
  }

  /**
   * Get high-risk audit events
   */
  public async getHighRiskEvents(
    limit: number = 50,
    hoursBack: number = 24
  ): Promise<IAuditLog[]> {
    try {
      await connectDB();

      const since = new Date(Date.now() - (hoursBack * 60 * 60 * 1000));

      return await AuditLog.find({
        risk: { $in: ['high', 'critical'] },
        timestamp: { $gte: since }
      })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();
    } catch (error) {
      console.error('Failed to retrieve high-risk events:', error);
      return [];
    }
  }

  /**
   * Extract IP address from request
   */
  private extractIpAddress(request?: Request): string | undefined {
    if (!request) return undefined;

    // Check various headers for the real IP
    const forwardedFor = request.headers.get('x-forwarded-for');
    if (forwardedFor) {
      return forwardedFor.split(',')[0].trim();
    }

    const realIp = request.headers.get('x-real-ip');
    if (realIp) {
      return realIp;
    }

    const clientIp = request.headers.get('x-client-ip');
    if (clientIp) {
      return clientIp;
    }

    // In a serverless environment, this might not be available
    return 'unknown';
  }

  /**
   * Extract session ID from request
   */
  private extractSessionId(request?: Request): string | undefined {
    if (!request) return undefined;

    // Try to get session ID from cookie
    const cookies = request.headers.get('cookie');
    if (cookies) {
      const sessionMatch = cookies.match(/next-auth\.session-token=([^;]+)/);
      if (sessionMatch) {
        return sessionMatch[1];
      }
    }

    return undefined;
  }

  /**
   * Determine risk level based on action
   */
  private determineRiskLevel(action: string): 'low' | 'medium' | 'high' | 'critical' {
    // Critical actions
    if (action.includes('DELETE') || action.includes('ADMIN') || action.includes('SECURITY')) {
      return 'critical';
    }

    // High-risk actions
    if (action.includes('CREATE') || action.includes('UPDATE') || action.includes('EXPORT')) {
      return 'high';
    }

    // Medium-risk actions
    if (action.includes('ACCESS') || action.includes('READ') || action.includes('LOGIN')) {
      return 'medium';
    }

    // Default to low risk
    return 'low';
  }

  /**
   * Sanitize metadata to prevent logging sensitive information
   */
  private sanitizeMetadata(metadata?: Record<string, any>): Record<string, any> | undefined {
    if (!metadata) return undefined;

    const sensitiveFields = [
      'password', 'token', 'secret', 'key', 'ssn', 'encryptedData',
      'privateKey', 'apiKey', 'accessToken', 'refreshToken'
    ];

    const sanitized: Record<string, any> = {};

    for (const [key, value] of Object.entries(metadata)) {
      // Check if field name contains sensitive keywords
      const isSensitive = sensitiveFields.some(field => 
        key.toLowerCase().includes(field.toLowerCase())
      );

      if (isSensitive) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = this.sanitizeMetadata(value);
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  /**
   * Handle critical security events
   */
  private async handleCriticalEvent(auditEntry: IAuditLog): Promise<void> {
    // In production, this might:
    // 1. Send alerts to security team
    // 2. Trigger automated incident response
    // 3. Log to external security systems
    // 4. Create support tickets

    console.warn(`🚨 CRITICAL SECURITY EVENT: ${auditEntry.action} by ${auditEntry.userId}`);
    
    // For now, just log to console. In production, implement proper alerting.
  }
}

// Export singleton instance
export const auditLogger = AuditLogger.getInstance();
