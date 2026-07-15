const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'tongue_diagnosis_secret_2026';

function generateToken(userId, role) {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: '7d' });
}

function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return { valid: true, userId: decoded.userId, role: decoded.role };
  } catch (error) {
    return { valid: false, message: error.message };
  }
}

// 普通用户认证
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ bizcode: 401, bizmsg: '未提供token' });
  }
  const result = verifyToken(token);
  if (!result.valid) {
    return res.status(403).json({ bizcode: 403, bizmsg: '无效的token' });
  }
  req.userId = result.userId;
  req.userRole = result.role;
  next();
}

// 管理员认证
function authenticateAdmin(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ bizcode: 401, bizmsg: '未提供token' });
  }
  const result = verifyToken(token);
  if (!result.valid) {
    return res.status(403).json({ bizcode: 403, bizmsg: '无效的token' });
  }
  if (result.role !== 'admin') {
    return res.status(403).json({ bizcode: 403, bizmsg: '无管理员权限' });
  }
  req.userId = result.userId;
  req.userRole = result.role;
  next();
}

module.exports = {
  generateToken,
  verifyToken,
  authenticateToken,
  authenticateAdmin,
  JWT_SECRET
};
