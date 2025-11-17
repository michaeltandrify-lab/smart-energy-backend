const db = require('../config/db');

const Log = {
  create: (data, callback) => {
    const sql = `
      INSERT INTO consumption_logs 
      (consumption_kwh, power_w, cost, is_peak_hour, vrms, irms, real_power, apparent_power, power_factor)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    db.query(sql, [
      data.delta_kwh,
      data.apparent_power,
      data.cost,
      data.is_peak_hour,
      data.vrms,
      data.irms,
      data.real_power,
      data.apparent_power,
      data.power_factor
    ], callback);
  },

  findAll: (start, end, callback) => {
    let sql = 'SELECT * FROM consumption_logs ORDER BY timestamp DESC';
    let params = [];
    if (start && end) {
      sql = 'SELECT * FROM consumption_logs WHERE timestamp BETWEEN ? AND ? ORDER BY timestamp DESC';
      params = [start, end];
    }
    db.query(sql, params, callback);
  }
};

module.exports = Log;
