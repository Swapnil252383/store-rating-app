const express = require('express');
const router = express.Router();
const { listStoresForUser, submitRating, updateRating } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ratingValidator } = require('../utils/validators');

// Available to any authenticated Normal User
router.use(authenticate, authorize('NORMAL_USER'));

router.get('/', listStoresForUser);
router.post('/:storeId/rating', [ratingValidator], validate, submitRating);
router.put('/:storeId/rating', [ratingValidator], validate, updateRating);

module.exports = router;
