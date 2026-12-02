const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);

router.get('/summary', dashboardController.getDashboardSummary);
router.get('/forecasting', dashboardController.getForecasting);
router.get('/stock-logs', dashboardController.getStockLogs);

module.exports = router;