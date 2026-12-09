/**
 * Standardized API JSON response helper.
 * Format: { status, message, data }
 */
function sendResponse(res, status, message, data = null) {
  return res.status(status).json({
    status,
    message,
    data
  });
}

module.exports = { sendResponse };
