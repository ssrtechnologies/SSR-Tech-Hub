import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import { readQuestions } from '../src/utils/questions.ts';
import { parseVideoLink } from '../src/utils/video.ts';

const { isLabPage, powerCommand, readConfig, windowBounds } = createRequire(import.meta.url)('../lab-client/rules.cjs');

describe('pasting questions', () => {
  it('reads questions, options, answers and explanations', () => {
    const { questions, problems } = readQuestions(`1. Which tag makes a link?
A) <p>
B) <a>
Answer: B
Why: The a tag stands for anchor.

Q2) What does this print?
print(1 + 1)
(a) 11
(b) 2
(c) Error
Ans: b`);
    assert.deepEqual(problems, []);
    assert.deepEqual(questions, [
      { text: 'Which tag makes a link?', options: ['<p>', '<a>'], correctIndex: 1, explanation: 'The a tag stands for anchor.' },
      { text: 'What does this print?\nprint(1 + 1)', options: ['11', '2', 'Error'], correctIndex: 1, explanation: '' },
    ]);
  });

  it('reads questions that have no numbers and no empty lines between them', () => {
    const { questions } = readQuestions('First?\nA. one\nB. two\nAnswer: A\nSecond?\nA. three\nB. four\nCorrect answer: B');
    assert.deepEqual(questions.map((item) => [item.text, item.correctIndex]), [['First?', 0], ['Second?', 1]]);
  });

  it('names the question that needs a correction and keeps the good ones', () => {
    const { questions, problems } = readQuestions('1. Good?\nA) yes\nB) no\nAnswer: A\n2. No answer?\nA) yes\nB) no\n3. One option?\nA) yes\nAnswer: A\n4. Wrong letter?\nA) yes\nB) no\nAnswer: D');
    assert.equal(questions.length, 1);
    assert.deepEqual(problems.map((item) => item.slice(0, 10)), ['Question 2', 'Question 3', 'Question 4']);
  });

  it('returns nothing for empty text', () => {
    assert.deepEqual(readQuestions('  \n \n'), { questions: [], problems: [] });
  });
});

describe('video links', () => {
  it('accepts the usual YouTube and Vimeo links and nothing else', () => {
    for (const link of ['https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5', 'https://m.youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube.com/embed/dQw4w9WgXcQ']) {
      assert.deepEqual(parseVideoLink(link), { type: 'youtube', videoId: 'dQw4w9WgXcQ' }, link);
    }
    assert.deepEqual(parseVideoLink('https://vimeo.com/123456789/abcdef12'), { type: 'vimeo', videoId: '123456789', hash: 'abcdef12' });
    for (const link of ['', 'hello', 'https://evil.example/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'javascript:alert(1)']) {
      assert.equal(parseVideoLink(link), null, link);
    }
  });
});

describe('lab computer app', () => {
  const base = { siteUrl: 'https://hub.example.com/', whenTimeIsOver: 'restart', whenSomeoneLogsOut: 'lock' };

  it('needs a safe website address and known actions', () => {
    assert.equal(readConfig(base).labUrl, 'https://hub.example.com/lab');
    assert.throws(() => readConfig({ ...base, siteUrl: 'http://hub.example.com' }), /https/);
    assert.throws(() => readConfig({ ...base, whenTimeIsOver: 'format' }), /Use one of these/);
  });

  it('shows only the lab page of our own site', () => {
    assert.equal(isLabPage('https://hub.example.com/lab', 'https://hub.example.com'), true);
    for (const url of ['https://hub.example.com/', 'https://hub.example.com.evil.example/lab', 'http://hub.example.com/lab', 'file:///lab', '']) {
      assert.equal(isLabPage(url, 'https://hub.example.com'), false, url);
    }
  });

  it('uses the right command on Windows and Linux', () => {
    assert.deepEqual(powerCommand('restart', 'win32'), ['shutdown', ['/r', '/f', '/t', '0']]);
    assert.deepEqual(powerCommand('shutdown', 'win32'), ['shutdown', ['/s', '/f', '/t', '0']]);
    assert.deepEqual(powerCommand('restart', 'linux'), ['systemctl', ['reboot', '-i']]);
  });

  it('keeps the timer inside the usable screen', () => {
    const area = { x: 0, y: 30, width: 1366, height: 738 };
    const bar = windowBounds('bar', area);
    assert.ok(bar.x + bar.width <= 1366 && bar.y >= 30);
    const alert = windowBounds('alert', area);
    assert.ok(alert.x >= 0 && alert.y >= 30 && alert.y + alert.height <= 768);
  });
});
