const { Router } = require('express');
const { csvUploadMiddleware } = require('../middleware/upload.middleware');
const { importCsvHandler } = require('../controllers/import.controller');

const router = Router();

router.post('/import', csvUploadMiddleware, importCsvHandler);

module.exports = router;
