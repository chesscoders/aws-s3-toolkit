import dotenv from 'dotenv';
import { S3Client } from '@aws-sdk/client-s3';

dotenv.config();

// Runs on the first request, so loading the package never throws because of missing credentials
const getCredentials = async () => {
  const accessKeyId = process.env.AWS_S3_KEY;
  const secretAccessKey = process.env.AWS_S3_SECRET;
  if (!accessKeyId || !secretAccessKey) {
    throw new Error('Set the AWS_S3_KEY and AWS_S3_SECRET environment variables');
  }
  return { accessKeyId, secretAccessKey };
};

// Initialize S3 client
export const s3Client = new S3Client({
  endpoint: process.env.AWS_S3_ENDPOINT,
  region: process.env.AWS_S3_REGION,
  forcePathStyle: false,
  credentials: getCredentials,
});
