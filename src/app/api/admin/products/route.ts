import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Product from "@/models/Product";
import { requireAdmin } from "@/lib/security";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const products = await Product.find().sort({ createdAt: -1 });
    return NextResponse.json(products);
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { isAdmin } = await requireAdmin();
    if (!isAdmin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const { 
      name, shortDescription, description, customTabs, regularPrice, salePrice, sku, stockQuantity, 
      category, parentCategory, subCategory, image, gallery, globalAttributes, productAttributes, variantStocks, status 
    } = body;

    if (!name || regularPrice === undefined || regularPrice === null || String(regularPrice).trim() === '') {
      return NextResponse.json({ message: "Product Name and Regular Price are required." }, { status: 400 });
    }

    let slug = (name || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\u0980-\u09FF]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    if (!slug || slug.trim() === '') {
      slug = `product-${Date.now()}`;
    }
    let slugExists = await Product.findOne({ slug });
    if (slugExists) {
      slug = `${slug}-${Date.now()}`;
    }

    let productSku = sku ? String(sku).trim() : '';
    if (!productSku) {
      const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      let code = '';
      for (let i = 0; i < 5; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      productSku = `RL${code}`;
    }

    const newProduct = new Product({
      name: String(name).trim(),
      slug,
      shortDescription: shortDescription || '',
      description: description || '',
      customTabs: Array.isArray(customTabs) ? customTabs : [],
      regularPrice: Number(regularPrice),
      salePrice: salePrice && Number(salePrice) > 0 ? Number(salePrice) : undefined,
      sku: productSku,
      stockQuantity: stockQuantity !== undefined && stockQuantity !== null && stockQuantity !== '' ? Number(stockQuantity) : 0,
      category: category || subCategory || parentCategory || "Uncategorized",
      parentCategory: parentCategory || undefined,
      subCategory: subCategory || undefined,
      image: image || undefined,
      gallery: Array.isArray(gallery) ? gallery : [],
      globalAttributes: Array.isArray(globalAttributes) ? globalAttributes : [],
      productAttributes: Array.isArray(productAttributes) ? productAttributes : [],
      variantStocks: variantStocks || {},
      status: status === 'draft' ? 'draft' : 'published'
    });

    await newProduct.save();

    return NextResponse.json({ success: true, product: newProduct }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
