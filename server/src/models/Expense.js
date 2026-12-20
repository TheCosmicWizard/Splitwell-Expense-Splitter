const { Schema, model } = require('mongoose');

/**
 * One collection for both expenses and settle-up payments:
 *  - expense: paidBy paid `amount`, shared across `splits`
 *  - payment: paidBy handed `amount` to the single user in `splits`
 * The balance maths is identical (paid - owed), so no special casing is needed.
 */
const expenseSchema = new Schema(
  {
    group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
    type: { type: String, enum: ['expense', 'payment'], default: 'expense' },
    description: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 1, validate: Number.isInteger }, // paise
    paidBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    splitType: { type: String, enum: ['equal', 'exact', 'percent'], default: 'equal' },
    splits: [
      {
        _id: false,
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        amount: { type: Number, required: true, min: 0, validate: Number.isInteger },
      },
    ],
    date: { type: Date, default: Date.now },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

expenseSchema.index({ group: 1, date: -1 }); // paginated list + $match in balance pipelines

module.exports = model('Expense', expenseSchema);
