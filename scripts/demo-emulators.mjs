#!/usr/bin/env node
/** Запускає локальні Firebase-емулятори для демонстраційного проєкту й готує потрібну конфігурацію Functions. */

/**
 * Starts the local Auth + Firestore + Functions emulators for the offline `demo-budmo` project (firebase.demo.json).
 * Then: `npm run seed:demo`, and start the app with FIREBASE_EMULATOR_HOST set (see docs/expo-testing.md).
 */
import { execSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
// The functions read their database id from this param file (git-ignored like every .env*)
const paramFile = `${root}functions/.env.demo-budmo`;
if (!existsSync(paramFile)) writeFileSync(paramFile, 'FIRESTORE_DATABASE_ID=budmo-demo\n');

// firebase-tools needs Java 21+, while the Android build may keep JAVA_HOME on JDK 17: prefer a JDK 21+ for this
// process only (EMULATOR_JAVA_HOME, else a Microsoft/Adoptium install on Windows)
const env = { ...process.env };
const javaHome = process.env.EMULATOR_JAVA_HOME ?? findJdk21();
if (javaHome) {
  env.JAVA_HOME = javaHome;
  env.PATH = `${join(javaHome, 'bin')}${delimiter}${env.PATH ?? env.Path ?? ''}`;
  delete env.Path;
}

function findJdk21() {
  for (const base of ['C:\\Program Files\\Microsoft', 'C:\\Program Files\\Eclipse Adoptium']) {
    if (!existsSync(base)) continue;
    const jdk = readdirSync(base).filter((d) => /^jdk-(2[1-9]|[3-9]\d)/.test(d)).sort().pop();
    if (jdk) return join(base, jdk);
  }
  return undefined;
}

execSync('npm --prefix functions run build', { cwd: root, stdio: 'inherit' });
const child = spawn('npx --yes firebase-tools@15.32.1 emulators:start --project demo-budmo --config firebase.demo.json', {
  cwd: root, stdio: 'inherit', shell: true, env,
});
child.on('exit', (code) => process.exit(code ?? 0));
