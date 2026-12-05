import { NextRequest, NextResponse } from "next/server";
import { checkAccess, companyFilter, MIN_PASSWORD_LENGTH, userWriteError } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { seatLimitError } from "@/lib/platform/seats";
import bcrypt from "bcryptjs";

export async function GET(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("admin", "read");
    if (!authorized) return response!;

    const userRole = session.user?.role;

    // ADMIN users only see users from their own company
    // SUPER_ADMIN sees users filtered by active company (or all if no company selected)
    const where: any = { ...companyFilter(companyId) };

    // ADMIN should not see SUPER_ADMIN users
    if (userRole === "ADMIN") {
      where.role = { not: "SUPER_ADMIN" };
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLogin: true,
        phone: true,
        companyId: true,
        createdAt: true,
        company: {
          select: { id: true, companyName: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("admin", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const { email, name, password, role, phone } = body;

    if (!email || !name || !password) {
      return NextResponse.json(
        { error: "Email, name, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` },
        { status: 400 }
      );
    }

    const userRole = session.user?.role;

    const roleError = userWriteError(userRole, null, role);
    if (roleError) {
      return NextResponse.json({ error: roleError }, { status: 403 });
    }

    // Every user belongs to a company. A user without one used to be created
    // when the super admin had not opened a company, and such a user could
    // read every customer's data. The super admin creates platform admins
    // through the setup route, never here.
    if (!companyId) {
      return NextResponse.json(
        {
          error:
            userRole === "SUPER_ADMIN"
              ? "Open a company from the console before adding its users."
              : "No company assigned. Contact your Super Admin.",
        },
        { status: 400 }
      );
    }

    // The company's plan may cap active users (set by the platform operator).
    const seatError = await seatLimitError(companyId);
    if (seatError) {
      return NextResponse.json({ error: seatError }, { status: 403 });
    }

    // Check for duplicate email
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: role || "SALES",
        phone: phone || null,
        companyId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLogin: true,
        phone: true,
        companyId: true,
        createdAt: true,
      },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}
