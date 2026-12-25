// Fetches the public numbers the live panels show. Every source is optional: when one fails
// (a site is down, or blocks the runner), its last good values are used instead, taken from
// the previous run's data.json on the output branch, or from seed.json in this folder.

import { readFileSync } from 'node:fs';

export const ACCOUNTS = {
  codeforces: ['Theonemanarmy', 'ashwini_codes', 'ashwini_doesnt_code'],
  leetcode: 'valogreaterthanbgmi',
  codechef: 'grimmjaw001',
  github: 'INVgrimmjaw',
};

const PREVIOUS = 'https://raw.githubusercontent.com/INVgrimmjaw/INVgrimmjaw/output/data.json';
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; INVgrimmjaw-readme/1.0)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Daily activity is kept for all time, as [[YYYY-MM-DD, count], ...] lists of the active days.
const utcDay = (sec) => new Date(sec * 1000).toISOString().slice(0, 10);
/** A Map of day → count as a sorted [[YYYY-MM-DD, n], ...] list. */
const dayList = (map) => [...map].sort((a, b) => (a[0] < b[0] ? -1 : 1));

async function get(url, { json = true, headers = {}, method = 'GET', body, tries = 3 } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { method, body, headers: { ...UA, ...headers }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return json ? await res.json() : await res.text();
    } catch (e) {
      last = e;
      await sleep(1500 * (i + 1));
    }
  }
  throw new Error(`${url.split('?')[0]}: ${last.message}`);
}

async function codeforces() {
  const handles = ACCOUNTS.codeforces;
  const info = await get(`https://codeforces.com/api/user.info?handles=${handles.join(';')}`);
  if (info.status !== 'OK') throw new Error('codeforces user.info: ' + info.comment);
  const accounts = [];
  for (const u of info.result) {
    await sleep(2100); // the API allows one call every two seconds
    const r = await get(`https://codeforces.com/api/user.rating?handle=${u.handle}`);
    if (r.status !== 'OK') throw new Error('codeforces user.rating: ' + r.comment);
    accounts.push({
      handle: u.handle,
      rating: u.rating ?? 0,
      maxRating: u.maxRating ?? 0,
      rank: u.rank ?? 'unrated',
      maxRank: u.maxRank ?? 'unrated',
      history: r.result.map((c) => [c.ratingUpdateTimeSeconds, c.newRating]),
    });
  }
  // Submissions per day (UTC) since each account began, all accounts together.
  const perDay = new Map();
  for (const a of accounts) {
    a.submissions = 0;
    for (let from = 1; ; from += 1000) {
      await sleep(2100);
      const s = await get(`https://codeforces.com/api/user.status?handle=${a.handle}&from=${from}&count=1000`);
      if (s.status !== 'OK') throw new Error('codeforces user.status: ' + s.comment);
      for (const sub of s.result) {
        const d = utcDay(sub.creationTimeSeconds);
        perDay.set(d, (perDay.get(d) ?? 0) + 1);
        a.submissions++;
      }
      if (s.result.length < 1000) break;
    }
  }
  return { accounts, days: dayList(perDay) };
}

async function leetcode() {
  const ask = (query) =>
    get('https://leetcode.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
      body: JSON.stringify({ query, variables: { u: ACCOUNTS.leetcode } }),
    });
  const res = await ask(`query($u:String!){
    userContestRanking(username:$u){ rating attendedContestsCount topPercentage globalRanking }
    userContestRankingHistory(username:$u){ attended rating contest{ startTime } }
    matchedUser(username:$u){ submitStatsGlobal{ acSubmissionNum{ difficulty count } } userCalendar{ activeYears } }
  }`);
  const d = res.data;
  if (!d?.userContestRanking || !d?.matchedUser) throw new Error('leetcode: no data');
  const solved = Object.fromEntries(d.matchedUser.submitStatsGlobal.acSubmissionNum.map((x) => [x.difficulty.toLowerCase(), x.count]));
  const history = d.userContestRankingHistory.filter((h) => h.attended).map((h) => [h.contest.startTime, Math.round(h.rating)]);
  // Submissions per day, for every year with any: the calendar is asked for one calendar year
  // at a time (without a year LeetCode returns only the last 360 days or so). Its keys are UTC
  // midnights, in seconds.
  const years = [...new Set([...(d.matchedUser.userCalendar?.activeYears ?? []), new Date().getUTCFullYear()])];
  const cal = await ask(`query($u:String!){ matchedUser(username:$u){ ${years.map((y) => `y${y}: userCalendar(year:${y}){ submissionCalendar }`).join(' ')} } }`);
  const perDay = new Map();
  for (const y of years) {
    const c = cal.data?.matchedUser?.[`y${y}`];
    if (!c) throw new Error(`leetcode: no submission calendar for ${y}`);
    for (const [sec, n] of Object.entries(JSON.parse(c.submissionCalendar || '{}'))) if (n > 0) perDay.set(utcDay(Number(sec)), Number(n));
  }
  return {
    rating: Math.round(d.userContestRanking.rating),
    maxRating: Math.max(Math.round(d.userContestRanking.rating), ...history.map((h) => h[1])),
    contests: d.userContestRanking.attendedContestsCount,
    topPct: d.userContestRanking.topPercentage,
    globalRank: d.userContestRanking.globalRanking,
    solved: solved.all,
    easy: solved.easy,
    medium: solved.medium,
    hard: solved.hard,
    history,
    days: dayList(perDay),
  };
}

