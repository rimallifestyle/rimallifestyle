import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Tag from "@/models/Tag";
import { requireAdmin } from "@/lib/security";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const tags = await Tag.find().sort({ createdAt: -1 });
    return NextResponse.json(tags.map(t => ({
      id: t._id,
      name: t.name,
      slug: t.slug,
      description: t.description,
      count: t.count
    })));
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const { name, slug, description } = body;

    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 });
    }

    const generatedSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    
    const newTag = new Tag({
      name,
      slug: generatedSlug,
      description,
      count: 0
    });

    await newTag.save();
    return NextResponse.json({
      id: newTag._id,
      name: newTag.name,
      slug: newTag.slug,
      description: newTag.description,
      count: newTag.count
    }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
