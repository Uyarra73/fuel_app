export function notFoundHandler(request, response) {
  response.status(404).json({
    error: "NotFound",
    message: `Route not found: ${request.method} ${request.originalUrl}`
  });
}

export function errorHandler(error, _request, response, _next) {
  console.error(error);

  response.status(error.statusCode ?? 500).json({
    error: error.name ?? "InternalServerError",
    message: error.message ?? "Unexpected server error"
  });
}
