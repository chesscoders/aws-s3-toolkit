import { createReadStream, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { failures, files, start, stop } from './fake-s3';

const content = Buffer.from('hello world');
const folder = mkdtempSync(join(tmpdir(), 'aws-s3-toolkit-'));
const link = join(folder, 'link');
symlinkSync(resolve('package.json'), link);

let upload, uploadPrivate, download, remove;

beforeAll(async () => {
  await start();
  ({ upload, uploadPrivate, download, remove } = await import('../src/index'));
});

beforeEach(() => {
  files.clear();
  failures.length = 0;
  process.env.AWS_S3_FOLDER = 'test-folder';
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(() => {
  stop();
  rmSync(folder, { recursive: true });
});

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

test.each(['AWS_S3_KEY', 'AWS_S3_SECRET'])('upload rejects when %s is empty', async (name) => {
  vi.resetModules();
  vi.stubEnv(name, '');
  const fresh = await import('../src/index');
  await expect(fresh.upload('a.txt', content)).rejects.toThrow('Set the AWS_S3_KEY');
  expect(files.size).toBe(0);
});

test('the package loads when AWS_S3_REGION is empty', async () => {
  vi.resetModules();
  vi.stubEnv('AWS_S3_REGION', '');
  await expect(import('../src/index')).resolves.toHaveProperty('upload');
});

// Imports run before the app's own code, so .env is loaded only after the package
test('AWS_S3_ENDPOINT can be set after the package loads', async () => {
  vi.resetModules();
  vi.stubEnv('AWS_S3_ENDPOINT', 'http://127.0.0.1:1');
  const fresh = await import('../src/index');
  vi.unstubAllEnvs();
  await fresh.upload('a.txt', content);
  expect([...files.keys()]).toEqual(['/test-bucket/test-folder/a.txt']);
});

test('requests time out after 30 seconds without network activity', async () => {
  vi.resetModules();
  const { getS3Client } = await import('../src/s3-client');
  const fresh = await import('../src/index');
  await fresh.upload('a.txt', content);
  const { socketTimeout } = getS3Client().config.requestHandler.httpHandlerConfigs();
  expect(socketTimeout).toBe(30_000);
});

test('upload rejects when AWS_S3_BUCKET is empty', async () => {
  vi.stubEnv('AWS_S3_BUCKET', '');
  await expect(upload('a.txt', content)).rejects.toThrow('Bucket');
  expect(files.size).toBe(0);
});

test.each(['a b.txt', 'é 日本.txt', 'a#b?c=1&d.txt', 'a%20b+c.txt', 'x/y/z.txt'])(
  'filename %j is encoded and works in upload, download and remove',
  async (filename) => {
    await upload(filename, content);
    const [path] = files.keys();
    expect(decodeURIComponent(path)).toBe(`/test-bucket/test-folder/${filename}`);
    expect(await download(filename)).toEqual(content);
    await remove(filename);
    expect(files.size).toBe(0);
  }
);

test.each([
  ['an empty file', Buffer.alloc(0)],
  ['an empty string', ''],
  ['non-ASCII text', 'é 日本 😀'],
  ['a 6 MB file', Buffer.alloc(6_000_000, 7)],
])('%s survives upload and download', async (_, data) => {
  await upload('a.bin', data);
  const result = await download('a.bin');
  expect(result.equals(Buffer.from(data))).toBe(true);
});

// Without a folder, an empty filename would address the bucket itself
test.each([[''], [undefined], [null], [5], [Promise.resolve('a.txt')]])(
  'filename %s is rejected',
  async (filename) => {
    process.env.AWS_S3_FOLDER = '';
    await expect(upload(filename, content)).rejects.toThrow('filename must be a non-empty string');
    await expect(uploadPrivate(filename, content)).rejects.toThrow(
      'filename must be a non-empty string'
    );
    await expect(download(filename)).rejects.toThrow('filename must be a non-empty string');
    await expect(remove(filename)).rejects.toThrow('filename must be a non-empty string');
  }
);

test.each([[undefined], [null]])('data %j is rejected and keeps the old file', async (data) => {
  await upload('a.txt', content);
  await expect(upload('a.txt', data)).rejects.toThrow('data is required');
  await expect(uploadPrivate('a.txt', data)).rejects.toThrow('data is required');
  expect(await download('a.txt')).toEqual(content);
});

test.each([
  ['a file stream', () => createReadStream('package.json'), readFileSync('package.json')],
  [
    'part of a file',
    () => createReadStream('package.json', { start: 2, end: 9 }),
    readFileSync('package.json').subarray(2, 10),
  ],
  ['a symlink', () => createReadStream(link), readFileSync('package.json')],
  ['a Node stream', () => Readable.from([Buffer.from('ab'), Buffer.from('c')]), 'abc'],
  ['a web stream', () => new Blob(['abc']).stream(), 'abc'],
  [
    'a 12 MB stream',
    () => Readable.from([Buffer.alloc(12_000_000, 7)]),
    Buffer.alloc(12_000_000, 7),
  ],
])('uploadPrivate sends the whole content of %s', async (_, open, expected) => {
  await uploadPrivate('a.bin', open());
  const { body, acl } = files.get('/test-bucket/test-folder/a.bin');
  expect(body.equals(Buffer.from(expected))).toBe(true);
  expect(acl).toBe('private');
});

test('upload rejects when the file behind a stream does not exist', async () => {
  await expect(upload('a.txt', createReadStream('missing.txt'))).rejects.toThrow('ENOENT');
  expect(files.size).toBe(0);
});

test('upload rejects with the S3 error code when access is denied', async () => {
  failures.push((res) => res.writeHead(403).end('<Error><Code>AccessDenied</Code></Error>'));
  await expect(upload('a.txt', content)).rejects.toMatchObject({ name: 'AccessDenied' });
});

test('download rejects instead of returning part of a file', async () => {
  failures.push((res) => {
    res.writeHead(200, { 'content-length': 100 });
    res.write('part', () => res.destroy());
  });
  await expect(download('a.txt')).rejects.toThrow('aborted');
});
