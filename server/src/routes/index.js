const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { requireAuth, requireGroupMember } = require('../middleware/auth');
const auth = require('../controllers/authController');
const groups = require('../controllers/groupController');
const ex = require('../controllers/expenseController');

router.post('/auth/register', validate(auth.registerSchema), asyncHandler(auth.register));
router.post('/auth/login', validate(auth.loginSchema), asyncHandler(auth.login));
router.get('/auth/me', requireAuth, asyncHandler(auth.me));

router.use('/groups', requireAuth);
router.route('/groups')
  .get(asyncHandler(groups.listGroups))
  .post(validate(groups.createGroupSchema), asyncHandler(groups.createGroup));

const g = '/groups/:groupId';
router.get(g, requireGroupMember, asyncHandler(groups.getGroup));
router.post(`${g}/members`, requireGroupMember, validate(groups.addMemberSchema), asyncHandler(groups.addMember));

router.route(`${g}/expenses`)
  .get(requireGroupMember, asyncHandler(ex.listExpenses))
  .post(requireGroupMember, validate(ex.expenseSchema), asyncHandler(ex.createExpense));
router.delete(`${g}/expenses/:expenseId`, requireGroupMember, asyncHandler(ex.deleteExpense));

router.get(`${g}/balances`, requireGroupMember, asyncHandler(ex.getBalances));
router.post(`${g}/payments`, requireGroupMember, validate(ex.paymentSchema), asyncHandler(ex.createPayment));

module.exports = router;
