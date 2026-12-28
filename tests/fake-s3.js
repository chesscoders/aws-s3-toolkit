const http = require('http');
const { buffer } = require('stream/consumers');

// In-memory S3 on localhost: maps "/bucket/key" to the uploaded body and ACL
const files = new Map();
// Functions that answer the next requests instead of the code below, to simulate S3 errors
const failures = [];

const server = http.createServer(async (req, res) => {
  const failure = failures.shift();
  if (failure) {
    return failure(res);
  }
  const [path] = req.url.split('?');
  if (req.method === 'PUT') {
    files.set(path, { body: await buffer(req), acl: req.headers['x-amz-acl'] });
    return res.end();
  }
  if (req.method === 'DELETE') {
    files.delete(path);
    return res.writeHead(204).end();
  }
  if (!files.has(path)) {
    return res.writeHead(404).end('<Error><Code>NoSuchKey</Code></Error>');
  }
  return res.end(files.get(path).body);
});

// Sets every AWS_S3_* variable. Call it before loading the package: dotenv keeps variables
// that are already set, so the tests never use the credentials or the bucket from .env
const start = async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  process.env.AWS_S3_ENDPOINT = `http://127.0.0.1:${server.address().port}`;
  process.env.AWS_S3_REGION = 'us-east-1';
  process.env.AWS_S3_BUCKET = 'test-bucket';
  process.env.AWS_S3_FOLDER = 'test-folder';
  process.env.AWS_S3_KEY = 'test-key';
  process.env.AWS_S3_SECRET = 'test-secret';
};

const stop = () => server.close();

module.exports = { failures, files, start, stop };
