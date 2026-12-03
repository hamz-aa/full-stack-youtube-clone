import { HttpError, createError } from "../utils/httpError.js";

export const notFound = (req, _res, next) =>
  next(createError(404, `Route not found: ${req.method} ${req.originalUrl}`));

export const errorHandler = (err, req, res, _next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;
  let errors = err.errors;

  if (err.name === "CastError") {
    status = 400;
    message = "Invalid id";
  } else if (err.name === "ValidationError" && err.errors) {
    status = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => ({
      path: e.path,
      message: e.message,
    }));
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    message = field ? `That ${field} is already taken` : "Duplicate value";
  } else if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large"
        : "Invalid upload request";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Malformed JSON body";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request body too large";
  }

  // Hide details of unexpected errors; deliberate HttpErrors (e.g. 503) pass.
  if (status >= 500 && !(err instanceof HttpError)) {
    req.log?.error({ err }, "unhandled error");
    message = "Something went wrong!";
    errors = undefined;
  }

  res.status(status).json({
    success: false,
    status,
    message,
    ...(errors ? { errors } : {}),
    ...(status >= 500 && req.id ? { requestId: req.id } : {}),
  });
};
