const fs = require('fs');
const http = require('http');
const path = require('path');
const { buffer } = require('stream/consumers');
const { expect } = require('chai');

const files = new Map();
const fakeS3 = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://127.0.0.1');
  if (req.method === 'PUT') {
    files.set(pathname, await buffer(req));
    return res.end();
  }
  if (req.method === 'DELETE') {
    files.delete(pathname);
    return res.writeHead(204).end();
  }
  if (!files.has(pathname)) {
    return res.writeHead(404).end();
  }
  return res.end(files.get(pathname));
});

let upload, download, remove;

// Set every AWS_S3_* variable before loading the package: dotenv keeps variables that are
// already set, so the tests never use the credentials or the bucket from .env
before(async () => {
  await new Promise((resolve) => fakeS3.listen(0, '127.0.0.1', resolve));
  process.env.AWS_S3_ENDPOINT = `http://127.0.0.1:${fakeS3.address().port}`;
  process.env.AWS_S3_REGION = 'us-east-1';
  process.env.AWS_S3_BUCKET = 'test-bucket';
  process.env.AWS_S3_FOLDER = 'test-folder';
  process.env.AWS_S3_KEY = 'test-key';
  process.env.AWS_S3_SECRET = 'test-secret';
  ({ upload, download, remove } = require('../index'));
});

after(() => {
  fakeS3.close();
});

describe('Upload function', () => {
  it('should be defined', () => {
    expect(upload).to.be.a('function');
  });

  it('should upload a real file successfully', async () => {
    const testFile = fs.readFileSync(path.resolve(__dirname, 'hello-world.txt'));
    const response = await upload('hello-world.txt', testFile);
    expect(response.$metadata.httpStatusCode).to.equal(200);
  });
});

describe('Download function', () => {
  it('should be defined', () => {
    expect(download).to.be.a('function');
  });

  it('should download a real file successfully', async () => {
    const response = await download('hello-world.txt');
    expect(response).to.be.an.instanceof(Buffer);
  });
});

describe('Remove function', () => {
  it('should be defined', () => {
    expect(remove).to.be.a('function');
  });

  it('should remove a real file successfully', async () => {
    const response = await remove('hello-world.txt');
    expect(response.$metadata.httpStatusCode).to.equal(204);
  });
});
