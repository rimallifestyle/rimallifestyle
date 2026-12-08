/**
 * Shared client-side helper to safely parse JSON responses (avoiding Unexpected token JSON errors on 413/HTML replies)
 * and upload admin images directly to Cloudinary via signed params (bypassing Vercel's 4.5MB serverless limit)
 * with automatic client-side image optimization and server fallback.
 */

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export async function safeParseJson(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    if (res.status === 413) {
      return { error: "File is too large for server upload limit (413)." };
    }
    return { error: text.slice(0, 160).replace(/<[^>]+>/g, "").trim() || `HTTP ${res.status}` };
  }
}

async function compressImageIfNeeded(file: File): Promise<File> {
  // Only re-encode raster photos larger than 1.2MB; leave GIF/AVIF and small files untouched
  const compressible =
    file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp";
  if (!compressible || file.size <= 1.2 * 1024 * 1024) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    const maxDim = 2000;
    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/webp", 0.86);
    });

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

export async function uploadAdminImage(
  rawFile: File,
  folder: string = "rimal_store/products"
): Promise<string> {
  if (!ALLOWED_TYPES.has(rawFile.type)) {
    throw new Error("Unsupported file type. Only JPEG, PNG, WebP, GIF, and AVIF images are allowed.");
  }
  if (rawFile.size > 15 * 1024 * 1024) {
    throw new Error(`File "${rawFile.name}" is too large (max 15MB).`);
  }

  const file = await compressImageIfNeeded(rawFile);

  // 1. Preferred: Signed direct upload to Cloudinary (bypasses Vercel 4.5MB serverless payload limit)
  try {
    const signRes = await fetch(`/api/admin/upload?folder=${encodeURIComponent(folder)}`);
    const signData = await safeParseJson(signRes);

    if (signRes.ok && signData.signature && signData.cloudName && signData.apiKey) {
      const cloudForm = new FormData();
      cloudForm.append("file", file);
      cloudForm.append("api_key", String(signData.apiKey));
      cloudForm.append("timestamp", String(signData.timestamp));
      cloudForm.append("signature", String(signData.signature));
      cloudForm.append("folder", String(signData.folder));

      const cloudRes = await fetch(
        `https://api.cloudinary.com/v1_1/${signData.cloudName}/image/upload`,
        { method: "POST", body: cloudForm }
      );
      const cloudData = await safeParseJson(cloudRes);
      if (cloudRes.ok && cloudData.secure_url) {
        return cloudData.secure_url;
      }
      throw new Error(cloudData?.error?.message || cloudData?.error || "Cloudinary direct upload failed");
    }
  } catch (err: any) {
    // Only fall back to API upload if compressed file fits well under Vercel's 4.5MB limit
    if (file.size > 4 * 1024 * 1024) {
      throw new Error(err?.message || "Image upload failed. Please try a smaller image.");
    }
  }

  // 2. Fallback: Next.js API upload (for <= 4MB files)
  if (file.size > 4 * 1024 * 1024) {
    throw new Error(`File "${rawFile.name}" exceeds 4MB fallback limit. Please try again.`);
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });
  const uploadData = await safeParseJson(res);
  if (!res.ok || !uploadData.url) {
    throw new Error(uploadData.error || uploadData.message || "Image upload failed");
  }
  return uploadData.url;
}
