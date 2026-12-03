// Strips MongoDB operator keys ("$gt") and dotted keys from user input so they
// can never reach a query. Mutates in place: Express 5's req.query is read-only.
const isBad = (key) => key.startsWith("$") || key.includes(".");

const clean = (value) => {
  if (!value || typeof value !== "object") return;
  for (const key of Object.keys(value)) {
    if (isBad(key)) delete value[key];
    else clean(value[key]);
  }
};

export const sanitize = (req, _res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};
