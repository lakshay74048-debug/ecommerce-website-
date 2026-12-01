import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import crypto from "crypto";
import { z } from "zod";

const requestResetSchema = z.object({
  identifier: z.string().trim().min(3, "Email or mobile number is required"),
});

const confirmResetSchema = z.object({
  identifier: z.string().trim().min(3),
  otp: z.string().trim().length(6, "Enter the 6-digit verification code"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = requestResetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const idNorm = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: idNorm }, { mobile: parsed.data.identifier.trim() }],
      },
    });

    if (!user) {
      // Return generic success to avoid enumeration in production; include hint for demo
      return NextResponse.json({
        message: "If an account matches, a 6-digit verification code has been dispatched.",
      });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const expiry = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: otp,
        resetTokenExpiry: expiry,
      },
    });

    await prisma.notificationLog.create({
      data: {
        userId: user.id,
        channel: user.email ? "EMAIL" : "WHATSAPP",
        recipient: user.email || user.mobile || "user",
        subject: "KAIRA Password Reset Code",
        message: `Your KAIRA password reset verification code is ${otp}. Valid for 15 minutes.`,
        status: "SENT",
      },
    });

    return NextResponse.json({
      message: "A 6-digit verification code has been sent to your registered contact.",
      // Included in local/demo environments so testers can complete the flow immediately
      demoOtp: process.env.NODE_ENV !== "production" ? otp : undefined,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json(
      { error: "Unable to process password reset." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = confirmResetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const idNorm = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: idNorm }, { mobile: parsed.data.identifier.trim() }],
      },
    });

    if (
      !user ||
      !user.resetToken ||
      user.resetToken !== parsed.data.otp ||
      !user.resetTokenExpiry ||
      user.resetTokenExpiry < new Date()
    ) {
      return NextResponse.json(
        { error: "Invalid or expired verification code." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    return NextResponse.json({
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "Unable to reset password." },
      { status: 500 }
    );
  }
}
