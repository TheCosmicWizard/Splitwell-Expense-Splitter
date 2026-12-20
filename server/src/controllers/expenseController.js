const { z } = require('zod');
const Expense = require('../models/Expense');
const Group = require('../models/Group');
const ApiError = require('../utils/ApiError');
const { computeSplits } = require('../utils/money');
const { getGroupBalances } = require('../services/balanceService');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const paise = z.number().int('Amount must be in whole paise').positive().max(10_000_000_000);

exports.expenseSchema = z.object({
  description: z.string().trim().min(1).max(120),
  amount: paise,
  paidBy: objectId,
  splitType: z.enum(['equal', 'exact', 'percent']),
  participants: z.array(z.object({ user: objectId, value: z.number().nonnegative().optional() })).min(1),
  date: z.coerce.date().optional(),
});

exports.paymentSchema = z.object({ from: objectId, to: objectId, amount: paise });

const memberSet = (group) => new Set(group.members.map(String));

exports.createExpense = async (req, res) => {
  const { description, amount, paidBy, splitType, participants, date } = req.body;
  const members = memberSet(req.group);
  if (![paidBy, ...participants.map((p) => p.user)].every((id) => members.has(id)))
    throw new ApiError(400, 'Payer and participants must all be group members');

  const splits = computeSplits(splitType, amount, participants);
  const expense = await Expense.create({
    group: req.group._id, description, amount, paidBy, splitType, splits, date, createdBy: req.userId,
  });
  await Group.updateOne({ _id: req.group._id }, { $set: { updatedAt: new Date() } });
  res.status(201).json({ expense });
};

exports.listExpenses = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
  const filter = { group: req.group._id };
  const [expenses, total] = await Promise.all([
    Expense.find(filter).sort({ date: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Expense.countDocuments(filter),
  ]);
  res.json({ expenses, page, pages: Math.ceil(total / limit), total });
};

exports.deleteExpense = async (req, res) => {
  const expense = await Expense.findOneAndDelete({ _id: req.params.expenseId, group: req.group._id });
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.status(204).end();
};

exports.getBalances = async (req, res) => {
  const { net, settlements } = await getGroupBalances(req.group);
  res.json({ balances: net, settlements });
};

exports.createPayment = async (req, res) => {
  const { from, to, amount } = req.body;
  const members = memberSet(req.group);
  if (from === to) throw new ApiError(400, 'Cannot pay yourself');
  if (!members.has(from) || !members.has(to)) throw new ApiError(400, 'Both users must be group members');

  const payment = await Expense.create({
    group: req.group._id, type: 'payment', description: 'Settlement', amount, paidBy: from,
    splitType: 'exact', splits: [{ user: to, amount }], createdBy: req.userId,
  });
  res.status(201).json({ payment });
};
