import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import type { DeleteObjectCommandOutput } from '@aws-sdk/client-s3';
import { s3Client } from './s3-client';

/**
 * Removes a file from an S3 bucket.
 *
 * @param filename - The name of the file to remove.
 * @returns A promise that resolves to the response from the S3 service.
 * @throws Throws an error if the removal fails.
 */
export const remove = async (filename: string): Promise<DeleteObjectCommandOutput> => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: process.env.AWS_S3_FOLDER ? `${process.env.AWS_S3_FOLDER}/${filename}` : filename,
  };

  return await s3Client.send(new DeleteObjectCommand(params));
};
