const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const { sendResponse } = require('../utils/response');

const JWT_SECRET = process.env.JWT_SECRET || 'leannode-dev-secret';

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return sendResponse(res, 401, 'Unauthorized: missing token', null);
    }

    //ถ้าขึ้นต้นด้วย Bearer ตัด 7 ตัวอักษาเเรกออก
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : authHeader.trim();

    if (!token) {
      return sendResponse(res, 401, 'Unauthorized: invalid token', null);
    }
//ตรวจสอบความถูกต้องเเละวันหมดอายุ
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return sendResponse(res, 401, 'Unauthorized: user not found', null);
    }
    //เช็ค อนญ
    if (!user.isApproved) {
      return sendResponse(res, 403, 'Account not approved yet', null);
    }

    req.auth = decoded;
    req.user = user;
    next();
  } catch (error) {
    return sendResponse(res, 401, 'Unauthorized: invalid or expired token', null);
  }
};
