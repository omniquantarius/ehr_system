import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Role, Permission, AuditAction, ResourceType } from '@/lib/security/types';
import { RBAC, AuditLogger } from '@/lib/security/auth';
import { ValidationUtils } from '@/lib/validation';

export interface SecurityMiddlewareOptions {
  requiredPermissions?: Permission[];
  requiredRole?: Role;
  allowedMethods?: string[];
  rateLimit?: {
    maxRequests: number;
    windowMs: number;
  };
  auditAction?: AuditAction;
  resourceType?: ResourceType;
}

// Rate limiting storage (in production, use Redis or similar)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export class SecurityMiddleware {
  /**
   * Main security middleware function
   */
  static async withSecurity(
    request: NextRequest,
    options: SecurityMiddlewareOptions = {}
  ): Promise<NextResponse | null> {
    try {
      // 1. Method validation
      const methodCheck = this.validateMethod(request, options.allowedMethods);
      if (methodCheck) return methodCheck;

      // 2. Rate limiting
      const rateLimitCheck = await this.checkRateLimit(request, options.rateLimit);
      if (rateLimitCheck) return rateLimitCheck;

      // 3. Input sanitization
      await this.sanitizeRequest(request);

      // 4. Authentication check
      const authCheck = await this.checkAuthentication(request);
      if (authCheck.error) return authCheck.error;

      // 5. Authorization check
      if (options.requiredPermissions || options.requiredRole) {
        const authzCheck = await this.checkAuthorization(
          authCheck.session!,
          options.requiredPermissions,
          options.requiredRole
        );
        if (authzCheck) return authzCheck;
      }

      // 6. Log the action for audit
      if (options.auditAction && options.resourceType && authCheck.session) {
        await this.logAction(
          request,
          authCheck.session,
          options.auditAction,
          options.resourceType
        );
      }

      return null; // Continue to the actual handler
    } catch (error) {
      console.error('Security middleware error:', error);
      return NextResponse.json(
        { error: 'Security check failed' },
        { status: 500 }
      );
    }
  }

  /**
   * Validate HTTP method
   */
  private static validateMethod(
    request: NextRequest,
    allowedMethods?: string[]
  ): NextResponse | null {
    if (allowedMethods && !allowedMethods.includes(request.method)) {
      return NextResponse.json(
        { error: `Method ${request.method} not allowed` },
        { status: 405, headers: { Allow: allowedMethods.join(', ') } }
      );
    }
    return null;
  }

  /**
   * Check rate limiting
   */
  private static async checkRateLimit(
    request: NextRequest,
    rateLimit?: { maxRequests: number; windowMs: number }
  ): Promise<NextResponse | null> {
    if (!rateLimit) return null;

    const clientIP = this.getClientIP(request);
    const key = `rate_limit_${clientIP}`;
    const now = Date.now();

    const existing = rateLimitStore.get(key);
    
    if (existing) {
      if (now < existing.resetTime) {
        if (existing.count >= rateLimit.maxRequests) {
          return NextResponse.json(
            { error: 'Rate limit exceeded' },
            { 
              status: 429,
              headers: {
                'X-RateLimit-Limit': rateLimit.maxRequests.toString(),
                'X-RateLimit-Remaining': '0',
                'X-RateLimit-Reset': new Date(existing.resetTime).toISOString()
              }
            }
          );
        }
        existing.count++;
      } else {
        // Window expired, reset
        rateLimitStore.set(key, {
          count: 1,
          resetTime: now + rateLimit.windowMs
        });
      }
    } else {
      rateLimitStore.set(key, {
        count: 1,
        resetTime: now + rateLimit.windowMs
      });
    }

    return null;
  }

  /**
   * Sanitize request data
   */
  private static async sanitizeRequest(request: NextRequest): Promise<void> {
    // Check for dangerous patterns in URL
    const url = request.url;
    if (ValidationUtils.containsDangerousPatterns(url)) {
      throw new Error('Potentially dangerous request detected');
    }

    // Check headers for injection attempts
    const dangerousHeaders = ['x-forwarded-host', 'host'];
    for (const header of dangerousHeaders) {
      const value = request.headers.get(header);
      if (value && ValidationUtils.containsDangerousPatterns(value)) {
        throw new Error('Potentially dangerous header detected');
      }
    }
  }

  /**
   * Check authentication
   */
  private static async checkAuthentication(request: NextRequest): Promise<{
    session?: any;
    error?: NextResponse;
  }> {
    try {
      const session = await getServerSession(authOptions);
      
      if (!session) {
        return {
          error: NextResponse.json(
            { error: 'Authentication required' },
            { status: 401 }
          )
        };
      }

      return { session };
    } catch (error) {
      return {
        error: NextResponse.json(
          { error: 'Authentication failed' },
          { status: 401 }
        )
      };
    }
  }

  /**
   * Check authorization
   */
  private static async checkAuthorization(
    session: any,
    requiredPermissions?: Permission[],
    requiredRole?: Role
  ): Promise<NextResponse | null> {
    const userRole = session.user.role as Role;

    // Check role requirement
    if (requiredRole && userRole !== requiredRole) {
      // Allow SUPER_ADMIN to access everything
      if (userRole !== Role.SUPER_ADMIN) {
        await AuditLogger.log(
          session.user.id,
          userRole,
          AuditAction.PERMISSION_DENIED,
          ResourceType.SYSTEM,
          'authorization',
          'unknown',
          'unknown',
          { requiredRole, userRole },
          false,
          `Insufficient role: required ${requiredRole}, user has ${userRole}`
        );

        return NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        );
      }
    }

    // Check permission requirements
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPermission = RBAC.hasAnyPermission(userRole, requiredPermissions);
      
      if (!hasPermission && userRole !== Role.SUPER_ADMIN) {
        await AuditLogger.log(
          session.user.id,
          userRole,
          AuditAction.PERMISSION_DENIED,
          ResourceType.SYSTEM,
          'authorization',
          'unknown',
          'unknown',
          { requiredPermissions, userPermissions: session.user.permissions },
          false,
          `Missing required permissions: ${requiredPermissions.join(', ')}`
        );

        return NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        );
      }
    }

    return null;
  }

  /**
   * Log action for audit trail
   */
  private static async logAction(
    request: NextRequest,
    session: any,
    action: AuditAction,
    resourceType: ResourceType
  ): Promise<void> {
    const clientIP = this.getClientIP(request);
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const resourceId = this.extractResourceId(request);

    await AuditLogger.log(
      session.user.id,
      session.user.role,
      action,
      resourceType,
      resourceId,
      clientIP,
      userAgent,
      {
        method: request.method,
        url: request.url,
        timestamp: new Date().toISOString()
      },
      true
    );
  }

  /**
   * Extract client IP address
   */
  private static getClientIP(request: NextRequest): string {
    const forwarded = request.headers.get('x-forwarded-for');
    const real = request.headers.get('x-real-ip');
    const cfConnecting = request.headers.get('cf-connecting-ip');
    
    if (forwarded) {
      return forwarded.split(',')[0].trim();
    }
    
    if (real) {
      return real;
    }
    
    if (cfConnecting) {
      return cfConnecting;
    }
    
    return 'unknown';
  }

  /**
   * Extract resource ID from request path
   */
  private static extractResourceId(request: NextRequest): string {
    const url = new URL(request.url);
    const pathSegments = url.pathname.split('/').filter(Boolean);
    
    // Look for UUID-like segments
    for (const segment of pathSegments) {
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment)) {
        return segment;
      }
    }
    
    return url.pathname;
  }
}

