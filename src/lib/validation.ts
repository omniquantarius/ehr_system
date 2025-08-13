import { z } from 'zod';
import DOMPurify from 'isomorphic-dompurify';

// Common validation schemas
export const emailSchema = z.string()
  .email('Invalid email format')
  .min(1, 'Email is required')
  .max(100, 'Email too long');

export const passwordSchema = z.string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password too long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/\d/, 'Password must contain at least one number')
  .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, 'Password must contain at least one special character');

export const nameSchema = z.string()
  .min(1, 'Name is required')
  .max(100, 'Name too long')
  .regex(/^[a-zA-Z\s\-'\.]+$/, 'Name contains invalid characters');

export const phoneSchema = z.string()
  .regex(/^\+?[\d\s\-\(\)\.]+$/, 'Invalid phone number format')
  .min(10, 'Phone number too short')
  .max(20, 'Phone number too long');

export const ssnSchema = z.string()
  .regex(/^\d{3}-\d{2}-\d{4}$/, 'SSN must be in format XXX-XX-XXXX');

export const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

export const idSchema = z.string()
  .uuid('Invalid ID format');

// Patient validation schemas
export const createPatientSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema,
  phoneNumber: phoneSchema,
  address: z.string().min(1, 'Address is required').max(500, 'Address too long'),
  ssn: ssnSchema,
  medicalRecordNumber: z.string().min(1, 'Medical record number is required').max(50, 'MRN too long'),
  dateOfBirth: dateSchema,
  gender: z.enum(['male', 'female', 'other', 'prefer-not-to-say']),
  emergencyContactName: nameSchema.optional(),
  emergencyContactPhone: phoneSchema.optional(),
  allergies: z.array(z.string().max(100, 'Allergy description too long')).optional(),
  medications: z.array(z.string().max(100, 'Medication name too long')).optional(),
  medicalHistory: z.string().max(2000, 'Medical history too long').optional(),
  insuranceProvider: z.string().max(100, 'Insurance provider name too long').optional(),
  insurancePolicyNumber: z.string().max(50, 'Insurance policy number too long').optional(),
  notes: z.string().max(2000, 'Notes too long').optional()
});

export const updatePatientSchema = createPatientSchema.partial().extend({
  status: z.enum(['active', 'inactive', 'deceased']).optional(),
  dateOfBirth: dateSchema.optional(),
  gender: z.enum(['male', 'female', 'other', 'prefer-not-to-say']).optional(),
});

// Search patients schema
export const searchPatientsSchema = z.object({
  search: z.string().max(100, 'Search query too long').optional(),
  page: z.number().min(1, 'Page must be at least 1').default(1),
  limit: z.number().min(1, 'Limit must be at least 1').max(100, 'Limit too high').default(20),
  status: z.enum(['active', 'inactive', 'deceased']).default('active')
});

// Appointment validation schemas
export const createAppointmentSchema = z.object({
  patientId: idSchema,
  providerId: idSchema,
  appointmentDate: z.string().datetime('Invalid datetime format'),
  duration: z.number().min(15, 'Minimum 15 minutes').max(480, 'Maximum 8 hours'),
  type: z.enum(['consultation', 'follow-up', 'procedure', 'emergency'], {
    message: 'Invalid appointment type'
  }),
  reason: z.string().min(1, 'Reason is required').max(500, 'Reason too long'),
  notes: z.string().max(1000, 'Notes too long').optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal')
});

export const updateAppointmentSchema = createAppointmentSchema.partial();

// Medical record validation schemas
export const createMedicalRecordSchema = z.object({
  patientId: idSchema,
  providerId: idSchema,
  visitDate: z.string().datetime('Invalid datetime format'),
  chiefComplaint: z.string().min(1, 'Chief complaint is required').max(500, 'Chief complaint too long'),
  symptoms: z.string().max(1000, 'Symptoms description too long').optional(),
  diagnosis: z.string().max(1000, 'Diagnosis too long').optional(),
  treatment: z.string().max(1000, 'Treatment description too long').optional(),
  prescriptions: z.array(z.object({
    medication: z.string().min(1, 'Medication name required').max(100, 'Medication name too long'),
    dosage: z.string().min(1, 'Dosage required').max(50, 'Dosage too long'),
    frequency: z.string().min(1, 'Frequency required').max(50, 'Frequency too long'),
    duration: z.string().min(1, 'Duration required').max(50, 'Duration too long'),
    instructions: z.string().max(500, 'Instructions too long').optional()
  })).optional(),
  vitalSigns: z.object({
    bloodPressure: z.string().regex(/^\d{2,3}\/\d{2,3}$/, 'Invalid blood pressure format').optional(),
    heartRate: z.number().min(30, 'Heart rate too low').max(200, 'Heart rate too high').optional(),
    temperature: z.number().min(95, 'Temperature too low').max(110, 'Temperature too high').optional(),
    respiratoryRate: z.number().min(8, 'Respiratory rate too low').max(40, 'Respiratory rate too high').optional(),
    oxygenSaturation: z.number().min(70, 'O2 saturation too low').max(100, 'O2 saturation too high').optional(),
    weight: z.number().min(1, 'Weight too low').max(1000, 'Weight too high').optional(),
    height: z.number().min(12, 'Height too low').max(96, 'Height too high').optional()
  }).optional(),
  followUpInstructions: z.string().max(1000, 'Follow-up instructions too long').optional(),
  nextAppointment: z.string().datetime('Invalid datetime format').optional()
});

