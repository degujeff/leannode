const express = require('express');
const mongoose = require('mongoose');
const User = require('../../../models/user.model');
const { sendResponse } = require('../../../utils/response');

const router = express.Router();

// [PUT] /api/v1/users/:id/approve
router.put('/:id/approve', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendResponse(res, 400, 'User not found', null);
    }

    const approveFlag =
      req.body && typeof req.body.isApproved === 'boolean'
        ? req.body.isApproved
        : true;

    const user = await User.findByIdAndUpdate(
      id,
      { isApproved: approveFlag },
      { returnDocument: 'after' }
    ).select('-password');

    if (!user) {
      return sendResponse(res, 400, 'User not found', null);
    }

    return sendResponse(res, 200, 'User approved successfully', user);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
