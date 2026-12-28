// An empty key would address the bucket itself: DELETE on it means "delete bucket"
export const objectKey = (filename: string): string => {
  if (!filename) {
    throw new Error('filename is required');
  }
  return process.env.AWS_S3_FOLDER ? `${process.env.AWS_S3_FOLDER}/${filename}` : filename;
};
