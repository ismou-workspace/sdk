# Core storage

Every stored file belongs to an app (never to an account): apps upload, read and delete theirs server to server with their client credentials (`createCoreStorageClient`). The storage **only keeps files**: up to 50 MB (`MAX_STORED_FILE_BYTES`), byte for byte, with their declared type (sanitised to a MIME pattern, else `application/octet-stream`). What a file is, and what to make of it, is the app's business.

- **Public** files are served to anyone holding their URL (avatars, contact photos); **private** ones only to their owning app, which relays them after its own checks.
- Whatever a file holds, it is served **inert**: `nosniff` and a sandboxing `Content-Security-Policy` (no scripts, an opaque origin), so it never runs as the core.
- **Pictures** people upload are normalised by the app before storing them, with `normalizeImage` (`@ismou-workspace/server-kit/images`, on sharp): PNG, JPEG or WebP up to 5 MB (`MAX_IMAGE_UPLOAD_BYTES`), auto-rotated, fitted into 512 px, re-encoded as a WebP without metadata. The core does the same for account avatars, its own files. It also serves every account's avatar as a PNG, photo or generated face alike (`accountAvatarImage`), for clients that draw no face themselves; `generatedAvatarSvg` (`@ismou-workspace/ui/avatar`) is the face `EntityAvatar` draws, as an SVG document. A separate entry point, so only the apps handling pictures load sharp (and list it as an external of their bundle).
- A `GET` answers one byte range (`Range`, `If-Range`, `206`, `416`), with the file's hash as `ETag`.
- Stored files are part of [Ismou's backups](persistence-and-runtime.md#backups).
