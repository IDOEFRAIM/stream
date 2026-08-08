const asyncHandler = require('express-async-handler');
const AdEvent = require('../models/AdEvent');
const AdRequestLog = require('../models/AdRequestLog');
const { getTodayBandwidthBytes } = require('../utils/bandwidth');

const DAYS_WINDOW = 7;

// GET /api/analytics/ads (admin) — impressions/jour (7 derniers jours),
// répartition géographique réelle (IP -> pays, voir utils/geo.js) et Fill
// Rate (part des demandes de pub effectivement pourvues, dernières 24h).
const getAdAnalytics = asyncHandler(async (req, res) => {
  const since7d = new Date(Date.now() - DAYS_WINDOW * 24 * 60 * 60 * 1000);
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [dailyImpressions, byCountry, fillStats] = await Promise.all([
    AdEvent.aggregate([
      { $match: { type: 'impression', createdAt: { $gte: since7d } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    AdEvent.aggregate([
      { $match: { type: 'impression', createdAt: { $gte: since7d } } },
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    AdRequestLog.aggregate([
      { $match: { createdAt: { $gte: since24h } } },
      { $group: { _id: null, total: { $sum: 1 }, filled: { $sum: { $cond: ['$filled', 1, 0] } } } },
    ]),
  ]);

  // Comble les jours sans impression (0) plutôt que de laisser des trous
  // dans la courbe — un graphique en ligne avec des jours manquants induit
  // en erreur (on ne peut pas distinguer "0 impression" de "pas de données").
  const byDay = new Map(dailyImpressions.map((d) => [d._id, d.count]));
  const filledDays = [];
  for (let i = DAYS_WINDOW - 1; i >= 0; i -= 1) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    filledDays.push({ date, count: byDay.get(date) || 0 });
  }

  const fill = fillStats[0] || { total: 0, filled: 0 };

  res.json({
    dailyImpressions: filledDays,
    byCountry: byCountry.map((c) => ({ country: c._id || 'unknown', count: c.count })),
    fillRate: {
      total: fill.total,
      filled: fill.filled,
      rate: fill.total > 0 ? Math.round((fill.filled / fill.total) * 100) : null,
    },
  });
});

// GET /api/analytics/bandwidth (admin)
const getBandwidth = asyncHandler(async (req, res) => {
  const bytesToday = await getTodayBandwidthBytes();
  res.json({ bytesToday, date: new Date().toISOString().slice(0, 10) });
});

module.exports = { getAdAnalytics, getBandwidth };