// Helper function to create secured API handlers
export function withAuth(
  handler: (request: NextRequest, context?: any) => Promise<NextResponse>,
  options: SecurityMiddlewareOptions = {}
) {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    const securityCheck = await SecurityMiddleware.withSecurity(request, options);
    
    if (securityCheck) {
      return securityCheck;
    }
    
    return handler(request, context);
  };
}

// Predefined middleware configurations
export const adminOnly = (handler: any) => withAuth(handler, {
  requiredRole: Role.SUPER_ADMIN,
  auditAction: AuditAction.VIEW,
  resourceType: ResourceType.SYSTEM
});

export const physicianOrAdmin = (handler: any) => withAuth(handler, {
  requiredPermissions: [Permission.VIEW_MEDICAL_RECORDS],
  auditAction: AuditAction.VIEW,
  resourceType: ResourceType.MEDICAL_RECORD
});

export const patientDataAccess = (handler: any) => withAuth(handler, {
  requiredPermissions: [Permission.VIEW_ALL_PATIENTS, Permission.VIEW_OWN_RECORDS],
  auditAction: AuditAction.VIEW,
  resourceType: ResourceType.PATIENT
});

export const prescriptionAccess = (handler: any) => withAuth(handler, {
  requiredPermissions: [Permission.VIEW_PRESCRIPTIONS],
  auditAction: AuditAction.VIEW,
  resourceType: ResourceType.PRESCRIPTION
});
