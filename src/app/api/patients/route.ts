// filepath: src/app/api/patients/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Patient, IPatientSensitive } from '@/models/Patient';
import { SecurityMiddleware } from '@/lib/middleware';
import { createPatientSchema, searchPatientsSchema } from '@/lib/validation';
import { auditLogger } from '@/lib/audit';
import { getServerSession } from 'next-auth/next';

// GET /api/patients - List patients with search functionality
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status') || 'active';

    // Validate search parameters
    const validation = searchPatientsSchema.safeParse({
      search,
      page,
      limit,
      status,
    });

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid search parameters', details: validation.error.issues },
        { status: 400 }
      );
    }

    // Build query
    const query: any = { status };

    // If search is provided, we need to search by hashed values
    if (search) {
      // This is a simplified search - in production, you might want more sophisticated search
      const searchLower = search.toLowerCase().trim();
      
      // Try different search strategies
      const searchQueries = [];
      
      // Search by potential first name
      searchQueries.push({ 'searchHashes.firstNameHash': { $regex: searchLower } });
      
      // Search by potential last name
      searchQueries.push({ 'searchHashes.lastNameHash': { $regex: searchLower } });
      
      // Search by potential full name
      searchQueries.push({ 'searchHashes.fullNameHash': { $regex: searchLower } });

      query.$or = searchQueries;
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute query
    // We need minimal decrypted fields (name + email) for UI list. We'll fetch encryptedData for page and decrypt server-side.
    const [patientsRaw, total] = await Promise.all([
      Patient.find(query)
        .select('+encryptedData')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Patient.countDocuments(query),
    ]);

    // Dynamic import to avoid circular issues
    const { EncryptionService } = await import('@/lib/encryption');

    const patients = patientsRaw.map(p => {
      let name: string | undefined = undefined;
      let email: string | undefined = undefined;
      try {
        if (p.encryptedData) {
          const decrypted = EncryptionService.decryptString(p.encryptedData as any);
            const parsed = JSON.parse(decrypted);
            name = `${parsed.firstName || ''} ${parsed.lastName || ''}`.trim();
            email = parsed.email;
        }
      } catch (e) {
        // Continue without decrypted fields; audit logged below
      }
      return { ...p, name, email };
    });

    // Update last accessed for audit trail
    await Patient.updateMany(
      { _id: { $in: patients.map(p => p._id) } },
      { 
        lastAccessedAt: new Date(),
        lastAccessedBy: session.user.id,
      }
    );

    // Log audit event
    await auditLogger.logSecurityEvent(
      session.user.id,
      'PATIENT_LIST_ACCESSED',
      request,
      {
        searchQuery: search,
        resultCount: patients.length,
        page,
        limit,
      }
    );

    return NextResponse.json({
      patients: patients.map(patient => ({
        id: patient._id,
        name: patient.name,
        email: patient.email,
        dateOfBirth: patient.dateOfBirth,
        gender: patient.gender,
        status: patient.status,
        createdAt: patient.createdAt,
        updatedAt: patient.updatedAt,
        lastAccessedAt: patient.lastAccessedAt,
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error('Error listing patients:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/patients - Create new patient
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const body = await request.json();
    
    // Validate input data
    const validation = createPatientSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid patient data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const patientData = validation.data;

    // Check for existing patient by email
    const existingPatient = await Patient.findByEmail(patientData.email);
    if (existingPatient) {
      return NextResponse.json(
        { error: 'Patient with this email already exists' },
        { status: 409 }
      );
    }

    // Check for existing patient by SSN
    const existingSSN = await Patient.findBySSN(patientData.ssn);
    if (existingSSN) {
      return NextResponse.json(
        { error: 'Patient with this SSN already exists' },
        { status: 409 }
      );
    }

    // Create new patient
    const patient = new Patient({
      dateOfBirth: new Date(patientData.dateOfBirth),
      gender: patientData.gender,
      status: 'active',
      createdBy: session.user.id,
      updatedBy: session.user.id,
      lastAccessedBy: session.user.id,
    });

    // Set sensitive data (this will encrypt and create hashes)
    const sensitiveData: IPatientSensitive = {
      firstName: patientData.firstName,
      lastName: patientData.lastName,
      email: patientData.email,
      phoneNumber: patientData.phoneNumber,
      address: patientData.address,
      ssn: patientData.ssn,
      medicalRecordNumber: patientData.medicalRecordNumber,
      emergencyContactName: patientData.emergencyContactName || '',
      emergencyContactPhone: patientData.emergencyContactPhone || '',
      allergies: patientData.allergies || [],
      medications: patientData.medications || [],
      medicalHistory: patientData.medicalHistory || '',
      insuranceProvider: patientData.insuranceProvider || '',
      insurancePolicyNumber: patientData.insurancePolicyNumber || '',
      notes: patientData.notes || '',
    };

    patient.setSensitiveData(sensitiveData);

    // Save patient
    await patient.save();

    // Log audit event
    await auditLogger.logSecurityEvent(
      session.user.id,
      'PATIENT_CREATED',
      request,
      {
        patientId: patient._id,
        hashedEmail: patient.searchHashes.emailHash,
      }
    );

    return NextResponse.json(
      {
        message: 'Patient created successfully',
        patient: {
          id: patient._id,
          dateOfBirth: patient.dateOfBirth,
          gender: patient.gender,
          status: patient.status,
          createdAt: patient.createdAt,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Error creating patient:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
