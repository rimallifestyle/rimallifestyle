import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Product from "@/models/Product";
import Category from "@/models/Category";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectToDatabase();
    
    // Fetch published products and categories in parallel, omitting heavy unused fields
    const [products, categories] = await Promise.all([
      Product.find({ status: 'published' })
        .select('-customTabs -globalAttributes -shortDescription')
        .sort({ createdAt: -1 })
        .lean(),
      Category.find()
        .select('_id name slug parent')
        .lean(),
    ]);

    try {
      
      const idToCat = new Map<string, any>();
      const nameToCat = new Map<string, any>();
      
      categories.forEach((c: any) => {
        const idStr = c._id.toString();
        idToCat.set(idStr, c);
        if (c.name) nameToCat.set(c.name.toLowerCase().trim(), c);
        if (c.slug) nameToCat.set(c.slug.toLowerCase().trim(), c);
      });

      const resolveCat = (val: any) => {
        if (!val) return null;
        const str = val.toString().trim();
        if (idToCat.has(str)) return idToCat.get(str);
        const lower = str.toLowerCase();
        if (nameToCat.has(lower)) return nameToCat.get(lower);
        return null;
      };

      products.forEach((p: any) => {
        const directCat = resolveCat(p.category);
        const subCat = resolveCat(p.subCategory);
        const parentCat = resolveCat(p.parentCategory);

        // Subcategory resolution
        const effectiveSub = subCat || (directCat && directCat.parent && directCat.parent !== '0' ? directCat : null);
        
        // Parent category resolution
        let effectiveParent = parentCat;
        if (!effectiveParent && effectiveSub && effectiveSub.parent && effectiveSub.parent !== '0') {
          effectiveParent = resolveCat(effectiveSub.parent);
        }
        if (!effectiveParent && directCat && directCat.parent && directCat.parent !== '0') {
          effectiveParent = resolveCat(directCat.parent);
        }

        p.category = effectiveSub ? effectiveSub.name : (directCat ? directCat.name : p.category);
        p.categorySlug = effectiveSub?.slug || directCat?.slug || (typeof p.category === 'string' ? p.category.toLowerCase().trim().replace(/[^a-z0-9\u0980-\u09FF]+/g, '-').replace(/^-+|-+$/g, '') : undefined);
        p.categoryId = effectiveSub?._id?.toString() || directCat?._id?.toString() || p.category?.toString();
        p.subCategory = effectiveSub ? effectiveSub.name : (p.subCategory ? p.subCategory : undefined);
        p.subCategorySlug = effectiveSub?.slug || undefined;
        p.parentCategory = effectiveParent ? effectiveParent.name : (p.parentCategory ? p.parentCategory : undefined);
        p.parentCategorySlug = effectiveParent?.slug || undefined;
        p.parentCategoryId = effectiveParent?._id?.toString() || (typeof p.parentCategory === 'string' ? p.parentCategory : undefined);

        // Mask exact warehouse inventory numbers while preserving availability flags for UI
        const rawQty = Number(p.stockQuantity ?? 0);
        p.stockStatus = rawQty > 0 ? "instock" : "outofstock";
        delete p.stockQuantity;
        if (p.variantStocks && typeof p.variantStocks === "object") {
          const maskedVariants: Record<string, number> = {};
          for (const [k, v] of Object.entries(p.variantStocks)) {
            maskedVariants[k] = Number(v) > 0 ? 25 : 0;
          }
          p.variantStocks = maskedVariants;
        }
      });
    } catch {}

    // Ensure stockQuantity is never leaked even if category resolution throws
    products.forEach((p: any) => {
      if (p.stockQuantity !== undefined) {
        p.stockStatus = Number(p.stockQuantity) > 0 ? "instock" : "outofstock";
        delete p.stockQuantity;
      }
    });
    
    return NextResponse.json(products);
  } catch {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

