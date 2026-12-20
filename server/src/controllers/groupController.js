const { z } = require('zod');
const Group = require('../models/Group');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

exports.createGroupSchema = z.object({ name: z.string().trim().min(1).max(80) });
exports.addMemberSchema = z.object({ email: z.string().trim().toLowerCase().email() });

exports.createGroup = async (req, res) => {
  const group = await Group.create({ name: req.body.name, members: [req.userId], createdBy: req.userId });
  res.status(201).json({ group });
};

exports.listGroups = async (req, res) => {
  const groups = await Group.find({ members: req.userId }).sort({ updatedAt: -1 }).lean();
  res.json({ groups });
};

exports.getGroup = async (req, res) => {
  const group = await req.group.populate('members', 'name email');
  res.json({ group });
};

exports.addMember = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) throw new ApiError(404, 'No registered user with that email');
  // $addToSet makes this idempotent and race-safe (no read-modify-write).
  await Group.updateOne({ _id: req.group._id }, { $addToSet: { members: user._id } });
  const group = await Group.findById(req.group._id).populate('members', 'name email');
  res.json({ group });
};
