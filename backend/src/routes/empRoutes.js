const express = require('express');
const controller = require('../controllers/empController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const { createRules, updateRules, getByIdRules, deleteRules, searchRules } = require('../validators/empValidators');

const router = express.Router();

// Every employee route requires a valid JWT
router.use(auth);

router.get('/employees/search', searchRules, validate, controller.search);
router.get('/employees', controller.getAll);
router.post('/employees', upload, createRules, validate, controller.create);
router.get('/employees/:eid', getByIdRules, validate, controller.getById);
router.put('/employees/:eid', upload, updateRules, validate, controller.update);
router.delete('/employees', deleteRules, validate, controller.remove);

module.exports = router;
