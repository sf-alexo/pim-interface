// Использование: npm run hash-password -- 'пароль'
// Печатает хеш для переменной AUTH_USERS. Формат совпадает с api/_lib/auth.ts.
import { randomBytes, scrypt } from 'node:crypto';

const password = process.argv[2];
if (!password) {
  console.error("Использование: npm run hash-password -- 'пароль'");
  process.exit(1);
}

const salt = randomBytes(16);
scrypt(password, salt, 64, (err, key) => {
  if (err) throw err;
  console.log(`scrypt:${salt.toString('hex')}:${key.toString('hex')}`);
});
