import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Static verification suite for Hanyu Firestore Security Rules ("Dirty Dozen" invariants).
 * Ensures every security pillar and schema constraint from firebase-blueprint.json is present
 * and synchronized in firestore.rules.
 */
const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules and firebase-blueprint.json exist', () => {
  assert.equal(fs.existsSync(rulesPath), true, 'firestore.rules must exist');
  assert.equal(fs.existsSync(blueprintPath), true, 'firebase-blueprint.json must exist');
});

test('Dirty Dozen #1-2: Default-deny safety net and strict owner PII isolation', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rules, /match \/users\/\{userId\}[\s\S]*allow list: if false;/);
  assert.match(rules, /allow get: if isValidId\(userId\) && isOwner\(userId\);/);
});

test('Dirty Dozen #3-6: Verified users, identity integrity, shadow-field prevention & server timestamps', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rules, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
});

test('Dirty Dozen #7-12: Blueprint validation synchronicity, Master Gate, and Secure List Queries', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  // Pinyin mode enum synchronicity
  const pinyinEnum: string[] = blueprint.entities.UserProfile.properties.pinyinMode.enum;
  for (const mode of pinyinEnum) {
    assert.ok(rules.includes(`'${mode}'`), `Rule must whitelist pinyinMode '${mode}'`);
  }

  // Max length synchronicity
  assert.ok(rules.includes('<= 80'), 'displayName maxLength 80 enforced');
  assert.ok(rules.includes('<= 500'), 'mnemonic maxLength 500 enforced');
  assert.ok(rules.includes('<= 100'), 'completedNodes max array size 100 enforced');
  assert.ok(rules.includes('>= 1.3'), 'SM-2 easeFactor minimum 1.3 enforced');

  // Master Gate on srsItems subcollection
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);

  // Secure list query enforcer
  assert.match(rules, /allow list:[\s\S]*resource\.data\.userId == request\.auth\.uid/);
});
