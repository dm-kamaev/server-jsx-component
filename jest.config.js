/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  transformIgnorePatterns: ['^.+\\.js$'],
  transform: {
    '^.+\\.tsx?$': 'ts-jest'
  },
  // bail: 1,
  verbose: true,
  // automock: false,
  setupFilesAfterEnv: ['./test/jest-setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  coverageReporters: ['json-summary', 'text', 'lcov']
};
