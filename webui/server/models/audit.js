const mongoose = require('mongoose');

const Audit = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },

  actor: {
    accountId: String,
    username: String
  },

  action: {
    type: String,
    required: true
  },

  imsi: {
    type: String,
    required: true,
    index: true
  },

  status: {
    type: String,
    enum: [
      'requested',
      'accepted',
      'rejected',
      'unknown'
    ],
    required: true
  },

  upstreamStatus: Number,

  message: String
});

module.exports = mongoose.model(
  'Audit',
  Audit
);
