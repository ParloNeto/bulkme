// No GitHub Pages o app fica em /bulkme; no Android e no uso local, na raiz.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.BASE_URL || undefined },
});
