import { Router } from "express";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  clearSessionCookie,
  getSessionUser,
  hashPassword,
  requireAuthMiddleware,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthUser,
} from "../lib/auth";
import { loginSchema, registerSchema } from "../lib/validators";

const router = Router();

router.post("/register", async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
      return;
    }

    const email = parsed.data.email?.trim().toLowerCase() || null;
    const mobile = parsed.data.mobile?.trim() || null;

    if (email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) {
        res.status(409).json({ error: "An account with this email already exists." });
        return;
      }
    }

    if (mobile) {
      const existingMobile = await prisma.user.findUnique({ where: { mobile } });
      if (existingMobile) {
        res.status(409).json({ error: "An account with this mobile number already exists." });
        return;
      }
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        mobile,
        passwordHash,
        role: "CUSTOMER",
      },
      select: { id: true, name: true, email: true, mobile: true, role: true },
    });

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
    });

    setSessionCookie(res, token);
    res.status(201).json({ user, token });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Unable to create account right now." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid credentials" });
      return;
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { mobile: parsed.data.identifier.trim() }],
      },
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      res.status(401).json({ error: "Invalid email/mobile or password." });
      return;
    }

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
    });

    setSessionCookie(res, token);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
      },
      token,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Unable to sign in right now." });
  }
});

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get("/me", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.json({ user: null });
    return;
  }

  const [addresses, wishlistItems] = await Promise.all([
    prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    }),
    prisma.wishlistItem.findMany({
      where: { userId: user.id },
      select: { productId: true },
    }),
  ]);

  res.json({
    user,
    addresses,
    wishlistIds: wishlistItems.map((w) => w.productId),
  });
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Invalid 10-digit Indian mobile number")
    .optional()
    .or(z.literal("")),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).optional(),
});

router.patch("/me", requireAuthMiddleware, async (req, res) => {
  try {
    const sessionUser = (req as typeof req & { authUser: AuthUser }).authUser;
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
      return;
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.name) updates.name = parsed.data.name;
    if (parsed.data.email !== undefined) {
      updates.email = parsed.data.email ? parsed.data.email.toLowerCase() : null;
    }
    if (parsed.data.mobile !== undefined) {
      updates.mobile = parsed.data.mobile || null;
    }

    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        res.status(400).json({ error: "Current password is required to set a new password." });
        return;
      }
      const dbUser = await prisma.user.findUnique({ where: { id: sessionUser.id } });
      if (!dbUser || !(await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash))) {
        res.status(400).json({ error: "Current password is incorrect." });
        return;
      }
      updates.passwordHash = await hashPassword(parsed.data.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data: updates,
      select: { id: true, name: true, email: true, mobile: true, role: true },
    });

    res.json({ user: updated });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(400).json({ error: "Could not update profile. Email or mobile may already be in use." });
  }
});

const requestResetSchema = z.object({
  identifier: z.string().trim().min(3, "Email or mobile number is required"),
});

const confirmResetSchema = z.object({
  identifier: z.string().trim().min(3),
  otp: z.string().trim().length(6, "Enter the 6-digit verification code"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

router.post("/forgot-password", async (req, res) => {
  try {
    const parsed = requestResetSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
      return;
    }

    const idNorm = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: idNorm }, { mobile: parsed.data.identifier.trim() }],
      },
    });

    if (!user) {
      res.json({
        message: "If an account matches, a 6-digit verification code has been dispatched.",
      });
      return;
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const expiry = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: otp, resetTokenExpiry: expiry },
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

    res.json({
      message: "A 6-digit verification code has been sent to your registered contact.",
      demoOtp: process.env.NODE_ENV !== "production" ? otp : undefined,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ error: "Unable to process password reset." });
  }
});

router.patch("/forgot-password", async (req, res) => {
  try {
    const parsed = confirmResetSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
      return;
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
      res.status(400).json({ error: "Invalid or expired verification code." });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetTokenExpiry: null },
    });

    res.json({ message: "Password updated successfully. You can now sign in." });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ error: "Unable to reset password." });
  }
});

export default router;
