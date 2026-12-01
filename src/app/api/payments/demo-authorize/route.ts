import { NextRequest, NextResponse } from "next/server";
import {
  generateDemoSignature,
  isLiveRazorpayConfigured,
} from "@/lib/razorpay";
import crypto from "crypto";
import { z } from "zod";

const demoAuthSchema = z.object({
  gatewayOrderId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  if (isLiveRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Demo authorization disabled when live Razorpay keys are set." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = demoAuthSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid gateway order ID" },
      { status: 400 }
    );
  }

  const gatewayPaymentId = `pay_demo_${crypto.randomBytes(8).toString("hex")}`;
  const signature = generateDemoSignature(
    parsed.data.gatewayOrderId,
    gatewayPaymentId
  );

  return NextResponse.json({
    gatewayOrderId: parsed.data.gatewayOrderId,
    gatewayPaymentId,
    signature,
  });
}
