/**
 * net: { userId: paise }  (positive = is owed money, negative = owes money). Must sum to 0.
 *
 * Greedy debt simplification:
 *   1. Split users into debtors and creditors, sort each by amount desc.   O(n log n)
 *   2. Two-pointer sweep: the largest debtor pays the largest creditor
 *      min(debt, credit). Every step fully settles at least one person,
 *      so we emit at most (n - 1) payments.                                O(n)
 *
 * Finding the true minimum number of payments is NP-hard (it reduces to
 * partitioning the balances into the most zero-sum subsets), so this greedy
 * is the standard practical choice: optimal in count for most real groups,
 * never worse than n - 1, and deterministic.
 */
function simplifyDebts(net) {
  const debtors = [];
  const creditors = [];
  for (const [user, v] of Object.entries(net)) {
    if (v < 0) debtors.push({ user, amt: -v });
    else if (v > 0) creditors.push({ user, amt: v });
  }
  const byAmount = (a, b) => b.amt - a.amt || a.user.localeCompare(b.user);
  debtors.sort(byAmount);
  creditors.sort(byAmount);

  const payments = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const amount = Math.min(d.amt, c.amt);
    payments.push({ from: d.user, to: c.user, amount });
    d.amt -= amount;
    c.amt -= amount;
    if (d.amt === 0) i++;
    if (c.amt === 0) j++;
  }
  return payments;
}

/** paidRows / owedRows: [{ _id: userId, total: paise }] from the aggregation pipelines. */
function buildNet(memberIds, paidRows, owedRows) {
  const net = Object.fromEntries(memberIds.map((id) => [String(id), 0]));
  for (const r of paidRows) net[String(r._id)] = (net[String(r._id)] ?? 0) + r.total;
  for (const r of owedRows) net[String(r._id)] = (net[String(r._id)] ?? 0) - r.total;
  return net;
}

module.exports = { simplifyDebts, buildNet };
