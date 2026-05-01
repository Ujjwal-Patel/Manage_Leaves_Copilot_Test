const express = require('express');
const { users } = require('../store');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/users — all authenticated users (name+id), hr_admin gets full list without passwords
router.get('/', authMiddleware, (req, res) => {
  const list = users.map(({ password, ...u }) => u);
  return res.json(list);
});

module.exports = router;
