import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Loader2,
  Mic,
  Plus,
  Radio,
  ShieldAlert,
  Square,
  Trash2,
  Trophy,
  Tv,
  Users,
} from 'lucide-react';
import {
  AdminAbuseEvent,
  AdminEventEffect,
  AdminRole,
  BroadcastSession,
  ChatReportDoc,
  ExtendedUserProfile,
  ModerationActionLog,
  MutedUserDoc,
  TournamentDoc,
  TournamentFormat,
  TournamentMatch,
  TournamentParticipant,
  TournamentType,
  WordFilterEntry,
} from '../types/social';
import {
  deleteWordFilter,
  fetchChatReportsAdmin,
  fetchModerationLogsAdmin,
  fetchWordFilters,
  logModerationAction,
  resolveChatReport,
  upsertWordFilter,
} from '../lib/chatService';
import {
  fetchAllMutedUsersAdmin,
  fetchAllProfilesAdmin,
  muteUserMod,
  unmuteUserMod,
} from '../lib/socialService';
import { fetchActiveVoiceRoomsAdmin } from '../lib/voiceService';
import {
  deleteAdminEvent,
  deleteTournament,
  fetchAdminEventLogs,
  generateAndSaveBracket,
  saveAdminEvent,
  saveTournament,
  saveTournamentMatchResult,
  stopAdminEvent,
  subscribeActiveAdminEvents,
  subscribeTournamentMatches,
  subscribeTournamentParticipants,
  subscribeTournaments,
} from '../lib/eventTournamentService';
import {
  endBroadcastSession,
  fetchActiveBroadcastsAdmin,
} from '../lib/broadcastService';
import { EVENT_EFFECT_LABELS } from './AdminEventBanner';

export type SocialAdminTab =
  | 'social'
  | 'chat'
  | 'voice'
  | 'events'
  | 'tournaments'
  | 'broadcast';

interface AdminSocialExtensionsProps {
  tab: SocialAdminTab;
  actorUid: string;
  actorName: string;
  adminRole: AdminRole;
  onOpenWatch: (roomId: string) => void;
}

const ALL_EFFECTS: AdminEventEffect[] = [
  'double_xp',
  'double_score',
  'random_question',
  'chaos_round',
  'speed_round',
  'reverse_quiz',
  'bonus_round',
  'surprise_challenge',
  'special_room',
];

