import { NextRequest, NextResponse } from "next/server";
import { ensureDbUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  buildSignedCloudinaryDownloadUrl,
  parseCloudinaryUrl,
} from "@/services/storage/cloudinary";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await ensureDbUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const kind = req.nextUrl.searchParams.get("kind") === "scheme" ? "scheme" : "paper";
  const wantDownload = req.nextUrl.searchParams.get("download") === "1";

  const paper = await prisma.pastPaper.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      status: true,
      allowDownload: true,
      paperFileKey: true,
      markingSchemeKey: true,
    },
  });

  const canManage =
    user.roles.includes("ADMIN") || user.roles.includes("CONTENT_MANAGER");

  if (!paper || (paper.status !== "PUBLISHED" && !canManage)) {
    return NextResponse.json({ error: "Past paper not found" }, { status: 404 });
  }

  const targetUrl = kind === "scheme" ? paper.markingSchemeKey : paper.paperFileKey;
  if (!targetUrl) {
    return NextResponse.json({ error: "No PDF attached" }, { status: 404 });
  }

  // Try direct fetch first; if Cloudinary returns 401/403 (free-tier PDF restriction),
  // fall back automatically to Cloudinary's signed server download endpoint.
  let upstream = await fetch(targetUrl, { cache: "no-store" });

  if ((upstream.status === 401 || upstream.status === 403) && targetUrl.includes("res.cloudinary.com")) {
    const parsed = parseCloudinaryUrl(targetUrl);
    if (parsed) {
      const signedUrl = buildSignedCloudinaryDownloadUrl(parsed);
      if (signedUrl) {
        upstream = await fetch(signedUrl, { cache: "no-store" });
      }
    }
  }

  if (!upstream.ok) {
    return NextResponse.json(
      {
        error:
          "Unable to load PDF from storage. If using Cloudinary, ensure 'Allow delivery of PDF and ZIP files' is enabled under Settings → Security.",
        upstreamStatus: upstream.status,
      },
      { status: 502 },
    );
  }

  const pdfBuffer = await upstream.arrayBuffer();
  const safeName = `${paper.title.replace(/[^a-zA-Z0-9-_]+/g, "_")}${kind === "scheme" ? "_marking_scheme" : ""}.pdf`;
  const disposition =
    wantDownload && (paper.allowDownload || canManage)
      ? `attachment; filename="${safeName}"`
      : `inline; filename="${safeName}"`;

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": disposition,
      "Cache-Control": "private, max-age=300",
    },
  });
}
