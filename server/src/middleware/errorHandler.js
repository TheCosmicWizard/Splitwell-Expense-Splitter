const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');

exports.notFound = (_req, _res, next) => next(new ApiError(404, 'Route not found'));

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  if (err instanceof ApiError) return res.status(err.status).json({ error: err.message, details: err.details });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid id' });
  if (err.code === 11000) return res.status(409).json({ error: 'Already exists' });

  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
};
