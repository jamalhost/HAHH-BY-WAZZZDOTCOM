import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Award,
  BookOpen,
  Download,
  Flag,
  Flame,
  Gamepad2,
  Globe,
  Megaphone,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Tv,
  UserCheck,
  Users,
} from 'lucide-react';
import { Question, WorldCountry } from '../types';
import {
  buildAdminStatsCsv,
  computeCountryStats,
  computeLeaderboardStats,
  computePlayerAggregates,
  computeQuestionStats,
  FullWebsiteStats,
} from '../game/adminStats';
import { getTodayKey } from '../game/engine';

interface AdminWebsiteStatsProps {
  fullStats: FullWebsiteStats | null;
  localQuestionCount: number;
  allQuestions: Question[];
  allCountries: WorldCountry[];
  refreshing: boolean;
  onRefresh: () => void;
  onDownload: (filename: string, content: string, mime: string) => void;
  onNotify: (msg: string) => void;
}

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '2px solid #111827',
  fontSize: 12,
  backgroundColor: '#111827',
  color: '#fff',
};

const fmt = (n: number) => n.toLocaleString('id-ID');

export const AdminWebsiteStats: React.FC<AdminWebsiteStatsProps> = ({
  fullStats,
  localQuestionCount,
  allQuestions,
  allCountries,
  refreshing,
  onRefresh,
  onDownload,
  onNotify,
}) => {
  const qStats = useMemo(() => computeQuestionStats(allQuestions), [allQuestions]);
  const cStats = useMemo(() => computeCountryStats(allCountries), [allCountries]);
  const lStats = useMemo(
    () => computeLeaderboardStats(fullStats?.sampleScores ?? []),
    [fullStats?.sampleScores]
  );
  const pAgg = useMemo(
    () =>
      computePlayerAggregates(
        fullStats?.sampleProfiles ?? [],
        fullStats?.sampleSocialProfiles ?? [],
        fullStats?.sampleScores ?? []
      ),
    [fullStats?.sampleProfiles, fullStats?.sampleSocialProfiles, fullStats?.sampleScores]
  );

  const topPlayersChart = useMemo(
    () =>
      (fullStats?.sampleProfiles ?? []).slice(0, 8).map((p) => ({
        name: p.displayName.length > 10 ? `${p.displayName.slice(0, 10)}…` : p.displayName,
        xp: p.xp || 0,
      })),
    [fullStats?.sampleProfiles]
  );

  const handleExportJson = () => {
    if (!fullStats) return;
    const payload = JSON.stringify(
      {
        ...fullStats,
        aggregates: {
          player: pAgg,
          questions: qStats,
          countries: cStats,
          leaderboard: lStats,
        },
      },
      null,
      2
    );
    onDownload(`hah-statistik-${getTodayKey()}.json`, payload, 'application/json;charset=utf-8');
    onNotify('Laporan statistik JSON berhasil diunduh.');
  };

  const handleExportCsv = () => {
    if (!fullStats) return;
    const csv = buildAdminStatsCsv(fullStats, allQuestions.length, allCountries.length);
    onDownload(`hah-statistik-${getTodayKey()}.csv`, csv, 'text/csv;charset=utf-8');
    onNotify('Laporan statistik CSV berhasil diunduh.');
  };

  const c = fullStats?.counts;
  const openTotalReports = (fullStats?.openQuestionReports ?? 0) + (fullStats?.openSocialReports ?? 0);
  const updatedLabel = fullStats
    ? new Date(fullStats.fetchedAtIso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Memuat...';

  const kpiCards: Array<{
    label: string;
    value: string;
    sub: string;
    Icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    {
      label: 'Total Pemain',
      value: fmt(c?.publicProfiles ?? 0),
      sub: `Profil sosial: ${fmt(c?.socialProfiles ?? 0)}`,
      Icon: Users,
      accent: 'text-[#2563EB] bg-blue-50 dark:bg-blue-950/50',
    },
    {
      label: 'Sedang Online',
      value: fmt(fullStats?.onlinePlayersCount ?? 0),
      sub: `Streak aktif: ${fmt(pAgg.activeStreaksCount)}`,
      Icon: UserCheck,
      accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Koneksi Teman',
      value: fmt(c?.friendships ?? 0),
      sub: 'Relasi pertemanan',
      Icon: Sparkles,
      accent: 'text-[#A855F7] bg-purple-50 dark:bg-purple-950/50',
    },
    {
      label: 'Total Entri Skor',
      value: fmt(c?.leaderboardEntries ?? 0),
      sub: `Rata-rata: ${fmt(lStats.avgScore)}`,
      Icon: Trophy,
      accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
    },
    {
      label: 'Total XP Pemain',
      value: fmt(pAgg.totalXp),
      sub: `Rata-rata Level ${pAgg.avgLevel}`,
      Icon: Award,
      accent: 'text-[#2563EB] bg-blue-50 dark:bg-blue-950/50',
    },
    {
      label: 'Akurasi Global',
      value: `${pAgg.globalAccuracyPct}%`,
      sub: `Skor tertinggi: ${fmt(pAgg.highestScore)}`,
      Icon: Activity,
      accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Total Bank Soal',
      value: fmt(allQuestions.length),
      sub: `${fmt(localQuestionCount)} lokal · ${fmt(c?.remoteQuestions ?? 0)} online`,
      Icon: BookOpen,
      accent: 'text-[#2563EB] bg-blue-50 dark:bg-blue-950/50',
    },
    {
      label: 'Database Negara',
      value: fmt(allCountries.length),
      sub: `Override online: ${fmt(c?.remoteCountries ?? 0)}`,
      Icon: Globe,
      accent: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50',
    },
    {
      label: 'Room Multiplayer',
      value: fmt(c?.multiplayerRooms ?? 0),
      sub: `Sesi broadcast: ${fmt(c?.broadcastSessions ?? 0)}`,
      Icon: Gamepad2,
      accent: 'text-[#A855F7] bg-purple-50 dark:bg-purple-950/50',
    },
    {
      label: 'Pesan Chat Global',
      value: fmt(c?.globalMessages ?? 0),
      sub: 'Channel publik komunitas',
      Icon: MessageSquare,
      accent: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50',
    },
    {
      label: 'Turnamen',
      value: fmt(c?.tournaments ?? 0),
      sub: `Event Admin Abuse: ${fmt(c?.adminEvents ?? 0)}`,
      Icon: Flame,
      accent: 'text-[#FF5C8A] bg-pink-50 dark:bg-pink-950/50',
    },
    {
      label: 'Laporan Terbuka',
      value: fmt(openTotalReports),
      sub: `${fmt(fullStats?.openQuestionReports ?? 0)} soal · ${fmt(fullStats?.openSocialReports ?? 0)} sosial`,
      Icon: Flag,
      accent: openTotalReports > 0
        ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50'
        : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Pengumuman Aktif',
      value: fmt(fullStats?.activeAnnouncements ?? 0),
      sub: `Total arsip: ${fmt(c?.announcements ?? 0)}`,
      Icon: Megaphone,
      accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
    },
    {
      label: 'Siaran TV Mode',
      value: fmt(c?.broadcastSessions ?? 0),
      sub: 'Sesi menonton live',
      Icon: Tv,
      accent: 'text-[#A855F7] bg-purple-50 dark:bg-purple-950/50',
    },
    {
      label: 'Total Main Tercatat',
      value: fmt(pAgg.totalGamesPlayed),
      sub: `Total benar: ${fmt(pAgg.totalCorrectAnswers)}`,
      Icon: ShieldCheck,
      accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Kualitas Soal',
      value: allQuestions.length > 0 ? `${Math.round((qStats.withExplanationCount / allQuestions.length) * 100)}%` : '0%',
      sub: `${fmt(qStats.trapCount)} soal jebakan`,
      Icon: Sparkles,
      accent: 'text-[#FF5C8A] bg-pink-50 dark:bg-pink-950/50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Statistik Lengkap Website HAH?!
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Data real-time dari server Firestore & bank konten aktif · Diperbarui {updatedLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] text-xs font-bold px-3.5 py-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
          <button
            type="button"
            disabled={!fullStats}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold px-3.5 py-2 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            disabled={!fullStats}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-3.5 py-2 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
        </div>
      </div>

      {/* 16 Real KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpiCards.map(({ label, value, sub, Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="font-display font-extrabold text-2xl tabular-nums text-slate-900 dark:text-white">
                {value}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Sebaran Kategori Soal */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white mb-3">
            Sebaran Kategori Soal ({fmt(allQuestions.length)})
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={qStats.byCategory} margin={{ top: 8, right: 8, left: -18, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} angle={-28} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="jumlah" name="Jumlah Soal" radius={[6, 6, 0, 0]}>
                  {qStats.byCategory.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill || '#2563EB'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Aktivitas Skor 7 Hari Terakhir */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white mb-3">
            Aktivitas Skor 7 Hari Terakhir
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={lStats.last7Days} margin={{ top: 8, right: 12, left: -18, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="skorCount"
                  name="Permainan Tercatat"
                  stroke="#A855F7"
                  strokeWidth={2.5}
                  fill="#A855F7"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 3. Distribusi Kesulitan & Jebakan */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white mb-3">
            Distribusi Kesulitan & Soal Jebakan
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={qStats.byDifficulty} margin={{ top: 8, right: 8, left: -18, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="jumlah" name="Jumlah" radius={[8, 8, 0, 0]}>
                  {qStats.byDifficulty.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill || '#2563EB'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 4. Popularitas Mode Permainan */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white mb-3">
            Popularitas Mode Permainan (Sampel {fmt(fullStats?.sampleScores.length ?? 0)} Skor)
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lStats.byMode} margin={{ top: 8, right: 8, left: -18, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="jumlah" name="Total Main" radius={[8, 8, 0, 0]}>
                  {lStats.byMode.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill || '#2563EB'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 5. Sebaran Negara per Benua */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white mb-3">
            Database Negara per Benua ({fmt(cStats.total)})
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cStats.byContinent} margin={{ top: 8, right: 8, left: -18, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} angle={-18} textAnchor="end" interval={0} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="jumlah" name="Negara" fill="#14B8A6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 6. Top 8 Pemain berdasarkan XP */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white mb-3">
            Top 8 Pemain Berdasarkan XP
          </h3>
          {topPlayersChart.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-slate-500">
              Belum ada data profil pemain tercatat di Firestore.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topPlayersChart} margin={{ top: 8, right: 8, left: -12, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} angle={-18} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="xp" name="XP" fill="#FF5C8A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Content & Moderation Health + Privacy Note */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2.5 text-sm">
          <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white">
            Kesehatan Konten & Moderasi
          </h3>
          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Soal dengan penjelasan lengkap</span>
            <span className="font-bold tabular-nums">{fmt(qStats.withExplanationCount)} / {fmt(allQuestions.length)}</span>
          </div>
          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Laporan soal masuk (terbuka / total)</span>
            <span className="font-bold tabular-nums">{fmt(fullStats?.openQuestionReports ?? 0)} / {fmt(c?.questionReports ?? 0)}</span>
          </div>
          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Laporan sosial masuk (terbuka / total)</span>
            <span className="font-bold tabular-nums">{fmt(fullStats?.openSocialReports ?? 0)} / {fmt(c?.socialReports ?? 0)}</span>
          </div>
          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>Indikasi skor anomali (durasi terlalu cepat)</span>
            <span className={`font-bold tabular-nums ${lStats.anomalyCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {fmt(lStats.anomalyCount)}
            </span>
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900 text-slate-100 border-2 border-slate-900 p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#FACC15]">
            <ShieldCheck className="w-4 h-4" />
            <h3 className="font-display font-extrabold text-sm">Jaminan Privasi Statistik</h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Seluruh metrik di atas menggunakan penghitungan agregat server dan sampel publik terbatas
            (maks. 100 profil, 200 skor). Pesan pribadi (HAH?! Messages / DM) <strong className="text-white">tidak pernah dibaca ataupun dihitung</strong> oleh dashboard admin.
          </p>
        </div>
      </div>
    </div>
  );
};
