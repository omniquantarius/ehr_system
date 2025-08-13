// filepath: test/mongodb-integration.test.ts
import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import { connectDB, disconnectDB } from '@/lib/db';
import { Patient, IPatientSensitive } from '@/models/Patient';
import mongoose from 'mongoose';

describe('MongoDB Integration Tests', () => {
  beforeAll(async () => {
    // Set test database URL
    process.env.MONGODB_URI = 'mongodb://localhost:27017/ehr-test';
    await connectDB();
  });

  afterAll(async () => {
    // Clean up test database
    if (mongoose.connection.db) {
      await mongoose.connection.db.dropDatabase();
    }
    await disconnectDB();
  });

  describe('Patient Model', () => {
    test('should create and encrypt patient data', async () => {
      const patientData: IPatientSensitive = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@test.com',
        phoneNumber: '555-123-4567',
        address: '123 Main St, Test City, TC 12345',
        ssn: '123-45-6789',
        medicalRecordNumber: 'MRN123456',
        emergencyContactName: 'Jane Doe',
        emergencyContactPhone: '555-987-6543',
        allergies: ['Penicillin', 'Nuts'],
        medications: ['Aspirin', 'Vitamin D'],
        medicalHistory: 'No significant medical history',
        insuranceProvider: 'Test Insurance',
        insurancePolicyNumber: 'POL123456',
        notes: 'Test patient for integration tests',
      };

      const patient = new Patient({
        dateOfBirth: new Date('1990-01-01'),
        gender: 'male',
        status: 'active',
        createdBy: 'test-user',
        updatedBy: 'test-user',
        lastAccessedBy: 'test-user',
      });

      // Set sensitive data (this will encrypt and create hashes)
      patient.setSensitiveData(patientData);

      // Save patient
      await patient.save();

      expect(patient._id).toBeDefined();
      expect(patient.encryptedData).toBeDefined();
      expect(patient.searchHashes.emailHash).toBeDefined();
      expect(patient.searchHashes.ssnHash).toBeDefined();
    });

    test('should decrypt patient data correctly', async () => {
      const foundPatient = await Patient.findByEmail('john.doe@test.com');
      expect(foundPatient).toBeTruthy();

      if (foundPatient) {
        const decryptedData = foundPatient.getSensitiveData();
        expect(decryptedData.firstName).toBe('John');
        expect(decryptedData.lastName).toBe('Doe');
        expect(decryptedData.email).toBe('john.doe@test.com');
        expect(decryptedData.allergies).toEqual(['Penicillin', 'Nuts']);
      }
    });

    test('should find patient by SSN', async () => {
      const foundPatient = await Patient.findBySSN('123-45-6789');
      expect(foundPatient).toBeTruthy();
      
      if (foundPatient) {
        const decryptedData = foundPatient.getSensitiveData();
        expect(decryptedData.ssn).toBe('123-45-6789');
      }
    });

    test('should update patient data with re-encryption', async () => {
      const patient = await Patient.findByEmail('john.doe@test.com');
      expect(patient).toBeTruthy();

      if (patient) {
        const currentData = patient.getSensitiveData();
        const updatedData: IPatientSensitive = {
          ...currentData,
          phoneNumber: '555-999-8888',
          notes: 'Updated notes for test patient',
        };

        patient.setSensitiveData(updatedData);
        await patient.save();

        // Verify update
        const updatedPatient = await Patient.findByEmail('john.doe@test.com');
        const decryptedUpdatedData = updatedPatient!.getSensitiveData();
        expect(decryptedUpdatedData.phoneNumber).toBe('555-999-8888');
        expect(decryptedUpdatedData.notes).toBe('Updated notes for test patient');
      }
    });

    test('should handle duplicate email validation', async () => {
      const duplicatePatientData: IPatientSensitive = {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'john.doe@test.com', // Same email as existing patient
        phoneNumber: '555-111-2222',
        address: '456 Oak St, Test City, TC 12345',
        ssn: '987-65-4321',
        medicalRecordNumber: 'MRN789012',
        emergencyContactName: 'John Smith',
        emergencyContactPhone: '555-222-1111',
        allergies: [],
        medications: [],
        medicalHistory: '',
        insuranceProvider: '',
        insurancePolicyNumber: '',
        notes: '',
      };

      const duplicatePatient = new Patient({
        dateOfBirth: new Date('1985-05-15'),
        gender: 'female',
        status: 'active',
        createdBy: 'test-user',
        updatedBy: 'test-user',
        lastAccessedBy: 'test-user',
      });

      duplicatePatient.setSensitiveData(duplicatePatientData);

      // This should throw an error due to unique email constraint
      await expect(duplicatePatient.save()).rejects.toThrow();
    });

    test('should soft delete patient', async () => {
      const patient = await Patient.findByEmail('john.doe@test.com');
      expect(patient).toBeTruthy();

      if (patient) {
        patient.status = 'inactive';
        await patient.save();

        const inactivePatient = await Patient.findByEmail('john.doe@test.com');
        expect(inactivePatient!.status).toBe('inactive');
      }
    });
  });

  describe('Search Functionality', () => {
    beforeAll(async () => {
      // Create additional test patients for search testing
      const patients = [
        {
          data: {
            firstName: 'Alice',
            lastName: 'Johnson',
            email: 'alice.johnson@test.com',
            phoneNumber: '555-111-1111',
            address: '789 Pine St, Test City, TC 12345',
            ssn: '111-22-3333',
            medicalRecordNumber: 'MRN111222',
            emergencyContactName: 'Bob Johnson',
            emergencyContactPhone: '555-111-2222',
            allergies: ['Shellfish'],
            medications: ['Ibuprofen'],
            medicalHistory: 'Hypertension',
            insuranceProvider: 'Health Plus',
            insurancePolicyNumber: 'HP123456',
            notes: 'Regular checkups needed',
          },
          meta: {
            dateOfBirth: new Date('1985-03-15'),
            gender: 'female' as const,
          }
        },
        {
          data: {
            firstName: 'Bob',
            lastName: 'Wilson',
            email: 'bob.wilson@test.com',
            phoneNumber: '555-222-2222',
            address: '321 Elm St, Test City, TC 12345',
            ssn: '222-33-4444',
            medicalRecordNumber: 'MRN222333',
            emergencyContactName: 'Carol Wilson',
            emergencyContactPhone: '555-222-3333',
            allergies: [],
            medications: ['Metformin'],
            medicalHistory: 'Diabetes Type 2',
            insuranceProvider: 'Care Insurance',
            insurancePolicyNumber: 'CI789012',
            notes: 'Monitor blood sugar',
          },
          meta: {
            dateOfBirth: new Date('1975-08-22'),
            gender: 'male' as const,
          }
        }
      ];

      for (const patientInfo of patients) {
        const patient = new Patient({
          dateOfBirth: patientInfo.meta.dateOfBirth,
          gender: patientInfo.meta.gender,
          status: 'active',
          createdBy: 'test-user',
          updatedBy: 'test-user',
          lastAccessedBy: 'test-user',
        });

        patient.setSensitiveData(patientInfo.data);
        await patient.save();
      }
    });

    test('should find patients by name', async () => {
      const alicePatients = await Patient.findByName('Alice');
      expect(alicePatients.length).toBeGreaterThan(0);

      const fullNamePatients = await Patient.findByName('Alice', 'Johnson');
      expect(fullNamePatients.length).toBeGreaterThan(0);
    });

    test('should list active patients with pagination', async () => {
      const activePatients = await Patient.find({ status: 'active' })
        .select('-encryptedData')
        .limit(10);
      
      expect(activePatients.length).toBeGreaterThan(0);
      expect(activePatients[0].encryptedData).toBeUndefined();
    });
  });
});
