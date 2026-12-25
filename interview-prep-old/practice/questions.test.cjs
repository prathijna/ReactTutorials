'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('./questions.js');

test('every recall card has stable unique ID, content and a recognized priority', () => {
  assert.ok(api.cards.length >= 50);
  assert.equal(new Set(api.cards.map(card => card.id)).size, api.cards.length);
  for (const card of api.cards) {
    for (const field of ['id', 'topic', 'question', 'answer', 'followUp']) assert.ok(card[field].trim().length);
    assert.ok(['P0', 'P1', 'P2'].includes(card.priority));
  }
});

test('storage validation discards unknown cards and corrupt records', () => {
  assert.deepEqual(api.sanitizeProgress(null), {});
  assert.deepEqual(api.sanitizeProgress([]), {});
  assert.deepEqual(api.sanitizeProgress({ bogus: { rating: 'confident', reviewedAt: 0 } }), {});
  assert.deepEqual(api.sanitizeProgress({ 'js-scope': { rating: 'invented', reviewedAt: 0 } }), {});
  assert.deepEqual(api.sanitizeProgress({ 'js-scope': { rating: 'confident', reviewedAt: NaN } }), {});
  assert.deepEqual(api.sanitizeProgress({ 'js-scope': { rating: 'missed', reviewedAt: -1 } }), {});
  assert.deepEqual(api.sanitizeProgress({ 'js-scope': { rating: 'missed', reviewedAt: 0, ignored: true } }), { 'js-scope': { rating: 'missed', reviewedAt: 0 } });
});

test('filters combine topic, priority and case-insensitive text', () => {
  const matches = api.selectCards({ topic: 'JavaScript', priority: 'P0', query: '  CLOSURE  ' });
  assert.ok(matches.some(card => card.id === 'js-closure'));
  assert.ok(matches.every(card => card.topic === 'JavaScript' && card.priority === 'P0'));
  assert.deepEqual(api.selectCards({ query: 'unfindable-xyz-000' }), []);
});

test('weak, unseen and due filters reflect honest self-ratings', () => {
  const progress = { 'js-scope': { rating: 'confident', reviewedAt: 0 }, 'js-closure': { rating: 'missed', reviewedAt: 0 } };
  assert.ok(!api.selectCards({ scope: 'weak' }, progress).some(card => card.id === 'js-scope'));
  assert.ok(api.selectCards({ scope: 'weak' }, progress).some(card => card.id === 'js-closure'));
  assert.equal(api.selectCards({ scope: 'unseen' }, progress).length, api.cards.length - 2);
  assert.equal(api.selectCards({ scope: 'due' }, progress, 0).length, api.cards.length - 2);
  assert.equal(api.selectCards({ scope: 'due' }, progress, 86400000).length, api.cards.length - 1);
});

test('review intervals are 1, 3 and 7 days and include the exact deadline', () => {
  assert.equal(api.isDue(undefined, 0), true);
  for (const [rating, days] of [['missed', 1], ['developing', 3], ['confident', 7]]) {
    const record = { rating, reviewedAt: 1000 };
    assert.equal(api.isDue(record, 1000 + days * 86400000 - 1), false);
    assert.equal(api.isDue(record, 1000 + days * 86400000), true);
  }
});

test('summary counts reviewed cards without treating confidence as verified correctness', () => {
  assert.deepEqual(api.summarize({ 'js-scope': { rating: 'confident', reviewedAt: 0 }, 'js-closure': { rating: 'missed', reviewedAt: 0 } }), {
    total: api.cards.length, reviewed: 2, confident: 1, missed: 1, developing: 0
  });
});

test('timer is deadline-based, rounds up and never becomes negative', () => {
  assert.equal(api.remainingSeconds(5000, 1000), 4);
  assert.equal(api.remainingSeconds(5000, 1001), 4);
  assert.equal(api.remainingSeconds(5000, 5000), 0);
  assert.equal(api.remainingSeconds(5000, 9000), 0);
});