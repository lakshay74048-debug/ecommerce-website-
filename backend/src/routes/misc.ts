import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";

const router = Router();

router.get("/health", async (_req, res) => {
  try {
    const productCount = await prisma.product.count();
    res.json({ ok: true, service: "kaira-backend", productCount });
  } catch (err) {
    console.error("Health check error:", err);
    res.status(500).json({ ok: false });
  }
});

const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

router.post("/newsletter", async (req, res) => {
  try {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid email" });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: {},
      create: { email },
    });

    res.json({
      message: "Welcome to the KAIRA Inner Circle! Use code KAIRA10 for 10% off.",
    });
  } catch (err) {
    console.error("Newsletter error:", err);
    res.status(500).json({ error: "Unable to subscribe right now." });
  }
});

export default router;
