const Alert = require('../models/Alert');

exports.getAlerts = (req, res) => {
  Alert.findAll((err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
};

exports.createAlert = (req, res) => {
  Alert.create(req.body, (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ success: true });
  });
};

exports.updateAlert = (req, res) => {
  const { id } = req.params;
  const { is_read } = req.body;
  Alert.update(id, is_read, (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ success: true });
  });
};

exports.deleteAlert = (req, res) => {
  const { id } = req.params;
  Alert.delete(id, (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ success: true });
  });
};
