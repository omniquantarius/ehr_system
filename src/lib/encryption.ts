import CryptoJS from 'crypto-js';

// Encryption configuration
const ENCRYPTION_CONFIG = {
  algorithm: 'AES',
  keySize: 256,
  mode: CryptoJS.mode.CBC,
  padding: CryptoJS.pad.Pkcs7,
  iterations: 10000
};

// Get encryption key from environment variable
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-encryption-key-32-characters-minimum-length-here';

if (ENCRYPTION_KEY.length < 32) {
  console.warn('WARNING: Encryption key should be at least 32 characters for security');
}

export interface EncryptedData {
  encrypted: string;
  iv: string;
  salt: string;
}

export interface SearchableHash {
  hash: string;
  field: string;
}

export class EncryptionService {
  /**
   * Encrypt sensitive PHI data using AES-256-CBC
   */
  static encrypt(plaintext: string): EncryptedData {
    // Generate random salt and IV for each encryption
    const salt = CryptoJS.lib.WordArray.random(16);
    const iv = CryptoJS.lib.WordArray.random(16);
    
    // Derive key using PBKDF2
    const key = CryptoJS.PBKDF2(ENCRYPTION_KEY, salt, {
      keySize: ENCRYPTION_CONFIG.keySize / 32,
      iterations: ENCRYPTION_CONFIG.iterations
    });
    
    // Encrypt the data
    const encrypted = CryptoJS.AES.encrypt(plaintext, key, {
      iv: iv,
      mode: ENCRYPTION_CONFIG.mode,
      padding: ENCRYPTION_CONFIG.padding
    });
    
    return {
      encrypted: encrypted.toString(),
      iv: iv.toString(),
      salt: salt.toString()
    };
  }

  /**
   * Decrypt PHI data
   */
  static decrypt(encryptedData: EncryptedData): string {
    try {
      // Recreate key using stored salt
      const key = CryptoJS.PBKDF2(ENCRYPTION_KEY, CryptoJS.enc.Hex.parse(encryptedData.salt), {
        keySize: ENCRYPTION_CONFIG.keySize / 32,
        iterations: ENCRYPTION_CONFIG.iterations
      });
      
      // Decrypt the data
      const decrypted = CryptoJS.AES.decrypt(encryptedData.encrypted, key, {
        iv: CryptoJS.enc.Hex.parse(encryptedData.iv),
        mode: ENCRYPTION_CONFIG.mode,
        padding: ENCRYPTION_CONFIG.padding
      });
      
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Decryption failed:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Create searchable hash for encrypted fields
   * Uses HMAC-SHA256 for consistent, searchable hashes
   */
  static createSearchableHash(plaintext: string, field: string): SearchableHash {
    const hmac = CryptoJS.HmacSHA256(plaintext.toLowerCase().trim(), ENCRYPTION_KEY + field);
    return {
      hash: hmac.toString(),
      field
    };
  }

  /**
   * Verify if plaintext matches a searchable hash
   */
  static verifySearchableHash(plaintext: string, field: string, hash: string): boolean {
    const computedHash = this.createSearchableHash(plaintext, field);
    return computedHash.hash === hash;
  }

  /**
   * Simple string encryption (returns base64 encoded string for easier storage)
   */
  static encryptString(plaintext: string): string {
    const encrypted = this.encrypt(plaintext);
    return JSON.stringify(encrypted);
  }

  /**
   * Simple string decryption (from base64 encoded string)
   */
  static decryptString(encryptedString: string): string {
    const encryptedData = JSON.parse(encryptedString) as EncryptedData;
    return this.decrypt(encryptedData);
  }

  /**
   * Simple hash function for searchable fields
   */
  static hash(plaintext: string): string {
    const hmac = CryptoJS.HmacSHA256(plaintext.toLowerCase().trim(), ENCRYPTION_KEY);
    return hmac.toString();
  }

  /**
   * Encrypt patient data with searchable hashes
   */
  static encryptPatientData(patientData: any) {
    const encryptedData: any = { ...patientData };
    
    // Fields that need encryption
    const sensitiveFields = [
      'firstName', 'lastName', 'ssn', 'dateOfBirth', 
      'email', 'phone', 'address', 'medicalHistory', 
      'allergies', 'currentMedications'
    ];
    
    // Fields that need searchable hashes
    const searchableFields = ['firstName', 'lastName', 'ssn', 'dateOfBirth'];
    
    sensitiveFields.forEach(field => {
      if (patientData[field]) {
        if (typeof patientData[field] === 'object') {
          // Handle nested objects (like address)
          encryptedData[`${field}_encrypted`] = this.encrypt(JSON.stringify(patientData[field]));
        } else {
          encryptedData[`${field}_encrypted`] = this.encrypt(patientData[field]);
        }
        delete encryptedData[field]; // Remove plaintext
      }
    });
    
    // Create searchable hashes
    searchableFields.forEach(field => {
      if (patientData[field]) {
        const hashData = this.createSearchableHash(patientData[field], field);
        encryptedData[`${field}_hash`] = hashData.hash;
      }
    });
    
    return encryptedData;
  }

  /**
   * Decrypt patient data for display
   */
  static decryptPatientData(encryptedPatientData: any) {
    const decryptedData: any = { ...encryptedPatientData };
    
    // Find all encrypted fields
    Object.keys(encryptedPatientData).forEach(key => {
      if (key.endsWith('_encrypted')) {
        const originalField = key.replace('_encrypted', '');
        try {
          const decryptedValue = this.decrypt(encryptedPatientData[key]);
          
          // Try to parse as JSON for nested objects
          try {
            decryptedData[originalField] = JSON.parse(decryptedValue);
          } catch {
            decryptedData[originalField] = decryptedValue;
          }
          
          delete decryptedData[key]; // Remove encrypted version
        } catch (error) {
          console.error(`Failed to decrypt field ${originalField}:`, error);
        }
      }
    });
    
    return decryptedData;
  }

  /**
   * Search encrypted patient data
   */
  static searchPatients(patients: any[], searchTerm: string, searchField: string): any[] {
    const searchHash = this.createSearchableHash(searchTerm, searchField);
    return patients.filter(patient => 
      patient[`${searchField}_hash`] === searchHash.hash
    );
  }

  /**
   * Validate encryption integrity
   */
  static validateEncryption(original: string, encrypted: EncryptedData): boolean {
    try {
      const decrypted = this.decrypt(encrypted);
      return original === decrypted;
    } catch {
      return false;
    }
  }

  /**
   * Key rotation utility (for future implementation)
   */
  static rotateEncryptionKey(data: EncryptedData, newKey: string): EncryptedData {
    // Decrypt with old key
    const plaintext = this.decrypt(data);
    
    // Temporarily store old key
    const oldKey = ENCRYPTION_KEY;
    
    // Use new key for encryption
    // In production, this would be handled more securely
    const newEncrypted = this.encrypt(plaintext);
    
    return newEncrypted;
  }
}

// Audit logging for encryption operations
export class EncryptionAuditLogger {
  static logEncryption(operation: string, field: string, userId?: string) {
    console.log(`ENCRYPTION AUDIT: ${operation} - Field: ${field} - User: ${userId || 'system'} - Time: ${new Date().toISOString()}`);
  }
}

// Export singleton instance
export const encryptionService = new EncryptionService();
