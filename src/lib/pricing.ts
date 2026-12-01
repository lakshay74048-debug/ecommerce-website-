export const FREE_SHIPPING_THRESHOLD = 1999;
export const STANDARD_SHIPPING_FEE = 99;
export const COD_HANDLING_FEE = 49;
export const GST_RATE = 0.12; // 12% GST included in MRP/selling price breakdown

export interface CouponLike {
  code: string;
  discountType: string; // PERCENTAGE | FLAT
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  expiresAt: Date | string | null;
  isActive: boolean;
}

export function computeCouponDiscount(
  coupon: CouponLike,
  subtotal: number
): { valid: boolean; discount: number; message: string } {
  if (!coupon.isActive) {
    return { valid: false, discount: 0, message: "This coupon is currently inactive." };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, discount: 0, message: "This coupon has expired." };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, message: "Coupon usage limit has been reached." };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ₹${coupon.minOrderAmount.toLocaleString("en-IN")} required.`,
    };
  }

  let discount = 0;
  if (coupon.discountType === "PERCENTAGE") {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount !== null && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = coupon.discountValue;
  }

  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    discount,
    message: `Coupon ${coupon.code} applied! You save ₹${discount.toLocaleString("en-IN")}.`,
  };
}

export function calculateOrderTotals(params: {
  items: { price: number; mrp: number; quantity: number }[];
  couponDiscount?: number;
  paymentMethod?: string;
}) {
  const subtotal = params.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const mrpTotal = params.items.reduce(
    (sum, item) => sum + Math.max(item.mrp, item.price) * item.quantity,
    0
  );
  const productDiscount = Math.max(0, mrpTotal - subtotal);
  const couponDiscount = Math.min(params.couponDiscount ?? 0, subtotal);
  const afterDiscount = Math.max(0, subtotal - couponDiscount);
  const shippingFee =
    afterDiscount === 0 || afterDiscount >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const codFee = params.paymentMethod === "COD" && afterDiscount > 0 ? COD_HANDLING_FEE : 0;
  // GST is inclusive in selling prices; we display the embedded GST component for invoice transparency
  const taxAmount = Math.round(afterDiscount - afterDiscount / (1 + GST_RATE));
  const totalAmount = afterDiscount + shippingFee + codFee;

  return {
    subtotal,
    mrpTotal,
    productDiscount,
    couponDiscount,
    shippingFee,
    codFee,
    taxAmount,
    totalAmount,
  };
}
