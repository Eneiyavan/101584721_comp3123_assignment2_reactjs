const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const uploadsDir = path.join(__dirname, '..', '..', 'uploads');

// Only these fields can be set by the client. "user" is NEVER taken from the body.
const ALLOWED = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];
const pick = (obj) => Object.fromEntries(ALLOWED.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function storePicture(file) {
  if (!file) return '';
  let ext;
  if (file.buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) ext = '.jpg';
  else if (file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ext = '.png';
  else if (file.buffer.subarray(0, 4).toString() === 'RIFF' && file.buffer.subarray(8, 12).toString() === 'WEBP') ext = '.webp';
  else throw new AppError('The uploaded file is not a supported image.', 400);
  const filename = `${crypto.randomUUID()}${ext}`;
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, filename), file.buffer, { flag: 'wx' });
  return `/uploads/${filename}`;
}

async function removePicture(url) {
  if (!url || !url.startsWith('/uploads/')) return;
  const filename = path.basename(url);
  await fs.unlink(path.join(uploadsDir, filename)).catch(() => {});
}

/**
 * Loads an employee and enforces ownership.
 *  - 404 if it does not exist
 *  - 403 if it exists but belongs to another user
 */
const getOwnedEmployee = async (eid, userId) => {
  const employee = await Employee.findById(eid);
  if (!employee) throw new AppError('Employee not found', 404);
  if (String(employee.user) !== String(userId)) {
    throw new AppError('Forbidden: this employee belongs to another user', 403);
  }
  return employee;
};

// GET /api/v1/emp/employees -> 200 (only the caller's employees)
exports.getAll = asyncHandler(async (req, res) => {
  const employees = await Employee.find({ user: req.user._id }).sort({ created_at: -1 });
  logger.info('Employees listed', { userId: String(req.user._id), count: employees.length });
  res.status(200).json({ status: 'success', count: employees.length, data: employees });
});

exports.search = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  for (const field of ['department', 'position']) {
    const value = req.query[field];
    if (typeof value === 'string' && value.trim()) filter[field] = new RegExp(escapeRegex(value.trim()), 'i');
  }
  const employees = await Employee.find(filter).sort({ created_at: -1 });
  res.status(200).json({ status: 'success', count: employees.length, data: employees });
});

// POST /api/v1/emp/employees -> 201 (owner = authenticated user)
exports.create = asyncHandler(async (req, res) => {
  const profile_picture = await storePicture(req.file);
  let employee;
  try { employee = await Employee.create({ ...pick(req.body), profile_picture, user: req.user._id }); }
  catch (err) { await removePicture(profile_picture); throw err; }
  logger.info('Employee created', { userId: String(req.user._id), employeeId: String(employee._id) });
  res.status(201).json({ status: 'success', message: 'Employee created successfully', data: employee });
});

// GET /api/v1/emp/employees/:eid -> 200
exports.getById = asyncHandler(async (req, res) => {
  const employee = await getOwnedEmployee(req.params.eid, req.user._id);
  res.status(200).json({ status: 'success', data: employee });
});

// PUT /api/v1/emp/employees/:eid -> 200
exports.update = asyncHandler(async (req, res) => {
  const existing = await getOwnedEmployee(req.params.eid, req.user._id);
  const profile_picture = await storePicture(req.file);
  const changes = pick(req.body);
  if (profile_picture) changes.profile_picture = profile_picture;
  // The filter includes user again so ownership is enforced in the query itself
  let updated;
  try {
    updated = await Employee.findOneAndUpdate(
      { _id: req.params.eid, user: req.user._id },
      { $set: changes },
      { new: true, runValidators: true }
    );
  } catch (err) { await removePicture(profile_picture); throw err; }
  if (!updated) { await removePicture(profile_picture); throw new AppError('Employee not found', 404); }
  if (profile_picture) await removePicture(existing.profile_picture);
  logger.info('Employee updated', { userId: String(req.user._id), employeeId: String(updated._id) });
  res.status(200).json({ status: 'success', message: 'Employee updated successfully', data: updated });
});

// DELETE /api/v1/emp/employees?eid=xxx -> 204
exports.remove = asyncHandler(async (req, res) => {
  const employee = await getOwnedEmployee(req.query.eid, req.user._id);
  const result = await Employee.deleteOne({ _id: req.query.eid, user: req.user._id });
  if (result.deletedCount === 0) throw new AppError('Employee not found', 404);
  await removePicture(employee.profile_picture);
  logger.info('Employee deleted', { userId: String(req.user._id), employeeId: req.query.eid });
  res.status(204).send();
});