export const AdminSocialExtensions: React.FC<AdminSocialExtensionsProps> = ({
  tab,
  actorUid,
  actorName,
  adminRole,
  onOpenWatch,
}) => {
  const canModerate = adminRole === 'super_admin' || adminRole === 'moderator';
  const canEvent = adminRole === 'super_admin' || adminRole === 'event_admin';

  // Social
  const [profiles, setProfiles] = useState<ExtendedUserProfile[]>([]);
  // Chat / Moderation
  const [wordFilters, setWordFilters] = useState<WordFilterEntry[]>([]);
  const [newWord, setNewWord] = useState('');
  const [newSeverity, setNewSeverity] = useState<WordFilterEntry['severity']>('censor');
  const [newCategory, setNewCategory] = useState<WordFilterEntry['category']>('profanity');
  const [chatReports, setChatReports] = useState<ChatReportDoc[]>([]);
  const [mutedUsers, setMutedUsers] = useState<MutedUserDoc[]>([]);
  const [modLogs, setModLogs] = useState<ModerationActionLog[]>([]);
  // Voice
  const [voiceRooms, setVoiceRooms] = useState<Array<{ roomId: string; scope: string }>>([]);
  // Admin Abuse Events
  const [events, setEvents] = useState<AdminAbuseEvent[]>([]);
  const [eventLogs, setEventLogs] = useState<Array<{ id: string; actorEmail: string; action: string; target: string; timestampIso: string }>>([]);
  const [evtTitle, setEvtTitle] = useState('');
  const [evtBanner, setEvtBanner] = useState('');
  const [evtDurationMin, setEvtDurationMin] = useState(30);
  const [evtEffects, setEvtEffects] = useState<AdminEventEffect[]>(['double_xp']);
  // Tournaments
  const [tournaments, setTournaments] = useState<TournamentDoc[]>([]);
  const [activeTrnId, setActiveTrnId] = useState<string>('');
  const [trnParticipants, setTrnParticipants] = useState<TournamentParticipant[]>([]);
  const [trnMatches, setTrnMatches] = useState<TournamentMatch[]>([]);
  const [trnName, setTrnName] = useState('');
  const [trnType, setTrnType] = useState<TournamentType>('duel');
  const [trnFormat, setTrnFormat] = useState<TournamentFormat>('single_elimination');
  const [trnMax, setTrnMax] = useState(16);
  // Broadcast
  const [broadcasts, setBroadcasts] = useState<BroadcastSession[]>([]);

  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setNotice(null);
    if (tab === 'social') {
      setLoading(true);
      Promise.all([fetchAllProfilesAdmin(), fetchChatReportsAdmin()])
        .then(([ps, rs]) => {
          setProfiles(ps);
          setChatReports(rs.filter((r) => r.targetType === 'profile' || r.targetType === 'social_link'));
        })
        .finally(() => setLoading(false));
    } else if (tab === 'chat') {
      setLoading(true);
      Promise.all([
        fetchWordFilters(),
        fetchChatReportsAdmin(),
        fetchAllMutedUsersAdmin(),
        fetchModerationLogsAdmin(),
      ])
        .then(([wf, cr, mu, ml]) => {
          setWordFilters(wf);
          setChatReports(cr);
          setMutedUsers(mu);
          setModLogs(ml);
        })
        .finally(() => setLoading(false));
    } else if (tab === 'voice') {
      setLoading(true);
      fetchActiveVoiceRoomsAdmin()
        .then(setVoiceRooms)
        .finally(() => setLoading(false));
    } else if (tab === 'events') {
      fetchAdminEventLogs().then(setEventLogs);
      return subscribeActiveAdminEvents(setEvents);
    } else if (tab === 'tournaments') {
      return subscribeTournaments((items) => {
        setTournaments(items);
        if (items.length > 0 && !activeTrnId) setActiveTrnId(items[0].id);
      });
    } else if (tab === 'broadcast') {
      setLoading(true);
      fetchActiveBroadcastsAdmin()
        .then(setBroadcasts)
        .finally(() => setLoading(false));
    }
  }, [tab, activeTrnId]);

  useEffect(() => {
    if (tab !== 'tournaments' || !activeTrnId) return;
    const u1 = subscribeTournamentParticipants(activeTrnId, setTrnParticipants);
    const u2 = subscribeTournamentMatches(activeTrnId, setTrnMatches);
    return () => {
      u1();
      u2();
    };
  }, [tab, activeTrnId]);

  const activeTrn = tournaments.find((t) => t.id === activeTrnId) || null;

  return (
    <div className="space-y-4">
      {notice && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 px-4 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {loading && (
        <div className="py-6 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
        </div>
      )}

      {/* SOCIAL MANAGEMENT */}
      {tab === 'social' && !loading && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="font-display font-extrabold text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-[#2563EB]" /> Profil Publik Pemain ({profiles.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Pesan pribadi pengguna tetap tertutup rapat dan tidak pernah ditampilkan di panel admin.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2 pr-2">Nama / Username</th>
                    <th className="py-2 pr-2">Privasi</th>
                    <th className="py-2 pr-2">Level</th>
                    <th className="py-2">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map((p) => (
                    <tr key={p.uid} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="py-2 pr-2">
                        <p className="font-bold">{p.displayName}</p>
                        <p className="text-[10px] text-slate-500">@{p.username}</p>
                      </td>
                      <td className="py-2 pr-2 capitalize">{p.profilePrivacy}</td>
                      <td className="py-2 pr-2">Lv {p.level}</td>
                      <td className="py-2">
                        {canModerate && (
                          <button
                            type="button"
                            onClick={async () => {
                              await muteUserMod(p.uid, p.displayName, 'Pembatasan moderasi sosial', 60);
                              await logModerationAction('MUTE_USER_60M', p.displayName, p.uid);
                              setNotice(`${p.displayName} di-mute 60 menit.`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold text-[10px] cursor-pointer"
                          >
                            Mute 1 Jam
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-2">
            <h3 className="font-display font-extrabold text-sm">
              Laporan Profil & Link Media Sosial ({chatReports.length})
            </h3>
            {chatReports.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada laporan profil.</p>
            ) : (
              chatReports.map((r) => (
                <div key={r.id} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-xs flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">{r.reportedName} — {r.reason}</p>
                    <p className="text-[11px] text-slate-500">{r.details}</p>
                  </div>
                  {canModerate && (
                    <button
                      type="button"
                      onClick={async () => {
                        await resolveChatReport(r.id, 'resolved', 'Ditinjau moderator');
                        setChatReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'resolved' } : x)));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[10px] cursor-pointer"
                    >
                      {r.status === 'resolved' ? 'Selesai' : 'Tandai Selesai'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CHAT & MODERATION */}
      {tab === 'chat' && !loading && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="font-display font-extrabold text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#FF5C8A]" /> Word Filter Dinamis ({wordFilters.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Tambah kata terlarang…"
                className="flex-1 min-w-[160px] rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              />
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value as WordFilterEntry['severity'])}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
              >
                <option value="warn">Peringatan</option>
                <option value="censor">Sensor</option>
                <option value="block">Tolak</option>
              </select>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as WordFilterEntry['category'])}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
              >
                <option value="profanity">Kata kasar</option>
                <option value="harassment">Pelecehan</option>
                <option value="hate">Ujaran kebencian</option>
                <option value="spam">Spam</option>
              </select>
              <button
                type="button"
                disabled={!canModerate || !newWord.trim()}
                onClick={async () => {
                  await upsertWordFilter({
                    word: newWord,
                    severity: newSeverity,
                    category: newCategory,
                    active: true,
                  });
                  await logModerationAction('ADD_WORD_FILTER', `Kategori: ${newCategory} (${newSeverity})`);
                  setNewWord('');
                  setWordFilters(await fetchWordFilters());
                  setNotice('Aturan filter ditambahkan.');
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {wordFilters.map((wf) => (
                <span
                  key={wf.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold"
                >
                  <span>{wf.word.length > 2 ? `${wf.word[0]}***${wf.word[wf.word.length - 1]}` : '**'}</span>
                  <span className="text-[9px] uppercase text-amber-600">{wf.severity}</span>
                  {canModerate && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteWordFilter(wf.id);
                        setWordFilters((prev) => prev.filter((x) => x.id !== wf.id));
                      }}
                      className="text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <h4 className="font-display font-bold text-sm">Pengguna Dibatasi / Mute ({mutedUsers.length})</h4>
              {mutedUsers.length === 0 ? (
                <p className="text-xs text-slate-500">Tidak ada pengguna yang sedang di-mute.</p>
              ) : (
                mutedUsers.map((m) => (
                  <div key={m.uid} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-bold">{m.displayName}</p>
                      <p className="text-[10px] text-slate-500">{m.reason}</p>
                    </div>
                    {canModerate && (
                      <button
                        type="button"
                        onClick={async () => {
                          await unmuteUserMod(m.uid);
                          setMutedUsers((prev) => prev.filter((x) => x.uid !== m.uid));
                        }}
                        className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold cursor-pointer"
                      >
                        Unmute
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <h4 className="font-display font-bold text-sm">Riwayat Moderasi ({modLogs.length})</h4>
              <div className="max-h-56 overflow-y-auto space-y-1.5">
                {modLogs.map((l) => (
                  <div key={l.id} className="text-[11px] rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-1.5">
                    <span className="font-bold text-[#2563EB]">{l.action}</span> — {l.targetSummary}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <h4 className="font-display font-bold text-sm">Laporan Chat ({chatReports.length})</h4>
            {chatReports.length === 0 ? (
              <p className="text-xs text-slate-500">Tidak ada laporan chat terbuka.</p>
            ) : (
              chatReports.map((r) => (
                <div key={r.id} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">[{r.targetType}] {r.reportedName} — {r.reason}</p>
                    <p className="text-[11px] text-slate-500">Status: {r.status}</p>
                  </div>
                  {canModerate && r.status === 'open' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await muteUserMod(r.reportedUid, r.reportedName, r.reason, 30);
                          await resolveChatReport(r.id, 'resolved', 'Pengguna di-mute 30 menit');
                          await logModerationAction('RESOLVE_MUTE_30M', r.reportedName, r.reportedUid);
                          setChatReports(await fetchChatReportsAdmin());
                          setMutedUsers(await fetchAllMutedUsersAdmin());
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Mute 30m
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await resolveChatReport(r.id, 'dismissed', 'Ditutup tanpa sanksi');
                          setChatReports(await fetchChatReportsAdmin());
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                      >
                        Abaikan
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* VOICE MANAGEMENT */}
      {tab === 'voice' && !loading && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="font-display font-extrabold text-base flex items-center gap-2">
            <Mic className="w-4 h-4 text-emerald-500" /> Active Voice Rooms ({voiceRooms.length})
          </h3>
          <p className="text-xs text-slate-500">
            Demi privasi remaja & keamanan, admin <strong>tidak memiliki akses</strong> untuk mendengarkan percakapan suara pribadi ataupun merekam audio.
          </p>
          {voiceRooms.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada ruang suara aktif saat ini.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {voiceRooms.map((vr) => (
                <div key={vr.roomId} className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold">{vr.roomId}</p>
                    <p className="text-[10px] uppercase text-emerald-600">{vr.scope}</p>
                  </div>
                  <Radio className="w-4 h-4 text-emerald-500" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADMIN ABUSE EVENT SYSTEM */}
      {tab === 'events' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-3">
            <h3 className="font-display font-extrabold text-base flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#FF5C8A]" /> Buat & Jalankan Admin Abuse Event
            </h3>
            <p className="text-xs text-slate-500">
              Role kamu: <strong className="uppercase text-[#2563EB]">{adminRole}</strong>. Semua aksi event tercatat di log audit dan tidak dapat merusak akun pemain.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={evtTitle}
                onChange={(e) => setEvtTitle(e.target.value)}
                placeholder="Judul event (mis. Chaos Friday Double XP!)"
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                min={5}
                max={240}
                value={evtDurationMin}
                onChange={(e) => setEvtDurationMin(Number(e.target.value))}
                placeholder="Durasi (menit)"
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              />
            </div>
            <input
              type="text"
              value={evtBanner}
              onChange={(e) => setEvtBanner(e.target.value)}
              placeholder="Pengumuman global yang tampil di banner semua pemain…"
              className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
            />
            <div className="flex flex-wrap gap-1.5">
              {ALL_EFFECTS.map((eff) => {
                const active = evtEffects.includes(eff);
                return (
                  <button
                    key={eff}
                    type="button"
                    onClick={() =>
                      setEvtEffects((prev) =>
                        prev.includes(eff) ? prev.filter((x) => x !== eff) : [...prev, eff]
                      )
                    }
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold border cursor-pointer ${
                      active
                        ? 'bg-[#FACC15] text-[#111827] border-[#111827]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {EVENT_EFFECT_LABELS[eff]}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={!canEvent || !evtTitle.trim()}
              onClick={async () => {
                const now = Date.now();
                await saveAdminEvent({
                  title: evtTitle.trim(),
                  description: evtBanner.trim() || 'Event spesial dari host!',
                  bannerText: evtBanner.trim() || evtTitle.trim(),
                  effects: evtEffects.length > 0 ? evtEffects : ['double_xp'],
                  startTimeMs: now,
                  endTimeMs: now + Math.max(5, evtDurationMin) * 60_000,
                  status: 'active',
                  hostUid: actorUid,
                  hostName: actorName,
                  announcement: evtBanner.trim(),
                  participantCount: 0,
                });
                setEvtTitle('');
                setEvtBanner('');
                setEventLogs(await fetchAdminEventLogs());
                setNotice('ADMIN ABUSE EVENT diaktifkan secara live untuk semua pemain!');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#FF5C8A] text-white text-xs font-extrabold cursor-pointer disabled:opacity-40"
            >
              <Flame className="w-4 h-4" /> Luncurkan Event Sekarang
            </button>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-2.5">
            <h4 className="font-display font-bold text-sm">Daftar Event ({events.length})</h4>
            {events.map((ev) => (
              <div key={ev.id} className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-extrabold">
                    {ev.title}{' '}
                    <span className={`ml-1 px-2 py-0.5 rounded-full text-[10px] uppercase ${ev.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {ev.status}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">{ev.effects.map((e) => EVENT_EFFECT_LABELS[e]).join(' · ')}</p>
                </div>
                <div className="flex gap-2">
                  {ev.status === 'active' && canEvent && (
                    <button
                      type="button"
                      onClick={async () => {
                        await stopAdminEvent(ev.id, ev.title);
                        setNotice('Event dihentikan.');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <Square className="w-3 h-3" /> Stop Event
                    </button>
                  )}
                  {adminRole === 'super_admin' && (
                    <button
                      type="button"
                      onClick={() => deleteAdminEvent(ev.id, ev.title)}
                      className="p-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {eventLogs.length > 0 && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
              <h4 className="font-display font-bold text-sm">Log Aksi Event</h4>
              {eventLogs.slice(0, 10).map((l) => (
                <p key={l.id} className="text-[11px] text-slate-600 dark:text-slate-300">
                  <strong>{l.action}</strong> — {l.target} ({l.actorEmail})
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TOURNAMENT MANAGEMENT */}
      {tab === 'tournaments' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-3">
            <h3 className="font-display font-extrabold text-base flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#FACC15]" /> Buat Turnamen Baru
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={trnName}
                onChange={(e) => setTrnName(e.target.value)}
                placeholder="Nama Turnamen…"
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              />
              <select
                value={trnType}
                onChange={(e) => setTrnType(e.target.value as TournamentType)}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
              >
                <option value="duel">1v1 Duel</option>
                <option value="party">Room Party</option>
                <option value="solo">Solo</option>
                <option value="world">World Challenge</option>
                <option value="category">Category</option>
                <option value="survival">Survival</option>
              </select>
              <select
                value={trnFormat}
                onChange={(e) => setTrnFormat(e.target.value as TournamentFormat)}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
              >
                <option value="single_elimination">Single Elimination</option>
                <option value="round_robin">Round Robin</option>
                <option value="points_based">Points Based</option>
              </select>
              <input
                type="number"
                min={2}
                max={128}
                value={trnMax}
                onChange={(e) => setTrnMax(Number(e.target.value))}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              />
            </div>
            <button
              type="button"
              disabled={!canEvent || !trnName.trim()}
              onClick={async () => {
                const now = Date.now();
                const id = await saveTournament({
                  name: trnName.trim(),
                  description: 'Turnamen resmi HAH?! — tunjukkan siapa paling cepat dan teliti!',
                  bannerColor: '#2563EB',
                  type: trnType,
                  format: trnFormat,
                  category: 'semua',
                  rules: 'Dilarang curang atau menggunakan bot. Hasil diverifikasi oleh host.',
                  announcement: 'Pendaftaran resmi telah dibuka!',
                  maxParticipants: Math.max(2, trnMax),
                  participantCount: 0,
                  registrationStartMs: now,
                  registrationEndMs: now + 3 * 24 * 3600_000,
                  startTimeMs: now + 3 * 24 * 3600_000,
                  endTimeMs: now + 4 * 24 * 3600_000,
                  status: 'registration',
                  createdBy: actorUid,
                });
                setTrnName('');
                setActiveTrnId(id);
                setNotice('Turnamen dibuat & pendaftaran dibuka.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-4 h-4" /> Buat Turnamen
            </button>
          </div>

          {tournaments.length > 0 && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {tournaments.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTrnId(t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer border ${
                      t.id === activeTrnId
                        ? 'bg-[#111827] text-[#FACC15] border-[#111827]'
                        : 'bg-slate-100 dark:bg-slate-800 border-transparent'
                    }`}
                  >
                    {t.name} ({t.participantCount})
                  </button>
                ))}
              </div>

              {activeTrn && (
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!canEvent || trnParticipants.length < 2}
                      onClick={async () => {
                        const count = await generateAndSaveBracket(activeTrn, trnParticipants);
                        setNotice(`Bracket dibuat (${count} pertandingan).`);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#FACC15] text-[#111827] border border-[#111827] text-xs font-extrabold cursor-pointer disabled:opacity-40"
                    >
                      Generate Bracket ({trnParticipants.length} peserta)
                    </button>
                    {adminRole === 'super_admin' && (
                      <button
                        type="button"
                        onClick={() => deleteTournament(activeTrn.id)}
                        className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer"
                      >
                        Hapus Turnamen
                      </button>
                    )}
                  </div>

                  {trnMatches.length > 0 && (
                    <div className="space-y-2">
                      {trnMatches.map((m) => (
                        <div key={m.id} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <strong>R{m.round}#{m.matchNumber}:</strong> {m.playerAName} ({m.scoreA}) vs {m.playerBName} ({m.scoreB})
                          </span>
                          {m.status !== 'completed' && m.playerAUid && m.playerBUid && canEvent && (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  saveTournamentMatchResult(
                                    activeTrn,
                                    trnMatches,
                                    { ...m, scoreA: m.scoreA + 500, winnerUid: m.playerAUid, status: 'completed' },
                                    trnParticipants
                                  )
                                }
                                className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3 inline mr-0.5" /> {m.playerAName} Menang
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  saveTournamentMatchResult(
                                    activeTrn,
                                    trnMatches,
                                    { ...m, scoreB: m.scoreB + 500, winnerUid: m.playerBUid, status: 'completed' },
                                    trnParticipants
                                  )
                                }
                                className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3 inline mr-0.5" /> {m.playerBName} Menang
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* BROADCAST MANAGEMENT */}
      {tab === 'broadcast' && !loading && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="font-display font-extrabold text-base flex items-center gap-2">
            <Tv className="w-5 h-5 text-[#2563EB]" /> Sesi Broadcast TV ({broadcasts.length})
          </h3>
          {broadcasts.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada broadcast TV aktif.</p>
          ) : (
            broadcasts.map((b) => (
              <div key={b.roomId} className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-extrabold">
                    {b.title} <span className="text-slate-500">(#{b.roomId})</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {b.active ? 'LIVE' : 'Selesai'} · {b.isPublic ? 'Publik' : 'Privat'} · Host: {b.hostName}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenWatch(b.roomId)}
                    className="px-3 py-1.5 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                  >
                    Preview TV
                  </button>
                  {b.active && canEvent && (
                    <button
                      type="button"
                      onClick={async () => {
                        await endBroadcastSession(b.roomId);
                        setBroadcasts(await fetchActiveBroadcastsAdmin());
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-500 text-white font-bold cursor-pointer"
                    >
                      Akhiri
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
