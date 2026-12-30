import type { Readable } from 'node:stream';
import { Upload } from '@aws-sdk/lib-storage';
import type { ObjectCannedACL, PutObjectCommandOutput } from '@aws-sdk/client-s3';
import { objectKey } from './object-key';
import { getS3Client } from './s3-client';

export type UploadData = Buffer | string | Readable | ReadableStream;

/**
 * Uploads a file to an S3 bucket.
 *
 * @param filename - The name of the file to upload.
 * @param data - The data of the file to upload.
 * @param acl - The access control list (ACL) for the file. Default is 'public-read'.
 * @returns A promise that resolves to the response from the S3 service.
 * @throws Throws an error if the filename is empty, the data is missing or the upload fails.
 */
export const upload = async (
  filename: string,
  data: UploadData,
  acl: ObjectCannedACL = 'public-read'
): Promise<PutObjectCommandOutput> => {
  // Without this check, missing data would replace the file with an empty one
  if (data === undefined || data === null) {
    throw new Error('data is required');
  }

  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: objectKey(filename),
    Body: data,
    ACL: acl,
  };

  // Unlike PutObjectCommand, Upload accepts streams of unknown size and can retry them
  return await new Upload({ client: getS3Client(), params }).done();
};
