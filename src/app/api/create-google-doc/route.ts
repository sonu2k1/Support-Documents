import { NextRequest, NextResponse } from "next/server";

/**
 * Normalize Google Docs URLs from `/open?id=DOCUMENT_ID` (which some portals
 * treat as identical when ignoring query params) to the canonical path format:
 * `https://docs.google.com/document/d/DOCUMENT_ID/edit?usp=sharing`
 */
function normalizeGoogleDocUrl(rawUrl: string, fallbackId?: string): string {
  const url = (rawUrl || "").trim();
  if (url) {
    try {
      const parsed = new URL(url);
      const idFromQuery = parsed.searchParams.get("id");
      const docPathMatch = parsed.pathname.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);

      if (docPathMatch?.[1]) {
        return `https://docs.google.com/document/d/${docPathMatch[1]}/edit?usp=sharing`;
      }
      if (
        idFromQuery &&
        (parsed.hostname.includes("docs.google.com") ||
          parsed.hostname.includes("drive.google.com"))
      ) {
        return `https://docs.google.com/document/d/${idFromQuery}/edit?usp=sharing`;
      }
    } catch {
      const queryMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (queryMatch?.[1]) {
        return `https://docs.google.com/document/d/${queryMatch[1]}/edit?usp=sharing`;
      }
    }
    return url;
  }

  if (fallbackId && fallbackId.trim()) {
    return `https://docs.google.com/document/d/${fallbackId.trim()}/edit?usp=sharing`;
  }

  return "";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, content, blocks, webhookUrl } = body;

    const targetUrl = webhookUrl || "https://script.google.com/a/macros/emitrr.com/s/AKfycbxwWOIA3j-zT097hVF3pUHqigm5e6b9AHurtxSSmk1rU2F_7xY_6zGJIQvigSCzxWlmTw/exec";

    // Call Google Apps Script Web App
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: title || "Compliance Document",
        content: content || "",
        blocks: Array.isArray(blocks) ? blocks : undefined,
      }),
      redirect: "follow",
    });

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      // If it returned HTML or redirect
      if (text.includes("ServiceLogin") || text.includes("accounts.google.com")) {
        return NextResponse.json({
          success: false,
          error: "AUTH_REQUIRED",
          message: "The Google Apps Script requires authorization. Please ensure 'Who has access' is set to 'Anyone' in deployment settings.",
        }, { status: 401 });
      }
      return NextResponse.json({
        success: false,
        error: "INVALID_RESPONSE",
        raw: text.slice(0, 300),
      }, { status: 500 });
    }

    if (data && (data.url || data.documentId || data.id)) {
      const normalizedUrl = normalizeGoogleDocUrl(
        data.url || "",
        data.documentId || data.id
      );
      if (normalizedUrl) {
        return NextResponse.json({
          success: true,
          url: normalizedUrl,
        });
      }
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error creating Google Doc:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to call Google Apps Script",
    }, { status: 500 });
  }
}
