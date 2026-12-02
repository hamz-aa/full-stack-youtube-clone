module.exports = {
  root: true,
  env: { node: true, es2022: true },
  extends: ["eslint:recommended"],
  rules: {
    "no-unused-vars": ["error", { args: "none", ignoreRestSiblings: true }],
  },
  parserOptions: { ecmaVersion: "latest", sourceType: "module" },
  ignorePatterns: ["node_modules"],
};
