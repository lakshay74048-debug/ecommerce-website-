import crypto from "crypto";
import Razorpay from "razorpay";

export function isLiveRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );
}

function getDemoSecret(): string {
  return (
    process.env.RAZORPAY_DEMO_SECRET || "kaira-razorpay-demo-hmac-secret-2026"
  );
}

export async function createGatewayOrder(params: {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}) {
  const amountInPaise = Math.round(params.amountInRupees * 100);

  if (isLiveRazorpayConfigured()) {
    const client = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
    const order = await client.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes,
    });
    return {
      mode: "RAZORPAY" as const,
      keyId: process.env.RAZORPAY_KEY_ID!,
      gatewayOrderId: order.id,
      amountInPaise: Number(order.amount),
      currency: order.currency,
    };
  }

  // Built-in HMAC-SHA256 verified Razorpay-compatible sandbox mode
  const gatewayOrderId = `order_demo_${crypto.randomBytes(8).toString("hex")}`;
  return {
    mode: "RAZORPAY_DEMO" as const,
    keyId: "rzp_test_kaira_sandbox",
    gatewayOrderId,
    amountInPaise,
    currency: "INR",
  };
}

export function generateDemoSignature(
  gatewayOrderId: string,
  gatewayPaymentId: string
): string {
  return crypto
    .createHmac("sha256", getDemoSecret())
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest("hex");
}

export function verifyRazorpaySignature(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
  mode: "RAZORPAY" | "RAZORPAY_DEMO";
}): boolean {
  const secret =
    params.mode === "RAZORPAY"
      ? process.env.RAZORPAY_KEY_SECRET || ""
      : getDemoSecret();

  if (!secret || !params.signature) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.gatewayOrderId}|${params.gatewayPaymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signature, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
