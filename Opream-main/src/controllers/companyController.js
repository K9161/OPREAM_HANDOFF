'use strict';

const mongoose = require('mongoose');
const Company = require('../models/Company');
const Placement = require('../models/Placement');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { assertTransition } = require('../services/stateMachines');
const { activateCompanyContract, changeContractStatus, renewContract, parseContractInput, REASON_REQUIRED } = require('../services/contractService');
const { createInvitedUser } = require('./authController');
const { notify } = require('../services/notificationService');
const { badRequest, conflict, forbidden, notFound } = require('../utils/errors');
const { requireFields, text, paging, objectId, oneOf, toNumber } = require('../utils/validate');
const { audit } = require('../utils/audit');
const { findScoped } = require('../utils/db');
const { companyScope } = require('../middlewares/auth');

const view = (c) => ({
  id: String(c._id),
  name: c.name,
  taxId: c.taxId,
  sector: c.sector || '',
  status: c.status,
  rejectionReason: c.rejectionReason,
  contract: c.contract ? {
    contractNumber: c.contract.contractNumber,
    agreedCapacity: c.contract.agreedCapacity,
    startDate: c.contract.startDate,
    endDate: c.contract.endDate,
    status: c.contract.status,
    statusReason: c.contract.statusReason,
  } : null,
  storage: { usedBytes: c.storageUsedBytes, quotaBytes: c.storageQuotaBytes },
});

// Company-scoped users only see their own company (404 otherwise)
async function loadCompany(actor, id) {
  return findScoped(Company.findOne({ _id: objectId(id), ...companyScope(actor) }), 'Company not found');
}

const isBrowserClient = (req) => String(req.headers['x-client-type'] || '').toLowerCase() === 'browser';

// Active placement counts for many companies in one query
async function activePlacementCounts(ids) {
  if (!ids.length) return new Map();
  const rows = await Placement.aggregate([
    { $match: { company_id: { $in: ids }, status: 'Active' } },
    { $group: { _id: '$company_id', n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

// GET /api/companies
// Browser clients get the same status vocabulary as PATCH /companies/:id/status (active, under_review, ...),
// plus capacity and active_placements, so the Companies page shows an approved company as Active, not Draft.
const listCompanies = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const filter = { ...companyScope(req.actor) };
  if (req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Company.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Company.countDocuments(filter),
  ]);
  if (!isBrowserClient(req)) return res.json({ page, limit, total, items: items.map(view) });
  const counts = await activePlacementCounts(items.map((c) => c._id));
  res.json({ page, limit, total, items: items.map((c) => companyWebView(c, counts.get(String(c._id)) || 0)) });
});

// POST /api/companies  (College admin registers a company; it starts as Draft)
// taxId is optional: without it a temporary PENDING-<id> value is stored. Correct it with PATCH /api/companies/:id
// before the contract is activated (an approved company's legal identity is read-only).
const createCompany = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const taxId = req.body.taxId ? text(req.body.taxId, 'taxId', { max: 40 }) : `PENDING-${new mongoose.Types.ObjectId()}`;
  const doc = { name: text(req.body.name, 'name', { max: 160 }), taxId };
  if (req.body.sector) doc.sector = text(req.body.sector, 'sector', { max: 120 });
  if (req.body.capacity !== undefined && req.body.capacity !== null && req.body.capacity !== '') {
    doc.contract = { agreedCapacity: toNumber(req.body.capacity, 'capacity', { min: 0, max: 100000, int: true }) };
  }
  const company = await Company.create(doc);
  await audit({ actor: req.actor, action: 'COMPANY_CREATED', entity: 'Company', entityId: company._id, after: view(company) });
  res.status(201).json(isBrowserClient(req) ? companyWebView(company, 0) : view(company));
});

// GET /api/companies/:id
const getCompany = asyncHandler(async (req, res) => {
  res.json(view(await loadCompany(req.actor, req.params.id)));
});

