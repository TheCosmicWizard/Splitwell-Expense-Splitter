const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const { buildNet, simplifyDebts } = require('../utils/settlement');

/**
 * Balances are computed inside MongoDB with two $group pipelines (run in parallel)
 * instead of loading every expense into Node. Both use the {group, date} index for $match.
 */
async function getGroupBalances(group) {
  const gid = new mongoose.Types.ObjectId(group._id);
  const [paid, owed] = await Promise.all([
    Expense.aggregate([
      { $match: { group: gid } },
      { $group: { _id: '$paidBy', total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { group: gid } },
      { $unwind: '$splits' },
      { $group: { _id: '$splits.user', total: { $sum: '$splits.amount' } } },
    ]),
  ]);
  const net = buildNet(group.members, paid, owed);
  return { net, settlements: simplifyDebts(net) };
}

module.exports = { getGroupBalances };
