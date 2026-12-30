# Changelog

## 2.0.0 - 2026-12-30

### Breaking changes

- The package no longer loads `.env`. Load it in your app, for example with `node --env-file=.env app.js`.

### Changed

- `AWS_S3_ENDPOINT` and `AWS_S3_REGION` are read on the first request instead of when the package loads, so the app can load `.env` after importing the package.

## 1.1.1 - 2026-12-28

### Breaking changes

- Deep imports such as `aws-s3-toolkit/dist/upload` no longer work. Import from `aws-s3-toolkit`.

### Added

- The published package includes `CHANGELOG.md`.

## 1.1.0 - 2026-12-28

### Added

- `upload` and `uploadPrivate` accept any stream: symlinks, parts of a file, named pipes, Node streams and web streams.

### Changed

- Files over 5 MB are uploaded in parts. An interrupted upload can leave unfinished parts in the bucket; a lifecycle rule for incomplete multipart uploads removes them.
- Filenames must be non-empty strings. Numbers are no longer accepted, and a forgotten `await` no longer saves the file as `[object Promise]`.
- `@aws-sdk/client-s3` 3.1197.0 or newer is required, and `@aws-sdk/lib-storage` is a new dependency.
- Downloads use less memory.

### Fixed

- Requests fail after about 30 seconds without network activity instead of waiting forever.
- An empty `AWS_S3_REGION` no longer throws when the package loads, only on the first request.
- Uploading a stream of a missing file rejects instead of crashing the app.

## 1.0.0 - 2026-12-28

### Breaking changes

- Node 22 or newer is required.
- Deep imports such as `aws-s3-toolkit/src/upload` no longer work. Import from `aws-s3-toolkit`.
- An empty filename throws an error. Before, `remove('')` without `AWS_S3_FOLDER` sent a DELETE request to the bucket itself.
- Uploading `undefined` or `null` throws an error. Before, it replaced the file with an empty one.

### Added

- TypeScript types.

### Changed

- Missing credentials give an error that names `AWS_S3_KEY` and `AWS_S3_SECRET`.
