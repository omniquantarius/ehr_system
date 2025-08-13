// filepath: src/models/Patient.ts
import mongoose, { Schema, Document, Model } from 'mongoose';
import { EncryptionService } from '@/lib/encryption';

// Define the interface for sensitive patient data that needs encryption
export interface IPatientSensitive {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  ssn: string;
  medicalRecordNumber: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  allergies: string[];
  medications: string[];
  medicalHistory: string;
  insuranceProvider: string;
  insurancePolicyNumber: string;
  notes: string;
}

// Define the interface for searchable hashes
export interface IPatientSearchable {
  firstNameHash: string;
  lastNameHash: string;
  emailHash: string;
  phoneNumberHash: string;
  ssnHash: string;
  medicalRecordNumberHash: string;
  fullNameHash: string; // Combined first + last name for search
}

// Define the complete patient document interface
export interface IPatient extends Document {
  // Encrypted PHI (stored as encrypted strings)
  encryptedData: string;
  
  // Searchable hashes for efficient querying
  searchHashes: IPatientSearchable;
  
  // Non-sensitive metadata
  dateOfBirth: Date;
  gender: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  status: 'active' | 'inactive' | 'deceased';
  
  // Audit fields
  createdAt: Date;
  updatedAt: Date;
  createdBy: string; // User ID who created the record
  updatedBy: string; // User ID who last updated the record
  lastAccessedAt: Date;
  lastAccessedBy: string;
  
  // Virtual methods for encryption/decryption
  getSensitiveData(): IPatientSensitive;
  setSensitiveData(data: IPatientSensitive): void;
  updateSearchHashes(data: IPatientSensitive): void;
}

// Define the Patient schema
const PatientSchema = new Schema<IPatient>({
  encryptedData: {
    type: String,
    required: true,
    select: false, // Don't include in queries by default
  },
  searchHashes: {
    firstNameHash: { type: String, required: true, index: true },
    lastNameHash: { type: String, required: true, index: true },
    emailHash: { type: String, required: true, unique: true, index: true },
    phoneNumberHash: { type: String, required: true, index: true },
    ssnHash: { type: String, required: true, unique: true, index: true },
    medicalRecordNumberHash: { type: String, required: true, unique: true, index: true },
    fullNameHash: { type: String, required: true, index: true },
  },
  dateOfBirth: {
    type: Date,
    required: true,
    index: true,
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer-not-to-say'],
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'deceased'],
    default: 'active',
    index: true,
  },
  createdBy: {
    type: String,
    required: true,
  },
  updatedBy: {
    type: String,
    required: true,
  },
  lastAccessedAt: {
    type: Date,
    default: Date.now,
  },
  lastAccessedBy: {
    type: String,
    required: true,
  },
}, {
  timestamps: true, // Automatically adds createdAt and updatedAt
  collection: 'patients',
});

// Compound indexes for efficient searching
PatientSchema.index({ 'searchHashes.firstNameHash': 1, 'searchHashes.lastNameHash': 1 });
PatientSchema.index({ status: 1, createdAt: -1 });
PatientSchema.index({ dateOfBirth: 1, gender: 1 });

// Virtual method to decrypt and return sensitive data
PatientSchema.methods.getSensitiveData = function(): IPatientSensitive {
  if (!this.encryptedData) {
    throw new Error('No encrypted data found for patient');
  }
  
  try {
    const decryptedData = EncryptionService.decryptString(this.encryptedData);
    return JSON.parse(decryptedData) as IPatientSensitive;
  } catch (error) {
    console.error('Error decrypting patient data:', error);
    throw new Error('Failed to decrypt patient data');
  }
};

// Virtual method to encrypt and store sensitive data
PatientSchema.methods.setSensitiveData = function(data: IPatientSensitive): void {
  try {
    // Validate required fields
    if (!data.firstName || !data.lastName || !data.email) {
      throw new Error('firstName, lastName, and email are required');
    }
    
    // Encrypt the sensitive data
    const jsonData = JSON.stringify(data);
    this.encryptedData = EncryptionService.encryptString(jsonData);
    
    // Update search hashes
    this.updateSearchHashes(data);
  } catch (error) {
    console.error('Error encrypting patient data:', error);
    throw new Error('Failed to encrypt patient data');
  }
};

// Method to update searchable hashes
PatientSchema.methods.updateSearchHashes = function(data: IPatientSensitive): void {
  try {
    this.searchHashes = {
      firstNameHash: EncryptionService.hash(data.firstName.toLowerCase().trim()),
      lastNameHash: EncryptionService.hash(data.lastName.toLowerCase().trim()),
      emailHash: EncryptionService.hash(data.email.toLowerCase().trim()),
      phoneNumberHash: EncryptionService.hash(data.phoneNumber.replace(/\D/g, '')), // Remove non-digits
      ssnHash: EncryptionService.hash(data.ssn.replace(/\D/g, '')), // Remove non-digits
      medicalRecordNumberHash: EncryptionService.hash(data.medicalRecordNumber.toLowerCase().trim()),
      fullNameHash: EncryptionService.hash(`${data.firstName} ${data.lastName}`.toLowerCase().trim()),
    };
  } catch (error) {
    console.error('Error updating search hashes:', error);
    throw new Error('Failed to update search hashes');
  }
};

// Pre-save middleware to ensure data integrity
PatientSchema.pre('save', function(next) {
  // Update lastAccessedAt on save
  this.lastAccessedAt = new Date();
  
  // Ensure search hashes exist
  if (!this.searchHashes?.emailHash) {
    return next(new Error('Patient must have valid search hashes before saving'));
  }
  
  next();
});

// Static method to find patient by email
PatientSchema.statics.findByEmail = function(email: string) {
  const emailHash = EncryptionService.hash(email.toLowerCase().trim());
  return this.findOne({ 'searchHashes.emailHash': emailHash });
};

// Static method to find patient by SSN
PatientSchema.statics.findBySSN = function(ssn: string) {
  const ssnHash = EncryptionService.hash(ssn.replace(/\D/g, ''));
  return this.findOne({ 'searchHashes.ssnHash': ssnHash });
};

// Static method to find patient by medical record number
PatientSchema.statics.findByMRN = function(mrn: string) {
  const mrnHash = EncryptionService.hash(mrn.toLowerCase().trim());
  return this.findOne({ 'searchHashes.medicalRecordNumberHash': mrnHash });
};

// Static method to search by name
PatientSchema.statics.findByName = function(firstName: string, lastName?: string) {
  if (lastName) {
    const fullNameHash = EncryptionService.hash(`${firstName} ${lastName}`.toLowerCase().trim());
    return this.find({ 'searchHashes.fullNameHash': fullNameHash });
  } else {
    const firstNameHash = EncryptionService.hash(firstName.toLowerCase().trim());
    return this.find({ 'searchHashes.firstNameHash': firstNameHash });
  }
};

// Define the model interface with static methods
interface IPatientModel extends Model<IPatient> {
  findByEmail(email: string): Promise<IPatient | null>;
  findBySSN(ssn: string): Promise<IPatient | null>;
  findByMRN(mrn: string): Promise<IPatient | null>;
  findByName(firstName: string, lastName?: string): Promise<IPatient[]>;
}

// Create and export the model
export const Patient = (mongoose.models.Patient as IPatientModel) || 
  mongoose.model<IPatient, IPatientModel>('Patient', PatientSchema);
