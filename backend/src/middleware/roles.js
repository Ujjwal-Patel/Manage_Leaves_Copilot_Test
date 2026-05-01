function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient role' });
    }
    next();
  };
}

function isHRAdmin(user) {
  return user && user.role === 'hr_admin';
}

function isManager(user) {
  return user && user.role === 'manager';
}

function isEmployee(user) {
  return user && user.role === 'employee';
}

module.exports = { requireRole, isHRAdmin, isManager, isEmployee };
