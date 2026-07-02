const express = require('express');
const router = express.Router();
const {
  dashboard,
  createUser,
  listUsers,
  getUserDetail,
  createStore,
  listStores,
} = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  nameValidator,
  addressValidator,
  emailValidator,
  passwordValidator,
} = require('../utils/validators');
const { body } = require('express-validator');

// All admin routes require authentication + ADMIN role
router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', dashboard);

router.post(
  '/users',
  [
    nameValidator,
    emailValidator,
    addressValidator,
    passwordValidator,
    body('role').optional().isIn(['ADMIN', 'NORMAL_USER', 'STORE_OWNER']),
  ],
  validate,
  createUser
);

router.get('/users', listUsers);
router.get('/users/:id', getUserDetail);

router.post(
  '/stores',
  [
    body('name').trim().isLength({ min: 1, max: 60 }).withMessage('Store name is required (max 60 chars).'),
    emailValidator,
    addressValidator,
    body('ownerId').optional({ nullable: true }).isInt().withMessage('ownerId must be a valid user id.'),
  ],
  validate,
  createStore
);

router.get('/stores', listStores);

module.exports = router;
