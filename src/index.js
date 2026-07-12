import "dotenv/config";
import express from "express";
import morgan from "morgan";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "./s3client.js";
import os from "os";

const app = express();
app.use(express.json());
app.use(morgan("dev"));

const PORT = process.env.PORT || 3000;
const REGION = process.env.AWS_REGION;
const BUCKET = process.env.S3_BUCKET_NAME;
const VERSION = process.env.APP_VERSION || "v1";

if (!REGION) {
  throw new Error("AWS_REGION is required");
}

if (!BUCKET) {
  throw new Error("S3_BUCKET_NAME is required");
}

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "s3-uploader-service",
    version: VERSION,
    "random_qoute": "Tough times never last, but tough people do. brihuisfuhiuefs"
  });
});

app.post("/objects", async (req, res) => {
  const { key, content } = req.body;

  if (typeof key !== "string" || key.trim() === "") {
    return res.status(400).json({ ok: false, error: "key is required" });
  }

  if (typeof content !== "string") {
    return res.status(400).json({ ok: false, error: "content must be a string" });
  }

  try {
    const command = new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: content,
      ContentType: "text/plain"
    });

    const result = await s3.send(command);

    return res.status(201).json({
      ok: true,
      bucket: BUCKET,
      key,
      etag: result.ETag,
      version: VERSION
    });
  } catch (err) {
    console.error("S3 upload failed", {
      bucket: BUCKET,
      key,
      errorName: err.name,
      errorMessage: err.message
    });

    return res.status(500).json({ ok: false, error: "upload_failed" });
  }
});

app.get("/debug/env", (req, res) => {
  res.json({
    service: "s3-uploader-service",
    region: REGION,
    bucket: BUCKET,
    version: VERSION,
    hostname: os.hostname()
  });
});

app.listen(PORT, () => {
  console.log("s3-uploader-service started", {
    port: PORT,
    region: REGION,
    bucket: BUCKET,
    version: VERSION
  });
});
