const RecyclingPoint = require('../models/RecyclingPoint');
const {
  buildProfiles,
  estimateImpact,
  calculateUserImpact,
} = require('../services/impactService');

const { DEVICE_CATEGORIES } = RecyclingPoint;
const MAX_WEIGHT_KG = 10000;

// @route   GET /api/impact/me
// @access  Private
// FR10: login kora user er confirmed recycling er environmental impact
const getMyImpact = async (req, res) => {
  try {
    const impact = await calculateUserImpact(req.user._id);
    res.json(impact);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route   GET /api/impact/calculate?deviceType=smartphone&weightKg=2
// @access  Private
// Recycle korar age impact koto hobe tar estimate
const calculatePreview = async (req, res) => {
  try {
    const { deviceType } = req.query;
    const weightKg = parseFloat(req.query.weightKg);

    if (!DEVICE_CATEGORIES.includes(deviceType)) {
      return res.status(400).json({ message: 'Invalid e-waste type' });
    }

    if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > MAX_WEIGHT_KG) {
      return res
        .status(400)
        .json({ message: 'Weight must be a number greater than 0' });
    }

    const impact = estimateImpact(
      [{ deviceType, weightKg }],
      await buildProfiles()
    );

    res.json({ deviceType, weightKg, ...impact });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getMyImpact, calculatePreview };