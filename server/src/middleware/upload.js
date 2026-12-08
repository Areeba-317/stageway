const multer = require('multer');

const MAX_SIZE = 100 * 1024 * 1024; // 100 MB (videos)
const TYPES = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' };

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB (profile pictures)
const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const makeUploader = (types, maxSize, message) => multer({
     storage: multer.memoryStorage(),
     limits: { fileSize: maxSize, files: 1 },
     fileFilter: (req, file, cb) => {
          if (types[file.mimetype]) return cb(null, true);
          const err = new Error(message);
          err.name = 'UploadError';
          cb(err);
     },
});

const upload = makeUploader(TYPES, MAX_SIZE, 'Only MP4, WebM or MOV videos are allowed');
const uploadImage = makeUploader(IMAGE_TYPES, MAX_IMAGE_SIZE, 'Only JPG, PNG or WebP images are allowed');

module.exports = { upload, uploadImage, TYPES, IMAGE_TYPES, MAX_SIZE, MAX_IMAGE_SIZE };