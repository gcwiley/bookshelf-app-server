import { Storage } from '@google-cloud/storage';

const storage = new Storage(); // uses Application Default Credentials on Cloud Run automatically
const bucket = storage.bucket(
  process.env.GCS_BUCKET_NAME || 'bookshelf-app-covers'
);
