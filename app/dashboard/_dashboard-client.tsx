'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// ============================================================================
// CONSTANTS
// ============================================================================
const TARGET_TOTAL = 200;
const TARGET_PER_GROUP = Math.ceil(TARGET_TOTAL / 3);

const CONSTRUCTS: Record<string, string[]> = {
  PE: ['pe1', 'pe2', 'pe3', 'pe4'],
  EE: ['ee1', 'ee2', 'ee3', 'ee4'],
  SI: ['si1', 'si2', 'si3', 'si4'],
  FC: ['fc1', 'fc2', 'fc3', 'fc4'],
  HM: ['hm1', 'hm2', 'hm3', 'hm4'],
  AIA: ['aia1', 'aia2', 'aia3', 'aia4'],
  AAV: ['aav1', 'aav2', 'aav3', 'aav4'],
  BI: ['bi1', 'bi2', 'bi3', 'bi4'],
  PAICS: ['paics_s1', 'paics_s2', 'paics_e1', 'paics_e2', 'paics_v1', 'paics_v2'],
};

const GROUP_LABELS: Record<string, string> = {
  teacher: 'Guru',
  student: 'Mahasiswa',
  professional: 'Profesional',
};

const STATUS_LABELS: Record<string, string> = {
  valid: 'Valid',
  failed_attention_check: 'Failed Attention',
  incomplete: 'Incomplete',
  too_fast: 'Too Fast',
  duplicate: 'Duplicate',
  opt_out: 'Opted Out',
};

const STATUS_COLORS: Record<string, string> = {
  valid: '#10b981',
  failed_attention_check: '#f59e0b',
  incomplete: '#94a3b8',
  too_fast: '#ef4444',
  duplicate: '#a855f7',
  opt_out: '#64748b',
};

type Row = Record<string, any>;

