import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import type { DeleteObjectCommandOutput } from '@aws-sdk/client-s3';
import { objectKey } from './object-key';
import { getS3Client } from './s3-client';

/**
 * Removes a file from an S3 bucket.
 *
 * @param filename - The name of the file to remove.
 * @returns A promise that resolves to the response from the S3 service.
 * @throws Throws an error if the filename is empty or the removal fails.
 */
export const remove = async (filename: string): Promise<DeleteObjectCommandOutput> => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: objectKey(filename),
  };

  return await getS3Client().send(new DeleteObjectCommand(params));
};
