import path from 'node:path';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Storage } from '@google-cloud/storage';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BUCKET_NAME =
  process.env.GCS_BUCKET_NAME || 'bookshelf-app-b9508.firebasestorage.app';

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

let storageClient;

export function getBucket() {
  if (!storageClient) {
    const isProduction = Boolean(
      process.env.NODE_ENV === 'production' ||
      process.env.GAE_ENV ||
      process.env.K_SERVICE
    );

    if (isProduction) {
      storageClient = new Storage();
    } else {
      const credentials = JSON.parse(
        readFileSync(
          path.join(__dirname, '../../credentials/service-account.json'),
          'utf-8'
        )
      );
      storageClient = new Storage({
        projectId: credentials.project_id,
        credentials,
      });
    }
  }
  return storageClient.bucket(BUCKET_NAME);
}

export async function uploadImageToBucket(
  file,
  folder = 'covers',
  prefix = ''
) {
  const ext = MIME_TO_EXT[file.mimetype] || 'jpg';
  const fileName = `${folder}/${prefix ? `${prefix}-` : ''}${Date.now()}-${randomUUID()}.${ext}`;
  const fileUpload = getBucket().file(fileName);

  await fileUpload.save(file.buffer, {
    metadata: { contentType: file.mimetype },
    resumable: false,
  });

  await fileUpload.makePublic();
  return fileUpload.publicUrl();
}
