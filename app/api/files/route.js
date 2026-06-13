import { NextResponse } from "next/server";
import {
  PutObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { s3, BUCKET, MAX_UPLOAD_BYTES, ensureBucket } from "../../lib/s3";
import { isAuthed } from "../../lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
}

// Build a collision-proof object key while keeping the original name readable.
// Format: <timestamp>-<random>__<sanitized original name>
function buildKey(filename) {
  const safe = filename.replace(/[^\w.\- ]+/g, "_").slice(0, 200) || "file";
  const rand = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}-${rand}__${safe}`;
}

// Recover the human-facing name from a key produced by buildKey.
export function displayName(key) {
  const idx = key.indexOf("__");
  return idx === -1 ? key : key.slice(idx + 2);
}

// GET /api/files — list everything in the bucket (admin only).
export async function GET(request) {
  if (!isAuthed(request)) return unauthorized();
  try {
    await ensureBucket();
    const out = await s3.send(
      new ListObjectsV2Command({ Bucket: BUCKET, MaxKeys: 1000 })
    );
    const contents = out.Contents || [];
    // Fetch per-object metadata (the upload prompt/note) in parallel.
    const files = await Promise.all(
      contents.map(async (o) => {
        let note = "";
        try {
          const head = await s3.send(
            new HeadObjectCommand({ Bucket: BUCKET, Key: o.Key })
          );
          note = head.Metadata?.note || "";
        } catch {
          // metadata is best-effort
        }
        return {
          key: o.Key,
          name: displayName(o.Key),
          size: o.Size,
          lastModified: o.LastModified,
          note,
        };
      })
    );
    files.sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified));
    return NextResponse.json({ files });
  } catch (err) {
    return NextResponse.json(
      { error: "Could not list files", detail: String(err?.message || err) },
      { status: 500 }
    );
  }
}

// POST /api/files — multipart form upload. Field name: "file" (repeatable).
export async function POST(request) {
  if (!isAuthed(request)) return unauthorized();
  try {
    await ensureBucket();
    const form = await request.formData();
    const note = (form.get("note") || "").toString().slice(0, 500);
    const entries = form.getAll("file").filter((f) => typeof f === "object");

    if (entries.length === 0) {
      return NextResponse.json(
        { error: "No file provided (expected form field 'file')" },
        { status: 400 }
      );
    }

    const uploaded = [];
    for (const file of entries) {
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          {
            error: `"${file.name}" is ${(file.size / 1048576).toFixed(
              1
            )} MB, over the ${(MAX_UPLOAD_BYTES / 1048576).toFixed(0)} MB limit`,
          },
          { status: 413 }
        );
      }
      const key = buildKey(file.name || "file");
      const body = Buffer.from(await file.arrayBuffer());
      await s3.send(
        new PutObjectCommand({
          Bucket: BUCKET,
          Key: key,
          Body: body,
          ContentType: file.type || "application/octet-stream",
          ContentDisposition: `attachment; filename="${displayName(key)}"`,
          Metadata: note ? { note } : undefined,
        })
      );
      uploaded.push({ key, name: file.name, size: file.size, note });
    }

    return NextResponse.json({ uploaded }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Upload failed", detail: String(err?.message || err) },
      { status: 500 }
    );
  }
}

// DELETE /api/files?key=... — remove a single object.
export async function DELETE(request) {
  if (!isAuthed(request)) return unauthorized();
  try {
    const key = new URL(request.url).searchParams.get("key");
    if (!key) {
      return NextResponse.json({ error: "Missing 'key'" }, { status: 400 });
    }
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: "Delete failed", detail: String(err?.message || err) },
      { status: 500 }
    );
  }
}
