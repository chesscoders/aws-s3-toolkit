import { S3Client } from '@aws-sdk/client-s3';

// Runs on the first request, so loading the package never throws because of missing credentials
const getCredentials = async () => {
  const accessKeyId = process.env.AWS_S3_KEY;
  const secretAccessKey = process.env.AWS_S3_SECRET;
  if (!accessKeyId || !secretAccessKey) {
    throw new Error('Set the AWS_S3_KEY and AWS_S3_SECRET environment variables');
  }
  return { accessKeyId, secretAccessKey };
};

let s3Client: S3Client | undefined;

// Created on the first request: imports run before the app can load its .env file
export const getS3Client = (): S3Client => {
  s3Client ??= new S3Client({
    endpoint: process.env.AWS_S3_ENDPOINT,
    // An empty region would throw instead of falling back to AWS_REGION
    region: process.env.AWS_S3_REGION || undefined,
    forcePathStyle: false,
    // Never hang on a silent server; connectionTimeout would break big parallel batches
    requestHandler: { socketTimeout: 30_000 },
    credentials: getCredentials,
  });
  return s3Client;
};
