import multer from 'multer';

// default to 5MB, or allow override via environment variable
const DEFAULT_MAX_SIZE = 5 * 1024 * 1024;
const MAX_SIZE =
  Number.parseInt(process.env.MAX_FILE_SIZE, 10) || DEFAULT_MAX_SIZE;

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(), // store files in memory (buffer) for GCS upload
  limits: {
    fileSize: MAX_SIZE,
    files: 1,
  },
  // security: validate that the uploaded file is an allowed image format
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      const error = new Error(
        'Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.'
      );
      error.code = 'INVALID_FILE_TYPE';
      cb(error);
    }
  },
});

export { upload };
