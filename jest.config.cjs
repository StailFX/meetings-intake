module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.ts', '<rootDir>/tests/**/*.test.tsx'],
  clearMocks: true,
  restoreMocks: true,
  moduleNameMapper: { '\\.mp3\\?inline$': '<rootDir>/tests/audio-stub.ts' },
  transform: { '\\.tsx?$': '<rootDir>/tests/transform-ts.cjs' },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts', '!src/dev.tsx'],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'json-summary'],
  coverageThreshold: {
    global: { statements: 52, branches: 45, functions: 47, lines: 55 },
    './src/releaseRuntime.ts': { statements: 90, branches: 85, functions: 90, lines: 90 },
  },
}
