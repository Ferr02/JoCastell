export default {
  test: {
    coverage: {
      include: ['src/*.js'],
      exclude: ['src/main.js', 'src/dom.js'],             // interfície      // lògica i comunicació; la interfície no cal
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
};
