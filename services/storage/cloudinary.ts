import crypto from "crypto";
import { getServerEnv, getServiceStatus } from "@/lib/env";

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

export type UploadResult =
  | { ok: true; url: string; publicId: string }
  | { ok: false; error: string };

/**
 * Uploads a PDF or image to Cloudinary using signed REST upload (zero extra SDK deps).
 */
export async function uploadPdfToCloudinary(
  file: File,
  folder: "gce-success/past-papers" | "gce-success/marking-schemes",
): Promise<UploadResult> {
  const services = getServiceStatus();
  if (!services.cloudinary) {
    return {
      ok: false,
      error:
        "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env, or paste a direct PDF URL instead.",
    };
  }

  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    return { ok: false, error: "Only PDF files (.pdf) are allowed." };
  }

  if (file.size === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }

  if (file.size > MAX_PDF_BYTES) {
    return { ok: false, error: "PDF file exceeds the 25 MB size limit." };
  }

  const env = getServerEnv();
  const cloudName = env.CLOUDINARY_CLOUD_NAME!;
  const apiKey = env.CLOUDINARY_API_KEY!;
  const apiSecret = env.CLOUDINARY_API_SECRET!;

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign)
    .digest("hex");

  const arrayBuffer = await file.arrayBuffer();
  const blob = new Blob([arrayBuffer], { type: "application/pdf" });

  const formData = new FormData();
  formData.append("file", blob, file.name);
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp);
  formData.append("folder", folder);
  formData.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  const data = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.secure_url || !data.public_id) {
    return {
      ok: false,
      error:
        data.error?.message ??
        "Cloudinary upload failed. Verify your Cloudinary credentials and PDF delivery settings.",
    };
  }

  return {
    ok: true,
    url: data.secure_url,
    publicId: data.public_id,
  };
}

/**
 * Parses a Cloudinary delivery URL into cloudName, resourceType, publicId, and format.
 * Example: https://res.cloudinary.com/demo/image/upload/v12345/folder/file.pdf
 */
export function parseCloudinaryUrl(url: string): {
  cloudName: string;
  resourceType: string;
  publicId: string;
  format: string;
} | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "res.cloudinary.com") return null;
    const match = parsed.pathname.match(
      /^\/([^/]+)\/([^/]+)\/upload\/(?:v\d+\/)?(.+?)(?:\.([a-zA-Z0-9]+))?$/,
    );
    if (!match) return null;
    const [, cloudName, resourceType, publicId, ext] = match;
    return {
      cloudName,
      resourceType,
      publicId,
      format: ext ?? "pdf",
    };
  } catch {
    return null;
  }
}

/**
 * Builds a signed Cloudinary Private Download API URL so PDFs deliver reliably
 * even when Cloudinary free-tier public PDF delivery returns HTTP 401.
 */
export function buildSignedCloudinaryDownloadUrl(params: {
  cloudName: string;
  resourceType: string;
  publicId: string;
  format: string;
}): string | null {
  const env = getServerEnv();
  if (!env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const formatParam = params.resourceType === "raw" ? "" : params.format;
  const deliveryType = "upload";

  // Cloudinary signs parameters sorted alphabetically; `type=upload` is required
  // because the /download endpoint defaults to `type=private` otherwise (causing 404).
  const signParts: string[] = [];
  if (formatParam) signParts.push(`format=${formatParam}`);
  signParts.push(`public_id=${params.publicId}`);
  signParts.push(`timestamp=${timestamp}`);
  signParts.push(`type=${deliveryType}`);

  const signature = crypto
    .createHash("sha1")
    .update(`${signParts.join("&")}${env.CLOUDINARY_API_SECRET}`)
    .digest("hex");

  const query = new URLSearchParams({
    api_key: env.CLOUDINARY_API_KEY,
    public_id: params.publicId,
    timestamp,
    type: deliveryType,
    signature,
  });
  if (formatParam) {
    query.set("format", formatParam);
  }

  return `https://api.cloudinary.com/v1_1/${params.cloudName}/${params.resourceType}/download?${query.toString()}`;
}
