const multer = require('multer');
const AppError = require('../utils/AppError');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return done(new AppError('Profile picture must be JPEG, PNG, or WebP and no larger than 2 MB.', 400));
    }
    done(null, true);
  },
});

module.exports = (req, res, next) => upload.single('profile_picture')(req, res, (err) => {
  if (!err) return next();
  if (err instanceof multer.MulterError) return next(new AppError(err.code === 'LIMIT_FILE_SIZE' ? 'Profile picture must be no larger than 2 MB.' : 'Upload one profile picture only.', 400));
  next(err);
});
