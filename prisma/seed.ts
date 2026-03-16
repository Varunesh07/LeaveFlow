import {
  PrismaClient,
  Role,
  LeaveType,
  LeaveStatus,
  ApprovalDecision,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const password_hash = await bcrypt.hash('password123', 10);

  // ─── CLEANUP REQUESTS RELATED DATA ───────────────────────────────
  await prisma.approvalEvent.deleteMany();
  await prisma.signature.deleteMany();
  await prisma.document.deleteMany();
  await prisma.leaveRequest.deleteMany();

  // ─── TOP LEVEL MANAGERS ───────────────────────────────────────────
  const topManagerC1 = await prisma.user.upsert({
    where: { email: 'c1@company.com' },
    update: {
      name: 'Top Manager C1',
      password_hash,
      role: Role.MANAGER,
      manager_id: null,
    },
    create: {
      name: 'Top Manager C1',
      email: 'c1@company.com',
      password_hash,
      role: Role.MANAGER,
      manager_id: null,
    },
  });

  const topManagerC2 = await prisma.user.upsert({
    where: { email: 'c2@company.com' },
    update: {
      name: 'Top Manager C2',
      password_hash,
      role: Role.MANAGER,
      manager_id: null,
    },
    create: {
      name: 'Top Manager C2',
      email: 'c2@company.com',
      password_hash,
      role: Role.MANAGER,
      manager_id: null,
    },
  });

  // ─── MID LEVEL MANAGERS (B) ───────────────────────────────────────
  const managerB1 = await prisma.user.upsert({
    where: { email: 'b1@company.com' },
    update: {
      name: 'Manager B1',
      password_hash,
      role: Role.MANAGER,
      manager_id: topManagerC1.id,
    },
    create: {
      name: 'Manager B1',
      email: 'b1@company.com',
      password_hash,
      role: Role.MANAGER,
      manager_id: topManagerC1.id,
    },
  });

  const managerB2 = await prisma.user.upsert({
    where: { email: 'b2@company.com' },
    update: {
      name: 'Manager B2',
      password_hash,
      role: Role.MANAGER,
      manager_id: topManagerC2.id,
    },
    create: {
      name: 'Manager B2',
      email: 'b2@company.com',
      password_hash,
      role: Role.MANAGER,
      manager_id: topManagerC2.id,
    },
  });

  // ─── LOW LEVEL MANAGERS (A) ───────────────────────────────────────
  const managerA1 = await prisma.user.upsert({
    where: { email: 'a1@company.com' },
    update: {
      name: 'Manager A1',
      password_hash,
      role: Role.MANAGER,
      manager_id: managerB1.id,
    },
    create: {
      name: 'Manager A1',
      email: 'a1@company.com',
      password_hash,
      role: Role.MANAGER,
      manager_id: managerB1.id,
    },
  });

  const managerA2 = await prisma.user.upsert({
    where: { email: 'a2@company.com' },
    update: {
      name: 'Manager A2',
      password_hash,
      role: Role.MANAGER,
      manager_id: managerB2.id,
    },
    create: {
      name: 'Manager A2',
      email: 'a2@company.com',
      password_hash,
      role: Role.MANAGER,
      manager_id: managerB2.id,
    },
  });

  // ─── EMPLOYEES ────────────────────────────────────────────────────
  const emp1 = await prisma.user.upsert({
    where: { email: 'emp1@company.com' },
    update: {
      name: 'Employee 1',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA1.id,
    },
    create: {
      name: 'Employee 1',
      email: 'emp1@company.com',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA1.id,
    },
  });

  const emp2 = await prisma.user.upsert({
    where: { email: 'emp2@company.com' },
    update: {
      name: 'Employee 2',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA1.id,
    },
    create: {
      name: 'Employee 2',
      email: 'emp2@company.com',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA1.id,
    },
  });

  const emp3 = await prisma.user.upsert({
    where: { email: 'emp3@company.com' },
    update: {
      name: 'Employee 3',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA1.id,
    },
    create: {
      name: 'Employee 3',
      email: 'emp3@company.com',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA1.id,
    },
  });

  const emp4 = await prisma.user.upsert({
    where: { email: 'emp4@company.com' },
    update: {
      name: 'Employee 4',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA2.id,
    },
    create: {
      name: 'Employee 4',
      email: 'emp4@company.com',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA2.id,
    },
  });

  const emp5 = await prisma.user.upsert({
    where: { email: 'emp5@company.com' },
    update: {
      name: 'Employee 5',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA2.id,
    },
    create: {
      name: 'Employee 5',
      email: 'emp5@company.com',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA2.id,
    },
  });

  const emp6 = await prisma.user.upsert({
    where: { email: 'emp6@company.com' },
    update: {
      name: 'Employee 6',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA2.id,
    },
    create: {
      name: 'Employee 6',
      email: 'emp6@company.com',
      password_hash,
      role: Role.EMPLOYEE,
      manager_id: managerA2.id,
    },
  });

  // ─── HRs ──────────────────────────────────────────────────────────
  const hr1 = await prisma.user.upsert({
    where: { email: 'hr1@company.com' },
    update: { name: 'HR 1', password_hash, role: Role.HR, manager_id: null },
    create: {
      name: 'HR 1',
      email: 'hr1@company.com',
      password_hash,
      role: Role.HR,
      manager_id: null,
    },
  });

  const hr2 = await prisma.user.upsert({
    where: { email: 'hr2@company.com' },
    update: { name: 'HR 2', password_hash, role: Role.HR, manager_id: null },
    create: {
      name: 'HR 2',
      email: 'hr2@company.com',
      password_hash,
      role: Role.HR,
      manager_id: null,
    },
  });

  await prisma.user.upsert({
    where: { email: 'hr3@company.com' },
    update: { name: 'HR 3', password_hash, role: Role.HR, manager_id: null },
    create: {
      name: 'HR 3',
      email: 'hr3@company.com',
      password_hash,
      role: Role.HR,
      manager_id: null,
    },
  });

  // ─── LEAVE BALANCES (2026) ────────────────────────────────────────
  const allUsers = [
    topManagerC1,
    topManagerC2,
    managerB1,
    managerB2,
    managerA1,
    managerA2,
    emp1,
    emp2,
    emp3,
    emp4,
    emp5,
    emp6,
    hr1,
    hr2,
  ];

  for (const user of allUsers) {
    await prisma.leaveBalance.upsert({
      where: { employee_id_year: { employee_id: user.id, year: 2026 } },
      update: { total_allocated: 20 },
      create: {
        employee_id: user.id,
        year: 2026,
        total_allocated: 20,
        total_used: 0,
      },
    });
  }

  // ─── 1. PENDING_MANAGER ───────────────────────────────────────────
  const req1 = await prisma.leaveRequest.create({
    data: {
      employee_id: emp1.id,
      type: LeaveType.VACATION,
      start_date: new Date('2026-06-01'),
      end_date: new Date('2026-06-05'),
      reason: 'Family vacation',
      status: LeaveStatus.PENDING_MANAGER,
      current_document_version: 0,
    },
  });
  await prisma.approvalEvent.create({
    data: {
      request_id: req1.id,
      actor_id: emp1.id,
      decision: ApprovalDecision.SUBMITTED,
      comment: null,
    },
  });

  // ─── 2. PENDING_HR ────────────────────────────────────────────────
  const req2 = await prisma.leaveRequest.create({
    data: {
      employee_id: emp2.id,
      type: LeaveType.VACATION,
      start_date: new Date('2026-07-10'),
      end_date: new Date('2026-07-15'),
      reason: 'Personal trip',
      status: LeaveStatus.PENDING_HR,
      current_document_version: 0,
    },
  });
  await prisma.approvalEvent.createMany({
    data: [
      {
        request_id: req2.id,
        actor_id: emp2.id,
        decision: ApprovalDecision.SUBMITTED,
        comment: null,
      },
      {
        request_id: req2.id,
        actor_id: managerA1.id,
        decision: ApprovalDecision.APPROVED,
        comment: null,
      },
    ],
  });

  // ─── 3. APPROVED ──────────────────────────────────────────────────
  const req3 = await prisma.leaveRequest.create({
    data: {
      employee_id: emp3.id,
      type: LeaveType.VACATION,
      start_date: new Date('2026-05-01'),
      end_date: new Date('2026-05-03'),
      reason: 'Rest days',
      status: LeaveStatus.APPROVED,
      current_document_version: 0,
    },
  });
  await prisma.approvalEvent.createMany({
    data: [
      {
        request_id: req3.id,
        actor_id: emp3.id,
        decision: ApprovalDecision.SUBMITTED,
        comment: null,
      },
      {
        request_id: req3.id,
        actor_id: managerA1.id,
        decision: ApprovalDecision.APPROVED,
        comment: null,
      },
      {
        request_id: req3.id,
        actor_id: hr1.id,
        decision: ApprovalDecision.APPROVED,
        comment: null,
      },
    ],
  });
  await prisma.leaveBalance.update({
    where: { employee_id_year: { employee_id: emp3.id, year: 2026 } },
    data: { total_used: 3 },
  });

  // ─── 4. REJECTED ──────────────────────────────────────────────────
  const req4 = await prisma.leaveRequest.create({
    data: {
      employee_id: emp4.id,
      type: LeaveType.EMERGENCY,
      start_date: new Date('2026-04-10'),
      end_date: new Date('2026-04-12'),
      reason: 'Medical emergency',
      status: LeaveStatus.REJECTED,
      current_document_version: 1,
    },
  });
  await prisma.document.create({
    data: {
      request_id: req4.id,
      version: 1,
      filename: 'uploads/documents/emp4_medical.pdf',
    },
  });
  await prisma.signature.create({
    data: {
      request_id: req4.id,
      document_version: 1,
      signer_id: emp4.id,
      signature_filename: 'uploads/signatures/emp4_sig_v1.png',
      is_valid: true,
    },
  });
  await prisma.approvalEvent.createMany({
    data: [
      {
        request_id: req4.id,
        actor_id: emp4.id,
        decision: ApprovalDecision.SUBMITTED,
        comment: null,
      },
      {
        request_id: req4.id,
        actor_id: managerA2.id,
        decision: ApprovalDecision.APPROVED,
        comment: null,
      },
      {
        request_id: req4.id,
        actor_id: hr2.id,
        decision: ApprovalDecision.REJECTED,
        comment: 'Insufficient documentation',
      },
    ],
  });

  // ─── 5. RETURNED ──────────────────────────────────────────────────
  const req5 = await prisma.leaveRequest.create({
    data: {
      employee_id: emp5.id,
      type: LeaveType.EMERGENCY,
      start_date: new Date('2026-08-01'),
      end_date: new Date('2026-08-03'),
      reason: 'Family emergency',
      status: LeaveStatus.RETURNED,
      current_document_version: 1,
    },
  });
  await prisma.document.create({
    data: {
      request_id: req5.id,
      version: 1,
      filename: 'uploads/documents/emp5_emergency.pdf',
    },
  });
  await prisma.signature.create({
    data: {
      request_id: req5.id,
      document_version: 1,
      signer_id: emp5.id,
      signature_filename: 'uploads/signatures/emp5_sig_v1.png',
      is_valid: true,
    },
  });
  await prisma.approvalEvent.createMany({
    data: [
      {
        request_id: req5.id,
        actor_id: emp5.id,
        decision: ApprovalDecision.SUBMITTED,
        comment: null,
      },
      {
        request_id: req5.id,
        actor_id: managerA2.id,
        decision: ApprovalDecision.RETURNED,
        comment: 'Please attach proper documents',
      },
    ],
  });

  // ─── 6. RESUBMITTED AFTER RETURNED ───────────────────────────────
  const req6 = await prisma.leaveRequest.create({
    data: {
      employee_id: emp6.id,
      type: LeaveType.EMERGENCY,
      start_date: new Date('2026-09-05'),
      end_date: new Date('2026-09-07'),
      reason: 'Hospitalization',
      status: LeaveStatus.PENDING_MANAGER,
      current_document_version: 2,
    },
  });
  await prisma.document.create({
    data: {
      request_id: req6.id,
      version: 1,
      filename: 'uploads/documents/emp6_hospital_v1.pdf',
    },
  });
  await prisma.signature.create({
    data: {
      request_id: req6.id,
      document_version: 1,
      signer_id: emp6.id,
      signature_filename: 'uploads/signatures/emp6_sig_v1.png',
      is_valid: false,
    },
  });
  await prisma.document.create({
    data: {
      request_id: req6.id,
      version: 2,
      filename: 'uploads/documents/emp6_hospital_v2.pdf',
    },
  });
  await prisma.signature.create({
    data: {
      request_id: req6.id,
      document_version: 2,
      signer_id: emp6.id,
      signature_filename: 'uploads/signatures/emp6_sig_v2.png',
      is_valid: true,
    },
  });
  await prisma.approvalEvent.createMany({
    data: [
      {
        request_id: req6.id,
        actor_id: emp6.id,
        decision: ApprovalDecision.SUBMITTED,
        comment: null,
      },
      {
        request_id: req6.id,
        actor_id: managerA2.id,
        decision: ApprovalDecision.RETURNED,
        comment: 'Need clearer documents',
      },
      {
        request_id: req6.id,
        actor_id: emp6.id,
        decision: ApprovalDecision.RESUBMITTED,
        comment: null,
      },
    ],
  });

  console.log('✅ Seed completed successfully');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
