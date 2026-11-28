const express = require('express');
const {
  getMyImpact,
  calculatePreview,
} = require('../controllers/impactController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/me', protect, getMyImpact);
router.get('/calculate', protect, calculatePreview);

module.exports = router;