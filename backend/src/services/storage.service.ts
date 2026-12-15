import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

export interface StorageService {
  put(key: string, buffer: Buffer, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  deleteMany(keys: string[]): Promise<void>;
  getUrl(key: string): Promise<string>;
  resolveLocalPath?(key: string): string;
}

const KEY_SEGMENT_REGEX = /^[a-zA-Z0-9._-]+$/;

export function sanitizeStorageKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed || trimmed.includes("\0") || trimmed.includes("\\")) {
    throw new HttpError(400, "Invalid file key");
  }

  const segments = trimmed.split("/");
  if (
    segments.some(
      (segment) =>
        !segment ||
        segment === "." ||
        segment === ".." ||
        !KEY_SEGMENT_REGEX.test(segment)
    )
  ) {
    throw new HttpError(400, "Invalid file key");
  }

  return segments.join("/");
}

class LocalStorageService implements StorageService {
  private readonly uploadsRoot: string;
  private readonly baseUrl: string;

  constructor() {
    this.uploadsRoot = path.resolve(process.cwd(), "uploads");
    this.baseUrl = env.API_BASE_URL.replace(/\/+$/, "");
  }

  public resolveLocalPath(rawKey: string): string {
    const safeKey = sanitizeStorageKey(rawKey);
    const resolved = path.resolve(this.uploadsRoot, safeKey);
    const rootWithSep = this.uploadsRoot.endsWith(path.sep)
      ? this.uploadsRoot
      : `${this.uploadsRoot}${path.sep}`;

    if (!resolved.startsWith(rootWithSep)) {
      throw new HttpError(400, "Invalid file path");
    }

    return resolved;
  }

  public async put(
    key: string,
    buffer: Buffer,
    _contentType: string
  ): Promise<void> {
    const filePath = this.resolveLocalPath(key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, buffer);
  }

  public async delete(key: string): Promise<void> {
    const filePath = this.resolveLocalPath(key);
    await fs.rm(filePath, { force: true });
  }

  public async deleteMany(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.delete(key)));
  }

  public async getUrl(key: string): Promise<string> {
    const safeKey = sanitizeStorageKey(key);
    return `${this.baseUrl}/api/files/${safeKey}`;
  }
}

class S3StorageService implements StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor() {
    this.bucket = env.S3_BUCKET!;
    const accessKeyId = env.S3_ACCESS_KEY_ID?.trim();
    const secretAccessKey = env.S3_SECRET_ACCESS_KEY?.trim();
    const endpoint = env.S3_ENDPOINT?.trim();

    this.client = new S3Client({
      region: env.S3_REGION,
      ...(endpoint ? { endpoint } : {}),
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      ...(accessKeyId && secretAccessKey
        ? {
            credentials: {
              accessKeyId,
              secretAccessKey,
            },
          }
        : {}),
    });
  }

  public async put(
    key: string,
    buffer: Buffer,
    contentType: string
  ): Promise<void> {
    const safeKey = sanitizeStorageKey(key);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
        Body: buffer,
        ContentType: contentType,
      })
    );
  }

  public async delete(key: string): Promise<void> {
    const safeKey = sanitizeStorageKey(key);
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
      })
    );
  }

  public async deleteMany(keys: string[]): Promise<void> {
    const safeKeys = keys.map((key) => sanitizeStorageKey(key));
    if (safeKeys.length === 0) return;

    await this.client.send(
      new DeleteObjectsCommand({
        Bucket: this.bucket,
        Delete: {
          Objects: safeKeys.map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    );
  }

  public async getUrl(key: string): Promise<string> {
    const safeKey = sanitizeStorageKey(key);
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
      }),
      { expiresIn: 900 }
    );
  }
}

export const storageService: StorageService =
  env.STORAGE_DRIVER === "s3"
    ? new S3StorageService()
    : new LocalStorageService();
