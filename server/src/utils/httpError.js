// Create an error with an HTTP status. Throw it in a controller and the error
// handler sends `{ message }` with that status, e.g. throw httpError(404, 'Request not found.')
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = httpError;
