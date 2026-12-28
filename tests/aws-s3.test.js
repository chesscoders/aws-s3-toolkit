import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { files, start, stop } from './fake-s3';

const content = Buffer.from('hello world');

let upload, uploadPrivate, download, remove;

beforeAll(async () => {
  await start();
  ({ upload, uploadPrivate, download, remove } = await import('../src/index'));
});

beforeEach(() => {
  files.clear();
  process.env.AWS_S3_FOLDER = 'test-folder';
});

afterAll(stop);

test('upload stores the file as public, in the configured folder', async () => {
  const response = await upload('a.txt', content);
  expect(response.$metadata.httpStatusCode).toBe(200);
  expect([...files]).toEqual([
    ['/test-bucket/test-folder/a.txt', { body: content, acl: 'public-read' }],
  ]);
});

test('uploadPrivate stores the file as private, in the configured folder', async () => {
  const response = await uploadPrivate('a.txt', content);
  expect(response.$metadata.httpStatusCode).toBe(200);
  expect([...files]).toEqual([
    ['/test-bucket/test-folder/a.txt', { body: content, acl: 'private' }],
  ]);
});

test('download returns a Buffer with the exact uploaded content', async () => {
  const bytes = Buffer.from([0, 255, 128, 10, 13]);
  await upload('a.bin', bytes);
  const result = await download('a.bin');
  expect(result).toBeInstanceOf(Buffer);
  expect(result).toEqual(bytes);
});

test('download rejects with NoSuchKey when the file does not exist', async () => {
  await expect(download('missing.txt')).rejects.toMatchObject({ name: 'NoSuchKey' });
});

test('remove deletes only the requested file', async () => {
  await upload('a.txt', content);
  await upload('b.txt', content);
  const response = await remove('a.txt');
  expect(response.$metadata.httpStatusCode).toBe(204);
  expect([...files.keys()]).toEqual(['/test-bucket/test-folder/b.txt']);
});

test('files live in the bucket root when AWS_S3_FOLDER is empty', async () => {
  process.env.AWS_S3_FOLDER = '';
  await upload('a.txt', content);
  expect([...files.keys()]).toEqual(['/test-bucket/a.txt']);
  expect(await download('a.txt')).toEqual(content);
  await remove('a.txt');
  expect(files.size).toBe(0);
});

test('requests reject with a clear error when AWS_S3_KEY is empty', async () => {
  vi.resetModules();
  vi.stubEnv('AWS_S3_KEY', '');
  const fresh = await import('../src/index');
  await expect(fresh.upload('a.txt', content)).rejects.toThrow('Set the AWS_S3_KEY');
  expect(files.size).toBe(0);
  vi.unstubAllEnvs();
});
