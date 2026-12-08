import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import mongoose from 'mongoose';

import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { validateEnv } from '../config/env.js';
import { User } from '../modules/users/models/user.model.js';

const askHidden = (label) => new Promise((resolve, reject) => {
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    reject(new Error('비밀번호 숨김 입력을 지원하는 터미널에서 실행해 주세요.'));
    return;
  }

  output.write(label);
  let value = '';
  input.setRawMode(true);
  input.resume();
  input.setEncoding('utf8');

  const finish = () => {
    input.setRawMode(false);
    input.pause();
    input.removeListener('data', onData);
    output.write('\n');
  };

  const onData = (character) => {
    if (character === '\u0003') {
      finish();
      reject(new Error('입력이 취소되었습니다.'));
      return;
    }
    if (character === '\r' || character === '\n') {
      finish();
      resolve(value);
      return;
    }
    if (character === '\u0008' || character === '\u007f') {
      if (value.length > 0) value = value.slice(0, -1);
      return;
    }
    if (character >= ' ') value += character;
  };

  input.on('data', onData);
});

let connected = false;

try {
  const prompt = readline.createInterface({ input, output });
  const currentEmail = (await prompt.question('현재 관리자 이메일: ')).trim().toLowerCase();
  const newEmailInput = (await prompt.question('새 이메일 (변경하지 않으려면 Enter): ')).trim().toLowerCase();
  prompt.close();

  if (!currentEmail) throw new Error('현재 관리자 이메일은 필수입니다.');

  const password = await askHidden('새 비밀번호: ');
  const passwordConfirmation = await askHidden('새 비밀번호 확인: ');

  if (password.length < 8) throw new Error('비밀번호는 8자 이상이어야 합니다.');
  if (password !== passwordConfirmation) throw new Error('비밀번호 확인이 일치하지 않습니다.');

  validateEnv();
  await connectDatabase();
  connected = true;

  const admin = await User.findOne({ email: currentEmail, role: 'admin' }).select('+password');
  if (!admin) throw new Error('해당 이메일의 관리자 계정을 찾을 수 없습니다.');

  if (newEmailInput && newEmailInput !== currentEmail) {
    if (await User.exists({ email: newEmailInput })) {
      throw new Error('새 이메일이 이미 다른 계정에서 사용 중입니다.');
    }
    admin.email = newEmailInput;
  }

  admin.password = password;
  await admin.save();
  console.log(`관리자 계정을 재설정했습니다: ${admin.email}`);
} catch (error) {
  console.error(`관리자 계정 재설정 실패: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (connected && mongoose.connection.readyState !== 0) {
    await disconnectDatabase();
  }
}
