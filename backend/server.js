const express = require('express');
const cors = require('cors');

const authRoutes = require('./src/routes/auth');
const leaveTypeRoutes = require('./src/routes/leaveTypes');
const leaveBalanceRoutes = require('./src/routes/leaveBalances');
const publicHolidayRoutes = require('./src/routes/publicHolidays');
const leaveRequestRoutes = require('./src/routes/leaveRequests');
const userRoutes = require('./src/routes/users');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/leave-types', leaveTypeRoutes);
app.use('/api/leave-balances', leaveBalanceRoutes);
app.use('/api/public-holidays', publicHolidayRoutes);
app.use('/api/leave-requests', leaveRequestRoutes);
app.use('/api/users', userRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// 404 handler
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`HRFlow backend running on http://localhost:${PORT}`);
});

module.exports = app;
