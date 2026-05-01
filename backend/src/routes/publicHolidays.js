const express = require('express');
const { publicHolidays } = require('../store');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/public-holidays
router.get('/', authMiddleware, (req, res) => {
  return res.json(publicHolidays);
});

module.exports = router;
