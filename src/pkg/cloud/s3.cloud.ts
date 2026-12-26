import type { ICloudProvider } from "../../lib/types/interfaces/cloud.interface.js";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { resolve } from "node:path";

interface S3Configs {
  region: string;
  accessKey: string;
  secretKey: string;
  bucketName: string;
}

export class S3CloudProvider implements ICloudProvider {
  private readonly client: S3Client;
  private readonly bucketName: string;

  constructor(config: S3Configs) {
    this.client = new S3Client({
      region: config.region,
      credentials: {
        accessKeyId: config.accessKey,
        secretAccessKey: config.secretKey,
      },
    });
    this.bucketName = config.bucketName;
  }

  async uploadFile(file: Express.Multer.File, path: string): Promise<string> {
    if (!file) {
      throw new Error("File is missing");
    }

    if (!file.mimetype || !file.buffer) {
      throw new Error("Mimetype or buffer is missing");
    }

    const key = this._getAssetKey({ path, fileName: file.originalname });

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    await this.client.send(command);
    return key;
  }

  async deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });
    await this.client.send(command);
  }

  async getFile(key: string): Promise<GetObjectCommandOutput> {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });
    return await this.client.send(command);
  }

  async uploadSignedUrl({
    path,
    fileName,
    contentType,
  }: {
    path: string;
    fileName: string;
    contentType: string;
  }): Promise<string> {
    const key = this._getAssetKey({ path, fileName });
    const command = new PutObjectCommand({
      Key: key,
      Bucket: this.bucketName,
      ContentType: contentType,
    });

    const url = await getSignedUrl(this.client, command, {
      expiresIn: 90,
    });

    return url;
  }

  async getSignedUrl(key: string) {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });
    if (!command.input.Key) {
      throw new Error("Getting failed");
    }
    const url = await getSignedUrl(this.client, command, {
      expiresIn: 90,
    });

    return url;
  }

  private _getAssetKey({ path, fileName }: { path: string; fileName: string }) {
    return `${path}/${fileName}`;
  }
}
