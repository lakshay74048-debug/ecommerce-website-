import { z } from "zod";

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  line1: z.string().trim().min(4, "Address line 1 is required"),
  line2: z.string().trim().optional().default(""),
  city: z.string().trim().min(2, "City is required"),
  state: z.string().trim().min(2, "State is required"),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  country: z.string().trim().default("India"),
  label: z.string().trim().default("Home"),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z
      .string()
      .trim()
      .email("Invalid email address")
      .optional()
      .or(z.literal("")),
    mobile: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Invalid 10-digit Indian mobile number")
      .optional()
      .or(z.literal("")),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(72),
  })
  .refine((data) => Boolean(data.email || data.mobile), {
    message: "Provide either an email address or mobile number",
    path: ["email"],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Email or mobile number is required"),
  password: z.string().min(1, "Password is required"),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().trim().min(2, "Name is required"),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2, "Review title is required").max(120),
  comment: z.string().trim().min(8, "Review must be at least 8 characters").max(1000),
});

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
        variantSummary: z.string().optional().default(""),
      })
    )
    .min(1, "Cart cannot be empty"),
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
  sameAsShipping: z.boolean().default(true),
  guestEmail: z.string().email("Valid email required for order updates").optional().or(z.literal("")),
  guestPhone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Valid 10-digit mobile number required")
    .optional()
    .or(z.literal("")),
  couponCode: z.string().trim().optional().default(""),
  paymentMethod: z.enum(["UPI", "CARD", "NETBANKING", "WALLET", "COD"]),
  notes: z.string().max(400).optional().default(""),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().optional(),
  sku: z.string().trim().min(2),
  brand: z.string().trim().min(1),
  shortDescription: z.string().trim().min(5),
  description: z.string().trim().min(10),
  price: z.number().int().positive(),
  mrp: z.number().int().positive(),
  stock: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(1).default(5),
  categoryId: z.string().min(1),
  images: z.array(z.string().min(1)).min(1),
  sizes: z.array(z.string()).default([]),
  colors: z
    .array(z.object({ name: z.string(), hex: z.string() }))
    .default([]),
  highlights: z.array(z.string()).default([]),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const couponInputSchema = z.object({
  code: z.string().trim().min(3).max(24).transform((s) => s.toUpperCase()),
  description: z.string().trim().min(3),
  discountType: z.enum(["PERCENTAGE", "FLAT"]),
  discountValue: z.number().int().positive(),
  minOrderAmount: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().positive().nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});
