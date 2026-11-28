const mongoose = require('mongoose');
const Device = require('../models/Device');
const RecyclingSubmission = require('../models/RecyclingSubmission');

const round = (number, digits) => Number(number.toFixed(digits));

// Device er composition theke prottek category er gorpora "recoverable share" ber kore.
// percent = device er weight er koto % ei material hishebe recover kora jay
const buildProfiles = async () => {
  const devices = await Device.find().populate('composition.material');

  const byCategory = {};
  const all = [];

  devices.forEach((device) => {
    const shares = {};

    device.composition.forEach((item) => {
      if (!item.material) return;
      shares[item.material.name] = {
        symbol: item.material.symbol,
        percent: (item.percentage * item.recoveryRate) / 100,
      };
    });

    if (!byCategory[device.category]) {
      byCategory[device.category] = [];
    }
    byCategory[device.category].push(shares);
    all.push(shares);
  });

  // Ek-ta list er device gulor gorpora hishab (je device e material nai, tar jonno 0)
  const average = (list) => {
    const totals = {};

    list.forEach((shares) => {
      Object.entries(shares).forEach(([name, value]) => {
        if (!totals[name]) {
          totals[name] = { symbol: value.symbol, percent: 0 };
        }
        totals[name].percent += value.percent;
      });
    });

    Object.values(totals).forEach((item) => {
      item.percent /= list.length;
    });

    return totals;
  };

  const profiles = {};
  Object.entries(byCategory).forEach(([category, list]) => {
    profiles[category] = average(list);
  });

  return {
    profiles,
    general: all.length > 0 ? average(all) : null,
  };
};

// entries: [{ deviceType, weightKg, items?, submissions? }]
const estimateImpact = (entries, { profiles, general }) => {
  let totalWeightKg = 0;
  const materialKg = {};
  const breakdown = [];

  entries.forEach((entry) => {
    const categoryProfile = profiles[entry.deviceType];
    const profile = categoryProfile || general;

    let basis = 'not available';
    if (categoryProfile) basis = 'category average';
    else if (general) basis = 'general average';

    let recoveredKg = 0;

    if (profile) {
      Object.entries(profile).forEach(([name, value]) => {
        const kg = (entry.weightKg * value.percent) / 100;
        recoveredKg += kg;

        if (!materialKg[name]) {
          materialKg[name] = { name, symbol: value.symbol, kg: 0 };
        }
        materialKg[name].kg += kg;
      });
    }

    totalWeightKg += entry.weightKg;

    breakdown.push({
      deviceType: entry.deviceType,
      items: entry.items,
      submissions: entry.submissions,
      weightKg: round(entry.weightKg, 3),
      materialRecoveredKg: round(recoveredKg, 3),
      basis,
    });
  });

  const materialRecoveredKg = Object.values(materialKg).reduce(
    (sum, item) => sum + item.kg,
    0
  );

  return {
    totalWeightKg: round(totalWeightKg, 3),
    // Recycle hoyeche mane landfill e jayni
    landfillDiversionKg: round(totalWeightKg, 3),
    materialRecoveredKg: round(materialRecoveredKg, 3),
    recoveryPercent:
      totalWeightKg > 0 ? round((materialRecoveredKg / totalWeightKg) * 100, 1) : 0,
    materials: Object.values(materialKg)
      .map((item) => ({
        name: item.name,
        symbol: item.symbol,
        recoveredGrams: round(item.kg * 1000, 4),
      }))
      .sort((a, b) => b.recoveredGrams - a.recoveredGrams),
    breakdown,
    note: 'Estimates based on average material composition of the devices in the database, not on laboratory measurements.',
  };
};

// Ekjon user er confirmed submission theke impact (FR11 dashboard ao eta use korte pare)
const calculateUserImpact = async (userId) => {
  const rows = await RecyclingSubmission.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        status: 'confirmed',
      },
    },
    {
      $group: {
        _id: '$deviceType',
        weightKg: { $sum: '$weightKg' },
        items: { $sum: '$quantity' },
        submissions: { $sum: 1 },
      },
    },
  ]);

  const entries = rows.map((row) => ({
    deviceType: row._id,
    weightKg: row.weightKg,
    items: row.items,
    submissions: row.submissions,
  }));

  const impact = estimateImpact(entries, await buildProfiles());

  return {
    ...impact,
    totalItems: entries.reduce((sum, item) => sum + item.items, 0),
    confirmedSubmissions: entries.reduce((sum, item) => sum + item.submissions, 0),
  };
};

module.exports = { buildProfiles, estimateImpact, calculateUserImpact };