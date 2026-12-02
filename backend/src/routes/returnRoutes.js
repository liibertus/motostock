const express = require('express');
const router = express.Router();
const returnController = require('../controllers/returnController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);
router.get('/', returnController.getReturns);
router.post('/', returnController.createReturn);

module.exports = router;