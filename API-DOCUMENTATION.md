# 🔌 **MedFlow EHR - API Documentation**

## **Security API Reference**

Complete documentation for all security-related API endpoints in the MedFlow EHR system.

---

## **🔐 Authentication APIs**

### **1. Multi-Factor Authentication Setup**

#### **Generate MFA Secret**
```http
POST /api/auth/mfa/setup
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "userId": "user123"
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "secret": "JBSWY3DPEHPK3PXP",
  "qrCodeUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "backupCodes": [
    "12345-67890",
    "23456-78901",
    "34567-89012"
  ]
}
```

**Response (Error - 400)**:
```json
{
  "success": false,
  "error": "User already has MFA enabled"
}
```

#### **Verify MFA Setup**
```http
POST /api/auth/mfa/verify-setup
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "userId": "user123",
  "token": "123456"
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "message": "MFA setup completed successfully"
}
```

#### **Verify MFA During Login**
```http
POST /api/auth/mfa/verify
Content-Type: application/json

{
  "userId": "user123",
  "token": "123456"
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "jwt": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user123",
    "email": "doctor@medflow.com",
    "role": "doctor"
  }
}
```

**Response (Error - 401)**:
```json
{
  "success": false,
  "error": "Invalid MFA token",
  "attemptsRemaining": 2
}
```

#### **Disable MFA**
```http
DELETE /api/auth/mfa/disable
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "userId": "user123",
  "currentPassword": "userPassword123"
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "message": "MFA disabled successfully"
}
```

---

## **🛡️ Role-Based Access Control (RBAC)**

### **2. Permission Management**

#### **Check User Permissions**
```http
GET /api/auth/permissions?userId=user123&resource=patients&action=read
Authorization: Bearer <jwt_token>
```

**Response (Allowed - 200)**:
```json
{
  "allowed": true,
  "role": "doctor",
  "permissions": ["patients:read", "patients:write", "records:read"]
}
```

**Response (Denied - 403)**:
```json
{
  "allowed": false,
  "error": "Insufficient permissions",
  "required": "patients:read",
  "userRole": "receptionist"
}
```

#### **Get User Role Information**
```http
GET /api/auth/role/user123
Authorization: Bearer <jwt_token>
```

**Response (Success - 200)**:
```json
{
  "userId": "user123",
  "role": "doctor",
  "permissions": [
    "patients:read",
    "patients:write",
    "patients:delete",
    "records:read",
    "records:write",
    "prescriptions:write"
  ],
  "restrictions": {
    "departmentAccess": ["cardiology", "general"],
    "shiftAccess": ["day", "evening"]
  }
}
```

#### **Update User Role** (Admin Only)
```http
PUT /api/auth/role/update
Authorization: Bearer <admin_jwt_token>
Content-Type: application/json

{
  "userId": "user123",
  "newRole": "head_nurse",
  "reason": "Promotion to department head"
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "message": "Role updated successfully",
  "auditId": "audit_789"
}
```

---

## **🔍 Security Testing & Validation**

### **3. Security Test Endpoints**

#### **Test Encryption/Decryption**
```http
POST /api/test/security/encryption
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "testData": "Patient John Doe has condition X"
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "original": "Patient John Doe has condition X",
  "encrypted": "a1b2c3d4e5f6...",
  "decrypted": "Patient John Doe has condition X",
  "encryptionTime": "2ms",
  "decryptionTime": "1ms"
}
```

#### **Test Search Functionality**
```http
POST /api/test/security/search
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "searchTerm": "John",
  "testPatients": [
    {
      "firstName": "John",
      "lastName": "Doe",
      "condition": "Diabetes"
    },
    {
      "firstName": "Jane",
      "lastName": "Smith", 
      "condition": "Hypertension"
    }
  ]
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "searchTerm": "John",
  "results": [
    {
      "firstName": "John",
      "lastName": "Doe",
      "condition": "Diabetes",
      "matchField": "firstName"
    }
  ],
  "searchTime": "1ms",
  "totalPatients": 2,
  "foundMatches": 1
}
```

#### **Validate MFA Token**
```http
POST /api/test/security/mfa-validate
Content-Type: application/json

{
  "secret": "JBSWY3DPEHPK3PXP",
  "token": "123456"
}
```

**Response (Valid - 200)**:
```json
{
  "valid": true,
  "timeRemaining": 25,
  "drift": 0
}
```

**Response (Invalid - 400)**:
```json
{
  "valid": false,
  "error": "Token expired or invalid",
  "timeRemaining": 0
}
```

---

## **📊 Secure Patient Data**

### **4. Patient Management with Encryption**

#### **Create Encrypted Patient Record**
```http
POST /api/secure/patients
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1985-06-15",
  "ssn": "123-45-6789",
  "medicalHistory": "Diabetes Type 2, Hypertension",
  "medications": ["Metformin", "Lisinopril"],
  "allergies": ["Penicillin"]
}
```

**Response (Success - 201)**:
```json
{
  "success": true,
  "patientId": "patient_456",
  "encrypted": true,
  "message": "Patient record created and encrypted",
  "auditId": "audit_123"
}
```

#### **Search Encrypted Patient Records**
```http
GET /api/secure/patients/search?term=John&field=firstName
Authorization: Bearer <jwt_token>
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "results": [
    {
      "id": "patient_456",
      "firstName": "John",
      "lastName": "Doe",
      "dateOfBirth": "1985-06-15",
      "lastVisit": "2024-01-15",
      "encrypted": true
    }
  ],
  "searchTime": "2ms",
  "total": 1
}
```

