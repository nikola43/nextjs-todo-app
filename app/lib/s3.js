import {
  S3Client,
  CreateBucketCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";

// Centralised S3/MinIO client + config. MinIO requires path-style addressing
// (bucket in the path rather than the host) and an explicit endpoint.

export const BUCKET = process.env.S3_BUCKET || "company-files";

export const MAX_UPLOAD_BYTES = Number(
  process.env.S3_MAX_UPLOAD_BYTES || 50 * 1024 * 1024
);

export const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT || "http://localhost:9000",
  region: process.env.S3_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY || "minioadmin",
    secretAccessKey: process.env.S3_SECRET_KEY || "minioadmin",
  },
  forcePathStyle: true,
});

// Ensure the bucket exists. Cached so we only hit MinIO once per process.
let bucketReady;
export function ensureBucket() {
  if (!bucketReady) {
    bucketReady = (async () => {
      try {
        await s3.send(new HeadBucketCommand({ Bucket: BUCKET }));
      } catch {
        try {
          await s3.send(new CreateBucketCommand({ Bucket: BUCKET }));
        } catch (err) {
          // Another request may have created it in the meantime.
          if (
            err?.name !== "BucketAlreadyOwnedByYou" &&
            err?.name !== "BucketAlreadyExists"
          ) {
            bucketReady = undefined; // allow a retry on the next request
            throw err;
          }
        }
      }
    })();
  }
  return bucketReady;
}
