// Run: node b-ai/test.js
// Loads ai-region.js in an isolated context and checks the logic that needs no browser.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, 'ai-region.js'), 'utf8');
let fetchImpl = null;
const ctx = vm.createContext({
  console, AbortController, JSON, Date, Math, Number, Object, Array, String, Promise, setTimeout, clearTimeout,
  fetch: (...a) => fetchImpl(...a)
});
const api = vm.runInContext(
  src + '\n;({aiExtractJson,aiNormalizeResult,aiNormalizeStop,aiBuildPrompt,aiDayInfo,aiNum,aiCallModel,aiParseEnvKey,AiError,AI_SAMPLE,AI_MODELS,AI_MAX_DAYS})',
  ctx
);

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra !== undefined ? extra : ''); }
}
function throwsCode(fn) { try { fn(); return null; } catch (e) { return e.code || e.message; } }
async function rejectsCode(p) { try { await p; return null; } catch (e) { return e.code || e.name; } }
const json = x => JSON.parse(JSON.stringify(x));

(async () => {
  // Parser
  const good = '{"tripTitle":"T","days":[{"dayNumber":1,"stops":[{"name":"A"}]}]}';
  ok('extract: plain JSON', api.aiExtractJson(good).tripTitle === 'T');
  ok('extract: fences and prose', api.aiExtractJson('Sure! Here:\n```json\n' + good + '\n```\nEnjoy.').tripTitle === 'T');
  ok('extract: no object -> invalid', throwsCode(() => api.aiExtractJson('no json here')) === 'invalid');
  ok('extract: empty -> empty', throwsCode(() => api.aiExtractJson('   ')) === 'empty');
  ok('extract: truncated -> invalid', throwsCode(() => api.aiExtractJson('{"days":[{"stops":[{"name":"A"},{"name":"B')) === 'invalid');
  ok('extract: truncated after nested object -> invalid',
    throwsCode(() => api.aiExtractJson('{"days":[{"stops":[{"name":"A"},{"name":"B"}]},{"stops":[{"name":"C"}')) === 'invalid');

  // Normalise
  const r1 = json(api.aiNormalizeResult({ days: [{ stops: [{ name: 'Only name' }] }] }));
  const s = r1.days[0].stops[0];
  ok('defaults: stop fields filled', s.type === 'attraction' && s.emoji && s.colorGradient && s.tags.length === 0 && s.rating === 0 && s.entryFee === '');
  ok('defaults: result-level fields are strings/numbers',
    r1.tripTitle === '' && r1.weatherSummary === '' && r1.totalDistanceKm === 0 && r1.estimatedBudgetTotal === 0);
  ok('defaults: no undefined or NaN anywhere', !/undefined|NaN/.test(JSON.stringify(r1)) && !JSON.stringify(r1).includes('null'));

  const r2 = json(api.aiNormalizeResult({
    estimatedBudgetTotal: 'RM 1,250', totalDistanceKm: '45 km',
    days: [{ stops: [{ name: 'X', rating: '4.5', durationHours: '2 hours', type: 'weird' }, { name: 'Y', rating: 99, durationHours: -3 }] }]
  }));
  ok('coerce: "RM 1,250" -> 1250', r2.estimatedBudgetTotal === 1250);
  ok('coerce: "45 km" -> 45', r2.totalDistanceKm === 45);
  ok('coerce: rating "4.5" and "2 hours"', r2.days[0].stops[0].rating === 4.5 && r2.days[0].stops[0].durationHours === 2);
  ok('coerce: unknown type -> attraction', r2.days[0].stops[0].type === 'attraction');
  ok('clamp: rating 99 -> 5, duration -3 -> 0', r2.days[0].stops[1].rating === 5 && r2.days[0].stops[1].durationHours === 0);

  const r3 = json(api.aiNormalizeResult({
    googleMapsUrl: 'https://evil.example', url: 'https://x.example',
    days: [{ stops: [{ name: 'Z', googleMapsUrl: 'https://evil.example', url: 'https://x.example', link: 'javascript:alert(1)',
      colorGradient: 'url(https://evil.example/x.png)' }] }]
  }));
  const dump = JSON.stringify(r3);
  ok('allowlist: URL fields dropped', !/googleMapsUrl|"url"|"link"|evil\.example|javascript:/.test(dump), dump);
  ok('gradient: unsafe value replaced by default', /^linear-gradient\(/.test(r3.days[0].stops[0].colorGradient));

  const nine = { days: Array.from({ length: 9 }, (_, i) => ({ dayNumber: 40 + i, stops: [{ name: 'S' + i }] })) };
  const r4 = json(api.aiNormalizeResult(nine, 7));
  ok('cap: 9 days -> 7, renumbered 1..7', r4.days.length === 7 && r4.days.every((d, i) => d.dayNumber === i + 1));
  ok('cap: respects requested days', json(api.aiNormalizeResult(nine, 3)).days.length === 3);

  ok('invalid: days missing', throwsCode(() => api.aiNormalizeResult({})) === 'invalid');
  ok('invalid: days not array', throwsCode(() => api.aiNormalizeResult({ days: 'x' })) === 'invalid');
  ok('invalid: days empty', throwsCode(() => api.aiNormalizeResult({ days: [] })) === 'invalid');
  ok('invalid: every day has zero stops', throwsCode(() => api.aiNormalizeResult({ days: [{ stops: [] }, {}] })) === 'invalid');
  ok('invalid: not an object', throwsCode(() => api.aiNormalizeResult([])) === 'invalid');
  const r5 = json(api.aiNormalizeResult({ days: [{ stops: [] }, { stops: [{ name: 'A' }] }] }));
  ok('allowed: one empty day among others', r5.days[0].stops.length === 0 && r5.days[1].stops.length === 1);
  ok('input not mutated', (() => { const inp = { days: [{ stops: [{ name: 'A', rating: '3' }] }] }; api.aiNormalizeResult(inp); return inp.days[0].stops[0].rating === '3'; })());

  // Sample
  const sample = json(api.AI_SAMPLE);
  const norm = json(api.aiNormalizeResult(json(api.AI_SAMPLE), 7));
  const stops = sample.days.flatMap(d => d.stops);
  ok('sample: at least 2 days', sample.days.length >= 2);
  ok('sample: has meal, rest, transport', ['meal', 'rest', 'transport'].every(t => stops.some(x => x.type === t)));
  ok('sample: survives normalise with same day/stop counts',
    norm.days.length === sample.days.length && norm.days.every((d, i) => d.stops.length === sample.days[i].stops.length));
  const first = sample.days[0].stops[0];
  ok('sample: first stop of day 1 fully populated',
    Object.keys(first).every(k => Array.isArray(first[k]) ? first[k].length > 0 : (first[k] !== '' && first[k] !== 0)));
  ok('sample: no URLs stored', !/https?:\/\//.test(JSON.stringify(sample)));
  ok('sample: weather never says live', !/\blive\b/i.test(sample.weatherSummary));
  ok('sample: times are HH:MM', stops.every(x => /^\d\d:\d\d$/.test(x.startTime)));

  // Days and prompt
  const d3 = api.aiDayInfo({ start: '2026-12-19', end: '2026-12-21' });
  ok('days: 3 inclusive', d3.valid && d3.requested === 3 && d3.used === 3 && d3.dates.length === 3);
  ok('days: Saturday label for 2026-12-19', /Saturday/.test(d3.dates[0]), d3.dates[0]);
  const d10 = api.aiDayInfo({ start: '2026-12-19', end: '2026-12-28' });
  ok('days: 10 requested, 7 used', d10.requested === 10 && d10.used === 7);
  ok('days: same-day trip is 1', api.aiDayInfo({ start: '2026-12-19', end: '2026-12-19' }).used === 1);
  ok('days: end before start invalid', !api.aiDayInfo({ start: '2026-12-21', end: '2026-12-19' }).valid);
  ok('days: missing dates invalid', !api.aiDayInfo({}).valid && !api.aiDayInfo(undefined).valid);

  const trip = {
    city: 'Kuala Lumpur', state: 'Federal Territory of Kuala Lumpur', hotel: { name: 'Hotel X', area: 'Bukit Bintang' },
    travellers: { infant: 0, child: 1, teen: 0, adult: 2, senior: 1 },
    dates: { start: '2026-12-19', end: '2026-12-21', dailyStart: '09:00', dailyEnd: '21:00' },
    transport: 'public transport', pace: 'balanced', themes: ['Food', 'Culture'], interests: { nature: 4, food: 5 },
    budgetPerPersonPerDay: 250, diet: 'halal', specialRequests: 'No spicy food', model: 'openai/gpt-oss-120b'
  };
  const msgs = json(api.aiBuildPrompt(trip, api.aiDayInfo(trip.dates)));
  const all = msgs.map(m => m.content).join('\n');
  ok('prompt: system + user messages', msgs.length === 2 && msgs[0].role === 'system' && msgs[1].role === 'user');
  ok('prompt: includes city, diet, budget, hotel, themes, special request',
    ['Kuala Lumpur', 'halal', 'RM 250', 'Hotel X', 'Food, Culture', 'No spicy food'].every(x => all.includes(x)));
  ok('prompt: kid and senior flags', /child-friendly/.test(all) && /Seniors are travelling/.test(all));
  ok('prompt: demands JSON only, real places, no URLs, typical weather',
    /exactly one JSON object/.test(all) && /real, existing places/.test(all) && /Never include URLs/.test(all) && /never as live/.test(all));
  ok('prompt: 3 days with dates', /3-day trip/.test(all) && all.includes('2026-12-20'));
  const kidFree = json(api.aiBuildPrompt({ ...trip, travellers: { adult: 2 } }, api.aiDayInfo(trip.dates))).map(m => m.content).join('\n');
  ok('prompt: no kid/senior flags when none travel', !/child-friendly/.test(kidFree) && !/Seniors are travelling/.test(kidFree));

  // Network mapping
  const KEY = 'sk-test-SECRET-123';
  const info = api.aiDayInfo(trip.dates);
  const resp = (status, body, isJson) => ({
    ok: status >= 200 && status < 300, status,
    text: async () => (isJson ? JSON.stringify(body) : String(body)),
    json: async () => { if (typeof body === 'string') throw new Error('bad json'); return body; }
  });
  const call = () => api.aiCallModel(trip, 'openai/gpt-oss-120b', KEY, info, new AbortController().signal);

  fetchImpl = async () => resp(200, { choices: [{ message: { content: 'hello' } }] });
  ok('net: 200 returns content', (await call()) === 'hello');
  let seen;
  fetchImpl = async (url, init) => { seen = { url, init }; return resp(200, { choices: [{ message: { content: 'x' } }] }); };
  await call();
  const body = JSON.parse(seen.init.body);
  ok('net: endpoint, auth header, body fields',
    seen.url === 'https://api.tokenfactory.nebius.com/v1/chat/completions' && seen.init.headers.Authorization === 'Bearer ' + KEY &&
    body.model === 'openai/gpt-oss-120b' && body.max_tokens === 16000 && body.reasoning_effort === 'low' && body.stream === false && Array.isArray(body.messages));
  ok('net: key is not in the request body', !seen.init.body.includes(KEY));

  const codes = [
    [401, 'x', 'auth'], [403, 'x', 'auth'], [400, 'model not found', 'model'], [404, 'The model does not exist', 'model'],
    [400, 'bad request', 'http'], [429, 'slow', 'rate'], [500, 'oops', 'server'], [503, 'oops', 'server']
  ];
  for (const [st, b, want] of codes) {
    fetchImpl = async () => resp(st, b);
    let err = null; try { await call(); } catch (e) { err = e; }
    ok('net: HTTP ' + st + ' (' + b + ') -> ' + want, err && err.code === want, err && err.code);
    if (err) ok('net: HTTP ' + st + ' message does not leak key or body', !err.message.includes(KEY) && !err.message.includes(b === 'x' ? '\u0000' : b));
  }
  fetchImpl = async () => resp(200, { choices: [{ message: { content: null } }] });
  ok('net: null content -> empty', (await rejectsCode(call())) === 'empty');
  fetchImpl = async () => resp(200, { choices: [{ message: { content: '  ' } }] });
  ok('net: blank content -> empty', (await rejectsCode(call())) === 'empty');
  fetchImpl = async () => resp(200, { choices: [] });
  ok('net: no choices -> empty', (await rejectsCode(call())) === 'empty');
  fetchImpl = async () => resp(200, 'not json');
  ok('net: unreadable body -> invalid', (await rejectsCode(call())) === 'invalid');
  fetchImpl = async () => { throw new TypeError('Failed to fetch'); };
  ok('net: fetch failure -> network', (await rejectsCode(call())) === 'network');
  fetchImpl = async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; };
  ok('net: AbortError passes through unchanged', (await rejectsCode(call())) === 'AbortError');

  // A's muslimFriendly contract and diet "none"
  const infoM = api.aiDayInfo(trip.dates);
  const txt = t => json(api.aiBuildPrompt(t, infoM)).map(m => m.content).join('\n');
  const muslim = txt({ ...trip, muslimFriendly: true });
  ok('muslim: halal, prayer times, mosque/surau in every tip, heritage, no alcohol',
    /halal restaurants/.test(muslim) && /Subuh, Zohor, Asar, Maghrib, Isyak/.test(muslim) && /nearest mosque or surau/.test(muslim) &&
    /Islamic heritage/.test(muslim) && /alcohol/.test(muslim));
  ok('muslim: undefined defaults to on (A defaults to true)', /Muslim-friendly itinerary/.test(txt({ ...trip, muslimFriendly: undefined })));
  const nonMuslim = txt({ ...trip, muslimFriendly: false });
  ok('non-muslim: full range, no Muslim rules', /full range of Malaysian dining/.test(nonMuslim) && !/Muslim-friendly itinerary/.test(nonMuslim) && !/alcohol/.test(nonMuslim));
  ok('diet "none" is not sent as a restriction', !/Diet:/.test(txt({ ...trip, diet: 'none' })));

  fetchImpl = async () => resp(200, { choices: [{ finish_reason: 'length', message: { content: '{"days":[' } }] });
  ok('net: finish_reason length -> invalid with a clear message', (await rejectsCode(call())) === 'invalid');

  // .env key import (fake key values only)
  const FK = 'v1.FAKEKEY-abcdefghijklmnop.0123456789_-xyz';
  ok('env: API_KEY=value', api.aiParseEnvKey('API_KEY=' + FK) === FK);
  ok('env: CRLF, BOM, trailing newline', api.aiParseEnvKey('\uFEFFAPI_KEY=' + FK + '\r\n') === FK);
  ok('env: export and double quotes', api.aiParseEnvKey('export API_KEY="' + FK + '"') === FK);
  ok('env: single quotes and inline comment', api.aiParseEnvKey("API_KEY='" + FK + "' # my key") === FK);
  ok('env: unquoted value with inline comment', api.aiParseEnvKey('API_KEY=' + FK + '  # note') === FK);
  ok('env: comments and blank lines ignored', api.aiParseEnvKey('# Nebius\n\nAPI_KEY=' + FK + '\n') === FK);
  ok('env: spaces around =', api.aiParseEnvKey('API_KEY = ' + FK) === FK);
  ok('env: NEBIUS_API_KEY preferred over others', api.aiParseEnvKey('OTHER=zzzzzzzzzzzzzzzzzzzzzzzz\nNEBIUS_API_KEY=' + FK) === FK);
  ok('env: single entry with another name', api.aiParseEnvKey('MY_TOKEN=' + FK) === FK);
  ok('env: ambiguous multiple unknown names -> none', api.aiParseEnvKey('A=' + FK + '\nB=' + FK + 'x') === '');
  ok('env: file that is only the key', api.aiParseEnvKey(FK + '\n') === FK);
  ok('env: Bearer prefix stripped', api.aiParseEnvKey('API_KEY=Bearer ' + FK) === FK);
  ok('env: too short -> none', api.aiParseEnvKey('API_KEY=short') === '');
  ok('env: empty value -> none', api.aiParseEnvKey('API_KEY=\n') === '');
  ok('env: empty / non-string -> none', api.aiParseEnvKey('') === '' && api.aiParseEnvKey(null) === '' && api.aiParseEnvKey(undefined) === '');
  ok('env: prose is not a key', api.aiParseEnvKey('this is not a key file\nat all') === '');

  // Model table matches PLAN.md
  const want = ['openai/gpt-oss-120b', 'deepseek-ai/DeepSeek-V4.1-Flash-1017-fast', 'deepseek-ai/DeepSeek-V4.1-Flash-1017',
    'Qwen/Qwen3-30B-A3B-Instruct-2507', 'moonshotai/Kimi-K3', 'zai-org/GLM-5.3', 'zai-org/GLM-5.3-Flash', 'google/gemma-3-27b-it'];
  ok('models: table equals PLAN.md, in order', JSON.stringify(json(api.AI_MODELS).map(m => m.value)) === JSON.stringify(want));
  ok('models: max days is 7', api.AI_MAX_DAYS === 7);

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
