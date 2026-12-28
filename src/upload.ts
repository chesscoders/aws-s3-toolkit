import type { ReadStream } from 'node:fs';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import type { ObjectCannedACL, PutObjectCommandOutput } from '@aws-sdk/client-s3';
import { s3Client } from './s3-client';

export type UploadData = Buffer | string | ReadStream;

/**
 * Uploads a file to an S3 bucket.
 *
 * @param filename - The name of the file to upload.
 * @param data - The data of the file to upload.
 * @param acl - The access control list (ACL) for the file. Default is 'public-read'.
 * @returns A promise that resolves to the response from the S3 service.
 * @throws Throws an error if the upload fails.
 */
export const upload = async (
  filename: string,
  data: UploadData,
  acl: ObjectCannedACL = 'public-read'
): Promise<PutObjectCommandOutput> => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: process.env.AWS_S3_FOLDER ? `${process.env.AWS_S3_FOLDER}/${filename}` : filename,
    Body: data,
    ACL: acl,
  };

  return await s3Client.send(new PutObjectCommand(params));
};
