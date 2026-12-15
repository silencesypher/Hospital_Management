// Express treats a middleware with 4 parameters (err, req, res, next) as an error handler.
// Any error thrown in a route ends up here.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  // express.json() could not read the body: say so plainly instead of showing the parser's message
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }

  // Unexpected errors (500) are logged so we can debug them
  if (status === 500) {
    console.error(err);
  }

  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}
