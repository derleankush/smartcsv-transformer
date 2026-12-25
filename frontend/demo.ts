// Demo mode: answers API calls in the browser. No server or AI model is called.
import Papa from 'papaparse';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

type Row = Record<string, any>;
const HELP = 'This demo understands: "remove duplicates", "remove rows with missing values", "fill missing values in <column> with the mean", "remove rows where <column> is <value>", "sort by <column>" (add "descending" to reverse) and "make <column> uppercase".';

const transform = (query: string, rows: Row[], headers: string[]): Row[] | null => {
  const q = query.toLowerCase();
  const column = [...headers].sort((a, b) => b.length - a.length).find((h) => q.includes(h.toLowerCase()));
  if (/duplicate/.test(q)) {
    const seen = new Set<string>();
    const keys = headers.filter((h) => h.toLowerCase() !== 'id');
    return rows.filter((r) => { const k = JSON.stringify(keys.map((h) => r[h])); return !seen.has(k) && !!seen.add(k); });
  }
  if (/fill/.test(q) && /mean|average/.test(q) && column) {
    const nums = rows.map((r) => String(r[column] ?? '').trim()).filter((v) => v !== '' && !isNaN(Number(v))).map(Number);
    if (!nums.length) return null;
    const mean = Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
    return rows.map((r) => (String(r[column] ?? '').trim() === '' ? { ...r, [column]: mean } : r));
  }
  const where = q.match(/remove rows where .+? is '?([^'.]+)'?/);
  if (where && column) return rows.filter((r) => String(r[column] ?? '').toLowerCase() !== where[1].trim());
  if (/missing|empty|blank|null/.test(q)) return rows.filter((r) => headers.every((h) => String(r[h] ?? '').trim() !== ''));
  if (/sort|order/.test(q) && column) {
    const dir = /desc|highest|largest|reverse/.test(q) ? -1 : 1;
    return [...rows].sort((a, b) => dir * String(a[column] ?? '').localeCompare(String(b[column] ?? ''), undefined, { numeric: true }));
  }
  if (/upper/.test(q) && column) return rows.map((r) => ({ ...r, [column]: String(r[column] ?? '').toUpperCase() }));
  return null;
};

const handle = async (url: URL, init?: RequestInit): Promise<Response | null> => {
  const path = url.pathname;
  if (!/\/(login|signup|api\/pandas-agent-transform)$/.test(path)) return null;
  const body = JSON.parse(String(init?.body ?? '{}'));
  await new Promise((r) => setTimeout(r, 400));
  if (path.endsWith('/login')) return json({ access_token: 'demo', token_type: 'bearer', user: { id: 1, name: String(body.email).split('@')[0], email: body.email } });
  if (path.endsWith('/signup')) return json({ id: 1, name: body.name, email: body.email }, 201);
  const rows = Papa.parse<Row>(body.csvString, { header: true, skipEmptyLines: true }).data;
  const result = transform(body.query, rows, body.headers);
  if (!result) return json({ detail: HELP }, 400);
  if (!result.length) return json({ detail: 'That would remove every row, so nothing was changed.' }, 400);
  return json({ transformedCsvString: Papa.unparse(result, { columns: body.headers }), transformedHeaders: body.headers });
};

const showBanner = () => {
  const el = document.createElement('div');
  el.textContent = 'Demo: sign in with any email and password. The assistant uses simple rules, not AI.';
  el.setAttribute('role', 'note');
  el.style.cssText = 'position:fixed;bottom:12px;left:12px;z-index:9999;max-width:min(360px,calc(100vw - 24px));padding:8px 12px;border-radius:8px;background:#111827;color:#fff;font:13px/1.4 system-ui,sans-serif;border:1px solid #4b5563;pointer-events:none';
  document.body.appendChild(el);
};
if ((import.meta as any).env?.VITE_DEMO_MODE === 'true') {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    const res = await handle(url, init);
    return res ?? realFetch(input, init);
  };
  if (document.body) showBanner(); else document.addEventListener('DOMContentLoaded', showBanner);
}

export {};