// PATCH /api/companies/:id  (College admin only: legal identity is read-only for companies, M05-BR1)
const updateCompany = asyncHandler(async (req, res) => {
  const company = await loadCompany(req.actor, req.params.id);
  if (company.status === 'Approved') throw conflict('Legal identity of an approved company cannot be changed here', 'COMPANY_APPROVED');
  const before = view(company);
  if (req.body.name !== undefined) company.name = text(req.body.name, 'name', { max: 160 });
  if (req.body.taxId !== undefined) company.taxId = text(req.body.taxId, 'taxId', { max: 40 });
  if (req.body.sector !== undefined) company.sector = text(req.body.sector, 'sector', { max: 120, optional: true }) || '';
  await company.save();
  await audit({ actor: req.actor, action: 'COMPANY_UPDATED', entity: 'Company', entityId: company._id, before, after: view(company) });
  res.json(view(company));
});

// POST /api/companies/:id/submit-review
const submitForReview = asyncHandler(async (req, res) => {
  const company = await loadCompany(req.actor, req.params.id);
  assertTransition('company', company.status, 'Under Review');
  company.status = 'Under Review';
  await company.save();
  await audit({ actor: req.actor, action: 'COMPANY_SUBMITTED', entity: 'Company', entityId: company._id });
  res.json(view(company));
});

// POST /api/companies/:id/approve
// Body: contract details + the first company admin account. Activates the contract and sends the activation email (M04-BR9).
const approveCompany = asyncHandler(async (req, res) => {
  const company = await loadCompany(req.actor, req.params.id);
  requireFields(req.body, ['adminEmail', 'adminFirstName', 'adminLastName']);
  const contract = parseContractInput(req.body);
  const adminEmail = text(req.body.adminEmail, 'adminEmail', { max: 254 }).toLowerCase();
  if (await User.exists({ account: adminEmail })) throw conflict('An account with this email already exists', 'DUPLICATE');

  await activateCompanyContract(company, contract);
  const admin = await createInvitedUser({
    firstName: text(req.body.adminFirstName, 'adminFirstName', { max: 60 }),
    lastName: text(req.body.adminLastName, 'adminLastName', { max: 60 }),
    account: adminEmail,
    role: 'company_admin',
    companyId: company._id,
  });
  await audit({ actor: req.actor, action: 'COMPANY_APPROVED', entity: 'Company', entityId: company._id, after: { contract: view(company).contract, adminId: String(admin._id) } });
  res.json({ company: view(company), adminAccount: adminEmail });
});

// POST /api/companies/:id/reject  { reason }
const rejectCompany = asyncHandler(async (req, res) => {
  const company = await loadCompany(req.actor, req.params.id);
  assertTransition('company', company.status, 'Rejected');
  company.status = 'Rejected';
  company.rejectionReason = text(req.body.reason, 'reason', { max: 1000 });
  await company.save();
  await audit({ actor: req.actor, action: 'COMPANY_REJECTED', entity: 'Company', entityId: company._id, after: { reason: company.rejectionReason } });
  res.json(view(company));
});

async function notifyCompanyAdmins(company, title, body) {
  const admins = await User.find({ role: 'company_admin', company_id: company._id }).select('_id');
  await notify({ userIds: admins.map((a) => a._id), category: 'contract_status', title, body });
}

// POST /api/companies/:id/contract/:action   action: suspend | terminate | reactivate | renew
const contractAction = asyncHandler(async (req, res) => {
  const company = await loadCompany(req.actor, req.params.id);
  const { action } = req.params;
  const reason = req.body.reason ? text(req.body.reason, 'reason', { max: 500 }) : null;
  let updated;
  if (action === 'suspend') updated = await changeContractStatus(company, 'Suspended', reason);
  else if (action === 'terminate') updated = await changeContractStatus(company, 'Terminated', reason);
  else if (action === 'reactivate') updated = await changeContractStatus(company, 'Active', reason);
  else if (action === 'renew') updated = await renewContract(company, req.body.endDate);
  else throw notFound('Unknown contract action');

  await audit({ actor: req.actor, action: `CONTRACT_${action.toUpperCase()}`, entity: 'Company', entityId: company._id, after: { status: updated.contract.status, reason } });
  await notifyCompanyAdmins(company, `Contract ${updated.contract.status.toLowerCase()}`, reason || '');
  res.json(view(updated));
});

