// LobbyJournalFeed v1. The game and site read the same published plain text.
export const source = 'https://raw.githubusercontent.com/tx74666/RandomRealm-Journal/main/journal.json';
const id = /^[a-f0-9]{32}$/i;
const header = /^\[(Legacy|Milestone)\]\r?\n(?:\[Until (\d{4}-(?:0[1-9]|1[0-2]))\]\r?\n)?/;
const limit = 768 * 1024;

export function validate(issue, previous) {
  if (issue?.version !== 1 || !Array.isArray(issue.entries) || issue.entries.length > 60 ||
      typeof issue.revision !== 'string' || !id.test(issue.revision)) throw Error('Invalid journal');
  const ids = new Set();
  for (const row of issue.entries) {
    if (!row || typeof row.id !== 'string' || !id.test(row.id) || ids.has(row.id) ||
        !['news','log','featured'].includes(row.section) ||
        typeof row.title !== 'string' || !row.title.trim() || row.title.length > 80 ||
        typeof row.body !== 'string' || !row.body.trim() || row.body.length > 12000 ||
        typeof row.date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(row.date) || row.date.startsWith('0000') ||
        new Date(row.date).toISOString().slice(0,10) !== row.date) throw Error('Invalid entry');
    ids.add(row.id);
  }
  if (issue.revision === previous?.revision) {
    const fields = ['id','section','date','title','body'];
    if (issue.entries.length !== previous.entries.length ||
        issue.entries.some((row,i) => fields.some(key => row[key] !== previous.entries[i][key])))
      throw Error('Conflicting revision');
  }
  return issue;
}

export async function fetchIssue(url, previous) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, {signal:controller.signal, credentials:'omit', redirect:'error'});
    if (!response.ok || Number(response.headers.get('Content-Length')) > limit) throw Error('Unavailable');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > limit) throw Error('Issue too large');
    return validate(JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes)), previous);
  } finally {
    clearTimeout(timer);
  }
}

function edition(title, body, chinese) {
  const parts = body.replaceAll('\r\n','\n').split('\n\n[中文]\n');
  if (parts.length === 2 && parts[0].trim()) {
    const end = parts[1].indexOf('\n');
    const translatedTitle = parts[1].slice(0,end).trim();
    const translatedBody = parts[1].slice(end + 1).trim();
    if (end > 0 && end <= 80 && translatedTitle && translatedBody)
      return chinese ? {title:translatedTitle, body:translatedBody, lang:'zh-Hans'} :
        {title, body:parts[0].trimEnd(), lang:'en'};
  }
  return {title, body, lang:'en'};
}

export function contents(rows, chinese, today) {
  const recent = [], legacy = [], articles = [];
  for (const row of rows) {
    const {id, title, body, date} = row;
    if (row.section === 'featured') {
      articles.push({id, group:'articles', ...edition(title, body, chinese)});
      continue;
    }
    if (date > today) continue;
    const prefix = body.match(header);
    const tag = prefix && body.slice(prefix[0].length).trim() ? prefix : null;
    const fresh = Date.parse(today) - Date.parse(date) < 30 * 86400000;
    if (!fresh && !tag) continue;
    const text = edition(title, body.slice(tag?.[0].length || 0), chinese);
    if (fresh && tag?.[1] !== 'Legacy') {
      recent.push({id, group:'recent', date, ...text});
    } else {
      const start = date.slice(0,7);
      const period = start + (tag[2] > start ? ' – ' + tag[2] : '');
      legacy.push({id, group:'legacy', start, date:period.replaceAll('-','.'), ...text});
    }
  }
  recent.sort((a,b) => b.date.localeCompare(a.date));
  legacy.sort((a,b) => a.start.localeCompare(b.start));
  return {updates:recent.concat(legacy), articles};
}
