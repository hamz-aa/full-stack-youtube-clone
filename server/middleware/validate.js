import { createError } from "../utils/httpError.js";

// validate({ body, query, params }) with zod schemas. Parsed (and stripped)
// values replace the originals, so unknown fields never reach controllers.
// Validated query/params are exposed on req.valid.
export const validate = (schemas) => (req, _res, next) => {
  const errors = [];
  req.valid = {};
  for (const key of ["params", "query", "body"]) {
    const schema = schemas[key];
    if (!schema) continue;
    const result = schema.safeParse(req[key] ?? {});
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push({
          path: [key, ...issue.path].join("."),
          message: issue.message,
        });
      }
    } else if (key === "body") {
      req.body = result.data;
    } else {
      req.valid[key] = result.data;
    }
  }
  if (errors.length) return next(createError(400, "Validation failed", errors));
  next();
};