// ============================================================================
// LOAD CHART.JS FROM CDN (one-shot)
// ============================================================================
let chartJsLoading: Promise<any> | null = null;
function loadChartJs(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject('SSR');
  if ((window as any).Chart) return Promise.resolve((window as any).Chart);
  if (chartJsLoading) return chartJsLoading;
  chartJsLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.0/chart.umd.min.js';
    s.onload = () => resolve((window as any).Chart);
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return chartJsLoading;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export default function DashboardClient() {
  const router = useRouter();
  const [data, setData] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  const [tab, setTab] = useState<'overview' | 'quality' | 'demographics' | 'constructs' | 'raw'>('overview');
  const [chartsReady, setChartsReady] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard/data', { cache: 'no-store' });
      if (res.status === 401) {
        router.push('/dashboard/login');
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      setData(j.data || []);
      setLastFetch(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadChartJs().then(() => setChartsReady(true)).catch(() => setError('Gagal memuat Chart.js'));
    fetchData();
  }, [fetchData]);

  async function logout() {
    await fetch('/api/dashboard/logout', { method: 'POST' });
    router.push('/dashboard/login');
    router.refresh();
  }

  function downloadCSV() {
    if (!data.length) return;
    const cols = [
      'session_id', 'submitted_at', 'group', 'age', 'gender', 'education', 'location', 'ai_freq',
      ...Object.values(CONSTRUCTS).flat(),
      'attn1', 'attn2', 'language_used', 'duration_seconds', 'status',
    ];
    const escape = (v: any) => {
      if (v == null) return '';
      const s = String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [cols.join(',')];
    data.forEach((r) => lines.push(cols.map((c) => escape(r[c])).join(',')));
    const csv = lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `icssd-smartpls-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function saveSnapshot() {
    if (!data.length) {
      alert('Tidak ada data untuk disimpan.');
      return;
    }
    const note = prompt('Catatan snapshot (opsional):', `Snapshot ${new Date().toLocaleString('id-ID')}`);
    if (note === null) return;
    try {
      const snaps = JSON.parse(localStorage.getItem('icssd_snapshots') || '[]');
      snaps.push({
        id: 'snap_' + Date.now(),
        timestamp: new Date().toISOString(),
        count: data.length,
        validCount: data.filter((r) => r.status === 'valid').length,
        note: note || '',
        data,
      });
      if (snaps.length > 10) snaps.shift();
      localStorage.setItem('icssd_snapshots', JSON.stringify(snaps));
      alert(`Snapshot tersimpan. Total ${snaps.length} snapshot di browser ini.`);
    } catch (e) {
      alert('Snapshot terlalu besar untuk localStorage. Gunakan Save CSV.');
    }
  }

  function loadSnapshot() {
    try {
      const snaps: any[] = JSON.parse(localStorage.getItem('icssd_snapshots') || '[]');
      if (!snaps.length) {
        alert('Belum ada snapshot.');
        return;
      }
      const choice = prompt(
        'Pilih snapshot:\n' +
          snaps
            .slice()
            .reverse()
            .map((s, i) => `${i + 1}. ${new Date(s.timestamp).toLocaleString('id-ID')} · ${s.count} responden${s.note ? ' · ' + s.note : ''}`)
            .join('\n') +
          '\n\nKetik nomor:',
        '1'
      );
      if (!choice) return;
      const idx = parseInt(choice, 10) - 1;
      const rev = snaps.slice().reverse();
      if (idx < 0 || idx >= rev.length) return;
      setData(rev[idx].data);
      setLastFetch(new Date(rev[idx].timestamp));
    } catch {
      alert('Gagal load snapshot.');
    }
  }

  function loadCsvFile(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result || '');
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (!lines.length) return;
      const headers = parseCsvLine(lines[0]);
      const parsed: Row[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cells = parseCsvLine(lines[i]);
        const r: Row = {};
        headers.forEach((h, j) => {
          const v = cells[j];
          if (v === '' || v === undefined) r[h] = null;
          else if (!isNaN(Number(v))) r[h] = Number(v);
          else r[h] = v;
        });
        if (r.session_id || r.id) parsed.push(r);
      }
      setData(parsed);
      setLastFetch(new Date());
    };
    reader.readAsText(file);
  }

  // ----- Derived stats -----
  const total = data.length;
  const validRows = data.filter((r) => r.status === 'valid');
  const valid = validRows.length;
  const failed = total - valid;
  const byGroupValid = { teacher: 0, student: 0, professional: 0 } as Record<string, number>;
  validRows.forEach((r) => {
    if (byGroupValid[r.group] != null) byGroupValid[r.group]++;
  });
  const minGroup = Math.min(...Object.values(byGroupValid));

  const durs = data
    .map((r) => r.duration_seconds)
    .filter((d) => d && d > 0)
    .sort((a, b) => a - b);
  const median = durs.length ? durs[Math.floor(durs.length / 2)] : 0;
  const dates = data.map((r) => r.submitted_at).filter(Boolean).sort();
  const lastSub = dates.length ? new Date(dates[dates.length - 1]) : null;

  // ----- Eligibility -----
  let elig: { cls: string; msg: string };
  if (valid >= TARGET_TOTAL && minGroup >= TARGET_PER_GROUP) {
    elig = { cls: 'ok', msg: `✅ READY FOR ANALYSIS — ${valid} valid, min grup ${minGroup}. Aman untuk PLS-SEM MGA.` };
  } else if (valid >= TARGET_TOTAL) {
    elig = { cls: 'warn', msg: `⚠️ Total cukup (${valid}), tapi grup terkecil baru ${minGroup}/${TARGET_PER_GROUP}.` };
  } else {
    elig = {
      cls: 'warn',
      msg: `⏳ BELUM CUKUP — Butuh ${TARGET_TOTAL - valid} responden valid lagi. Guru ${byGroupValid.teacher} · Mahasiswa ${byGroupValid.student} · Profesional ${byGroupValid.professional}.`,
    };
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 p-5">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="flex flex-wrap justify-between items-start gap-4 pb-4 mb-6 border-b border-slate-700">
          <div>
            <h1 className="text-2xl font-bold text-white">ICSSD-SEA 2026 — Research Dashboard</h1>
            <div className="text-slate-400 text-sm mt-1">
              AI Acceptance Across Indonesian Social Groups · Mixed-Method, SEM-PLS Multi-Group
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={fetchData} disabled={loading} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-md text-sm font-semibold">
              {loading ? 'Loading...' : 'Reload from DB'}
            </button>
            <button onClick={downloadCSV} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-sm font-semibold">
              💾 Save CSV
            </button>
            <button onClick={saveSnapshot} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md text-sm font-semibold">
              📦 Snapshot
            </button>
            <button onClick={loadSnapshot} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md text-sm font-semibold">
              Load Snapshot
            </button>
            <label className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md text-sm font-semibold cursor-pointer">
              Upload CSV
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) loadCsvFile(f);
                }}
              />
            </label>
            <button onClick={logout} className="px-4 py-2 bg-red-700/50 hover:bg-red-700 text-white rounded-md text-sm font-semibold">
              Logout
            </button>
          </div>
        </header>

        {/* Status line */}
        {error && (
          <div className="mb-4 px-4 py-3 bg-red-500/15 border-l-4 border-red-500 rounded-md text-red-200 text-sm">{error}</div>
        )}
        {lastFetch && (
          <div className="mb-4 text-xs text-slate-500">Last fetched: {lastFetch.toLocaleString('id-ID')}</div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Kpi label="Total Submissions" value={total} sub={`${valid} valid · ${failed} flagged`} />
          <Kpi
            label="Valid Responses"
            value={valid}
            sub={`${Math.min(100, Math.round((valid / TARGET_TOTAL) * 100))}% dari target ${TARGET_TOTAL}`}
            accent="ok"
            progress={Math.min(100, Math.round((valid / TARGET_TOTAL) * 100))}
          />
          <Kpi label="Per-Group Min" value={minGroup} sub={`MGA target ≥ ${TARGET_PER_GROUP} per grup`} />
          <Kpi
            label="Failed Quality"
            value={failed}
            sub={`${total ? Math.round((failed / total) * 100) : 0}% rejection rate`}
            accent="warn"
          />
          <Kpi label="Median Duration" value={median ? (median / 60).toFixed(1) : '—'} sub="menit" />
          <Kpi
            label="Last Submission"
            value={lastSub ? lastSub.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) : '—'}
            sub={
              lastSub
                ? (() => {
                    const h = (Date.now() - lastSub.getTime()) / 3600000;
                    return h < 24 ? `${h.toFixed(1)} jam lalu` : `${(h / 24).toFixed(1)} hari lalu`;
                  })()
                : ''
            }
            small
          />
        </div>

        {/* Eligibility */}
        {total > 0 && (
          <div
            className={`mb-6 px-4 py-3 rounded-md text-sm border-l-4 ${
              elig.cls === 'ok' ? 'bg-emerald-500/10 border-emerald-500 text-emerald-100' : 'bg-amber-500/10 border-amber-500 text-amber-100'
            }`}
          >
            {elig.msg}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 border-b border-slate-700 mb-5 flex-wrap">
          {(['overview', 'quality', 'demographics', 'constructs', 'raw'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
                tab === t ? 'text-white border-blue-500' : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              {t === 'overview'
                ? 'Overview'
                : t === 'quality'
                ? 'Data Quality'
                : t === 'demographics'
                ? 'Demographics'
                : t === 'constructs'
                ? 'Construct Stats'
                : 'Raw Data'}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {!total && !loading && (
          <div className="bg-slate-800 rounded-lg p-12 text-center text-slate-400">
            Belum ada data. Klik <b>Reload from DB</b> untuk fetch dari Neon.
          </div>
        )}

        {total > 0 && chartsReady && (
          <>
            {tab === 'overview' && <OverviewTab data={data} byGroupValid={byGroupValid} />}
            {tab === 'quality' && <QualityTab data={data} byGroupValid={byGroupValid} />}
            {tab === 'demographics' && <DemographicsTab data={data} />}
            {tab === 'constructs' && <ConstructsTab data={data} />}
            {tab === 'raw' && <RawTab data={data} />}
          </>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// COMPONENTS
// ============================================================================
function Kpi({
  label,
  value,
  sub,
  accent,
  progress,
  small,
}: {
  label: string;
  value: any;
  sub?: string;
  accent?: 'ok' | 'warn' | 'err';
  progress?: number;
  small?: boolean;
}) {
  const border = accent === 'ok' ? 'border-l-emerald-500' : accent === 'warn' ? 'border-l-amber-500' : accent === 'err' ? 'border-l-red-500' : 'border-l-blue-500';
  return (
    <div className={`bg-slate-800 rounded-lg p-4 border-l-4 ${border}`}>
      <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold mb-1.5">{label}</div>
      <div className={`font-bold text-white leading-tight ${small ? 'text-base' : 'text-2xl'}`}>{value}</div>
      {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
      {progress != null && (
        <div className="w-full h-1.5 bg-slate-700 rounded mt-2 overflow-hidden">
          <div className={`h-full ${progress >= 100 ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}

// ----- Chart helper hook -----
function useChart(canvasRef: React.RefObject<HTMLCanvasElement>, configFactory: () => any, deps: any[]) {
  const chartRef = useRef<any>(null);
  useEffect(() => {
    const C = (window as any).Chart;
    if (!C || !canvasRef.current) return;
    chartRef.current?.destroy();
    chartRef.current = new C(canvasRef.current, configFactory());
    return () => chartRef.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

const chartOpts = (opts: { legend?: any; stacked?: boolean } = {}) => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: opts.legend !== false, position: opts.legend || 'top', labels: { color: '#cbd5e1' } },
  },
  scales: opts.stacked
    ? {
        x: { stacked: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
        y: { stacked: true, beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
      }
    : {
        x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
        y: { beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
      },
});

function Panel({ title, children, tall }: { title: string; children: React.ReactNode; tall?: boolean }) {
  return (
    <div className="bg-slate-800 rounded-lg p-5 mb-5">
      <h2 className="text-base font-semibold text-white mb-3">{title}</h2>
      <div style={{ position: 'relative', height: tall ? 340 : 260 }}>{children}</div>
    </div>
  );
}

// ============================================================================
// OVERVIEW
// ============================================================================
function OverviewTab({ data, byGroupValid }: { data: Row[]; byGroupValid: Record<string, number> }) {
  const r1 = useRef<HTMLCanvasElement>(null);
  const r2 = useRef<HTMLCanvasElement>(null);
  const r3 = useRef<HTMLCanvasElement>(null);

  useChart(
    r1,
    () => ({
      type: 'bar',
      data: {
        labels: ['Guru', 'Mahasiswa', 'Profesional'],
        datasets: [
          {
            label: 'Current',
            data: [byGroupValid.teacher, byGroupValid.student, byGroupValid.professional],
            backgroundColor: ['#3b82f6', '#14b8a6', '#a855f7'],
          },
          { label: 'Target', data: [TARGET_PER_GROUP, TARGET_PER_GROUP, TARGET_PER_GROUP], backgroundColor: 'rgba(148,163,184,0.25)' },
        ],
      },
      options: chartOpts(),
    }),
    [data]
  );

  useChart(
    r2,
    () => {
      const byStatus: Record<string, number> = {};
      data.forEach((r) => {
        byStatus[r.status] = (byStatus[r.status] || 0) + 1;
      });
      const labels = Object.keys(byStatus);
      return {
        type: 'doughnut',
        data: {
          labels: labels.map((l) => STATUS_LABELS[l] || l),
          datasets: [{ data: labels.map((l) => byStatus[l]), backgroundColor: labels.map((l) => STATUS_COLORS[l] || '#888') }],
        },
        options: { ...chartOpts({ legend: 'right' }), scales: {} },
      };
    },
    [data]
  );

  useChart(
    r3,
    () => {
      const dayCount: Record<string, number> = {};
      data.forEach((r) => {
        if (!r.submitted_at) return;
        const d = String(r.submitted_at).slice(0, 10);
        dayCount[d] = (dayCount[d] || 0) + 1;
      });
      const days = Object.keys(dayCount).sort();
      let cum = 0;
      const cumData = days.map((d) => {
        cum += dayCount[d];
        return cum;
      });
      return {
        data: {
          labels: days,
          datasets: [
            { type: 'bar', label: 'Daily', data: days.map((d) => dayCount[d]), backgroundColor: '#3b82f6' },
            { type: 'line', label: 'Cumulative', data: cumData, borderColor: '#10b981', backgroundColor: 'transparent', yAxisID: 'y1', tension: 0.3 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: '#cbd5e1' } } },
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
            y: { beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
            y1: { position: 'right', beginAtZero: true, ticks: { color: '#10b981' }, grid: { display: false } },
          },
        },
      };
    },
    [data]
  );

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Panel title="Quota Tracking per Group">
          <canvas ref={r1} />
        </Panel>
        <Panel title="Submission Status Breakdown">
          <canvas ref={r2} />
        </Panel>
      </div>
      <Panel title="Submissions Timeline (per hari)" tall>
        <canvas ref={r3} />
      </Panel>
    </>
  );
}

// ============================================================================
// QUALITY
// ============================================================================
function QualityTab({ data, byGroupValid }: { data: Row[]; byGroupValid: Record<string, number> }) {
  const r1 = useRef<HTMLCanvasElement>(null);
  const r2 = useRef<HTMLCanvasElement>(null);

  let attn1Pass = 0,
    attn1Fail = 0,
    attn2Pass = 0,
    attn2Fail = 0;
  data.forEach((r) => {
    if (r.attn1 === 6) attn1Pass++;
    else attn1Fail++;
    if ([5, 6, 7].includes(r.attn2)) attn2Pass++;
    else attn2Fail++;
  });

  useChart(
    r1,
    () => ({
      type: 'bar',
      data: {
        labels: ['Attn 1 (=6)', 'Attn 2 (≥5)'],
        datasets: [
          { label: 'Pass', data: [attn1Pass, attn2Pass], backgroundColor: '#10b981' },
          { label: 'Fail', data: [attn1Fail, attn2Fail], backgroundColor: '#ef4444' },
        ],
      },
      options: chartOpts({ stacked: true }),
    }),
    [data]
  );

  useChart(
    r2,
    () => {
      const durs = data.map((r) => r.duration_seconds).filter((d) => d && d > 0).map((d) => d / 60);
      const bins = [0, 2, 4, 6, 8, 10, 15, 20, 30, 60];
      const binLabels = ['<2', '2-4', '4-6', '6-8', '8-10', '10-15', '15-20', '20-30', '30-60', '60+'];
      const binCounts = new Array(bins.length).fill(0);
      durs.forEach((d) => {
        for (let i = bins.length - 1; i >= 0; i--) {
          if (d >= bins[i]) {
            binCounts[i]++;
            break;
          }
        }
      });
      return {
        type: 'bar',
        data: { labels: binLabels, datasets: [{ label: 'Responden', data: binCounts, backgroundColor: '#3b82f6' }] },
        options: chartOpts(),
      };
    },
    [data]
  );

  const tooFast = data.filter((r) => r.duration_seconds && r.duration_seconds < 120).length;
  const tooSlow = data.filter((r) => r.duration_seconds && r.duration_seconds > 3600).length;
  const allItems = Object.values(CONSTRUCTS).flat();
  let straightline = 0;
  data.forEach((r) => {
    const vals = allItems.map((k) => r[k]).filter((v) => v != null && !isNaN(v));
    if (vals.length < 20) return;
    const counts: Record<string, number> = {};
    vals.forEach((v) => {
      counts[v] = (counts[v] || 0) + 1;
    });
    const maxC = Math.max(...Object.values(counts));
    if (maxC / vals.length >= 0.8) straightline++;
  });
  const ipMap: Record<string, number> = {};
  data.forEach((r) => {
    if (r.ip_hash) ipMap[r.ip_hash] = (ipMap[r.ip_hash] || 0) + 1;
  });
  const dupIP = Object.values(ipMap).filter((c) => c > 1).length;

  const issues: [string, string, number, 'ok' | 'warn' | 'err'][] = [
    ['Failed Attention Check 1', 'attn1 ≠ 6', attn1Fail, attn1Fail / data.length > 0.1 ? 'err' : 'ok'],
    ['Failed Attention Check 2', 'attn2 not in [5,6,7]', attn2Fail, attn2Fail / data.length > 0.1 ? 'err' : 'ok'],
    ['Too Fast (<2 menit)', 'speeders', tooFast, tooFast > 0 ? 'warn' : 'ok'],
    ['Too Slow (>60 menit)', 'kemungkinan ditinggal', tooSlow, tooSlow > 0 ? 'warn' : 'ok'],
    ['Straightlining', '≥80% jawaban sama', straightline, straightline > 0 ? 'warn' : 'ok'],
    ['Duplicate IP hash', '>1 submission per IP', dupIP, dupIP > 0 ? 'warn' : 'ok'],
  ];

  const valid = data.filter((r) => r.status === 'valid').length;
  const minGroup = Math.min(...Object.values(byGroupValid));
  const checks: [string, boolean, string][] = [
    ['Total valid ≥ 200 (SEM-PLS min)', valid >= 200, `${valid}/200`],
    ['Setiap grup ≥ 67 (MGA balanced)', minGroup >= 67, `min: ${minGroup}/67`],
    ['Rejection rate < 15%', (data.length - valid) / data.length < 0.15, `${Math.round(((data.length - valid) / data.length) * 100)}%`],
    ['Attention pass rate ≥ 85%', (attn1Pass + attn2Pass) / (data.length * 2) >= 0.85, `${Math.round(((attn1Pass + attn2Pass) / (data.length * 2)) * 100)}%`],
    ['Straightlining < 5%', straightline / data.length < 0.05, `${straightline} kasus`],
  ];

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Panel title="Attention Check Pass Rate">
          <canvas ref={r1} />
        </Panel>
        <Panel title="Duration Distribution (menit)">
          <canvas ref={r2} />
        </Panel>
      </div>
      <div className="bg-slate-800 rounded-lg p-5 mb-5">
        <h2 className="text-base font-semibold text-white mb-3">Quality Issues Detected</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400 text-xs uppercase tracking-wide">
              <th className="text-left py-2 px-2">Check</th>
              <th className="text-left py-2 px-2">Description</th>
              <th className="text-left py-2 px-2">Count</th>
              <th className="text-left py-2 px-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {issues.map(([n, d, c, s], i) => (
              <tr key={i} className="border-t border-slate-700">
                <td className="py-2 px-2">{n}</td>
                <td className="py-2 px-2 text-slate-400 text-xs">{d}</td>
                <td className="py-2 px-2 font-bold">{c}</td>
                <td className="py-2 px-2">
                  <Badge kind={s}>{s.toUpperCase()}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bg-slate-800 rounded-lg p-5">
        <h2 className="text-base font-semibold text-white mb-3">Pre-Analysis Readiness</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400 text-xs uppercase tracking-wide">
              <th className="text-left py-2 px-2">Kriteria</th>
              <th className="text-left py-2 px-2">Status</th>
              <th className="text-left py-2 px-2">Actual</th>
            </tr>
          </thead>
          <tbody>
            {checks.map(([n, p, a], i) => (
              <tr key={i} className="border-t border-slate-700">
                <td className="py-2 px-2">{n}</td>
                <td className="py-2 px-2">
                  <Badge kind={p ? 'ok' : 'warn'}>{p ? '✓ PASS' : '⏳ PENDING'}</Badge>
                </td>
                <td className="py-2 px-2">{a}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Badge({ kind, children }: { kind: 'ok' | 'warn' | 'err'; children: React.ReactNode }) {
  const cls =
    kind === 'ok'
      ? 'bg-emerald-500/20 text-emerald-400'
      : kind === 'warn'
      ? 'bg-amber-500/20 text-amber-400'
      : 'bg-red-500/20 text-red-400';
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>{children}</span>;
}

// ============================================================================
// DEMOGRAPHICS
// ============================================================================
function DemographicsTab({ data }: { data: Row[] }) {
  const refs = {
    age: useRef<HTMLCanvasElement>(null),
    gender: useRef<HTMLCanvasElement>(null),
    edu: useRef<HTMLCanvasElement>(null),
    loc: useRef<HTMLCanvasElement>(null),
    freq: useRef<HTMLCanvasElement>(null),
  };

  const mk = (field: string, labelMap: Record<string, string>) => () => {
    const counts: Record<string, number> = {};
    data.forEach((r) => {
      counts[r[field]] = (counts[r[field]] || 0) + 1;
    });
    const keys = Object.keys(labelMap);
    return {
      type: 'bar' as const,
      data: { labels: keys.map((k) => labelMap[k] || k), datasets: [{ data: keys.map((k) => counts[k] || 0), backgroundColor: '#3b82f6' }] },
      options: { ...chartOpts({ legend: false }), indexAxis: 'y' as const },
    };
  };

  useChart(refs.age, mk('age', { lt20: '<20', '20_29': '20-29', '30_39': '30-39', '40_49': '40-49', '50_plus': '50+' }), [data]);
  useChart(refs.gender, mk('gender', { male: 'Laki-laki', female: 'Perempuan', prefer_not: 'Tidak Sebut' }), [data]);
  useChart(refs.edu, mk('education', { sma: 'SMA', d3: 'D3', s1: 'S1', s2: 'S2', s3: 'S3' }), [data]);
  useChart(refs.loc, mk('location', { city_capital: 'Ibukota Prov.', city_other: 'Kota Lain', regency: 'Kabupaten', rural: 'Pedesaan' }), [data]);
  useChart(refs.freq, mk('ai_freq', { never: 'Tidak pernah', rare: 'Jarang', sometimes: 'Kadang', often: 'Sering', daily: 'Tiap hari' }), [data]);

  const groups = ['teacher', 'student', 'professional'];
  const freqs = ['never', 'rare', 'sometimes', 'often', 'daily'];
  const freqLabels: Record<string, string> = { never: 'Tidak pernah', rare: 'Jarang', sometimes: 'Kadang', often: 'Sering', daily: 'Tiap hari' };
  const cross: Record<string, Record<string, number>> = {};
  groups.forEach((g) => (cross[g] = Object.fromEntries(freqs.map((f) => [f, 0]))));
  data
    .filter((r) => r.status === 'valid')
    .forEach((r) => {
      if (cross[r.group] && cross[r.group][r.ai_freq] != null) cross[r.group][r.ai_freq]++;
    });

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-slate-800 rounded-lg p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2">Age</h3>
          <div style={{ position: 'relative', height: 220 }}>
            <canvas ref={refs.age} />
          </div>
        </div>
        <div className="bg-slate-800 rounded-lg p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2">Gender</h3>
          <div style={{ position: 'relative', height: 220 }}>
            <canvas ref={refs.gender} />
          </div>
        </div>
        <div className="bg-slate-800 rounded-lg p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2">Education</h3>
          <div style={{ position: 'relative', height: 220 }}>
            <canvas ref={refs.edu} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
        <div className="bg-slate-800 rounded-lg p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2">Location</h3>
          <div style={{ position: 'relative', height: 220 }}>
            <canvas ref={refs.loc} />
          </div>
        </div>
        <div className="bg-slate-800 rounded-lg p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2">AI Usage Frequency</h3>
          <div style={{ position: 'relative', height: 220 }}>
            <canvas ref={refs.freq} />
          </div>
        </div>
      </div>
      <div className="bg-slate-800 rounded-lg p-5 mt-5">
        <h2 className="text-base font-semibold text-white mb-3">Cross-tab: Group × AI Frequency</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400 text-xs uppercase tracking-wide">
              <th className="text-left py-2 px-2">Group</th>
              {freqs.map((f) => (
                <th key={f} className="text-left py-2 px-2">
                  {freqLabels[f]}
                </th>
              ))}
              <th className="text-left py-2 px-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => {
              const tot = freqs.reduce((s, f) => s + cross[g][f], 0);
              return (
                <tr key={g} className="border-t border-slate-700">
                  <td className="py-2 px-2 font-semibold">{GROUP_LABELS[g]}</td>
                  {freqs.map((f) => (
                    <td key={f} className="py-2 px-2">
                      {cross[g][f]}
                    </td>
                  ))}
                  <td className="py-2 px-2 font-bold">{tot}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ============================================================================
// CONSTRUCTS
// ============================================================================
function ConstructsTab({ data }: { data: Row[] }) {
  const valid = data.filter((r) => r.status === 'valid');
  const chartRef = useRef<HTMLCanvasElement>(null);

  const rowMean = (r: Row, items: string[]) => {
    const vals = items.map((k) => r[k]).filter((v) => v != null && !isNaN(v));
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };

  const arrStats = (arr: number[]) => {
    const n = arr.length;
    if (!n) return { mean: null, sd: null, n: 0 };
    const m = arr.reduce((a, b) => a + b, 0) / n;
    const v = arr.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, n - 1);
    return { mean: m, sd: Math.sqrt(v), n };
  };

  useChart(
    chartRef,
    () => {
      const groups = ['teacher', 'student', 'professional'];
      const colors: Record<string, string> = { teacher: '#3b82f6', student: '#14b8a6', professional: '#a855f7' };
      const datasets = groups.map((g) => {
        const rows = valid.filter((r) => r.group === g);
        return {
          label: GROUP_LABELS[g],
          data: Object.values(CONSTRUCTS).map((items) => {
            const ms = rows.map((r) => rowMean(r, items)).filter((x) => x != null) as number[];
            return ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : 0;
          }),
          backgroundColor: colors[g],
        };
      });
      return {
        type: 'bar',
        data: { labels: Object.keys(CONSTRUCTS), datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: '#cbd5e1' } } },
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
            y: { min: 1, max: 7, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
          },
        },
      };
    },
    [data]
  );

  const allItems = Object.values(CONSTRUCTS).flat();

  return (
    <>
      <div className="bg-slate-800 rounded-lg p-5 mb-5">
        <h2 className="text-base font-semibold text-white mb-1">Construct Means (1–7 Likert)</h2>
        <div className="text-slate-400 text-sm mb-4">Preliminary descriptive stats — gunakan SmartPLS untuk PLS-SEM penuh.</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Object.entries(CONSTRUCTS).map(([name, items]) => {
            const means = valid.map((r) => rowMean(r, items)).filter((x) => x != null) as number[];
            const s = arrStats(means);
            return (
              <div key={name} className="bg-slate-900 border border-slate-700 rounded-md p-3">
                <div className="text-[11px] uppercase text-slate-400 mb-1">{name}</div>
                <div className="text-xl font-bold text-white">{s.mean ? s.mean.toFixed(2) : '—'}</div>
                <div className="text-xs text-slate-400">
                  SD {s.sd ? s.sd.toFixed(2) : '—'} · n={s.n}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Panel title="Construct Means per Group" tall>
        <canvas ref={chartRef} />
      </Panel>
      <div className="bg-slate-800 rounded-lg p-5">
        <h2 className="text-base font-semibold text-white mb-1">Item Distribution (Likert Heatmap)</h2>
        <div className="text-slate-400 text-sm mb-4">Persentase per skor (1–7) per item.</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-400 text-xs uppercase">
                <th className="text-left py-2 px-2">Item</th>
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <th key={i} className="text-center py-2 px-2">
                    {i}
                  </th>
                ))}
                <th className="text-left py-2 px-2">Mean</th>
              </tr>
            </thead>
            <tbody>
              {allItems.map((item) => {
                const counts = [0, 0, 0, 0, 0, 0, 0];
                valid.forEach((r) => {
                  const v = r[item];
                  if (v >= 1 && v <= 7) counts[v - 1]++;
                });
                const total = counts.reduce((a, b) => a + b, 0) || 1;
                const mean = counts.reduce((s, c, i) => s + c * (i + 1), 0) / total;
                return (
                  <tr key={item} className="border-t border-slate-700">
                    <td className="py-2 px-2 font-bold">{item}</td>
                    {counts.map((c, i) => {
                      const pct = (c / total) * 100;
                      const intensity = Math.min(1, pct / 40);
                      return (
                        <td
                          key={i}
                          className="text-center py-2 px-2"
                          style={{ background: `rgba(59,130,246,${intensity})`, color: intensity > 0.5 ? '#fff' : '#cbd5e1' }}
                        >
                          {pct.toFixed(0)}%
                        </td>
                      );
                    })}
                    <td className="py-2 px-2 font-bold">{mean.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

// ============================================================================
// RAW
// ============================================================================
function RawTab({ data }: { data: Row[] }) {
  if (!data.length) return null;
  const keys = Object.keys(data[0]);
  const rows = data.slice(0, 50);
  return (
    <div className="bg-slate-800 rounded-lg p-5">
      <h2 className="text-base font-semibold text-white mb-3">
        Raw Data Preview <span className="text-slate-400 text-sm font-normal">(first 50 rows)</span>
      </h2>
      <div className="overflow-auto" style={{ maxHeight: 600 }}>
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-800">
            <tr className="text-slate-400 uppercase">
              {keys.map((k) => (
                <th key={k} className="text-left py-2 px-2 whitespace-nowrap">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-slate-700">
                {keys.map((k) => (
                  <td key={k} className="py-1.5 px-2 whitespace-nowrap">
                    {r[k] == null ? '' : String(r[k])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// CSV PARSER (simple, handles quoted fields)
// ============================================================================
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === ',') {
        out.push(cur);
        cur = '';
      } else if (ch === '"') {
        inQuotes = true;
      } else {
        cur += ch;
      }
    }
  }
  out.push(cur);
  return out;
}
