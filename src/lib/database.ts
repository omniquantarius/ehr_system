import mongoose, { Schema, Document, Model } from 'mongoose';
import { EncryptionService, EncryptedData } from './encryption';
import { UserMFAData } from './mfa';

// User interface
export interface IUser extends Document {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'doctor' | 'nurse' | 'receptionist';
  department?: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  
  // MFA data
  mfaData: UserMFAData;
  
  // Audit trail
  loginAttempts: number;
  lockedUntil?: Date;
}

// Patient interface with encrypted fields
export interface IPatient extends Document {
  // Encrypted fields (stored as EncryptedData)
  firstName_encrypted: EncryptedData;
  lastName_encrypted: EncryptedData;
  ssn_encrypted: EncryptedData;
  dateOfBirth_encrypted: EncryptedData;
  email_encrypted: EncryptedData;
  phone_encrypted: EncryptedData;
  address_encrypted: EncryptedData;
  
  // Searchable hashes
  firstName_hash: string;
  lastName_hash: string;
  ssn_hash: string;
  dateOfBirth_hash: string;
  
  // Non-sensitive metadata
  patientId: string;
  gender: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  bloodType?: string;
  isActive: boolean;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  lastVisit?: Date;
  
  // Audit
  createdBy: mongoose.Types.ObjectId;
  updatedBy: mongoose.Types.ObjectId;
}

// Medical Record interface
export interface IMedicalRecord extends Document {
  patientId: mongoose.Types.ObjectId;
  
  // Encrypted medical data
  chiefComplaint_encrypted: EncryptedData;
  diagnosis_encrypted: EncryptedData;
  treatment_encrypted: EncryptedData;
  notes_encrypted: EncryptedData;
  allergies_encrypted?: EncryptedData;
  medications_encrypted?: EncryptedData;
  
  // Non-sensitive metadata
  recordType: 'consultation' | 'procedure' | 'lab' | 'imaging' | 'prescription';
  visitDate: Date;
  providerId: mongoose.Types.ObjectId;
  department: string;
  status: 'active' | 'closed' | 'pending';
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  
  // Audit
  createdBy: mongoose.Types.ObjectId;
  lastModifiedBy: mongoose.Types.ObjectId;
  accessLog: Array<{
    userId: mongoose.Types.ObjectId;
    action: string;
    timestamp: Date;
    ipAddress?: string;
  }>;
}

// Audit Log interface
export interface IAuditLog extends Document {
  userId?: mongoose.Types.ObjectId;
  userEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details: any;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
  timestamp: Date;
  sessionId?: string;
}

// User Schema
const userSchema = new Schema<IUser>({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  role: { 
    type: String, 
    required: true, 
    enum: ['admin', 'doctor', 'nurse', 'receptionist'] 
  },
  department: { type: String },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
  
  // MFA data
  mfaData: {
    secret: { type: String },
    isEnabled: { type: Boolean, default: false },
    backupCodes: [{ type: String }],
    lastUsedBackupCode: { type: String },
    failedAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
    lastVerification: { type: Date }
  },
  
  // Security
  loginAttempts: { type: Number, default: 0 },
  lockedUntil: { type: Date }
}, {
  timestamps: true
});

// Patient Schema with encryption
const patientSchema = new Schema<IPatient>({
  // Encrypted fields
  firstName_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  lastName_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  ssn_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  dateOfBirth_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  email_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  phone_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  address_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  
  // Searchable hashes
  firstName_hash: { type: String, required: true, index: true },
  lastName_hash: { type: String, required: true, index: true },
  ssn_hash: { type: String, required: true, unique: true, index: true },
  dateOfBirth_hash: { type: String, required: true, index: true },
  
  // Non-sensitive data
  patientId: { type: String, required: true, unique: true },
  gender: { 
    type: String, 
    enum: ['male', 'female', 'other', 'prefer-not-to-say'],
    required: true 
  },
  bloodType: { 
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  isActive: { type: Boolean, default: true },
  lastVisit: { type: Date },
  
  // Audit
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, {
  timestamps: true
});

// Medical Record Schema
const medicalRecordSchema = new Schema<IMedicalRecord>({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  
  // Encrypted medical data
  chiefComplaint_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  diagnosis_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  treatment_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  notes_encrypted: {
    encrypted: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true }
  },
  allergies_encrypted: {
    encrypted: { type: String },
    iv: { type: String },
    salt: { type: String }
  },
  medications_encrypted: {
    encrypted: { type: String },
    iv: { type: String },
    salt: { type: String }
  },
  
  // Non-sensitive metadata
  recordType: { 
    type: String, 
    required: true,
    enum: ['consultation', 'procedure', 'lab', 'imaging', 'prescription']
  },
  visitDate: { type: Date, required: true },
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  department: { type: String, required: true },
  status: { 
    type: String, 
    default: 'active',
    enum: ['active', 'closed', 'pending']
  },
  
  // Audit
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lastModifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  accessLog: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    ipAddress: { type: String }
  }]
}, {
  timestamps: true
});

// Audit Log Schema
const auditLogSchema = new Schema<IAuditLog>({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userEmail: { type: String },
  action: { type: String, required: true },
  resource: { type: String, required: true },
  resourceId: { type: String },
  details: { type: mongoose.Schema.Types.Mixed },
  ipAddress: { type: String },
  userAgent: { type: String },
  success: { type: Boolean, required: true },
  timestamp: { type: Date, default: Date.now },
  sessionId: { type: String }
});

// Indexes for performance and security
userSchema.index({ email: 1 });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ lastLogin: 1 });

patientSchema.index({ patientId: 1 });
patientSchema.index({ firstName_hash: 1, lastName_hash: 1 });
patientSchema.index({ createdAt: 1 });
patientSchema.index({ lastVisit: 1 });

medicalRecordSchema.index({ patientId: 1, visitDate: -1 });
medicalRecordSchema.index({ providerId: 1, visitDate: -1 });
medicalRecordSchema.index({ recordType: 1, status: 1 });

auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });

// Models
export const User = mongoose.models.User || mongoose.model<IUser>('User', userSchema);
export const Patient = mongoose.models.Patient || mongoose.model<IPatient>('Patient', patientSchema);
export const MedicalRecord = mongoose.models.MedicalRecord || mongoose.model<IMedicalRecord>('MedicalRecord', medicalRecordSchema);
export const AuditLog = mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', auditLogSchema);

// Database connection singleton
class DatabaseConnection {
  private static instance: DatabaseConnection;
  private isConnected = false;

  private constructor() {}

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    try {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/medflow_ehr';
      
      await mongoose.connect(mongoUri, {
        dbName: process.env.MONGODB_DB_NAME || 'medflow_ehr'
      });

      this.isConnected = true;
      console.log('✅ Connected to MongoDB');
    } catch (error) {
      console.error('❌ MongoDB connection error:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    await mongoose.disconnect();
    this.isConnected = false;
    console.log('📴 Disconnected from MongoDB');
  }

  public isConnectionActive(): boolean {
    return this.isConnected && mongoose.connection.readyState === 1;
  }
}

export const dbConnection = DatabaseConnection.getInstance();
