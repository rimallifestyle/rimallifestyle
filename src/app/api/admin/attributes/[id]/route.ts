import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Attribute from "@/models/Attribute";
import { requireAdmin } from "@/lib/security";

export const dynamic = 'force-dynamic';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const body = await req.json();
    
    // Check if this is a request to add/remove terms or edit attribute
    if (body.action === 'add_term') {
      const termSlug = body.term.slug || body.term.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const updated = await Attribute.findByIdAndUpdate(
        id,
        { $push: { terms: { ...body.term, slug: termSlug } } },
        { new: true }
      );
      return NextResponse.json(updated?.terms);
    } 
    else if (body.action === 'delete_term') {
      const updated = await Attribute.findByIdAndUpdate(
        id,
        { $pull: { terms: { _id: body.termId } } },
        { new: true }
      );
      return NextResponse.json(updated?.terms);
    }
    
    // Normal edit
    const { name, slug, type, orderBy } = body;
    const updated = await Attribute.findByIdAndUpdate(
      id,
      {
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
        type,
        orderBy
      },
      { new: true }
    );

    if (!updated) return NextResponse.json({ message: "Not found" }, { status: 404 });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const deleted = await Attribute.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ message: "Not found" }, { status: 404 });
    
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
