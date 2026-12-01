import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { getSessionUser, requireAuthMiddleware, type AuthUser } from "../lib/auth";
import { addressSchema } from "../lib/validators";

const router = Router();

const createAddressSchema = addressSchema.extend({
  isDefault: z.boolean().optional().default(false),
});

router.get("/addresses", requireAuthMiddleware, async (req, res) => {
  const user = (req as typeof req & { authUser: AuthUser }).authUser;
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
  res.json({ addresses });
});

router.post("/addresses", requireAuthMiddleware, async (req, res) => {
  try {
    const user = (req as typeof req & { authUser: AuthUser }).authUser;
    const parsed = createAddressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid address" });
      return;
    }

    if (parsed.data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: { ...parsed.data, userId: user.id },
    });
    res.status(201).json({ address });
  } catch (err) {
    console.error("Create address error:", err);
    res.status(500).json({ error: "Unable to save address." });
  }
});

router.patch("/addresses/:id", requireAuthMiddleware, async (req, res) => {
  const user = (req as typeof req & { authUser: AuthUser }).authUser;
  const id = String(req.params.id);
  const existing = await prisma.address.findFirst({ where: { id, userId: user.id } });
  if (!existing) {
    res.status(404).json({ error: "Address not found" });
    return;
  }

  const body = req.body;
  if (body.isDefault) {
    await prisma.address.updateMany({
      where: { userId: user.id },
      data: { isDefault: false },
    });
  }

  const updated = await prisma.address.update({
    where: { id },
    data: {
      isDefault: body.isDefault ?? existing.isDefault,
      label: body.label ?? existing.label,
      fullName: body.fullName ?? existing.fullName,
      phone: body.phone ?? existing.phone,
      line1: body.line1 ?? existing.line1,
      line2: body.line2 ?? existing.line2,
      city: body.city ?? existing.city,
      state: body.state ?? existing.state,
      postalCode: body.postalCode ?? existing.postalCode,
    },
  });
  res.json({ address: updated });
});

router.delete("/addresses/:id", requireAuthMiddleware, async (req, res) => {
  const user = (req as typeof req & { authUser: AuthUser }).authUser;
  const id = String(req.params.id);
  const existing = await prisma.address.findFirst({ where: { id, userId: user.id } });
  if (!existing) {
    res.status(404).json({ error: "Address not found" });
    return;
  }
  await prisma.address.delete({ where: { id } });
  res.json({ ok: true });
});

router.get("/wishlist", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.json({ items: [] });
    return;
  }
  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    include: { product: { include: { category: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({ items: items.map((i) => i.product) });
});

const toggleSchema = z.object({ productId: z.string().min(1) });

router.post("/wishlist", requireAuthMiddleware, async (req, res) => {
  const user = (req as typeof req & { authUser: AuthUser }).authUser;
  const parsed = toggleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid productId" });
    return;
  }

  const existing = await prisma.wishlistItem.findUnique({
    where: {
      userId_productId: { userId: user.id, productId: parsed.data.productId },
    },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    res.json({ wishlisted: false });
    return;
  }

  await prisma.wishlistItem.create({
    data: { userId: user.id, productId: parsed.data.productId },
  });
  res.status(201).json({ wishlisted: true });
});

export default router;
