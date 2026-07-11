const multer = require('multer');
const { config } = require('../config/env');
const { ApiError } = require('../types/errors');

const storage = multer.memoryStorage();

function fileFilter(_req, file, callback) {
  const isCsvMimeType = ['text/csv', 'application/vnd.ms-excel', 'application/csv'].includes(
    file.mimetype
  );
  const isCsvExtension = file.originalname.toLowerCase().endsWith('.csv');

  if (!isCsvMimeType && !isCsvExtension) {
    callback(new ApiError(400, 'INVALID_FILE_TYPE', 'Only .csv files are supported.'));
    return;
  }
  callback(null, true);
}

const csvUploadMiddleware = multer({
  storage,
  limits: { fileSize: config.maxUploadSizeBytes },
  fileFilter,
}).single('file');

module.exports = { csvUploadMiddleware };
