const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const {
  getDashboardSummary,
  getForecasting,
  getStockLogs,
  getActivityLogs,
} = require('../controllers/dashboardController');

router.use(authMiddleware);

router.get('/summary', getDashboardSummary);
router.get('/forecasting', getForecasting);
router.get('/stock-logs', getStockLogs);
router.get('/activity-logs', getActivityLogs);

module.exports = router;
