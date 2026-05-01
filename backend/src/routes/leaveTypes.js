const express = require('express');
const { leaveTypes } = require('../store');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/leave-types
router.get('/', authMiddleware, (req, res) => {
  return res.json(leaveTypes);
});

module.exports = router;
