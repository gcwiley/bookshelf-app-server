// with Google Cloud Storage

const fileUpload = bucket.file(fileName);
await fileUpload.save(req.file.buffer, {
  metadata: { contentType: req.file.mimetype },
});

// with AWS S3
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

await S3Client.send(
  new PutObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: fileName,
    Body: req.file.buffer,
    ContentType: req.file.mimetype,
  })
);
