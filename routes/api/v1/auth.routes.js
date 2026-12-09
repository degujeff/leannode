const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../../../models/user.model');
const { sendResponse } = require('../../../utils/response');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'leannode-dev-secret';

function sanitizeUser(userDoc) {
  const obj = userDoc.toObject();
  delete obj.password;
  return obj;
}


// [POST] /api/v1/register
router.post('/register', async (req, res, next) => {
  //เช็คข้อมูลเบื้องต้น
  try {
    const { username, email, name, age, phone, password } = req.body;
    const normalizedName = name ? String(name).trim() : '';
    const normalizedEmail = email ? String(email).trim().toLowerCase() : '';
    const normalizedUsername = username ? String(username).trim() : undefined;

    if (!normalizedName || !normalizedEmail || !password) {
      return sendResponse(
        res,
        400,
        'Please provide name, email and password',
        null
      );
    }

    //เช็คผู้ใช้ซ้ำ
    const duplicateChecks = [{ email: normalizedEmail }];
    if (normalizedUsername) duplicateChecks.push({ username: normalizedUsername });

    const existingUser = await User.findOne({ $or: duplicateChecks });
    if (existingUser) {
      return sendResponse(res, 400, 'User already exists', null);
    }
    //เข้ารหัส
    const hashedPassword = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      name: normalizedName,
      age,
      phone: phone ? String(phone).trim() : undefined,
      password: hashedPassword,
      isApproved: false
    });

    return sendResponse(
      res,
      201,
      'Register success, waiting for approval',
      sanitizeUser(user)
    );
  } catch (error) {
    return next(error);
  }
});

// [POST] /api/v1/login
//เช็ค input
router.post('/login', async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    const identifier = email
      ? String(email).trim().toLowerCase()
      : username
      ? String(username).trim()
      : '';

      if (!identifier || !password) {
        return sendResponse(
          res,
          400,
          'Please provide username or email and password',
          null
        );
      }

      const user = await User.findOne({
        $or: [{ email: identifier }, { username: identifier }]
      });

      if (!user) {
        return sendResponse(res, 400, 'User not found, please register', null);
      }
    //เช็คพาสเวิด
    const isPasswordValid = await bcrypt.compare(String(password), user.password);
    if (!isPasswordValid) {
      return sendResponse(res, 400, 'Invalid password', null);
    }

    if (!user.isApproved) {
      return sendResponse(
        res,
        401,
        'Account is not approved yet, please wait for approval',
        {
          _id: user._id,
          username: user.username,
          email: user.email,
          isApproved: user.isApproved
        }
      );
    }
  //เช็คเเล้วให้ token
    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
        email: user.email,
        isApproved: user.isApproved
      },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    return sendResponse(res, 200, 'Login success', {
      token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
