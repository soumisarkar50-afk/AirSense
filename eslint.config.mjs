import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', '.gmp_cache/**/*', 'src/**/*', 'server.ts', 'server/**/*', '*.ts', '*.tsx', '*.js']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
