import { NextRequest, NextResponse } from "next/server";
import { checkAccess, companyFilter, MIN_PASSWORD_LENGTH, userWriteError } from "@/lib/rbac";
import { cachedMasterRead } from "@/lib/cache/master-cache";
import { createAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { seatLimitError } from "@/lib/platform/seats";
import { invalidateMasters } from "@/lib/cache/master-cache";
import bcrypt from "bcryptjs";

export async function GET(request: NextRequest) {
  try {
    const { authorized, response, companyId } = await checkAccess("masters", "read");
    if (!authorized) return response!;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";

    const where: any = { ...companyFilter(companyId) };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { employeeCode: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const raw = await cachedMasterRead({
      tag: "employees",
      companyId,
      skipCache: Boolean(search),
      read: () =>
        prisma.employeeMaster.findMany({
          where,
          include: {
            linkedUser: { select: { id: true, name: true, email: true, role: true } },
          },
          orderBy: { name: "asc" },
        }),
    });

    const employees = raw.map((e) => ({
      id: e.id,
      code: e.employeeCode,
      name: e.name,
      department: e.department,
      designation: e.designation,
      email: e.email,
      mobile: e.mobile,
      userId: e.linkedUserId,
      user: e.linkedUser,
      role: e.linkedUser?.role || null,
      moduleAccess: e.moduleAccess ? (() => { try { return JSON.parse(e.moduleAccess!); } catch { return []; } })() : [],
      isActive: e.isActive,
      createdAt: e.createdAt,
      updatedAt: e.updatedAt,
    }));

    return NextResponse.json({ employees });
  } catch (error) {
    console.error("Error fetching employees:", error);
    return NextResponse.json(
      { error: "Failed to fetch employees" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("masters", "write");
    if (!authorized) return response!;

    const body = await request.json();

    if (!body.name) {
      return NextResponse.json({ error: "Employee name is required" }, { status: 400 });
    }
    if (!body.email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }
    if (!body.password || body.password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` }, { status: 400 });
    }
    // Derive system role from department name; default to SALES
    const DEPT_ROLE_MAP: Record<string, string> = {
      purchase: "PURCHASE",
      quality: "QC",
      warehouse: "STORES",
      stores: "STORES",
      accounts: "ACCOUNTS",
      finance: "ACCOUNTS",
      management: "MANAGEMENT",
      admin: "ADMIN",
    };
    const deptKey = (body.department || "").toLowerCase().trim();
    const derivedRole = body.role || DEPT_ROLE_MAP[deptKey] || "SALES";
    const roleError = userWriteError(session.user?.role, null, derivedRole);
    if (roleError) {
      return NextResponse.json({ error: roleError }, { status: 403 });
    }

    // Creating an employee creates a login, so it uses a seat of the plan.
    const seatError = await seatLimitError(companyId);
    if (seatError) {
      return NextResponse.json({ error: seatError }, { status: 403 });
    }

    // Check if email already exists as a user
    const existingUser = await prisma.user.findUnique({ where: { email: body.email } });
    if (existingUser) {
      return NextResponse.json({ error: "A user with this email already exists" }, { status: 400 });
    }

    // Auto-generate employee code (scoped to company)
    const count = await prisma.employeeMaster.count({
      where: { ...companyFilter(companyId) },
    });
    const employeeCode = `EMP${(count + 1).toString().padStart(4, "0")}`;

    // Hash password and create user account
    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        passwordHash,
        role: derivedRole,
        phone: body.mobile || null,
        companyId: companyId || null,
      },
    });

    // Create employee linked to the new user
    const employee = await prisma.employeeMaster.create({
      data: {
        companyId,
        employeeCode,
        name: body.name,
        department: body.department || null,
        designation: body.designation || null,
        email: body.email,
        mobile: body.mobile || null,
        linkedUserId: user.id,
        moduleAccess: Array.isArray(body.moduleAccess) ? JSON.stringify(body.moduleAccess) : "[]",
        isActive: true,
      },
      include: {
        linkedUser: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    await createAuditLog({
      tableName: "EmployeeMaster",
      recordId: employee.id,
      action: "CREATE",
      userId: session.user?.id,
      companyId,
    });
invalidateMasters("employees");

    return NextResponse.json(employee, { status: 201 });
  } catch (error) {
    console.error("Error creating employee:", error);
    return NextResponse.json(
      { error: "Failed to create employee" },
      { status: 500 }
    );
  }
}
