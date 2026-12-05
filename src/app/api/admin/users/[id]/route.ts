import { NextRequest, NextResponse } from "next/server";
import { checkAccess, companyFilter, MIN_PASSWORD_LENGTH, userWriteError } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { seatLimitError } from "@/lib/platform/seats";
import bcrypt from "bcryptjs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, response, companyId } = await checkAccess("admin", "read");
    if (!authorized) return response!;

    const user = await prisma.user.findFirst({
      where: { id, ...companyFilter(companyId) },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLogin: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json(
      { error: "Failed to fetch user" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, response, session, companyId } = await checkAccess("admin", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const { name, role, phone, isActive, password } = body;

    // Verify user belongs to same company
    const targetUser = await prisma.user.findFirst({
      where: { id, ...companyFilter(companyId) },
      select: { id: true, role: true, isActive: true, companyId: true },
    });
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const roleError = userWriteError(session.user.role, targetUser.role, role);
    if (roleError) {
      return NextResponse.json({ error: roleError }, { status: 403 });
    }

    if (password && password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` },
        { status: 400 }
      );
    }

    // Cannot deactivate yourself
    if (isActive === false && id === session.user.id) {
      return NextResponse.json(
        { error: "You cannot deactivate your own account" },
        { status: 400 }
      );
    }

    // Switching a disabled user back on takes a seat of the company's plan.
    if (isActive === true && targetUser.isActive === false) {
      const seatError = await seatLimitError(targetUser.companyId);
      if (seatError) {
        return NextResponse.json({ error: seatError }, { status: 403 });
      }
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (role !== undefined) updateData.role = role;
    if (phone !== undefined) updateData.phone = phone || null;
    if (isActive !== undefined) updateData.isActive = isActive;

    if (password) {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLogin: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}

// Support PUT as alias for PATCH (used by admin page)
export const PUT = PATCH;
