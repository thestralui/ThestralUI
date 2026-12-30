const { devDependencies } = require('./package.json')
module.exports = {
  preset: devDependencies['@react-native/jest-preset']
    ? '@react-native/jest-preset'
    : 'react-native',
  testMatch: ['<rootDir>/render.cjs'],
  transform: { '^.+\\.mjs$': 'babel-jest' },
  testEnvironmentOptions: { customExportConditions: ['react-native'] },
  transformIgnorePatterns: [
    'node_modules/(?!(@react-native/|react-native/|@thestralui/|thestralui/))',
  ],
}