export const updateMedicalRecordSchema = createMedicalRecordSchema.partial();

// User validation schemas
export const createUserSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: nameSchema,
  role: z.enum(['SUPER_ADMIN', 'PHYSICIAN', 'NURSE', 'ADMIN_STAFF', 'PATIENT', 'AUDITOR']),
  phone: phoneSchema.optional(),
  specialization: z.string().max(100, 'Specialization too long').optional(),
  licenseNumber: z.string().max(50, 'License number too long').optional()
});

export const updateUserSchema = createUserSchema.partial().omit({ password: true });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, 'Password confirmation is required')
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
});

// Login validation
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required')
});

// Search and filter schemas
export const searchSchema = z.object({
  query: z.string().max(100, 'Search query too long').optional(),
  page: z.number().min(1, 'Page must be at least 1').default(1),
  limit: z.number().min(1, 'Limit must be at least 1').max(100, 'Limit too high').default(10),
  sortBy: z.string().max(50, 'Sort field too long').optional(),
  sortOrder: z.enum(['asc', 'desc']).default('asc')
});

// Validation utility functions
export class ValidationUtils {
  /**
   * Sanitize HTML input to prevent XSS attacks
   */
  static sanitizeHtml(input: string): string {
    return DOMPurify.sanitize(input, {
      ALLOWED_TAGS: [], // No HTML tags allowed
      ALLOWED_ATTR: [], // No attributes allowed
      FORBID_CONTENTS: ['script', 'style'],
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed']
    });
  }

  /**
   * Sanitize and validate user input
   */
  static sanitizeInput(input: any): any {
    if (typeof input === 'string') {
      return this.sanitizeHtml(input).trim();
    }
    
    if (typeof input === 'object' && input !== null) {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(input)) {
        sanitized[key] = this.sanitizeInput(value);
      }
      return sanitized;
    }
    
    if (Array.isArray(input)) {
      return input.map(item => this.sanitizeInput(item));
    }
    
    return input;
  }

  /**
   * Validate and sanitize request data
   */
  static async validateAndSanitize<T>(
    schema: z.ZodSchema<T>,
    data: unknown
  ): Promise<{ success: true; data: T } | { success: false; errors: string[] }> {
    try {
      // First sanitize the input
      const sanitizedData = this.sanitizeInput(data);
      
      // Then validate with schema
      const validatedData = await schema.parseAsync(sanitizedData);
      
      return { success: true, data: validatedData };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.issues.map((err: any) => `${err.path.join('.')}: ${err.message}`);
        return { success: false, errors };
      }
      
      return { success: false, errors: ['Validation failed'] };
    }
  }

  /**
   * Check if a string contains potentially dangerous patterns
   */
  static containsDangerousPatterns(input: string): boolean {
    const dangerousPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /<iframe/i,
      /<object/i,
      /<embed/i,
      /eval\s*\(/i,
      /function\s*\(/i,
      /\$\{.*\}/,
      /\${.*}/
    ];

    return dangerousPatterns.some(pattern => pattern.test(input));
  }

  /**
   * Mask sensitive data for logging
   */
  static maskSensitiveData(data: any): any {
    const sensitiveFields = [
      'password', 'ssn', 'socialSecurityNumber', 'creditCard', 'cardNumber',
      'token', 'accessToken', 'refreshToken', 'apiKey', 'secret'
    ];

    if (typeof data === 'object' && data !== null) {
      const masked: any = { ...data };
      
      for (const field of sensitiveFields) {
        if (masked[field]) {
          const value = masked[field].toString();
          if (value.length > 4) {
            masked[field] = '*'.repeat(value.length - 4) + value.slice(-4);
          } else {
            masked[field] = '*'.repeat(value.length);
          }
        }
      }
      
      return masked;
    }
    
    return data;
  }
}

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
export type CreateMedicalRecordInput = z.infer<typeof createMedicalRecordSchema>;
export type UpdateMedicalRecordInput = z.infer<typeof updateMedicalRecordSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SearchInput = z.infer<typeof searchSchema>;

// Request validation utility
export function validateRequest<T>(schema: z.ZodSchema<T>, data: any): {
  success: boolean;
  data?: T;
  errors?: any;
} {
  try {
    const validatedData = schema.parse(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        errors: error.issues.map((err: any) => ({
          field: err.path.join('.'),
          message: err.message
        }))
      };
    }
    return { 
      success: false, 
      errors: [{ field: 'unknown', message: 'Validation failed' }]
    };
  }
}
