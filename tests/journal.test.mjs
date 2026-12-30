import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contents, validate } from '../public/journal-feed.js';

const bundled = JSON.parse(readFileSync(new URL('../public/journal.json', import.meta.url)));
const day = '2026-12-30';

test('the public snapshot contains only the approved bilingual edition', () => {
  const {entries} = validate(bundled);
  assert.equal(entries.length, 11);
  const en = contents(entries, false, day);
  const zh = contents(entries, true, day);
  assert.deepEqual(en.updates.map(entry => entry.date), [
    '2026-12-27','2026-12-20','2025.08','2026.02','2026.04',
    '2026.11','2026.11','2026.12'
  ]);
  assert.deepEqual(en.updates.slice(2).map(entry => entry.title), [
    'Steam Playtest','Looking for Teammates','Developer Space','Collaboration Plan',
    'First Parkour Course','Official Website'
  ]);
  assert.deepEqual(zh.updates.slice(2).map(entry => entry.title), [
    'Steam 测试版上线','寻找开发伙伴','开发者空间雏形','协作计划',
    '第一条完整跑酷赛道','官方网站建成'
  ]);
  assert.deepEqual(en.articles.map(entry => entry.title), ['What Random Realm Stands For','How We See AI','Trust']);
  assert.deepEqual(zh.articles.map(entry => entry.title), ['这个游戏代表什么','我们如何看待 AI','信任']);
  for (const item of [...zh.articles,...zh.updates,...en.articles,...en.updates]) {
    assert.doesNotMatch(item.body,/\[(中文|Legacy|Until|Milestone)/);
    assert.ok(item.body.trim());
  }
});

test('the UTC window includes days 0 to 29, retaining only milestones on day 30', () => {
  const rows = [
    ['log','2026-12-01','ordinary'], ['news','2026-12-30','today'],
    ['log','2026-12-01','[Milestone]\nimportant'], ['news','2026-11-30','expired'],
    ['news','2026-12-31','[Legacy]\nfuture'], ['log','2026-12-08','[Legacy]\nearly'],
    ['featured','2025-01-01','permanent']
  ].map(([section,date,body],id) => ({section,date,body,id,title:'Note'}));
  const first = contents(rows,false,day);
  assert.deepEqual(first.updates.map(row => row.body), ['today','ordinary','important','early']);
  assert.deepEqual(first.articles.map(row => row.body), ['permanent']);
  const next = contents(rows,false,'2026-12-31');
  assert.deepEqual(next.updates.map(row => row.body), ['today','important','future','early']);
  assert.deepEqual(next.updates.map(row => row.group), ['recent','legacy','legacy','legacy']);
});

test('CRLF ranges, translations and unmarked text survive parsing', () => {
  const row = {date:'2025-10-20', section:'log', title:'A', body:
    '[Milestone]\r\n[Until 2026-02]\r\nStory\r\n\r\n[中文]\r\n标题\r\n内容'};
  const result = contents([row],true,day).updates[0];
  assert.deepEqual([result.date,result.title,result.body], ['2025.10 – 2026.02','标题','内容']);
  for (const body of ['Mixed 中文 notes', 'Text\n\n[中文]\nNo body', 'ABC\n\n[中文]\nA\nB\n\n[中文]\nC\nD']) {
    const article = {...row, section:'featured', body};
    assert.equal(contents([article],true,day).articles[0].body,body);
  }
});

test('invalid data and edits under an unchanged revision cannot replace an issue', () => {
  const row = bundled.entries[0];
  for (const change of [{date:'2026-02-29'}, {body:' '}, {section:'draft'}, {id:'x'}, {title:'x'.repeat(81)}]) {
    assert.throws(() => validate({...bundled, entries:[{...row,...change}]}));
  }
  assert.throws(() => validate({...bundled, entries:[row,row]}));
  assert.throws(() => validate({...bundled, version:2}));
  assert.throws(() => validate({...bundled, entries:[]}, bundled));
  assert.deepEqual(validate(structuredClone(bundled),bundled),bundled);
});
