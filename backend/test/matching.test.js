import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreJobMatch } from '../src/utils/matching.js';
import { extractResumeInfo } from '../src/utils/extractResumeInfo.js';

test('job match is case-insensitive, unique, and explains missing skills', () => {
  assert.deepEqual(scoreJobMatch(['React', 'NODE.JS', 'React'], ['react', 'Node.js', 'TypeScript']), {
    percentage: 67,
    matchedSkills: ['react', 'node.js'],
    missingSkills: ['typescript'],
  });
});

test('job with no required skills has no misleading percentage', () => {
  assert.deepEqual(scoreJobMatch(['React'], []), { percentage: 0, matchedSkills: [], missingSkills: [] });
});

test('resume extraction returns contact details and recognized skills', () => {
  const result = extractResumeInfo('Jordan Lee\njordan@example.com\n+1 416 555 0134\nSkills\nReact, Node.js\nEducation\nBSc Computer Science');
  assert.equal(result.name, 'Jordan Lee');
  assert.equal(result.email, 'jordan@example.com');
  assert.match(result.phone, /416/);
  assert.deepEqual(result.skills, ['React', 'Node.js']);
  assert.match(result.education, /BSc Computer Science/);
});
