import React, { useEffect, useMemo, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Award,
  BarChart3,
  Calendar,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  Flag,
  FolderKanban,
  Globe,
  History,
  Loader2,
  Lock,
  LogIn,
  Megaphone,
  Plus,
  Search,
  Shield,
  Trash2,
  Trophy,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  AdminLogEntry,
  AnnouncementItem,
  CategoryId,
  Difficulty,
  LeaderboardEntry,
  PublicProfile,
  Question,
  RemoteAppSettings,
  ReportItem,
  WorldContinent,
  WorldCountry,
} from '../types';
import { AdminRole } from '../types/social';
import { AdminSocialExtensions, SocialAdminTab } from '../components/AdminSocialExtensions';
import { AdminWebsiteStats } from '../components/AdminWebsiteStats';
import { AdminArcadePanel } from '../components/AdminArcadePanel';
import { AdminLeaderboardPanel } from '../components/AdminLeaderboardPanel';
import { AdminPlayroomPanel } from '../playroom/components/AdminPlayroomPanel';
import { AdminControlCenterPanel } from '../components/AdminControlCenterPanel';
import { AdminEcosystemPanel } from '../components/AdminEcosystemPanel';
import { AdminCommunityModerationPanel } from '../components/AdminCommunityModerationPanel';
import { AdminCosmeticsCoinsPanel } from '../components/AdminCosmeticsCoinsPanel';
import { Coins, Gamepad2, Layers, MessageSquare, Mic, Flame, PenLine, Tv } from 'lucide-react';
import { WORLD_CONTINENTS } from '../data/worldCountries';
import { ACHIEVEMENTS, CATEGORY_META, getTodayKey, maxTheoreticalScore } from '../game/engine';
import type { FullWebsiteStats } from '../game/adminStats';
import {
  buildSampleImportTemplate,
  parseQuestionImportCsv,
  parseQuestionImportJson,
  QuestionImportResult,
  serializeQuestionsForExport,
  serializeQuestionsToCsv,
} from '../game/questionIO';
import {
  appendAdminLog,
  DEFAULT_REMOTE_APP_SETTINGS,
  deleteAnnouncementAdmin,
  deleteCountryAdmin,
  deleteLeaderboardEntryAdmin,
  deleteQuestionAdmin,
  fetchAdminLogs,
  fetchAllAnnouncementsAdmin,
  fetchAllQuestionsAdmin,
  fetchDailyChallenge,
  fetchFullWebsiteStatsAdmin,
  fetchLeaderboardEntriesAdmin,
  fetchReportsAdmin,
  saveAnnouncementAdmin,
  saveAppSettingsAdmin,
  saveDailyChallengeAdmin,
  updateReportStatusAdmin,
  upsertCountryAdmin,
  upsertQuestionAdmin,
} from '../lib/firestoreService';
import { FlagIcon } from '../components/FlagIcon';
import { uploadAnnouncementMedia } from '../lib/announcementMediaService';
import { sanitizeAnnouncementMediaUrl } from '../game/announcementMedia';

interface AdminDashboardPageProps {
  user: FirebaseUser | null;
  isAdmin: boolean;
  adminRole?: AdminRole;
  displayName?: string;
  localQuestionCount: number;
  allQuestions: Question[];
  allCountries: WorldCountry[];
  remoteSettings: RemoteAppSettings | null;
  onSignIn: () => void;
  onRefreshRemoteData: () => void;
  onOpenWatch?: (roomId: string) => void;
  onOpenTv?: (broadcastId: string) => void;
  onViewProfile?: (uid: string) => void;
}

type AdminTab =
  | 'overview'
  | 'questions'
  | 'categories'
  | 'world'
  | 'users'
  | 'daily'
  | 'leaderboard'
  | 'reports'
  | 'announcements'
  | 'achievements'
  | 'logs'
  | 'backup'
  | 'arcade'
  | 'playroom'
  | 'controls'
  | 'ecosystem'
  | 'community_questions'
  | 'cosmetics_coins'
  | SocialAdminTab;

const EMPTY_FORM: Question = {
  id: '',
  question: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
  category: 'logika',
  difficulty: 'sedang',
  timeLimit: 12,
  isTrap: false,
  active: true,
};

