import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3, BUCKET } from "../../../lib/s3";
import { displayName } from "../route";
import { isAuthed } from "../../../lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/files/download?key=...  ->  streams the object to the browser.
// ?inline=1 renders in-browser (images, PDFs); otherwise forces a download.
export async function GET(request) {
  if (!isAuthed(request)) {
    return new Response(JSON.stringify({ error: "Not authenticated" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  const inline = searchParams.get("inline") === "1";

  if (!key) {
    return new Response(JSON.stringify({ error: "Missing 'key'" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  try {
    const obj = await s3.send(
      new GetObjectCommand({ Bucket: BUCKET, Key: key })
    );
    const name = displayName(key);
    const disposition = `${inline ? "inline" : "attachment"}; filename="${name}"`;

    return new Response(obj.Body, {
      headers: {
        "content-type": obj.ContentType || "application/octet-stream",
        "content-length": obj.ContentLength?.toString() || "",
        "content-disposition": disposition,
        "cache-control": "private, max-age=0",
      },
    });
  } catch (err) {
    const missing = err?.name === "NoSuchKey" || err?.$metadata?.httpStatusCode === 404;
    return new Response(
      JSON.stringify({ error: missing ? "Not found" : "Download failed" }),
      {
        status: missing ? 404 : 500,
        headers: { "content-type": "application/json" },
      }
    );
  }
}
