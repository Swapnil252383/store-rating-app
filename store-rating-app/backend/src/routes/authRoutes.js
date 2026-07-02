const express = require('express');
const router = express.Router();
const { signup, login, updatePassword, me } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  nameValidator,
  addressValidator,
  emailValidator,
  passwordValidator,
} = require('../utils/validators');

router.post(
  '/signup',
  [nameValidator, emailValidator, addressValidator, passwordValidator],
  validate,
  signup
);

router.post('/login', login);
router.put('/update-password', authenticate, updatePassword);
router.get('/me', authenticate, me);

module.exports = router;
