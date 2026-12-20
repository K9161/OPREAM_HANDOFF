'use strict';

const mongoose = require('mongoose');

const { Schema } = mongoose;

// A self-registration request (student / mentor / company).
// Lifecycle: Unverified (email not confirmed) -> Pending (waiting for College) -> Approved | Rejected.
// The login identity is a User with status Pending that is created together with the request;
// it only becomes Active when the College approves the request.
const accountRequestSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    role: { type: String, enum: ['student', 'mentor', 'company'], required: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: '' },
    // Role specific answers from the registration form (nationalId, universityId, employer, companyName ...)
    metadata: { type: Schema.Types.Mixed, default: {} },

    status: { type: String, enum: ['Unverified', 'Pending', 'Approved', 'Rejected'], default: 'Unverified', index: true },

    // Email verification: a 6-digit code and a link token (only hashes are stored)
    codeHash: { type: String, select: false, default: null },
    tokenHash: { type: String, select: false, default: null },
    verificationExpires: { type: Date, select: false, default: null },
    verificationSentAt: { type: Date, default: null },
    verificationAttempts: { type: Number, select: false, default: 0 },
    verifiedAt: { type: Date, default: null },

    decidedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    decidedAt: { type: Date, default: null },
    decisionReason: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AccountRequest', accountRequestSchema);
