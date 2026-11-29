const User = require('../models/User');
const RecyclingSubmission = require('../models/RecyclingSubmission');
const { calculateUserImpact } = require('../services/impactService');
const { getAchievementStatus } = require('../utils/achievements');

const HISTORY_LIMIT = 10;

// @route   GET /api/dashboard/me
// @access  Private
// FR11: user er total recycled e-waste, credit, level, materials, history ar impact
const getMyDashboard = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const [impact, history, statusRows] = await Promise.all([
      calculateUserImpact(user._id),
      RecyclingSubmission.find({ user: user._id })
        .sort({ createdAt: -1 })
        .limit(HISTORY_LIMIT)
        .populate('recyclingPoint', 'name area'),
      RecyclingSubmission.aggregate([
        { $match: { user: user._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const submissionCounts = {
      pending: 0,
      confirmed: 0,
      rejected: 0,
      cancelled: 0,
    };
    statusRows.forEach((row) => {
      submissionCounts[row._id] = row.count;
    });

    const greenCredits = user.greenCredits || 0;
    const achievement = getAchievementStatus(greenCredits);

    res.json({
      user: { name: user.name, email: user.email, role: user.role },
      summary: {
        totalRecycledKg: Number((user.totalRecycledKg || 0).toFixed(3)),
        greenCredits,
        totalItems: impact.totalItems,
        confirmedSubmissions: impact.confirmedSubmissions,
        submissionCounts,
      },
      achievement: {
        currentLevel: achievement.currentLevel,
        nextLevel: achievement.nextLevel,
        creditsToNextLevel: achievement.creditsToNextLevel,
        progressPercent: achievement.progressPercent,
      },
      impact: {
        landfillDiversionKg: impact.landfillDiversionKg,
        materialRecoveredKg: impact.materialRecoveredKg,
        recoveryPercent: impact.recoveryPercent,
        materials: impact.materials,
        note: impact.note,
      },
      history: history.map((item) => ({
        _id: item._id,
        deviceType: item.deviceType,
        deviceName: item.deviceName,
        quantity: item.quantity,
        weightKg: item.weightKg,
        status: item.status,
        creditsAwarded: item.creditsAwarded,
        createdAt: item.createdAt,
        recyclingPoint: item.recyclingPoint
          ? { name: item.recyclingPoint.name, area: item.recyclingPoint.area }
          : null,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getMyDashboard };