#### **Get Decrypted Patient Details**
```http
GET /api/secure/patients/patient_456
Authorization: Bearer <jwt_token>
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "patient": {
    "id": "patient_456",
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": "1985-06-15",
    "ssn": "***-**-6789",
    "medicalHistory": "Diabetes Type 2, Hypertension",
    "medications": ["Metformin", "Lisinopril"],
    "allergies": ["Penicillin"],
    "lastAccessed": "2024-01-20T10:30:00Z"
  },
  "auditId": "audit_124"
}
```

#### **Update Patient Record**
```http
PUT /api/secure/patients/patient_456
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "medications": ["Metformin", "Lisinopril", "Aspirin"],
  "lastVisit": "2024-01-20",
  "notes": "Added aspirin for cardiovascular protection"
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "message": "Patient record updated and re-encrypted",
  "changes": ["medications", "lastVisit", "notes"],
  "auditId": "audit_125"
}
```

---

## **📋 Audit & Logging**

### **5. Audit Trail Access**

#### **Get User Audit Log**
```http
GET /api/audit/user/user123?startDate=2024-01-01&endDate=2024-01-31
Authorization: Bearer <jwt_token>
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "logs": [
    {
      "id": "audit_123",
      "timestamp": "2024-01-20T10:30:00Z",
      "userId": "user123",
      "action": "patient_access",
      "resource": "patient_456",
      "details": "Viewed patient record",
      "ipAddress": "192.168.1.100",
      "userAgent": "Mozilla/5.0..."
    },
    {
      "id": "audit_124",
      "timestamp": "2024-01-20T10:35:00Z",
      "userId": "user123",
      "action": "patient_update",
      "resource": "patient_456",
      "details": "Updated medications",
      "ipAddress": "192.168.1.100",
      "userAgent": "Mozilla/5.0..."
    }
  ],
  "total": 2,
  "dateRange": {
    "start": "2024-01-01",
    "end": "2024-01-31"
  }
}
```

#### **Get Patient Access Log**
```http
GET /api/audit/patient/patient_456
Authorization: Bearer <jwt_token>
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "patientId": "patient_456",
  "accessLog": [
    {
      "timestamp": "2024-01-20T10:30:00Z",
      "userId": "user123",
      "userName": "Dr. Smith",
      "action": "view",
      "ipAddress": "192.168.1.100"
    },
    {
      "timestamp": "2024-01-19T14:15:00Z",
      "userId": "user456",
      "userName": "Nurse Johnson",
      "action": "update",
      "changes": ["vitals", "notes"],
      "ipAddress": "192.168.1.105"
    }
  ],
  "total": 2
}
```

---

## **⚡ Rate Limiting & Security Headers**

### **6. Rate Limiting Information**

#### **Check Rate Limit Status**
```http
GET /api/auth/rate-limit-status
Authorization: Bearer <jwt_token>
```

**Response (Success - 200)**:
```json
{
  "remaining": 95,
  "limit": 100,
  "resetTime": "2024-01-20T11:00:00Z",
  "windowMs": 900000
}
```

**Response (Rate Limited - 429)**:
```json
{
  "error": "Too many requests",
  "retryAfter": 300,
  "limit": 100,
  "resetTime": "2024-01-20T11:00:00Z"
}
```

---

## **🧪 Testing Examples with curl**

### **Quick Test Commands**

#### **Test MFA Setup**:
```bash
curl -X POST http://localhost:3000/api/auth/mfa/setup \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"userId": "test123"}'
```

#### **Test RBAC Permissions**:
```bash
curl -X GET "http://localhost:3000/api/auth/permissions?userId=test123&resource=patients&action=read" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### **Test Encryption**:
```bash
curl -X POST http://localhost:3000/api/test/security/encryption \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"testData": "Sensitive patient information"}'
```

#### **Test Search**:
```bash
curl -X POST http://localhost:3000/api/test/security/search \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "searchTerm": "John",
    "testPatients": [
      {"firstName": "John", "lastName": "Doe"},
      {"firstName": "Jane", "lastName": "Smith"}
    ]
  }'
```

---

## **🔒 Security Headers**

### **Automatic Security Headers**

All API responses include these security headers:

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

---

## **⚠️ Error Codes Reference**

| Code | Error Type | Description |
|------|-----------|-------------|
| **400** | Bad Request | Invalid input data or malformed request |
| **401** | Unauthorized | Invalid or missing authentication token |
| **403** | Forbidden | Insufficient permissions for requested action |
| **404** | Not Found | Requested resource does not exist |
| **409** | Conflict | Resource already exists or conflicting state |
| **429** | Too Many Requests | Rate limit exceeded |
| **500** | Internal Server Error | Server-side error occurred |

### **Common Error Response Format**:
```json
{
  "success": false,
  "error": "Descriptive error message",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-20T10:30:00Z",
  "requestId": "req_123456"
}
```

---

## **🚀 Getting Started**

1. **Start the development server**:
   ```bash
   npm run dev
   ```

2. **Access the security test page**:
   ```
   http://localhost:3000/security-test
   ```

3. **Test all endpoints interactively**:
   ```
   http://localhost:3000/secure-patients
   ```

4. **View audit logs**:
   ```
   Check browser console for audit trail entries
   ```

This API documentation provides comprehensive testing capabilities for all security features in the MedFlow EHR system.