// ---- PATCH /api/companies/:id/status ----
// One endpoint for the Companies page: it moves the company (and its contract) to the requested state.
// Body: { status: 'active' | 'under_review' | 'suspended' | 'terminated', reason?, capacity?, contractNumber?, startDate?, endDate? }
// 'active' on a company still under review activates its contract; if no contract fields are sent, defaults are used
// (generated number, 1 year from today, capacity from `capacity` or the current agreed capacity).
const COMPANY_STATUS_INPUTS = ['active', 'under_review', 'suspended', 'terminated'];
const YEAR_MS = 365 * 24 * 3600_000;

// Lower-case status vocabulary used by the web client
function webStatus(c) {
  if (c.status === 'Under Review') return 'under_review';
  if (c.status !== 'Approved') return 'draft';
  const map = { Active: 'active', Suspended: 'suspended', Expired: 'suspended', Terminated: 'terminated' };
  return map[c.contract && c.contract.status] || 'under_review';
}

function companyWebView(c, activePlacements) {
  const base = view(c);
  return {
    ...base,
    status: webStatus(c),
    workflowStatus: base.status, // the original Draft / Under Review / Approved / Rejected value
    contract_status: c.contract ? c.contract.status : null,
    capacity: c.contract ? c.contract.agreedCapacity : 0,
    active_placements: activePlacements,
  };
}

async function companyStatusView(c) {
  return companyWebView(c, await Placement.countDocuments({ company_id: c._id, status: 'Active' }));
}

function activationInput(company, body) {
  if (body.contractNumber || body.startDate || body.endDate) return parseContractInput(body);
  const startDate = new Date();
  const capacity = body.capacity !== undefined && body.capacity !== null && body.capacity !== ''
    ? body.capacity
    : (company.contract && company.contract.agreedCapacity) || 0;
  return {
    contractNumber: `C-${startDate.getFullYear()}-${String(company._id).slice(-6).toUpperCase()}`,
    agreedCapacity: toNumber(capacity, 'capacity', { min: 0, max: 100000, int: true }),
    startDate,
    endDate: new Date(startDate.getTime() + YEAR_MS),
  };
}

const setCompanyStatus = asyncHandler(async (req, res) => {
  const company = await loadCompany(req.actor, req.params.id);
  const body = req.body || {};
  const target = oneOf(String(body.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_'), COMPANY_STATUS_INPUTS, 'status');
  const reason = body.reason ? text(body.reason, 'reason', { max: 500 }) : null;
  const before = { status: company.status, contract: view(company).contract };

  if (target === 'under_review') {
    assertTransition('company', company.status, 'Under Review');
    company.status = 'Under Review';
    await company.save();
  } else if (target === 'active') {
    if (company.status === 'Draft' || company.status === 'Rejected') {
      assertTransition('company', company.status, 'Under Review');
      company.status = 'Under Review';
    }
    if (company.status === 'Under Review') {
      await activateCompanyContract(company, activationInput(company, body));
    } else if (company.status === 'Approved') {
      const current = company.contract.status;
      if (current === 'Suspended') await changeContractStatus(company, 'Active', reason);
      else if (current === 'Expired') await renewContract(company, body.endDate || new Date(Date.now() + YEAR_MS));
      else if (current !== 'Active') assertTransition('contract', current, 'Active'); // e.g. Terminated: rejected with a clear message
    }
  } else {
    // suspended | terminated
    if (company.status !== 'Approved') throw conflict('Only an approved company with a contract can be suspended or terminated', 'COMPANY_NOT_APPROVED');
    await changeContractStatus(company, target === 'suspended' ? 'Suspended' : 'Terminated', reason);
  }

  await audit({
    actor: req.actor,
    action: 'COMPANY_STATUS_CHANGED',
    entity: 'Company',
    entityId: company._id,
    before,
    after: { status: company.status, contract: view(company).contract, requested: target, reason },
  });
  if (target === 'suspended' || target === 'terminated' || (target === 'active' && before.contract && before.contract.status !== 'Active')) {
    await notifyCompanyAdmins(company, `Contract ${company.contract.status.toLowerCase()}`, reason || '');
  }
  res.json(await companyStatusView(company));
});

module.exports = {
  listCompanies, createCompany, getCompany, updateCompany, submitForReview, approveCompany,
  rejectCompany, contractAction, setCompanyStatus, loadCompany, view, REASON_REQUIRED, forbidden, badRequest,
};
