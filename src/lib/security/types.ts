// Core security types and enums for the EHR system
export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  PHYSICIAN = 'PHYSICIAN',
  NURSE = 'NURSE',
  ADMIN_STAFF = 'ADMIN_STAFF',
  PATIENT = 'PATIENT',
  AUDITOR = 'AUDITOR'
}

export enum Permission {
  // Patient permissions
  VIEW_ALL_PATIENTS = 'VIEW_ALL_PATIENTS',
  VIEW_OWN_RECORDS = 'VIEW_OWN_RECORDS',
  EDIT_PATIENT = 'EDIT_PATIENT',
  DELETE_PATIENT = 'DELETE_PATIENT',
  
  // Medical record permissions
  VIEW_MEDICAL_RECORDS = 'VIEW_MEDICAL_RECORDS',
  CREATE_MEDICAL_RECORDS = 'CREATE_MEDICAL_RECORDS',
  EDIT_MEDICAL_RECORDS = 'EDIT_MEDICAL_RECORDS',
  
  // Prescription permissions
  VIEW_PRESCRIPTIONS = 'VIEW_PRESCRIPTIONS',
  CREATE_PRESCRIPTIONS = 'CREATE_PRESCRIPTIONS',
  APPROVE_PRESCRIPTIONS = 'APPROVE_PRESCRIPTIONS',
  
  // Administrative permissions
  VIEW_AUDIT_LOGS = 'VIEW_AUDIT_LOGS',
  MANAGE_USERS = 'MANAGE_USERS',
  SYSTEM_SETTINGS = 'SYSTEM_SETTINGS'
}

export enum AuditAction {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  VIEW = 'VIEW',
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  EXPORT = 'EXPORT',
  PRINT = 'PRINT',
  SHARE = 'SHARE',
  FAILED_LOGIN = 'FAILED_LOGIN',
  PERMISSION_DENIED = 'PERMISSION_DENIED'
}

export enum ResourceType {
  PATIENT = 'PATIENT',
  MEDICAL_RECORD = 'MEDICAL_RECORD',
  PRESCRIPTION = 'PRESCRIPTION',
  APPOINTMENT = 'APPOINTMENT',
  USER = 'USER',
  SYSTEM = 'SYSTEM'
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  permissions: Permission[];
  isActive: boolean;
  lastLogin?: Date;
  mfaEnabled: boolean;
  passwordHash: string;
  failedLoginAttempts: number;
  lockedUntil?: Date;
}

export interface AuditLog {
  id: string;
  timestamp: Date;
  userId: string;
  userRole: Role;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId: string;
  ipAddress: string;
  userAgent: string;
  details: Record<string, any>;
  success: boolean;
  errorMessage?: string;
}

export interface Session {
  id: string;
  userId: string;
  createdAt: Date;
  lastActivity: Date;
  deviceInfo: any;
  ipAddress: string;
  fingerprint: string;
  isValid: boolean;
}

// Role-based permissions mapping
export const rolePermissions: Record<Role, Permission[]> = {
  [Role.SUPER_ADMIN]: Object.values(Permission),
  [Role.PHYSICIAN]: [
    Permission.VIEW_ALL_PATIENTS,
    Permission.EDIT_PATIENT,
    Permission.VIEW_MEDICAL_RECORDS,
    Permission.CREATE_MEDICAL_RECORDS,
    Permission.EDIT_MEDICAL_RECORDS,
    Permission.VIEW_PRESCRIPTIONS,
    Permission.CREATE_PRESCRIPTIONS,
    Permission.APPROVE_PRESCRIPTIONS
  ],
  [Role.NURSE]: [
    Permission.VIEW_ALL_PATIENTS,
    Permission.VIEW_MEDICAL_RECORDS,
    Permission.CREATE_MEDICAL_RECORDS,
    Permission.VIEW_PRESCRIPTIONS
  ],
  [Role.ADMIN_STAFF]: [
    Permission.VIEW_ALL_PATIENTS,
    Permission.EDIT_PATIENT
  ],
  [Role.PATIENT]: [
    Permission.VIEW_OWN_RECORDS
  ],
  [Role.AUDITOR]: [
    Permission.VIEW_AUDIT_LOGS,
    Permission.VIEW_ALL_PATIENTS,
    Permission.VIEW_MEDICAL_RECORDS
  ]
};
