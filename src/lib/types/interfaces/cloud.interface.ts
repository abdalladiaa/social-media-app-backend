import type { GetObjectCommandOutput } from "@aws-sdk/client-s3";

export interface ICloudProvider {
  uploadFile(file: any, path: string): Promise<string>;

  deleteFile(key: string): Promise<void>;

  getFile(key: string): Promise<GetObjectCommandOutput>;

  uploadSignedUrl({
    path,
    fileName,
    contentType,
  }: {
    path: string;
    fileName: string;
    contentType: string;
  }): Promise<string>;

  getSignedUrl(key: string): Promise<string>;
}
