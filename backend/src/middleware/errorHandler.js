export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);

  console.error(`[Error] ${req.method} ${req.url} -> ${err.message}`, err.stack);

  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || (statusCode === 409 ? 'CONFLICT' : statusCode === 404 ? 'NOT_FOUND' : 'SERVER_ERROR'),
      message: err.message || 'Internal server error',
      details: err.details || null,
    },
  });
}
