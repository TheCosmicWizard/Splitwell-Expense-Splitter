const ApiError = require('./ApiError');

/**
 * Largest-remainder allocation: splits `total` (int) proportionally to `weights`
 * so the parts always sum to exactly `total`. O(n log n).
 */
function allocate(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) throw new ApiError(400, 'Split weights must be positive');
  const parts = weights.map((w, i) => {
    const raw = (total * w) / sum;
    return { i, base: Math.floor(raw), frac: raw - Math.floor(raw) };
  });
  let leftover = total - parts.reduce((a, p) => a + p.base, 0);
  [...parts].sort((a, b) => b.frac - a.frac || a.i - b.i).forEach((p) => {
    if (leftover-- > 0) p.base += 1;
  });
  return parts.map((p) => p.base);
}

/**
 * participants: [{ user, value? }]
 *  equal   -> value ignored
 *  exact   -> value = amount in paise, must sum to total
 *  percent -> value = percentage (up to 2 decimals), must sum to 100
 */
function computeSplits(splitType, total, participants) {
  const users = participants.map((p) => String(p.user));
  if (new Set(users).size !== users.length) throw new ApiError(400, 'Duplicate participants');

  if (splitType === 'equal') {
    return allocate(total, users.map(() => 1)).map((amount, i) => ({ user: users[i], amount }));
  }

  if (splitType === 'exact') {
    const sum = participants.reduce((a, p) => a + (p.value ?? 0), 0);
    if (sum !== total) throw new ApiError(400, `Exact amounts must add up to the total (got ${sum}, expected ${total})`);
    return participants.map((p) => ({ user: String(p.user), amount: p.value }));
  }

  if (splitType === 'percent') {
    const bps = participants.map((p) => Math.round((p.value ?? 0) * 100)); // basis points -> no float drift
    if (bps.reduce((a, b) => a + b, 0) !== 10000) throw new ApiError(400, 'Percentages must add up to 100');
    return allocate(total, bps).map((amount, i) => ({ user: users[i], amount }));
  }

  throw new ApiError(400, 'Unknown split type');
}

module.exports = { allocate, computeSplits };