const EMPTY_COUNTRY: WorldCountry = {
  iso: '',
  name: '',
  nameEn: '',
  capital: '',
  continent: 'Asia',
  difficulty: 'sedang',
  fact: '',
  active: true,
};

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  user,
  isAdmin,
  adminRole = 'super_admin',
  displayName = 'Admin',
  localQuestionCount,
  allQuestions,
  allCountries,
  remoteSettings,
  onSignIn,
  onRefreshRemoteData,
  onOpenWatch,
  onOpenTv,
  onViewProfile,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const [fullStats, setFullStats] = useState<FullWebsiteStats | null>(null);
  const [stats, setStats] = useState<{
    profilesCount: number;
    scoresCount: number;
    topPlayers: PublicProfile[];
  }>({ profilesCount: 0, scoresCount: 0, topPlayers: [] });
  const [remoteQuestions, setRemoteQuestions] = useState<Question[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [leaderEntries, setLeaderEntries] = useState<LeaderboardEntry[]>([]);
  const [logs, setLogs] = useState<AdminLogEntry[]>([]);

  // Question CRUD & Search/Filter
  const [qForm, setQForm] = useState<Question>(EMPTY_FORM);
  const [showQForm, setShowQForm] = useState(false);
  const [previewQ, setPreviewQ] = useState<Question | null>(null);
  const [qSearch, setQSearch] = useState('');
  const [qCatFilter, setQCatFilter] = useState<CategoryId | 'semua'>('semua');
  const [qDiffFilter, setQDiffFilter] = useState<Difficulty | 'semua'>('semua');
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importMode, setImportMode] = useState<'json' | 'csv'>('json');
  const [importText, setImportText] = useState('');
  const [importPreview, setImportPreview] = useState<QuestionImportResult | null>(null);
  const [importingProgress, setImportingProgress] = useState<string | null>(null);

  // World DB state
  const [worldSearch, setWorldSearch] = useState('');
  const [worldContinent, setWorldContinent] = useState<WorldContinent | 'semua'>('semua');
  const [countryForm, setCountryForm] = useState<WorldCountry>(EMPTY_COUNTRY);
  const [showCountryForm, setShowCountryForm] = useState(false);

  // Users search
  const [userSearch, setUserSearch] = useState('');

  // Daily & App Settings state
  const [dailyDate, setDailyDate] = useState(getTodayKey());
  const [dailyTitle, setDailyTitle] = useState('Edisi Harian Spesial');
  const [dailyDesc, setDailyDesc] = useState('7 soal pilihan admin untuk hari ini.');
  const [dailyBonusXp, setDailyBonusXp] = useState(50);
  const [dailyIdsText, setDailyIdsText] = useState('');
  const [appCfg, setAppCfg] = useState<RemoteAppSettings>(
    remoteSettings ?? DEFAULT_REMOTE_APP_SETTINGS
  );

  // Leaderboard delete confirm
  const [confirmDeleteScoreId, setConfirmDeleteScoreId] = useState<string | null>(null);

  // Announcements state
  const [annEditingId, setAnnEditingId] = useState<string | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annType, setAnnType] = useState<'info' | 'event' | 'warning'>('info');
  const [annActive, setAnnActive] = useState(true);
  const [annMediaUrl, setAnnMediaUrl] = useState('');
  const [annMediaType, setAnnMediaType] = useState<'' | 'image' | 'video'>('');
  const [annMediaBusy, setAnnMediaBusy] = useState(false);
  const [annMediaError, setAnnMediaError] = useState('');
  const annFileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Backup restore
  const [restoreText, setRestoreText] = useState('');
  const [confirmRestore, setConfirmRestore] = useState(false);

  useEffect(() => {
    if (remoteSettings) setAppCfg(remoteSettings);
  }, [remoteSettings]);

  const loadTabData = async (target: AdminTab) => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      if (target === 'overview') {
        const fs = await fetchFullWebsiteStatsAdmin();
        setFullStats(fs);
        setStats({
          profilesCount: fs.counts.publicProfiles,
          scoresCount: fs.counts.leaderboardEntries,
          topPlayers: fs.sampleProfiles,
        });
      } else if (target === 'users') {
        const fs = await fetchFullWebsiteStatsAdmin();
        setFullStats(fs);
        setStats({
          profilesCount: fs.counts.publicProfiles,
          scoresCount: fs.counts.leaderboardEntries,
          topPlayers: fs.sampleProfiles,
        });
      } else if (target === 'questions') {
        setRemoteQuestions(await fetchAllQuestionsAdmin());
      } else if (target === 'reports') {
        setReports(await fetchReportsAdmin());
      } else if (target === 'announcements') {
        setAnnouncements(await fetchAllAnnouncementsAdmin());
      } else if (target === 'leaderboard') {
        setLeaderEntries(await fetchLeaderboardEntriesAdmin());
      } else if (target === 'logs') {
        setLogs(await fetchAdminLogs());
      } else if (target === 'daily') {
        const cfg = await fetchDailyChallenge(dailyDate);
        if (cfg) {
          setDailyTitle(cfg.title);
          setDailyDesc(cfg.description);
          setDailyBonusXp(cfg.bonusXp);
          setDailyIdsText(cfg.questionIds.join(', '));
        }
      }
    } catch {
      setNotice('Gagal memuat data admin. Periksa koneksi dan hak akses Firestore.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData(tab);
  }, [tab, isAdmin]);

  const categoryCounts = useMemo(() => {
    const acc: Record<string, number> = {};
    for (const q of allQuestions) {
      acc[q.category] = (acc[q.category] || 0) + 1;
    }
    return acc;
  }, [allQuestions]);

  const socialProfileByUid = useMemo(() => {
    const map: Record<string, { isOnline?: boolean; username?: string }> = {};
    for (const s of fullStats?.sampleSocialProfiles ?? []) {
      map[s.uid] = { isOnline: s.isOnline, username: s.username };
    }
    return map;
  }, [fullStats?.sampleSocialProfiles]);

  const filteredRemoteQuestions = useMemo(() => {
    const q = qSearch.trim().toLowerCase();
    return remoteQuestions.filter((item) => {
      if (qCatFilter !== 'semua' && item.category !== qCatFilter) return false;
      if (qDiffFilter !== 'semua' && item.difficulty !== qDiffFilter) return false;
      if (q) {
        return (
          item.question.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.explanation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [remoteQuestions, qSearch, qCatFilter, qDiffFilter]);

  const filteredCountries = useMemo(() => {
    const q = worldSearch.trim().toLowerCase();
    return allCountries.filter((c) => {
      if (worldContinent !== 'semua' && c.continent !== worldContinent) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.capital.toLowerCase().includes(q) ||
          c.iso.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allCountries, worldSearch, worldContinent]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return stats.topPlayers;
    return stats.topPlayers.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        p.friendCode.toLowerCase().includes(q) ||
        p.uid.toLowerCase().includes(q)
    );
  }, [stats.topPlayers, userSearch]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center hah-card-shadow-soft">
          <div className="w-14 h-14 rounded-2xl bg-[#111827] text-[#FACC15] mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="mt-4 font-display font-extrabold text-2xl text-slate-900 dark:text-white">
            Area Khusus Admin
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Dashboard ini dilindungi oleh autentikasi Google dan Firestore Security Rules di sisi server.
          </p>
          {!user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-sm px-6 py-3 border-2 border-slate-900 hah-card-shadow-dark cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Masuk dengan Google
            </button>
          ) : (
            <p className="mt-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
              Akun ({user.email}) tidak terdaftar sebagai admin.
            </p>
          )}
        </div>
      </div>
    );
  }

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qForm.question.trim() || qForm.options.some((o) => !o.trim())) {
      setNotice('Isi teks soal dan keempat opsi jawaban.');
      return;
    }
    const id = qForm.id || `custom-${Date.now()}`;
    try {
      await upsertQuestionAdmin({ ...qForm, id });
      await appendAdminLog(qForm.id ? 'Edit soal' : 'Tambah soal', id);
      setShowQForm(false);
      setQForm(EMPTY_FORM);
      setNotice('Soal berhasil disimpan ke Firestore!');
      loadTabData('questions');
      onRefreshRemoteData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan soal ke Firestore.');
    }
  };

  const handleToggleQuestionActive = async (q: Question) => {
    try {
      await upsertQuestionAdmin({ ...q, active: q.active === false });
      await appendAdminLog(q.active === false ? 'Aktifkan soal' : 'Nonaktifkan soal', q.id);
      loadTabData('questions');
      onRefreshRemoteData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal mengubah status soal.');
    }
  };

  const handleDuplicateQuestion = (q: Question) => {
    setQForm({ ...q, id: '', question: `${q.question} (Salinan)` });
    setShowQForm(true);
    setShowImportPanel(false);
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    setImportMode(isCsv ? 'csv' : 'json');
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setImportText(text);
      setImportPreview(isCsv ? parseQuestionImportCsv(text) : parseQuestionImportJson(text));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = async () => {
    const parsed =
      importPreview ??
      (importMode === 'csv'
        ? parseQuestionImportCsv(importText)
        : parseQuestionImportJson(importText));
    if (parsed.valid.length === 0) {
      setNotice('Belum ada soal valid untuk diimpor.');
      return;
    }
    let successCount = 0;
    for (let i = 0; i < parsed.valid.length; i++) {
      setImportingProgress(`Mengimpor ${i + 1} / ${parsed.valid.length}...`);
      try {
        await upsertQuestionAdmin(parsed.valid[i]);
        successCount += 1;
      } catch {
        // continue
      }
    }
    await appendAdminLog(`Impor soal (${importMode.toUpperCase()})`, `${successCount} soal`);
    setImportingProgress(null);
    setShowImportPanel(false);
    setImportText('');
    setImportPreview(null);
    setNotice(`${successCount} dari ${parsed.valid.length} soal berhasil diimpor!`);
    loadTabData('questions');
    onRefreshRemoteData();
  };

  const handleSaveCountry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await upsertCountryAdmin(countryForm);
      await appendAdminLog('Simpan data negara', countryForm.iso.toUpperCase());
      setShowCountryForm(false);
      setCountryForm(EMPTY_COUNTRY);
      setNotice('Data negara berhasil disimpan ke Firestore.');
      onRefreshRemoteData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan data negara.');
    }
  };

  const handleSaveDaily = async (e: React.FormEvent) => {
    e.preventDefault();
    const ids = dailyIdsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    try {
      await saveDailyChallengeAdmin({
        dateKey: dailyDate,
        title: dailyTitle,
        description: dailyDesc,
        questionIds: ids,
        bonusXp: Number(dailyBonusXp) || 50,
      });
      await appendAdminLog('Update Daily HAH?!', dailyDate);
      setNotice(`Tantangan Daily HAH?! untuk ${dailyDate} berhasil disimpan!`);
      onRefreshRemoteData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan Daily Challenge.');
    }
  };

  const handleSaveAppSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveAppSettingsAdmin(appCfg);
      await appendAdminLog('Update Pengaturan Aplikasi', appCfg.maintenanceMode ? 'maintenance=ON' : 'maintenance=OFF');
      setNotice('Pengaturan aplikasi berhasil disimpan!');
      onRefreshRemoteData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan aplikasi.');
    }
  };

  const resetAnnouncementForm = () => {
    setAnnEditingId(null);
    setAnnTitle('');
    setAnnBody('');
    setAnnType('info');
    setAnnActive(true);
    setAnnMediaUrl('');
    setAnnMediaType('');
    setAnnMediaError('');
  };

  const handleSelectAnnouncementMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAnnMediaError('');
    setAnnMediaBusy(true);
    try {
      const uploaded = await uploadAnnouncementMedia(file);
      setAnnMediaUrl(uploaded.url);
      setAnnMediaType(uploaded.mediaType);
      setNotice(
        uploaded.mediaType === 'video'
          ? 'Video pengumuman siap diterbitkan.'
          : uploaded.storageMode === 'storage'
            ? 'Gambar pengumuman berhasil diunggah ke cloud.'
            : `Gambar pengumuman siap diterbitkan (${Math.round(uploaded.sizeBytes / 1024)} KB terkompres otomatis).`
      );
    } catch (err) {
      setAnnMediaError(err instanceof Error ? err.message : 'Gagal memproses file media.');
    } finally {
      setAnnMediaBusy(false);
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    const mediaCheck = sanitizeAnnouncementMediaUrl(annMediaUrl, annMediaType);
    if (!mediaCheck.valid) {
      setAnnMediaError(mediaCheck.error || 'URL media tidak valid.');
      return;
    }
    setAnnMediaError('');
    try {
      await saveAnnouncementAdmin({
        id: annEditingId || undefined,
        title: annTitle,
        body: annBody,
        type: annType,
        active: annActive,
        mediaUrl: mediaCheck.url,
        mediaType: mediaCheck.mediaType,
      });
      await appendAdminLog(
        annEditingId ? 'Edit pengumuman' : 'Terbitkan pengumuman',
        annEditingId || annTitle
      );
      resetAnnouncementForm();
      setNotice(
        annEditingId
          ? 'Pengumuman berhasil diperbarui.'
          : 'Pengumuman baru berhasil dipublikasikan.'
      );
      loadTabData('announcements');
      onRefreshRemoteData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan pengumuman.');
    }
  };

  const handleDownloadBackup = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        appSettings: appCfg,
        customQuestions: remoteQuestions,
        countries: allCountries,
      },
      null,
      2
    );
    triggerDownload(`hah-backup-${getTodayKey()}.json`, payload, 'application/json;charset=utf-8');
    setNotice('Backup JSON berhasil diunduh.');
  };

  const handleConfirmRestore = async () => {
    try {
      const parsed = JSON.parse(restoreText) as {
        appSettings?: RemoteAppSettings;
        customQuestions?: Question[];
      };
      let count = 0;
      if (parsed.appSettings) {
        await saveAppSettingsAdmin(parsed.appSettings);
        count += 1;
      }
      if (Array.isArray(parsed.customQuestions)) {
        for (const q of parsed.customQuestions.slice(0, 100)) {
          await upsertQuestionAdmin(q);
          count += 1;
        }
      }
      await appendAdminLog('Restore backup JSON', `${count} item`);
      setConfirmRestore(false);
      setRestoreText('');
      setNotice(`Restore selesai (${count} item diproses).`);
      onRefreshRemoteData();
    } catch {
      setConfirmRestore(false);
      setNotice('Format JSON backup tidak valid.');
    }
  };

  const tabs: Array<{
    id: AdminTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Ringkasan', Icon: BarChart3 },
    { id: 'controls', label: 'Kontrol & Moderasi', Icon: Lock },
    { id: 'ecosystem', label: 'Inbox, CMS & Roles', Icon: Layers },
    { id: 'community_questions', label: 'Soal Komunitas', Icon: PenLine },
    { id: 'cosmetics_coins', label: 'Kosmetik & Koin', Icon: Coins },
    { id: 'playroom', label: 'Playroom', Icon: Tv },
    { id: 'arcade', label: 'Arcade', Icon: Gamepad2 },
    { id: 'events', label: 'Admin Abuse', Icon: Flame },
    { id: 'tournaments', label: 'Turnamen', Icon: Trophy },
    { id: 'broadcast', label: 'TV Broadcast', Icon: Tv },
    { id: 'social', label: 'Sosial', Icon: Users },
    { id: 'chat', label: 'Chat & Filter', Icon: MessageSquare },
    { id: 'voice', label: 'Voice', Icon: Mic },
    { id: 'questions', label: 'Soal', Icon: Edit3 },
    { id: 'categories', label: 'Kategori', Icon: FolderKanban },
    { id: 'world', label: 'Negara', Icon: Globe },
    { id: 'users', label: 'Pemain', Icon: Users },
    { id: 'daily', label: 'Daily & Game', Icon: Calendar },
    { id: 'leaderboard', label: 'Skor', Icon: Trophy },
    { id: 'reports', label: 'Laporan', Icon: Flag },
    { id: 'announcements', label: 'Info', Icon: Megaphone },
    { id: 'achievements', label: 'Badge', Icon: Award },
    { id: 'logs', label: 'Log', Icon: History },
    { id: 'backup', label: 'Backup', Icon: Database },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#A855F7] text-white border-2 border-slate-900 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
              Dashboard Admin
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Terverifikasi sebagai {user.email}
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 px-4 py-3 text-sm font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs font-bold cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border-2 cursor-pointer ${
              tab === id
                ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="py-10 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
        </div>
      )}

      {/* OVERVIEW — FULL WEBSITE STATISTICS */}
      {!loading && tab === 'overview' && (
        <AdminWebsiteStats
          fullStats={fullStats}
          localQuestionCount={localQuestionCount}
          allQuestions={allQuestions}
          allCountries={allCountries}
          refreshing={loading}
          onRefresh={() => loadTabData('overview')}
          onDownload={triggerDownload}
          onNotify={setNotice}
        />
      )}

      {/* QUESTIONS TAB */}
      {!loading && tab === 'questions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {remoteQuestions.length} soal online tambahan · {allQuestions.length} total aktif.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    `hah-soal-semua-${getTodayKey()}.json`,
                    serializeQuestionsForExport(allQuestions),
                    'application/json;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold px-3 py-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                JSON
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    `hah-soal-semua-${getTodayKey()}.csv`,
                    serializeQuestionsToCsv(allQuestions),
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold px-3 py-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowImportPanel((v) => !v);
                  setShowQForm(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Impor JSON/CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setQForm(EMPTY_FORM);
                  setShowQForm(true);
                  setShowImportPanel(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Soal
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
                placeholder="Cari soal online..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <select
              value={qCatFilter}
              onChange={(e) => setQCatFilter(e.target.value as CategoryId | 'semua')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="semua">Semua Kategori</option>
              {Object.values(CATEGORY_META).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={qDiffFilter}
              onChange={(e) => setQDiffFilter(e.target.value as Difficulty | 'semua')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="semua">Semua Kesulitan</option>
              <option value="mudah">Mudah</option>
              <option value="sedang">Sedang</option>
              <option value="sulit">Sulit</option>
            </select>
          </div>

          {showImportPanel && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-[#A855F7] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-extrabold text-lg">Impor Soal Massal (JSON / CSV)</h3>
                  <p className="text-xs text-slate-500">Maksimal 100 soal per impor.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload('template-soal-hah.json', buildSampleImportTemplate(), 'application/json;charset=utf-8')
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Template JSON
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={importMode}
                  onChange={(e) => {
                    setImportMode(e.target.value as 'json' | 'csv');
                    setImportPreview(null);
                  }}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
                >
                  <option value="json">Format JSON</option>
                  <option value="csv">Format CSV</option>
                </select>
                <label className="inline-flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih File (.json / .csv)
                  <input type="file" accept=".json,.csv,text/csv,application/json" onChange={handleImportFileChange} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setImportPreview(
                      importMode === 'csv'
                        ? parseQuestionImportCsv(importText)
                        : parseQuestionImportJson(importText)
                    )
                  }
                  className="rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold px-4 py-2 cursor-pointer"
                >
                  Validasi
                </button>
              </div>
              <textarea
                rows={5}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportPreview(null);
                }}
                placeholder={
                  importMode === 'csv'
                    ? 'id,question,optionA,optionB,optionC,optionD,correctIndex,explanation,category,difficulty,timeLimit,isTrap'
                    : '[ { "question": "...", "options": ["A","B","C","D"], "correctIndex": 0, ... } ]'
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs font-mono"
              />
              {importPreview && (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-emerald-600">{importPreview.valid.length} soal valid siap diimpor.</p>
                  {importPreview.errors.slice(0, 6).map((err, i) => (
                    <p key={i} className="text-xs text-rose-600">{err.message}</p>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={Boolean(importingProgress) || !importPreview || importPreview.valid.length === 0}
                  onClick={handleConfirmImport}
                  className="rounded-xl bg-[#A855F7] text-white text-xs font-bold px-5 py-2.5 cursor-pointer disabled:opacity-50"
                >
                  {importingProgress ?? `Impor ${importPreview?.valid.length ?? 0} Soal`}
                </button>
                <button type="button" onClick={() => setShowImportPanel(false)} className="rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold px-4 py-2.5 cursor-pointer">
                  Tutup
                </button>
              </div>
            </div>
          )}

          {showQForm && (
            <form onSubmit={handleSaveQuestion} className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4">
              <h3 className="font-display font-extrabold text-lg">{qForm.id ? 'Edit Soal' : 'Soal Baru'}</h3>
              <textarea rows={2} required value={qForm.question} onChange={(e) => setQForm({ ...qForm, question: e.target.value })} placeholder="Teks pertanyaan..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {qForm.options.map((opt, idx) => (
                  <input key={idx} type="text" required value={opt} onChange={(e) => { const next = [...qForm.options] as [string, string, string, string]; next[idx] = e.target.value; setQForm({ ...qForm, options: next }); }} placeholder={`Opsi ${['A', 'B', 'C', 'D'][idx]}`} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm" />
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <select value={qForm.correctIndex} onChange={(e) => setQForm({ ...qForm, correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3 })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm">
                  <option value={0}>Benar: A</option>
                  <option value={1}>Benar: B</option>
                  <option value={2}>Benar: C</option>
                  <option value={3}>Benar: D</option>
                </select>
                <select value={qForm.category} onChange={(e) => setQForm({ ...qForm, category: e.target.value as CategoryId })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm">
                  {Object.values(CATEGORY_META).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select value={qForm.difficulty} onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value as Difficulty })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm">
                  <option value="mudah">Mudah</option>
                  <option value="sedang">Sedang</option>
                  <option value="sulit">Sulit</option>
                </select>
                <input type="number" min={5} max={30} value={qForm.timeLimit} onChange={(e) => setQForm({ ...qForm, timeLimit: Number(e.target.value) })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <input type="text" required value={qForm.explanation} onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })} placeholder="Penjelasan jawaban..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm" />
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={Boolean(qForm.isTrap)} onChange={(e) => setQForm({ ...qForm, isTrap: e.target.checked })} /> Soal Jebakan</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={qForm.active !== false} onChange={(e) => setQForm({ ...qForm, active: e.target.checked })} /> Aktif</label>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="rounded-xl bg-[#2563EB] text-white text-sm font-bold px-5 py-2.5 cursor-pointer">Simpan Soal</button>
                <button type="button" onClick={() => setShowQForm(false)} className="rounded-xl bg-slate-200 dark:bg-slate-800 text-sm font-bold px-5 py-2.5 cursor-pointer">Batal</button>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {filteredRemoteQuestions.length === 0 ? (
              <p className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
                Belum ada soal online yang cocok. Aplikasi tetap aktif memakai {localQuestionCount} soal lokal bawaan.
              </p>
            ) : (
              filteredRemoteQuestions.map((q) => (
                <div key={q.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">
                      {q.category} · {q.difficulty} · {q.timeLimit} dtk · {q.active === false ? 'Nonaktif' : 'Aktif'}
                    </p>
                    <p className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{q.question}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => setPreviewQ(q)} aria-label="Preview soal" className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><Eye className="w-4 h-4" /></button>
                    <button type="button" onClick={() => handleDuplicateQuestion(q)} aria-label="Duplikat soal" className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><Copy className="w-4 h-4" /></button>
                    <button type="button" onClick={() => handleToggleQuestionActive(q)} className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 cursor-pointer">{q.active === false ? 'Aktifkan' : 'Nonaktifkan'}</button>
                    <button type="button" onClick={() => { setQForm(q); setShowQForm(true); }} aria-label="Edit soal" className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
                    <button type="button" onClick={async () => { await deleteQuestionAdmin(q.id); await appendAdminLog('Hapus soal', q.id); loadTabData('questions'); onRefreshRemoteData(); }} aria-label="Hapus soal" className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {!loading && tab === 'categories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.values(CATEGORY_META)
            .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
            .map((cat) => (
              <div key={cat.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span style={{ backgroundColor: cat.color }} className="w-3.5 h-3.5 rounded-full" />
                  <span className="font-mono text-xs font-bold text-slate-500">#{cat.order} · {cat.id}</span>
                </div>
                <h3 className="font-display font-extrabold text-base">{cat.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{cat.description}</p>
                <p className="text-sm font-extrabold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                  {categoryCounts[cat.id] || 0} soal aktif
                </p>
              </div>
            ))}
        </div>
      )}

      {/* WORLD DATABASE TAB */}
      {!loading && tab === 'world' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input type="search" value={worldSearch} onChange={(e) => setWorldSearch(e.target.value)} placeholder="Cari negara / ibu kota..." className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm" />
              </div>
              <select value={worldContinent} onChange={(e) => setWorldContinent(e.target.value as WorldContinent | 'semua')} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="semua">Semua Benua ({allCountries.length})</option>
                {WORLD_CONTINENTS.map((cont) => (
                  <option key={cont} value={cont}>{cont}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => triggerDownload(`hah-countries-${getTodayKey()}.json`, JSON.stringify(allCountries, null, 2), 'application/json;charset=utf-8')} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold cursor-pointer"><Download className="w-3.5 h-3.5" /> Ekspor JSON</button>
              <button type="button" onClick={() => { setCountryForm(EMPTY_COUNTRY); setShowCountryForm(true); }} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white px-4 py-2 text-xs font-bold cursor-pointer"><Plus className="w-3.5 h-3.5" /> Tambah/Override</button>
            </div>
          </div>

          {showCountryForm && (
            <form onSubmit={handleSaveCountry} className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-[#2563EB] p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" required maxLength={2} value={countryForm.iso} onChange={(e) => setCountryForm({ ...countryForm, iso: e.target.value.toLowerCase() })} placeholder="Kode ISO (mis. id)" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-mono" />
              <input type="text" required value={countryForm.name} onChange={(e) => setCountryForm({ ...countryForm, name: e.target.value })} placeholder="Nama Indonesia" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              <input type="text" required value={countryForm.capital} onChange={(e) => setCountryForm({ ...countryForm, capital: e.target.value })} placeholder="Ibu Kota" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              <select value={countryForm.continent} onChange={(e) => setCountryForm({ ...countryForm, continent: e.target.value as WorldContinent })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm">
                {WORLD_CONTINENTS.map((cont) => (<option key={cont} value={cont}>{cont}</option>))}
              </select>
              <select value={countryForm.difficulty} onChange={(e) => setCountryForm({ ...countryForm, difficulty: e.target.value as Difficulty })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm">
                <option value="mudah">Mudah</option>
                <option value="sedang">Sedang</option>
                <option value="sulit">Sulit</option>
              </select>
              <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={countryForm.active !== false} onChange={(e) => setCountryForm({ ...countryForm, active: e.target.checked })} /> Aktif di kuis</label>
              <input type="text" value={countryForm.fact} onChange={(e) => setCountryForm({ ...countryForm, fact: e.target.value })} placeholder="Fakta singkat..." className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              <div className="sm:col-span-2 flex gap-2">
                <button type="submit" className="rounded-xl bg-[#2563EB] text-white text-xs font-bold px-5 py-2.5 cursor-pointer">Simpan Negara</button>
                <button type="button" onClick={() => setShowCountryForm(false)} className="rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold px-4 py-2.5 cursor-pointer">Batal</button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
            {filteredCountries.slice(0, 60).map((c) => (
              <div key={c.iso} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
                <FlagIcon iso={c.iso} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{c.name} <span className="font-mono text-[10px] text-slate-400">{c.iso.toUpperCase()}</span></p>
                  <p className="text-xs text-slate-500 truncate">{c.capital} · {c.continent}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => { setCountryForm(c); setShowCountryForm(true); }} aria-label="Edit negara" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={async () => { await deleteCountryAdmin(c.iso); onRefreshRemoteData(); setNotice(`Override ${c.iso.toUpperCase()} dihapus.`); }} aria-label="Hapus override" className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
          {filteredCountries.length > 60 && (
            <p className="text-xs text-slate-500">Menampilkan 60 dari {filteredCountries.length} negara. Gunakan pencarian untuk menyaring lebih spesifik.</p>
          )}
        </div>
      )}

      {/* USERS TAB */}
      {!loading && tab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Cari nama, kode teman, atau UID..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <p className="text-xs font-semibold text-slate-500">
              Menampilkan {filteredUsers.length} dari {stats.profilesCount.toLocaleString('id-ID')} pemain terdaftar
            </p>
          </div>
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Kode</th>
                  <th className="py-3 px-3 text-right">Level</th>
                  <th className="py-3 px-3 text-right">XP</th>
                  <th className="py-3 px-3 text-right">Main</th>
                  <th className="py-3 px-3 text-right">Benar</th>
                  <th className="py-3 px-3 text-right">Combo</th>
                  <th className="py-3 px-3 text-right">Streak</th>
                  <th className="py-3 px-4 text-right">Best</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-sm text-slate-500">
                      Tidak ada pemain yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((p) => {
                    const social = socialProfileByUid[p.uid];
                    const online = social?.isOnline === true;
                    return (
                      <tr key={p.uid}>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onViewProfile?.(p.uid)}
                            className="font-bold text-left hover:text-[#2563EB] cursor-pointer"
                          >
                            {p.displayName}
                          </button>
                          {social?.username && (
                            <p className="text-[11px] text-slate-400">@{social.username}</p>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                              online ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                online ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            {online ? 'Online' : 'Offline'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs">{p.friendCode}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{p.level}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{p.xp.toLocaleString('id-ID')}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{p.gamesPlayed}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{p.totalCorrect}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{p.bestCombo}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{p.dailyStreak}</td>
                        <td className="py-3 px-4 text-right font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                          {p.bestScore.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DAILY & GAME SETTINGS TAB */}
      {!loading && tab === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleSaveDaily} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-display font-extrabold text-lg">Konfigurasi Daily HAH?!</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tanggal</label>
                <input type="date" value={dailyDate} onChange={(e) => setDailyDate(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Bonus XP</label>
                <input type="number" min={0} max={500} value={dailyBonusXp} onChange={(e) => setDailyBonusXp(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
            </div>
            <input type="text" value={dailyTitle} onChange={(e) => setDailyTitle(e.target.value)} placeholder="Judul tantangan" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
            <input type="text" value={dailyDesc} onChange={(e) => setDailyDesc(e.target.value)} placeholder="Deskripsi singkat" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
            <input type="text" value={dailyIdsText} onChange={(e) => setDailyIdsText(e.target.value)} placeholder="ID Soal (pisahkan koma, opsional)" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-mono" />
            <button type="submit" className="rounded-xl bg-[#A855F7] text-white font-bold text-sm px-5 py-2.5 cursor-pointer">Simpan Daily Challenge</button>
          </form>

          <form onSubmit={handleSaveAppSettings} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-display font-extrabold text-lg">Pengaturan Global Game</h2>
            <input type="text" value={appCfg.bannerHeadline} onChange={(e) => setAppCfg({ ...appCfg, bannerHeadline: e.target.value })} placeholder="Headline hero beranda" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
            <input type="text" value={appCfg.bannerSubtitle} onChange={(e) => setAppCfg({ ...appCfg, bannerSubtitle: e.target.value })} placeholder="Subjudul hero beranda (opsional)" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Soal Daily</label>
                <input type="number" min={5} max={30} value={appCfg.defaultDailyCount} onChange={(e) => setAppCfg({ ...appCfg, defaultDailyCount: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nyawa Survival</label>
                <input type="number" min={1} max={5} value={appCfg.survivalLives} onChange={(e) => setAppCfg({ ...appCfg, survivalLives: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Timer Speed</label>
                <input type="number" min={5} max={15} value={appCfg.speedTimerSec} onChange={(e) => setAppCfg({ ...appCfg, speedTimerSec: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={appCfg.maintenanceMode} onChange={(e) => setAppCfg({ ...appCfg, maintenanceMode: e.target.checked })} />
              Aktifkan Mode Pemeliharaan
            </label>
            <button type="submit" className="rounded-xl bg-[#2563EB] text-white font-bold text-sm px-5 py-2.5 cursor-pointer block">Simpan Pengaturan</button>
          </form>
        </div>
      )}

      {/* LEADERBOARD BEST RECORDS, MIGRATION & MODERATION TAB */}
      {!loading && tab === 'leaderboard' && (
        <AdminLeaderboardPanel
          legacyEntries={leaderEntries}
          onDeleteLegacyEntry={(id) => setConfirmDeleteScoreId(id)}
          onNotify={setNotice}
        />
      )}

      {/* REPORTS TAB */}
      {!loading && tab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
              Belum ada laporan soal atau feedback masuk.
            </p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-bold text-[#FF5C8A]">{r.reason} · Status: {r.status}</p>
                  <span className="text-xs font-mono text-slate-400">{r.questionId}</span>
                </div>
                <p className="text-sm font-bold">{r.questionPreview}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{r.details}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await updateReportStatusAdmin(r.id, 'resolved', 'Sudah ditindaklanjuti.');
                        await appendAdminLog('Resolve laporan', r.id);
                        setNotice('Laporan ditandai selesai.');
                        loadTabData('reports');
                      } catch (err) {
                        setNotice(err instanceof Error ? err.message : 'Gagal memperbarui laporan.');
                      }
                    }}
                    className="rounded-lg bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                  >
                    Selesai
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await updateReportStatusAdmin(r.id, 'dismissed', 'Laporan diabaikan.');
                        await appendAdminLog('Dismiss laporan', r.id);
                        setNotice('Laporan diabaikan.');
                        loadTabData('reports');
                      } catch (err) {
                        setNotice(err instanceof Error ? err.message : 'Gagal mengabaikan laporan.');
                      }
                    }}
                    className="rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-bold px-3 py-1.5 cursor-pointer"
                  >
                    Abaikan
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {!loading && tab === 'announcements' && (
        <div className="space-y-5">
          <form onSubmit={handleSaveAnnouncement} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3.5 max-w-2xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-extrabold text-lg">
                {annEditingId ? 'Edit Pengumuman' : 'Buat Pengumuman'}
              </h2>
              {annEditingId && (
                <button
                  type="button"
                  onClick={resetAnnouncementForm}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Batal Edit
                </button>
              )}
            </div>
            <input
              type="text"
              required
              maxLength={120}
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Judul pengumuman"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm"
            />
            <textarea
              rows={3}
              required
              maxLength={400}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Isi pesan pengumuman..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm"
            />

            {/* Media upload section */}
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Media Pengumuman (Opsional)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Upload gambar JPG/PNG/WebP (maks. 5 MB, kompres otomatis) atau video MP4/WebM (maks. 25 MB bila Storage aktif) atau tempel URL HTTPS.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={annFileInputRef}
                    type="file"
                    accept="image/*,video/mp4,video/webm"
                    className="hidden"
                    onChange={handleSelectAnnouncementMedia}
                  />
                  <button
                    type="button"
                    disabled={annMediaBusy}
                    onClick={() => annFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-3 py-2 cursor-pointer disabled:opacity-50"
                  >
                    {annMediaBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    Upload Media
                  </button>
                  {annMediaUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setAnnMediaUrl('');
                        setAnnMediaType('');
                        setAnnMediaError('');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900 text-xs font-bold px-2.5 py-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={annMediaUrl.startsWith('data:') ? '' : annMediaUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAnnMediaUrl(val);
                    setAnnMediaError('');
                    if (/\.(mp4|webm|mov)(\?|#|$)/i.test(val)) {
                      setAnnMediaType('video');
                    } else if (val.trim()) {
                      setAnnMediaType('image');
                    } else {
                      setAnnMediaType('');
                    }
                  }}
                  placeholder={
                    annMediaUrl.startsWith('data:')
                      ? 'Gambar dari galeri sudah siap (dikompres otomatis).'
                      : 'Atau tempel URL media HTTPS (gambar atau .mp4/.webm)'
                  }
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                />
                <select
                  value={annMediaType}
                  onChange={(e) => setAnnMediaType(e.target.value as '' | 'image' | 'video')}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="">Tipe Otomatis</option>
                  <option value="image">Gambar</option>
                  <option value="video">Video</option>
                </select>
              </div>

              {annMediaError && (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {annMediaError}
                </p>
              )}

              {(() => {
                const preview = sanitizeAnnouncementMediaUrl(annMediaUrl, annMediaType);
                if (!preview.valid || !preview.url) return null;
                if (preview.mediaType === 'video') {
                  return (
                    <video
                      src={preview.url}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full max-h-60 rounded-xl bg-black border border-slate-200 dark:border-slate-700"
                    />
                  );
                }
                return (
                  <img
                    src={preview.url}
                    alt="Preview media pengumuman"
                    className="w-full max-h-60 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                  />
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={annType}
                onChange={(e) => setAnnType(e.target.value as typeof annType)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="info">Info</option>
                <option value="event">Event</option>
                <option value="warning">Peringatan</option>
              </select>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={annActive}
                  onChange={(e) => setAnnActive(e.target.checked)}
                  className="w-4 h-4 accent-[#2563EB]"
                />
                Tampilkan Aktif
              </label>
              <button
                type="submit"
                disabled={annMediaBusy}
                className="rounded-xl bg-[#2563EB] text-white font-bold text-sm px-5 py-2 cursor-pointer disabled:opacity-50"
              >
                {annEditingId ? 'Simpan Perubahan' : 'Terbitkan'}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {announcements.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada pengumuman.</p>
            ) : (
              announcements.map((a) => {
                const media = sanitizeAnnouncementMediaUrl(a.mediaUrl, a.mediaType);
                return (
                  <div
                    key={a.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0 space-y-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">
                          {a.type.toUpperCase()} · {a.active ? 'Aktif' : 'Nonaktif'}
                          {media.valid && media.url
                            ? ` · Media: ${media.mediaType === 'video' ? 'Video' : 'Gambar'}`
                            : ''}
                        </p>
                        <p className="font-bold text-sm">{a.title}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 whitespace-pre-line">
                          {a.body}
                        </p>
                      </div>
                      {media.valid && media.url && media.mediaType === 'image' && (
                        <img
                          src={media.url}
                          alt={a.title}
                          className="w-full max-w-xs max-h-40 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                        />
                      )}
                      {media.valid && media.url && media.mediaType === 'video' && (
                        <video
                          src={media.url}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full max-w-xs max-h-40 rounded-xl bg-black border border-slate-200 dark:border-slate-700"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setAnnEditingId(a.id);
                          setAnnTitle(a.title);
                          setAnnBody(a.body);
                          setAnnType(a.type);
                          setAnnActive(a.active);
                          setAnnMediaUrl(a.mediaUrl || '');
                          setAnnMediaType(a.mediaType || '');
                          setAnnMediaError('');
                        }}
                        aria-label="Edit pengumuman"
                        className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await saveAnnouncementAdmin({
                              id: a.id,
                              title: a.title,
                              body: a.body,
                              type: a.type,
                              active: !a.active,
                              mediaUrl: a.mediaUrl || '',
                              mediaType: a.mediaType || '',
                            });
                            await appendAdminLog(
                              a.active ? 'Nonaktifkan pengumuman' : 'Aktifkan pengumuman',
                              a.id
                            );
                            loadTabData('announcements');
                            onRefreshRemoteData();
                          } catch (err) {
                            setNotice(
                              err instanceof Error ? err.message : 'Gagal mengubah status pengumuman.'
                            );
                          }
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        {a.active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteAnnouncementAdmin(a.id);
                            await appendAdminLog('Hapus pengumuman', a.id);
                            setNotice('Pengumuman dihapus.');
                            loadTabData('announcements');
                            onRefreshRemoteData();
                          } catch (err) {
                            setNotice(err instanceof Error ? err.message : 'Gagal menghapus pengumuman.');
                          }
                        }}
                        aria-label="Hapus pengumuman"
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ACHIEVEMENTS TAB */}
      {!loading && tab === 'achievements' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACHIEVEMENTS.map((ach) => (
            <div key={ach.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3">
              <span style={{ backgroundColor: ach.color }} className="w-10 h-10 rounded-xl text-white font-bold inline-flex items-center justify-center shrink-0">★</span>
              <div>
                <p className="font-display font-bold text-sm">{ach.title}</p>
                <p className="text-xs text-slate-500">{ach.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LOGS TAB */}
      {!loading && tab === 'logs' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {logs.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">Belum ada log aktivitas admin tercatat.</p>
          ) : (
            logs.map((entry) => (
              <div key={entry.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">{entry.action}</span>{' '}
                  <span className="text-slate-500">({entry.target})</span>
                </div>
                <div className="text-slate-400 font-mono">
                  {entry.adminEmail} · {entry.timestampIso?.slice(0, 16).replace('T', ' ')}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* BACKUP & RESTORE TAB */}
      {!loading && tab === 'backup' && (
        <div className="space-y-5 max-w-2xl">
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h2 className="font-display font-extrabold text-lg">Backup Database</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Unduh cadangan JSON berisi pengaturan global, soal online tambahan, dan daftar negara.
            </p>
            <button type="button" onClick={handleDownloadBackup} className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] text-white text-sm font-bold px-5 py-2.5 cursor-pointer">
              <Download className="w-4 h-4" />
              Unduh Backup JSON
            </button>
          </section>

          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h2 className="font-display font-extrabold text-lg">Restore dari Backup JSON</h2>
            <textarea rows={5} value={restoreText} onChange={(e) => setRestoreText(e.target.value)} placeholder="Tempel isi file backup JSON di sini..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs font-mono" />
            <button type="button" disabled={!restoreText.trim()} onClick={() => setConfirmRestore(true)} className="rounded-xl bg-[#A855F7] text-white text-sm font-bold px-5 py-2.5 cursor-pointer disabled:opacity-50">
              Pulihkan Data
            </button>
          </section>
        </div>
      )}

      {tab === 'arcade' && <AdminArcadePanel onOpenTv={onOpenTv} />}
      {tab === 'playroom' && <AdminPlayroomPanel />}
      {tab === 'controls' && (
        <AdminControlCenterPanel
          currentAdminUid={user.uid}
          currentAdminName={displayName}
          isSuperAdmin={adminRole === 'super_admin'}
          onNotice={setNotice}
        />
      )}
      {tab === 'ecosystem' && (
        <AdminEcosystemPanel
          currentAdminRole={adminRole}
          isSuperAdmin={adminRole === 'super_admin'}
          onNotice={setNotice}
        />
      )}
      {tab === 'community_questions' && (
        <AdminCommunityModerationPanel
          adminUid={user.uid}
          onApprovedRefresh={onRefreshRemoteData}
        />
      )}
      {tab === 'cosmetics_coins' && (
        <AdminCosmeticsCoinsPanel
          adminUid={user.uid}
          adminName={displayName}
          topPlayers={stats.topPlayers}
          onNotice={setNotice}
        />
      )}

      {(tab === 'social' ||
        tab === 'chat' ||
        tab === 'voice' ||
        tab === 'events' ||
        tab === 'tournaments' ||
        tab === 'broadcast') && (
        <AdminSocialExtensions
          tab={tab}
          actorUid={user.uid}
          actorName={displayName}
          adminRole={adminRole}
          onOpenWatch={(roomId) => onOpenWatch?.(roomId)}
        />
      )}

      {/* Preview Question Modal */}
      {previewQ && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 p-6 space-y-3">
            <p className="text-xs font-bold text-[#2563EB]">{previewQ.category} · {previewQ.difficulty}</p>
            <h3 className="font-display font-extrabold text-lg">{previewQ.question}</h3>
            <ul className="space-y-1.5 text-sm">
              {previewQ.options.map((o, i) => (
                <li key={i} className={`p-2 rounded-lg ${i === previewQ.correctIndex ? 'bg-emerald-100 dark:bg-emerald-950/60 font-bold' : 'bg-slate-100 dark:bg-slate-800'}`}>
                  {['A', 'B', 'C', 'D'][i]}. {o}
                </li>
              ))}
            </ul>
            <p className="text-xs text-slate-500">{previewQ.explanation}</p>
            <button type="button" onClick={() => setPreviewQ(null)} className="w-full rounded-xl bg-slate-900 text-white text-xs font-bold py-2.5 cursor-pointer">Tutup</button>
          </div>
        </div>
      )}

      {/* Confirm Delete Score */}
      {confirmDeleteScoreId && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 p-6 space-y-4">
            <h3 className="font-display font-extrabold text-lg">Hapus Entri Skor?</h3>
            <p className="text-sm text-slate-500">Tindakan ini akan menghapus skor tersebut dari leaderboard global secara permanen.</p>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setConfirmDeleteScoreId(null)} className="rounded-xl bg-slate-200 dark:bg-slate-800 text-sm font-bold py-2.5 cursor-pointer">Batal</button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteScoreId;
                  setConfirmDeleteScoreId(null);
                  try {
                    await deleteLeaderboardEntryAdmin(id);
                    await appendAdminLog('Hapus skor leaderboard', id);
                    setNotice('Entri skor berhasil dihapus.');
                    loadTabData('leaderboard');
                  } catch (err) {
                    setNotice(err instanceof Error ? err.message : 'Gagal menghapus entri skor.');
                  }
                }}
                className="rounded-xl bg-rose-600 text-white text-sm font-bold py-2.5 cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Restore */}
      {confirmRestore && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 p-6 space-y-4">
            <h3 className="font-display font-extrabold text-lg">Konfirmasi Restore</h3>
            <p className="text-sm text-slate-500">Data yang cocok di Firestore akan diperbarui dari JSON backup. Lanjutkan?</p>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setConfirmRestore(false)} className="rounded-xl bg-slate-200 dark:bg-slate-800 text-sm font-bold py-2.5 cursor-pointer">Batal</button>
              <button type="button" onClick={handleConfirmRestore} className="rounded-xl bg-[#A855F7] text-white text-sm font-bold py-2.5 cursor-pointer">Ya, Pulihkan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
