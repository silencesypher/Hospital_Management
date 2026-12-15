// Express treats a middleware with 4 parameters (err, req, res, next) as an error handler.
// Any error thrown in a route ends up here.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  // Unexpected errors (500) are logged so we can debug them
  if (status === 500) {
    console.error(err);
  }

  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}
