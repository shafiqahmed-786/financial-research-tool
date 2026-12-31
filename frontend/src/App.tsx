import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { analyseFile, checkHealth, downloadUrl, fetchSampleFile } from './api';
import { BarChart, Legend, LineChart } from './components/Charts';
import { chronological, fmtMargin, fmtNumber, fmtPercent, rowValue } from './lib/format';
import type { AnalysisResult, HistoryEntry } from './types';

type View = 'landing' | 'app';
type Tab = 'overview' | 'statement' | 'metrics' | 'history';

const HISTORY_KEY = 'finsight-history-v1';
const TEAL = '#2dd4bf';
const BLUE = '#60a5fa';
const AMBER = '#fbbf24';
const VIOLET = '#a78bfa';

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function Logo() {
  return (
    <span className="logo">
      <span className="logo-mark" aria-hidden>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
          <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
      FinSight
    </span>
  );
}

export default function App() {
  const [view, setView] = useState<View>(() =>
    window.location.hash === '#app' ? 'app' : 'landing',
  );
  const [tab, setTab] = useState<Tab>('overview');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [sourceName, setSourceName] = useState<string>('');
  const [isSample, setIsSample] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkHealth().then(setApiOnline);
  }, [view]);

  useEffect(() => {
    window.location.hash = view === 'app' ? 'app' : '';
  }, [view]);

  const runAnalysis = useCallback(async (file: File, sample: boolean) => {
    setBusy(true);
    setError(null);
    setView('app');
    try {
      const data = await analyseFile(file);
      setResult(data);
      setSourceName(file.name);
      setIsSample(sample);
      setTab('overview');
      setApiOnline(true);
      const entry: HistoryEntry = {
        id: data.file_id,
        name: file.name,
        sample,
        createdAt: new Date().toISOString(),
        result: data,
      };
      setHistory((prev) => {
        const next = [entry, ...prev.filter((h) => h.id !== entry.id)].slice(0, 12);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
      checkHealth().then(setApiOnline);
    } finally {
      setBusy(false);
    }
  }, []);

  const runSample = useCallback(async () => {
    try {
      const file = await fetchSampleFile();
      await runAnalysis(file, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sample unavailable.');
      setView('app');
    }
  }, [runAnalysis]);

  const onPick = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void runAnalysis(file, false);
  };

  if (view === 'landing') {
    return (
      <div className="landing">
        <header className="topbar">
          <Logo />
          <nav>
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <button className="btn btn-ghost" onClick={() => setView('app')}>
              Open workspace
            </button>
            <button className="btn btn-primary" onClick={() => void runSample()}>
              Try the sample
            </button>
          </nav>
        </header>

        <section className="hero">
          <p className="eyebrow">Deterministic financial research</p>
          <h1>
            Statement PDFs in.
            <br />
            <span className="grad">Analyst-grade numbers out.</span>
          </h1>
          <p className="hero-sub">
            FinSight extracts income-statement line items from financial statement PDFs,
            computes margins, growth and CAGR with rule-based logic — no LLM guessing at
            your numbers — and returns a dashboard plus a formatted Excel report.
          </p>
          <div className="hero-cta">
            <button className="btn btn-primary btn-lg" onClick={() => setView('app')}>
              Analyze a statement
            </button>
            <button className="btn btn-ghost btn-lg" onClick={() => void runSample()}>
              Run synthetic sample
            </button>
          </div>
          <p className="hero-note">
            The sample is a clearly labelled synthetic statement processed through the
            same upload → extract → metrics → Excel pipeline as your own files.
          </p>
        </section>

        <section id="features" className="feature-grid">
          {[
            ['Deterministic extraction', 'Text-layer parsing with mapped line items — revenue, EBITDA, finance costs, depreciation, PBT, tax and PAT — across every reported period.'],
            ['Margins, growth & CAGR', 'EBITDA and PAT margins, year-on-year growth and multi-period CAGR computed from extracted values, with validation warnings when figures look inconsistent.'],
            ['Excel reporting', 'Three-sheet workbook: income statement, financial metrics with conditional formatting, and an executive summary.'],
            ['No hallucinated values', 'Every number on the dashboard traces back to a cell in your PDF. If extraction finds nothing, it says so instead of inventing results.'],
          ].map(([title, body]) => (
            <article key={title} className="feature-card">
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </section>

        <section id="how" className="how">
          <h2>How it works</h2>
          <ol>
            <li><strong>Upload</strong> an annual or quarterly statement PDF (text-based, “Particulars FY…” layout).</li>
            <li><strong>Extract</strong> — the Flask API parses periods and line items and detects currency, unit and statement type.</li>
            <li><strong>Analyze</strong> — margins, growth, CAGR and validation warnings are computed deterministically.</li>
            <li><strong>Export</strong> — download the formatted Excel report for your model or memo.</li>
          </ol>
          <p className="disclaimer">
            Research tool only — not investment advice. Always verify extracted figures
            against the original filing before making decisions.
          </p>
        </section>

        <footer className="footer">
          <Logo />
          <span>Built by Shafiq Ahmed · Flask + pdfplumber + React</span>
        </footer>
      </div>
    );
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <button className="sidebar-logo" onClick={() => setView('landing')}>
          <Logo />
        </button>
        <nav className="side-nav">
          {(
            [
              ['overview', 'Overview'],
              ['statement', 'Income statement'],
              ['metrics', 'Metrics'],
              ['history', 'History'],
            ] as [Tab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              className={tab === key ? 'side-link active' : 'side-link'}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="api-status">
          <span className={`dot ${apiOnline === null ? 'dot-wait' : apiOnline ? 'dot-ok' : 'dot-bad'}`} />
          {apiOnline === null ? 'Checking API…' : apiOnline ? 'API connected' : 'API unreachable'}
        </div>
        <p className="side-note">
          History is stored only in this browser. Uploaded PDFs are processed by the API
          and not persisted by the frontend.
        </p>
      </aside>

      <main className="main">
        <header className="main-head">
          <div>
            <h1>{tab === 'history' ? 'Recent analyses' : 'Statement workspace'}</h1>
            <p>
              {result
                ? `${sourceName}${isSample ? ' · synthetic sample' : ''} · ${result.metadata.statement_type} · ${result.metadata.currency} · ${result.metadata.unit}`
                : 'Upload a statement PDF to extract line items, margins, growth and CAGR.'}
            </p>
          </div>
          {result && (
            <a className="btn btn-primary" href={downloadUrl(result.file_id)}>
              Download Excel report
            </a>
          )}
        </header>

        <section
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onPick(e.dataTransfer.files);
          }}
        >
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(e) => onPick(e.target.files)}
          />
          <div>
            <strong>{busy ? 'Analyzing…' : 'Drop a statement PDF here'}</strong>
            <span>Text-based annual / quarterly income statements, up to 20 MB.</span>
          </div>
          <div className="drop-actions">
            <button className="btn btn-primary" disabled={busy} onClick={() => fileInput.current?.click()}>
              {busy ? 'Working…' : 'Upload PDF'}
            </button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => void runSample()}>
              Use synthetic sample
            </button>
          </div>
        </section>

        {error && (
          <div className="alert alert-error" role="alert">
            <strong>Couldn’t complete the analysis.</strong> {error}
            {apiOnline === false && ' The API appears unreachable — check the backend is running.'}
          </div>
        )}

        {busy && (
          <div className="loading" aria-live="polite">
            <span className="spinner" /> Uploading, extracting line items and computing metrics…
          </div>
        )}

        {!result && !busy && tab !== 'history' && (
          <div className="empty">
            <h2>No analysis yet</h2>
            <p>
              Upload a statement or run the synthetic sample to see KPI cards, trend
              charts, the extracted income statement and the full metrics table.
            </p>
          </div>
        )}

        {result && tab === 'overview' && <Overview result={result} />}
        {result && tab === 'statement' && <StatementTable result={result} />}
        {result && tab === 'metrics' && <MetricsTable result={result} />}

        {tab === 'history' && (
          <section className="card">
            <h2>History (this browser)</h2>
            {history.length === 0 ? (
              <p className="muted">No analyses yet in this browser.</p>
            ) : (
              <ul className="history-list">
                {history.map((entry) => (
                  <li key={entry.id}>
                    <div>
                      <strong>{entry.name}</strong>
                      <span>
                        {new Date(entry.createdAt).toLocaleString()} ·{' '}
                        {entry.result.periods.join(', ')}
                        {entry.sample ? ' · synthetic sample' : ''}
                      </span>
                    </div>
                    <button
                      className="btn btn-ghost"
                      onClick={() => {
                        setResult(entry.result);
                        setSourceName(entry.name);
                        setIsSample(entry.sample);
                        setTab('overview');
                      }}
                    >
                      Open
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function Kpi({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone?: 'pos' | 'neg';
}) {
  return (
    <article className="kpi">
      <span>{label}</span>
      <strong className={tone ?? ''}>{value}</strong>
      <small>{sub}</small>
    </article>
  );
}

function Overview({ result }: { result: AnalysisResult }) {
  const latest = result.periods[0];
  const rows = result.income_statement;
  const m = result.metrics;
  const chronoPeriods = useMemo(() => [...result.periods].reverse(), [result.periods]);

  const revenue = chronological(result.periods, (p) => rowValue(rows, 'Revenue', p));
  const pat = chronological(result.periods, (p) => rowValue(rows, 'Profit After Tax', p));
  const ebitdaMargin = chronological(result.periods, (p) => m.ebitda_margin?.[p] ?? null);
  const patMargin = chronological(result.periods, (p) => m.pat_margin?.[p] ?? null);

  const tone = (v: number | null | undefined) =>
    v === null || v === undefined ? undefined : v >= 0 ? ('pos' as const) : ('neg' as const);

  return (
    <>
      {result.warnings.length > 0 && (
        <div className="alert alert-warn">
          <strong>Validation warnings:</strong> {result.warnings.join(' · ')}
        </div>
      )}
      <section className="kpi-grid">
        <Kpi label={`Revenue · ${latest}`} value={fmtNumber(rowValue(rows, 'Revenue', latest))} sub={`${result.metadata.currency} ${result.metadata.unit}`} />
        <Kpi label={`EBITDA margin · ${latest}`} value={fmtMargin(m.ebitda_margin?.[latest])} sub={`EBITDA ${fmtNumber(rowValue(rows, 'EBITDA', latest))}`} />
        <Kpi label={`PAT margin · ${latest}`} value={fmtMargin(m.pat_margin?.[latest])} sub={`PAT ${fmtNumber(rowValue(rows, 'Profit After Tax', latest))}`} />
        <Kpi label="Revenue growth YoY" value={fmtPercent(m.revenue_growth?.[latest])} sub={latest} tone={tone(m.revenue_growth?.[latest])} />
        <Kpi label="PAT growth YoY" value={fmtPercent(m.pat_growth?.[latest])} sub={latest} tone={tone(m.pat_growth?.[latest])} />
        <Kpi label="Revenue CAGR" value={fmtPercent(m.revenue_cagr?.CAGR)} sub={`${chronoPeriods[0]} → ${latest}`} tone={tone(m.revenue_cagr?.CAGR)} />
        <Kpi label="PAT CAGR" value={fmtPercent(m.pat_cagr?.CAGR)} sub={`${chronoPeriods[0]} → ${latest}`} tone={tone(m.pat_cagr?.CAGR)} />
        <Kpi label="Periods extracted" value={String(result.periods.length)} sub={chronoPeriods.join(' · ')} />
      </section>

      <section className="chart-grid">
        <article className="card">
          <header>
            <h2>Revenue vs profit after tax</h2>
            <Legend items={[{ label: 'Revenue', color: TEAL }, { label: 'PAT', color: BLUE }]} />
          </header>
          <BarChart
            periods={chronoPeriods}
            series={[
              { label: 'Revenue', color: TEAL, values: revenue },
              { label: 'PAT', color: BLUE, values: pat },
            ]}
          />
        </article>
        <article className="card">
          <header>
            <h2>Margin trend</h2>
            <Legend items={[{ label: 'EBITDA margin', color: AMBER }, { label: 'PAT margin', color: VIOLET }]} />
          </header>
          <LineChart
            periods={chronoPeriods}
            series={[
              { label: 'EBITDA margin', color: AMBER, values: ebitdaMargin },
              { label: 'PAT margin', color: VIOLET, values: patMargin },
            ]}
          />
        </article>
      </section>

      <StatementTable result={result} compact />
    </>
  );
}

function StatementTable({ result, compact = false }: { result: AnalysisResult; compact?: boolean }) {
  return (
    <section className="card">
      <header>
        <h2>Extracted income statement</h2>
        <span className="muted">
          {result.metadata.statement_type} · {result.metadata.currency} · {result.metadata.unit}
        </span>
      </header>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Line item</th>
              {result.periods.map((p) => (
                <th key={p} className="num">{p}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.income_statement.map((row) => (
              <tr key={row.line_item} className={row.line_item === 'Profit After Tax' ? 'row-strong' : ''}>
                <td>{row.line_item}</td>
                {result.periods.map((p) => (
                  <td key={p} className="num">
                    {fmtNumber(typeof row[p] === 'number' ? (row[p] as number) : null)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!compact && (
        <p className="muted">
          Extraction is deterministic and text-layer based. Scanned/image PDFs and
          layouts without a “Particulars FY…” header are not supported yet.
        </p>
      )}
    </section>
  );
}

const METRIC_LABELS: Record<string, string> = {
  ebitda_margin: 'EBITDA margin',
  pat_margin: 'PAT margin',
  revenue_growth: 'Revenue growth YoY',
  pat_growth: 'PAT growth YoY',
  revenue_cagr: 'Revenue CAGR',
  pat_cagr: 'PAT CAGR',
};

function MetricsTable({ result }: { result: AnalysisResult }) {
  const entries = Object.entries(result.metrics).filter(
    ([, values]) => values && Object.keys(values).length > 0,
  );
  return (
    <section className="card">
      <header>
        <h2>Financial metrics</h2>
        <span className="muted">Computed from extracted values only</span>
      </header>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Metric</th>
              {result.periods.map((p) => (
                <th key={p} className="num">{p}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map(([key, values]) => (
              <tr key={key}>
                <td>{METRIC_LABELS[key] ?? key.replace(/_/g, ' ')}</td>
                {result.periods.map((p) => {
                  const v = values?.[p] ?? (key.endsWith('_cagr') && p === result.periods[0] ? values?.CAGR : null);
                  return (
                    <td key={p} className={`num ${v !== null && v !== undefined ? (v >= 0 ? 'pos' : 'neg') : ''}`}>
                      {key.includes('margin') ? fmtMargin(v) : fmtPercent(v)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        CAGR is shown in the latest-period column and spans {result.periods[result.periods.length - 1]} →{' '}
        {result.periods[0]}. The Excel export contains the same metrics with conditional formatting.
      </p>
    </section>
  );
}