async function codechef() {
  const html = await get(`https://www.codechef.com/users/${ACCOUNTS.codechef}`, { json: false });
  const num = (re) => {
    const m = html.match(re);
    return m ? Number(m[1]) : undefined;
  };
  const rating = num(/rating-number">\s*(\d+)/);
  if (!rating) throw new Error('codechef: no rating on the page');
  const m = html.match(/var all_rating\s*=\s*(\[.*?\]);/s);
  const history = m ? JSON.parse(m[1]).map((c) => [Math.round(Date.parse(c.end_date.replace(' ', 'T') + '+05:30') / 1000), Number(c.rating)]) : [];
  // Stars follow from the rating: 1400, 1600, 1800, 2000, 2200, 2500 and 3000+ are 2 to 7 stars.
  const stars = [1400, 1600, 1800, 2000, 2200, 2500].filter((x) => rating >= x).length + 1;
  // Submissions per day, from the heatmap data on the page, which holds the whole history
  // (its period picker only filters it). Dates come as YYYY-M-D.
  const daily = html.match(/userDailySubmissionsStats\s*=\s*(\[.*?\])\s*;/s);
  if (!daily) throw new Error('codechef: no daily submissions on the page');
  const days = JSON.parse(daily[1])
    .map(({ date, value }) => [date.split('-').map((p, i) => (i ? p.padStart(2, '0') : p)).join('-'), Number(value)])
    .filter((x) => x[1] > 0)
    .sort((x, y) => (x[0] < y[0] ? -1 : 1));
  return {
    rating,
    maxRating: num(/Highest Rating\s*(\d+)/) ?? Math.max(rating, ...history.map((h) => h[1])),
    stars,
    solved: num(/Total Problems Solved:\s*(\d+)/),
    contests: history.length || num(/No\. of Contests Participated:\s*<b>\s*(\d+)/),
    history,
    days,
  };
}

/** One contributions calendar from GitHub's profile page: [[YYYY-MM-DD, n], ...], every day. */
async function contributions(query = '') {
  const html = await get(`https://github.com/users/${ACCOUNTS.github}/contributions${query}`, { json: false });
  const tips = new Map([...html.matchAll(/<tool-tip[^>]*for="(contribution-day-component-\d+-\d+)"[^>]*>([^<]*)<\/tool-tip>/g)].map((x) => [x[1], x[2]]));
  const days = [...html.matchAll(/data-date="(\d{4}-\d\d-\d\d)" id="(contribution-day-component-\d+-\d+)"/g)]
    .map(([, date, id]) => {
      const tip = tips.get(id) || '';
      const n = /^No contributions/.test(tip) ? 0 : Number((tip.match(/^([\d,]+) contributions?/) || [, '0'])[1].replace(/,/g, ''));
      return [date, n];
    })
    .sort((a, b) => (a[0] < b[0] ? -1 : 1));
  if (days.length < 300) throw new Error(`github: only ${days.length} days on the contributions page`);
  return days;
}

async function github(token) {
  const auth = token ? { Authorization: `Bearer ${token}` } : {};
  const user = ACCOUNTS.github;
  const days = await contributions(); // the last year, as the profile shows it
  const profile = await get(`https://api.github.com/users/${user}`, { headers: auth });
  // Every year since the account began, for the all-time numbers.
  const perDay = new Map();
  for (let y = Number(profile.created_at.slice(0, 4)); y <= new Date().getUTCFullYear(); y++)
    for (const [date, n] of await contributions(`?from=${y}-01-01&to=${y}-12-31`)) if (n > 0) perDay.set(date, n);
  for (const [date, n] of days) if (n > 0) perDay.set(date, n);
  const repos = await get(`https://api.github.com/users/${user}/repos?per_page=100&type=owner`, { headers: auth });
  return {
    days,
    allDays: dayList(perDay),
    publicRepos: profile.public_repos,
    followers: profile.followers,
    stars: repos.filter((r) => !r.fork).reduce((s, r) => s + r.stargazers_count, 0),
  };
}

/** All the numbers, fresh where possible. notes lists what fell back, and why. */
export async function collect({ token } = {}) {
  let last = {};
  try {
    last = await get(PREVIOUS, { tries: 1 });
  } catch {
    try {
      last = JSON.parse(readFileSync(new URL('../seed.json', import.meta.url), 'utf8'));
    } catch {
      last = {};
    }
  }
  const notes = [];
  const fresh = {};
  const sources = { codeforces, leetcode, codechef, github: () => github(token) };
  for (const [key, fn] of Object.entries(sources)) {
    try {
      fresh[key] = await fn();
      fresh[key].asOf = new Date().toISOString();
    } catch (e) {
      notes.push(`${key}: ${e.message}; using the values from ${last[key]?.asOf ?? 'the seed'}`);
      fresh[key] = last[key];
    }
    if (!fresh[key]) throw new Error(`${key}: no live data and no earlier values to fall back on`);
  }
  return { data: { ...fresh, renderedAt: new Date().toISOString() }, notes };
}
