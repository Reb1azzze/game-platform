module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: ['<rootDir>/tests'],
    setupFiles: ['./jest.setup.ts'],
    testMatch: ['**/*.test.ts'],
    maxWorkers: 1,
};