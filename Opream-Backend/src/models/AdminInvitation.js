'use strict';

const mongoose = require('mongoose');

const { Schema } = mongoose;

// Single-use invitation for a new College administrator (valid 48 hours).
// Only the hash of the token is stored; the plain token exists only in the email link.
const adminInvitationSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    usedAt: { type: Date, default: null },
    usedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AdminInvitation', adminInvitationSchema);
