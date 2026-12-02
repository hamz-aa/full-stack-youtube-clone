export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 50;

// Turns validated { page, limit } query values into skip/limit.
export const paginate = ({ page = 1, limit = DEFAULT_LIMIT } = {}) => {
  const safeLimit = Math.min(Math.max(limit, 1), MAX_LIMIT);
  const safePage = Math.max(page, 1);
  return { limit: safeLimit, skip: (safePage - 1) * safeLimit };
};
