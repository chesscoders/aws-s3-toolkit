// An empty key would address the bucket itself: DELETE on it means "delete bucket"
export const objectKey = (filename: string): string => {
  // JavaScript callers can pass anything: a forgotten await would become "[object Promise]"
  if (typeof filename !== 'string' || !filename) {
    throw new Error('filename must be a non-empty string');
  }
  return process.env.AWS_S3_FOLDER ? `${process.env.AWS_S3_FOLDER}/${filename}` : filename;
};
