const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// Keep the local uploads directory for backward compatibility
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Cloudinary configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
]);

// Validate uploaded files
function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();

  if (
    !ALLOWED_MIME_TYPES.has(file.mimetype) ||
    !ALLOWED_EXTENSIONS.has(ext)
  ) {
    const err = new Error(
      'Only JPG, JPEG, PNG, and WEBP image files are allowed.'
    );
    err.statusCode = 400;
    return cb(err, false);
  }

  cb(null, true);
}

// Store images permanently in Cloudinary
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'civiclens',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    resource_type: 'image',
    public_id: () =>
      `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`,
  },
});

const maxFileSizeBytes =
  Number(process.env.MAX_FILE_SIZE_MB || 5) * 1024 * 1024;

const maxFiles = Number(process.env.MAX_FILES_PER_UPLOAD || 5);

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxFileSizeBytes,
    files: maxFiles,
  },
});

module.exports = { upload, UPLOAD_DIR };