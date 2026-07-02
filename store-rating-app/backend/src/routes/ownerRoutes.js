const express = require('express');
const router = express.Router();
const { dashboard } = require('../controllers/ownerController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('STORE_OWNER'));

router.get('/dashboard', dashboard);

module.exports = router;
