import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { checkRateLimit, getClientIp, escapeRegex } from "@/lib/security";
import mongoose from "mongoose";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`checkout:${ip}`, 10, 5 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: `Too many requests. Please try again in ${rl.retryAfterSec}s.`, success: false },
        { status: 429 }
      );
    }

    await connectToDatabase();

    const session = await getServerSession(authOptions);
    const body = await req.json();
    const { formData, cart, shippingFee, userProfile } = body;

    if (
      !formData ||
      !formData.name ||
      !String(formData.name).trim() ||
      !formData.phone ||
      !String(formData.phone).trim() ||
      !formData.address ||
      !String(formData.address).trim() ||
      !Array.isArray(cart) ||
      cart.length === 0 ||
      cart.length > 50
    ) {
      return NextResponse.json({ message: "Invalid checkout data", success: false }, { status: 400 });
    }

    // Recompute subtotal & verify stock strictly from database to prevent tampering or overselling
    let verifiedSubTotal = 0;
    const sanitizedCart: any[] = [];
    const stockAdjustments: Array<{
      productId: string;
      variantKey?: string;
      qty: number;
    }> = [];

    for (const item of cart) {
      const qty = Math.max(1, Math.min(100, parseInt(String(item?.quantity || 1), 10) || 1));
      const rawPid = String(
        item?.product?.id || item?.product?._id || item?.productId || item?.id || ""
      ).trim();

      let dbProd: any = null;
      if (rawPid) {
        if (mongoose.Types.ObjectId.isValid(rawPid)) {
          dbProd = await Product.findOne({ _id: rawPid, status: "published" })
            .select("_id name slug regularPrice salePrice image stockQuantity variantStocks")
            .lean();
        } else {
          dbProd = await Product.findOne({ slug: rawPid, status: "published" })
            .select("_id name slug regularPrice salePrice image stockQuantity variantStocks")
            .lean();
        }
      }

      if (!dbProd) {
        return NextResponse.json(
          { message: "One or more items in your cart are no longer available.", success: false },
          { status: 400 }
        );
      }

      const cleanSize = String(item?.size || "M").slice(0, 40).trim();
      const variantStocks =
        dbProd.variantStocks && typeof dbProd.variantStocks === "object"
          ? dbProd.variantStocks
          : null;
      let matchedVariantKey: string | undefined;
      if (variantStocks) {
        const keys = Object.keys(variantStocks);
        matchedVariantKey = keys.find(
          (k) => k === cleanSize || k.toLowerCase() === cleanSize.toLowerCase()
        );
      }

      if (matchedVariantKey !== undefined) {
        const available = Number(variantStocks[matchedVariantKey] ?? 0);
        if (available < qty) {
          return NextResponse.json(
            {
              message: `"${dbProd.name}" (${matchedVariantKey}) is out of stock or has insufficient quantity.`,
              success: false,
            },
            { status: 400 }
          );
        }
      } else {
        const available = Number(dbProd.stockQuantity ?? 0);
        if (available < qty) {
          return NextResponse.json(
            {
              message: `"${dbProd.name}" is currently out of stock or has insufficient quantity.`,
              success: false,
            },
            { status: 400 }
          );
        }
      }

      const reg = Number(dbProd.regularPrice) || 0;
      const sale =
        dbProd.salePrice !== undefined && dbProd.salePrice !== null && dbProd.salePrice !== ""
          ? Number(dbProd.salePrice)
          : undefined;
      const unitPrice = sale !== undefined && sale > 0 && sale < reg ? sale : reg;

      verifiedSubTotal += unitPrice * qty;
      stockAdjustments.push({
        productId: dbProd._id.toString(),
        variantKey:
          matchedVariantKey && !matchedVariantKey.includes(".") && !matchedVariantKey.startsWith("$")
            ? matchedVariantKey
            : undefined,
        qty,
      });

      sanitizedCart.push({
        id: String(item?.id || dbProd._id.toString()),
        size: cleanSize || "M",
        quantity: qty,
        product: {
          id: dbProd._id.toString(),
          slug: dbProd.slug,
          name: dbProd.name,
          price: unitPrice,
          image: dbProd.image || (typeof item?.product?.image === "string" ? item.product.image : ""),
        },
      });
    }

    // Compute shipping fee strictly server-side from shippingArea to prevent fee tampering
    const shippingArea = String(formData.shippingArea || "outside_dhaka").trim();
    const verifiedShippingFee = shippingArea === "inside_dhaka" ? 60 : 120;
    const total = verifiedSubTotal + verifiedShippingFee;

    // Atomically reserve/decrement stock before saving the order; rollback on conflict
    const reserved: typeof stockAdjustments = [];
    for (const adj of stockAdjustments) {
      const filter: Record<string, any> = {
        _id: adj.productId,
        stockQuantity: { $gte: adj.qty },
      };
      const inc: Record<string, number> = { stockQuantity: -adj.qty };
      if (adj.variantKey) {
        const varPath = `variantStocks.${adj.variantKey}`;
        filter[varPath] = { $gte: adj.qty };
        inc[varPath] = -adj.qty;
        // Allow variant-only products whose top-level stockQuantity wasn't summed
        delete filter.stockQuantity;
      }

      const updated = await Product.updateOne(filter, { $inc: inc });
      if (!updated || updated.modifiedCount === 0) {
        for (const r of reserved) {
          const rollbackInc: Record<string, number> = { stockQuantity: r.qty };
          if (r.variantKey) rollbackInc[`variantStocks.${r.variantKey}`] = r.qty;
          await Product.updateOne({ _id: r.productId }, { $inc: rollbackInc }).catch(() => {});
        }
        return NextResponse.json(
          { message: "One or more items just went out of stock. Please refresh your cart.", success: false },
          { status: 400 }
        );
      }
      reserved.push(adj);
    }

    // Generate cryptographically random unique order ID: RL + 3 alphanumeric chars
    const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let orderId = "";
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 20) {
      let randomCode = "";
      for (let i = 0; i < 3; i++) {
        randomCode += chars.charAt(crypto.randomInt(0, chars.length));
      }
      orderId = `RL${randomCode}`;
      const existing = await Order.findOne({ orderId }).select("_id").lean();
      if (!existing) isUnique = true;
      attempts++;
    }
    if (!orderId) {
      orderId = `RL${crypto.randomInt(100, 1000)}`;
    }

    const emailToUse = session?.user?.email || (userProfile?.email ? String(userProfile.email).trim() : undefined);
    const isGuest = !session?.user?.email;
    const userEmail = emailToUse || undefined;
    let userId = undefined;
    let userProfileName = undefined;
    let customerAvatar = undefined;

    if (session?.user?.email) {
      const User = require("@/models/User").default;
      const dbUser = await User.findOne({
        email: { $regex: new RegExp(`^${escapeRegex(session.user.email.trim())}$`, "i") },
      })
        .select("_id name avatar")
        .lean();
      if (dbUser) {
        userId = (dbUser as any)._id.toString();
        userProfileName = (dbUser as any).name || session?.user?.name;
        customerAvatar = (dbUser as any).avatar || session?.user?.image;
      }
    }

    const newOrder = new Order({
      orderId,
      customerName: String(formData.name).trim().slice(0, 120),
      customerPhone: String(formData.phone).trim().slice(0, 30),
      customerAddress: String(formData.address).trim().slice(0, 500),
      isGuest,
      userEmail,
      userId,
      userProfileName,
      customerAvatar,
      cart: sanitizedCart,
      subTotal: verifiedSubTotal,
      shippingFee: verifiedShippingFee,
      total,
      status: "pending",
      paymentMethod: "Cash on Delivery",
      paymentStatus: "pending",
    });

    await newOrder.save();

    // Trigger OneSignal push notification for new order alert
    try {
      const Setting = (await import("@/models/Setting")).default;
      const osSetting = await Setting.findOne({ key: "onesignal_settings" }).lean();
      if (osSetting?.value?.enabled && osSetting?.value?.appId && osSetting?.value?.apiKey) {
        fetch("https://onesignal.com/api/v1/notifications", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${String(osSetting.value.apiKey).trim()}`,
          },
          body: JSON.stringify({
            app_id: String(osSetting.value.appId).trim(),
            included_segments: ["Subscribed Users"],
            headings: { en: `🛍️ New Order #${orderId} Received!` },
            contents: {
              en: `${String(formData.name).trim()} placed an order for ৳${total.toLocaleString()}`,
            },
            url: "https://rimallifestyle.com/admin/orders",
          }),
        }).catch(() => {});
      }
    } catch {}

    return NextResponse.json({
      success: true,
      order_id: orderId,
      message: "Order placed successfully",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
