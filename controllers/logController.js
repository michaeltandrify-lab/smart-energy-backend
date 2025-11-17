const Log = require('../models/Log');

exports.createLog = (req, res) => {
  const { vrms, irms, real_power, apparent_power, power_factor, delta_kwh } = req.body;
  const now = new Date();
  const hour = now.getHours();
  const is_peak_hour = (hour >= 8 && hour < 22) ? 1 : 0;
  const rate = is_peak_hour ? 0.17 : 0.13;
  const cost = delta_kwh * rate;

  Log.create({ vrms, irms, real_power, apparent_power, power_factor, delta_kwh, is_peak_hour, cost }, (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ success: true });
  });
};

exports.getLogs = (req, res) => {
  const { start, end } = req.query;
  Log.findAll(start, end, (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
};
