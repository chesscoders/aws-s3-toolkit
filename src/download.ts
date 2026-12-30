import { GetObjectCommand } from '@aws-sdk/client-s3';
import { objectKey } from './object-key';
import { getS3Client } from './s3-client';

/**
 * Downloads a file from an S3 bucket.
 *
 * @param filename - The name of the file to download.
 * @returns A promise that resolves to the buffer containing the file data.
 * @throws Throws an error if the filename is empty or the download fails.
 */
export const download = async (filename: string): Promise<Buffer> => {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: objectKey(filename),
  };

  const { Body } = await getS3Client().send(new GetObjectCommand(params));
  if (!Body) {
    throw new Error(`S3 returned no content for ${filename}`);
  }
  const bytes = await Body.transformToByteArray();
  // Shares the memory of bytes; Buffer.from(bytes) would copy the whole file
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
};
