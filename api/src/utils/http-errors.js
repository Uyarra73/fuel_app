export function badRequest(message) {
  const error = new Error(message);
  error.name = "BadRequest";
  error.statusCode = 400;
  return error;
}
