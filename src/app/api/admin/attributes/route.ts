import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Attribute from "@/models/Attribute";
import { requireAdmin } from "@/lib/security";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const attributes = await Attribute.find().sort({ createdAt: -1 });
    
    // Map _id to id for frontend compatibility
    const formatted = attributes.map(attr => ({
      id: attr._id,
      name: attr.name,
      slug: attr.slug,
      type: attr.type,
      orderBy: attr.orderBy,
      terms: attr.terms
    }));

    return NextResponse.json(formatted);
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const { name, slug, type, orderBy } = body;

    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 });
    }

    const generatedSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    
    const newAttribute = new Attribute({
      name,
      slug: generatedSlug,
      type: type || 'text',
      orderBy: orderBy || 'custom',
      terms: []
    });

    await newAttribute.save();
    return NextResponse.json({
      id: newAttribute._id,
      name: newAttribute.name,
      slug: newAttribute.slug,
      type: newAttribute.type,
      orderBy: newAttribute.orderBy,
      terms: newAttribute.terms
    }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
