import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware';
import { Permission, AuditAction, ResourceType } from '@/lib/security/types';

async function handler(request: NextRequest) {
  return NextResponse.json({
    message: 'Secure endpoint accessed successfully!',
    timestamp: new Date().toISOString(),
    user: 'test-user'
  });
}

// Export with security middleware
export const GET = withAuth(handler, {
  requiredPermissions: [Permission.VIEW_ALL_PATIENTS],
  allowedMethods: ['GET'],
  auditAction: AuditAction.VIEW,
  resourceType: ResourceType.PATIENT,
  rateLimit: {
    maxRequests: 10,
    windowMs: 60000 // 1 minute
  }
});

export const POST = withAuth(handler, {
  requiredPermissions: [Permission.EDIT_PATIENT],
  allowedMethods: ['POST'],
  auditAction: AuditAction.CREATE,
  resourceType: ResourceType.PATIENT
});
