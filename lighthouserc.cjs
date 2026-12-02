/** Mobile emulation is Lighthouse's default. Runs against the real base path. */
const base = `http://localhost:4321${(process.env.BASE_PATH ?? '/MyResume').replace(/\/?$/, '/')}`;
const score = ['error', { minScore: 0.95, aggregationMethod: 'median-run' }];

module.exports = {
  ci: {
    collect: {
      url: [base, `${base}zh/`, `${base}ja/`],
      numberOfRuns: 3,
      startServerCommand: 'npx astro preview --port 4321',
      startServerReadyPattern: 'localhost:4321|ready',
      settings: { chromeFlags: '--headless=new --no-sandbox' },
    },
    assert: {
      assertions: {
        'categories:performance': score,
        'categories:accessibility': score,
        'categories:best-practices': score,
        'categories:seo': score,
        'resource-summary:script:size': ['error', { maxNumericValue: 150 * 1024 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/reports' },
  },
};
