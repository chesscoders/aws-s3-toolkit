import type { PutObjectCommandOutput } from '@aws-sdk/client-s3';
import { upload } from './upload';
import type { UploadData } from './upload';

/**
 * Uploads a file to an S3 bucket with private access.
 *
 * @param filename - The name of the file to upload.
 * @param data - The data of the file to upload.
 * @returns A promise that resolves to the response from the S3 service.
 * @throws Throws an error if the filename is empty, the data is missing or the upload fails.
 */
export const uploadPrivate = async (
  filename: string,
  data: UploadData
): Promise<PutObjectCommandOutput> => {
  return await upload(filename, data, 'private');
};
