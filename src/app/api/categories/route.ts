import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { z } from "zod";

export async function GET() {
  const categories = await prisma.category.findMany({
    orderBy: { displayOrder: "asc" },
    include: {
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
  });

  return NextResponse.json({ categories });
}

const categorySchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().optional(),
  description: z.string().trim().min(4),
  image: z.string().trim().default("/images/categories/apparel.svg"),
  displayOrder: z.number().int().default(10),
  isActive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category" },
        { status: 400 }
      );
    }

    const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);
    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        image: parsed.data.image,
        displayOrder: parsed.data.displayOrder,
        isActive: parsed.data.isActive,
      },
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("Category create error:", err);
    return NextResponse.json(
      { error: "Unable to create category (slug may already exist)." },
      { status: 400 }
    );
  }
}
