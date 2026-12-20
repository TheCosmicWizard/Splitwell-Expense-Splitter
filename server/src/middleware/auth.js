const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const Group = require('../models/Group');

exports.requireAuth = (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new ApiError(401, 'Authentication required'));
  try {
    req.userId = jwt.verify(token, jwtSecret).sub;
    next();
  } catch {
    next(new ApiError(401, 'Invalid or expired token'));
  }
};

// Loads :groupId and guarantees the caller is a member (authorization, not just authentication).
exports.requireGroupMember = asyncHandler(async (req, _res, next) => {
  const group = await Group.findOne({ _id: req.params.groupId, members: req.userId });
  if (!group) throw new ApiError(404, 'Group not found');
  req.group = group;
  next();
});
