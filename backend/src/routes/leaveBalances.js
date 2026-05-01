const express = require('express');
const { leaveBalances, leaveTypes } = require('../store');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = express.Router();

function enrichBalances(balances) {
  return balances.map((b) => {
    const lt = leaveTypes.find((t) => t.id === b.leaveTypeId);
    return { ...b, leaveTypeName: lt ? lt.name : 'Unknown' };
  });
}

// GET /api/leave-balances — current user's balances
router.get('/', authMiddleware, (req, res) => {
  const balances = leaveBalances.filter((b) => b.userId === req.user.id);
  return res.json(enrichBalances(balances));
});

// GET /api/leave-balances/:userId — specific user (hr_admin only)
router.get('/:userId', authMiddleware, requireRole('hr_admin'), (req, res) => {
  const { userId } = req.params;
  const balances = leaveBalances.filter((b) => b.userId === userId);
  return res.json(enrichBalances(balances));
});

module.exports = router;
