const express = require('express');
const router = express.Router();

const { authenticateToken, authenticateAdmin } = require('../jwt');

// 用户认证路由
const userController = require('../controllers/userController');
router.post('/tongue/user/login', userController.login);
router.post('/tongue/user/register', userController.register);
router.get('/tongue/user/userInfo', authenticateToken, userController.getUserInfo);
router.post('/tongue/user/userInfo', authenticateToken, userController.getUserInfo);
router.post('/tongue/user/changePassword', authenticateToken, userController.changePassword);
router.post('/tongue/user/updateProfile', authenticateToken, userController.updateProfile);

// 舌诊相关路由
const diagnosisController = require('../controllers/diagnosisController');
router.post('/tongue/ai/startDetection', authenticateToken, diagnosisController.startDetection);
router.post('/tongue/ai/detectionInfo', authenticateToken, diagnosisController.getDetectionInfo);
router.get('/tongue/ai/detectionInfo', authenticateToken, diagnosisController.getDetectionInfo);
router.get('/tongue/diagnosis/history', authenticateToken, diagnosisController.getDiagnosisHistory);
router.get('/tongue/diagnosis/detail/:id', authenticateToken, diagnosisController.getDiagnosisDetail);

// 问卷相关路由
const wenjuanController = require('../controllers/wenjuanController');
router.post('/wenjuan/template/list', authenticateToken, wenjuanController.getTemplateList);
router.get('/wenjuan/template/list', authenticateToken, wenjuanController.getTemplateList);
router.post('/tongue/wenjuan/submit', authenticateToken, wenjuanController.submitWenjuan);
router.get('/tongue/wenjuan/result', authenticateToken, wenjuanController.getWenjuanResult);
router.post('/tongue/wenjuan/result', authenticateToken, wenjuanController.getWenjuanResult);

// 五大诊断模块路由（眼诊/面诊/手诊/语音/问诊）
const moduleController = require('../controllers/moduleController');
router.get('/module/:module/features', authenticateToken, moduleController.getModuleFeatures);
router.post('/module/:module/analyze', authenticateToken, moduleController.submitAnalysis);
router.get('/module/result', authenticateToken, moduleController.getResult);
router.get('/module/history', authenticateToken, moduleController.getHistory);

// 管理员路由
const adminController = require('../controllers/adminController');
router.get('/admin/users', authenticateAdmin, adminController.getUsers);
router.get('/admin/users/:id', authenticateAdmin, adminController.getUserDetail);
router.post('/admin/users/updateStatus', authenticateAdmin, adminController.updateUserStatus);
router.delete('/admin/users/:id', authenticateAdmin, adminController.deleteUser);
router.get('/admin/diagnosis', authenticateAdmin, adminController.getAllDiagnosisRecords);
router.get('/admin/wenjuan', authenticateAdmin, adminController.getAllWenjuanRecords);
router.get('/admin/statistics', authenticateAdmin, adminController.getStatistics);
router.post('/admin/diagnosis/notes', authenticateAdmin, adminController.addDoctorNotes);
router.get('/admin/logs', authenticateAdmin, adminController.getAdminLogs);
router.get('/admin/pool-status', authenticateAdmin, adminController.getPoolStatus);
router.post('/admin/pool-reset', authenticateAdmin, adminController.resetPoolStats);

module.exports = router;
