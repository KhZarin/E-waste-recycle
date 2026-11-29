const express = require('express');
const { getMyDashboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/me', protect, getMyDashboard);

module.exports = router;