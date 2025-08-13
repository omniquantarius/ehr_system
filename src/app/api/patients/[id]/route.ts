// filepath: src/app/api/patients/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Patient, IPatientSensitive } from '@/models/Patient';
import { updatePatientSchema } from '@/lib/validation';
import { auditLogger } from '@/lib/audit';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';

// GET /api/patients/[id] - Get specific patient with decrypted data
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid patient ID' }, { status: 400 });
    }

    // Find patient and include encrypted data for decryption
    const patient = await Patient.findById(id).select('+encryptedData');
    
    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    // Update last accessed
    patient.lastAccessedAt = new Date();
    patient.lastAccessedBy = session.user.id;
    await patient.save();

    // Decrypt sensitive data
    let sensitiveData: IPatientSensitive | null = null;
    try {
      sensitiveData = patient.getSensitiveData();
    } catch (error) {
      console.error('Error decrypting patient data:', error);
      await auditLogger.logSecurityEvent(
        session.user.id,
        'PATIENT_DECRYPTION_FAILED',
        request,
        { patientId: id, error: 'Decryption failed' }
      );
      return NextResponse.json(
        { error: 'Unable to decrypt patient data' },
        { status: 500 }
      );
    }

    // Log audit event
    await auditLogger.logSecurityEvent(
      session.user.id,
      'PATIENT_ACCESSED',
      request,
      {
        patientId: id,
        hashedEmail: patient.searchHashes.emailHash,
      }
    );

    return NextResponse.json({
      patient: {
        id: patient._id,
        ...sensitiveData,
        dateOfBirth: patient.dateOfBirth,
        gender: patient.gender,
        status: patient.status,
        createdAt: patient.createdAt,
        updatedAt: patient.updatedAt,
        lastAccessedAt: patient.lastAccessedAt,
      },
    });

  } catch (error) {
    console.error('Error retrieving patient:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/patients/[id] - Update specific patient
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid patient ID' }, { status: 400 });
    }

    const body = await request.json();
    
    // Validate input data
    const validation = updatePatientSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid patient data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const updateData = validation.data;

    // Find existing patient
    const patient = await Patient.findById(id).select('+encryptedData');
    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    // Get current sensitive data for merging
    let currentSensitiveData: IPatientSensitive;
    try {
      currentSensitiveData = patient.getSensitiveData();
    } catch (error) {
      console.error('Error decrypting existing patient data:', error);
      return NextResponse.json(
        { error: 'Unable to decrypt existing patient data' },
        { status: 500 }
      );
    }

    // Check for conflicts if email or SSN is being changed
    if (updateData.email && updateData.email !== currentSensitiveData.email) {
      const existingEmail = await Patient.findByEmail(updateData.email);
      if (existingEmail && (existingEmail as any)._id.toString() !== id) {
        return NextResponse.json(
          { error: 'Another patient with this email already exists' },
          { status: 409 }
        );
      }
    }

    if (updateData.ssn && updateData.ssn !== currentSensitiveData.ssn) {
      const existingSSN = await Patient.findBySSN(updateData.ssn);
      if (existingSSN && (existingSSN as any)._id.toString() !== id) {
        return NextResponse.json(
          { error: 'Another patient with this SSN already exists' },
          { status: 409 }
        );
      }
    }

    // Merge sensitive data
    const updatedSensitiveData: IPatientSensitive = {
      ...currentSensitiveData,
      ...updateData,
    };

    // Update non-sensitive fields
    if (updateData.dateOfBirth) {
      patient.dateOfBirth = new Date(updateData.dateOfBirth);
    }
    if (updateData.gender) {
      patient.gender = updateData.gender;
    }
    if (updateData.status) {
      patient.status = updateData.status;
    }

    // Update sensitive data (this will re-encrypt and update hashes)
    patient.setSensitiveData(updatedSensitiveData);
    
    // Update audit fields
    patient.updatedBy = session.user.id;
    patient.lastAccessedAt = new Date();
    patient.lastAccessedBy = session.user.id;

    // Save changes
    await patient.save();

    // Log audit event
    await auditLogger.logSecurityEvent(
      session.user.id,
      'PATIENT_UPDATED',
      request,
      {
        patientId: id,
        hashedEmail: patient.searchHashes.emailHash,
        fieldsUpdated: Object.keys(updateData),
      }
    );

    return NextResponse.json({
      message: 'Patient updated successfully',
      patient: {
        id: patient._id,
        dateOfBirth: patient.dateOfBirth,
        gender: patient.gender,
        status: patient.status,
        updatedAt: patient.updatedAt,
      },
    });

  } catch (error) {
    console.error('Error updating patient:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/patients/[id] - Soft delete patient (set status to inactive)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid patient ID' }, { status: 400 });
    }

    // Find and soft delete patient
    const patient = await Patient.findById(id);
    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    // Soft delete by setting status to inactive
    patient.status = 'inactive';
    patient.updatedBy = session.user.id;
    patient.lastAccessedAt = new Date();
    patient.lastAccessedBy = session.user.id;

    await patient.save();

    // Log audit event
    await auditLogger.logSecurityEvent(
      session.user.id,
      'PATIENT_DELETED',
      request,
      {
        patientId: id,
        hashedEmail: patient.searchHashes.emailHash,
        deleteType: 'soft_delete',
      }
    );

    return NextResponse.json({
      message: 'Patient deactivated successfully',
    });

  } catch (error) {
    console.error('Error deleting patient:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
