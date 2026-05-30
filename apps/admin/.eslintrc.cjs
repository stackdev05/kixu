module.exports = {
  root: true,
  extends: ["@kixu/eslint-config"],
  env: { browser: true, node: false },
  rules: {
    "no-empty": ["error", { allowEmptyCatch: true }],
  },
};
