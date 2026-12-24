import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Eye,
  FileEdit,
  History,
  Loader2,
  Mail,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  ADMIN_ROLE_LABELS,
  canRestoreCmsVersion,
  DEFAULT_CMS_CONTENT,
  ROLE_PERMISSIONS,
  type AdminPermission,
  type CmsContentDoc,
  type CmsVersionSnapshot,
  type ExtendedAdminRole,
  type InboxItemDoc,
  type InboxPriority,
} from '../game/ecosystemLogic';
import {
  assignAdminRole,
  fetchAdminActivityLogs,
  fetchAdminRoles,
  fetchCmsContent,
  fetchCmsVersions,
  fetchSystemHealth,
  logAdminActivity,
  publishCmsContent,
  removeAdminRole,
  type AdminActivityLogDoc,
  type AdminRoleAssignmentDoc,
  type SystemHealthStatus,
} from '../lib/ecosystemAdminService';
import { fetchSentAdminMessages, sendAdminInboxMessage } from '../lib/inboxService';

interface AdminEcosystemPanelProps {
  currentAdminRole: string;
  isSuperAdmin: boolean;
  onNotice: (msg: string) => void;
}

type EcoTab = 'inbox' | 'cms' | 'roles' | 'health';

const MANAGEABLE_ROLES: ExtendedAdminRole[] = [
  'super_admin',
  'admin',
  'moderator',
  'game_manager',
  'content_manager',
  'support',
];

const ALL_PERMS: AdminPermission[] = [
  'view',
  'create',
  'edit',
  'delete',
  'publish',
  'moderate',
  'manage_users',
  'manage_settings',
];

const MESSAGE_TEMPLATES: Array<{ label: string; title: string; body: string; priority: InboxPriority }> = [
  {
    label: 'Info Update',
    title: 'Pembaruan Sistem HAH?!',
    body: 'Kami baru saja memperbarui fitur dan soal baru. Silakan refresh halaman jika ada tampilan yang belum berubah.',
    priority: 'normal',
  },
  {
    label: 'Event Weekend',
    title: 'Event Akhir Pekan Dimulai!',
    body: 'Ajak temanmu ke HAH?! Arcade & Playroom akhir pekan ini dan kejar posisi teratas di leaderboard.',
    priority: 'high',
  },
  {
    label: 'Maintenance',
    title: 'Pemberitahuan Maintenance Singkat',
    body: 'Sebagian layanan online akan diperbarui sebentar lagi. Mohon maaf atas ketidaknyamanan dan terima kasih sudah bermain!',
    priority: 'urgent',
  },
];

export const AdminEcosystemPanel: React.FC<AdminEcosystemPanelProps> = ({
  currentAdminRole,
  isSuperAdmin,
  onNotice,
}) => {
  const [ecoTab, setEcoTab] = useState<EcoTab>('inbox');
  const [loading, setLoading] = useState(false);

  // Inbox state
  const [recipientUid, setRecipientUid] = useState('ALL');
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgPriority, setMsgPriority] = useState<InboxPriority>('normal');
  const [msgAttachment, setMsgAttachment] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [sentMessages, setSentMessages] = useState<InboxItemDoc[]>([]);

  // CMS state
  const [cmsCurrent, setCmsCurrent] = useState<CmsContentDoc>(DEFAULT_CMS_CONTENT);
  const [cmsDraft, setCmsDraft] = useState<CmsContentDoc>(DEFAULT_CMS_CONTENT);
  const [cmsLabel, setCmsLabel] = useState('');
  const [cmsPreview, setCmsPreview] = useState(false);
  const [cmsVersions, setCmsVersions] = useState<CmsVersionSnapshot[]>([]);
  const [publishingCms, setPublishingCms] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<CmsVersionSnapshot | null>(null);

  // Roles & Audit state
  const [rolesList, setRolesList] = useState<AdminRoleAssignmentDoc[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminActivityLogDoc[]>([]);
  const [roleUid, setRoleUid] = useState('');
  const [roleEmail, setRoleEmail] = useState('');
  const [roleName, setRoleName] = useState('');
  const [roleValue, setRoleValue] = useState<ExtendedAdminRole>('moderator');
  const [savingRole, setSavingRole] = useState(false);

  // Health state
  const [health, setHealth] = useState<SystemHealthStatus | null>(null);

  const loadEcoData = useCallback(async (target: EcoTab) => {
    setLoading(true);
    try {
      if (target === 'inbox') {
        setSentMessages(await fetchSentAdminMessages());
      } else if (target === 'cms') {
        const [cur, vers] = await Promise.all([fetchCmsContent(), fetchCmsVersions()]);
        setCmsCurrent(cur);
        setCmsDraft(cur);
        setCmsVersions(vers);
      } else if (target === 'roles') {
        const [roles, logs] = await Promise.all([fetchAdminRoles(), fetchAdminActivityLogs(60)]);
        setRolesList(roles);
        setAuditLogs(logs);
      } else if (target === 'health') {
        setHealth(await fetchSystemHealth());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEcoData(ecoTab);
  }, [ecoTab, loadEcoData]);

  const handleSendAdminMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgTitle.trim() || !msgBody.trim()) {
      onNotice('Judul dan isi pesan resmi wajib diisi.');
      return;
    }
    const cleanAttach = msgAttachment.trim();
    if (cleanAttach && !/^https:\/\//i.test(cleanAttach)) {
      onNotice('Tautan lampiran harus diawali https://.');
      return;
    }
    setSendingMsg(true);
    try {
      await sendAdminInboxMessage({
        recipientUid: recipientUid.trim() || 'ALL',
        title: msgTitle,
        body: msgBody,
        priority: msgPriority,
        attachmentUrl: cleanAttach,
      });
      await logAdminActivity({
        actorRole: currentAdminRole,
        action: 'INBOX_BROADCAST',
        section: 'Inbox & Broadcast',
        summary: `Kirim pesan (${msgPriority}) ke ${recipientUid.trim() || 'ALL'}: ${msgTitle.slice(0, 60)}`,
      });
      setMsgTitle('');
      setMsgBody('');
      setMsgAttachment('');
      setRecipientUid('ALL');
      onNotice('Pesan resmi berhasil dikirim ke Inbox pemain!');
      await loadEcoData('inbox');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mengirim pesan admin.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handlePublishCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishingCms(true);
    try {
      const next = await publishCmsContent(
        cmsCurrent,
        cmsDraft,
        cmsLabel.trim() || `Pembaruan v${(cmsCurrent.version || 1) + 1}`
      );
      setCmsCurrent(next);
      setCmsDraft(next);
      setCmsLabel('');
      setCmsPreview(false);
      onNotice(`Website CMS v${next.version} berhasil dipublikasikan!`);
      setCmsVersions(await fetchCmsVersions());
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mempublikasikan Website CMS.');
    } finally {
      setPublishingCms(false);
    }
  };

  const handleConfirmRestoreCms = async () => {
    if (!restoreTarget || !canRestoreCmsVersion(restoreTarget)) return;
    setPublishingCms(true);
    try {
      const next = await publishCmsContent(
        cmsCurrent,
        restoreTarget.snapshot,
        `Restore dari v${restoreTarget.version}`
      );
      setCmsCurrent(next);
      setCmsDraft(next);
      setRestoreTarget(null);
      onNotice(`CMS berhasil dipulihkan dari v${restoreTarget.version} menjadi v${next.version}.`);
      setCmsVersions(await fetchCmsVersions());
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal memulihkan versi CMS.');
    } finally {
      setPublishingCms(false);
    }
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      onNotice('Hanya Super Admin yang dapat mengubah peran admin.');
      return;
    }
    if (!roleUid.trim() || !roleEmail.trim()) {
      onNotice('UID dan email pengguna wajib diisi.');
      return;
    }
    setSavingRole(true);
    try {
      await assignAdminRole({
        uid: roleUid.trim(),
        email: roleEmail.trim(),
        displayName: roleName.trim() || roleEmail.split('@')[0],
        role: roleValue,
      });
      setRoleUid('');
      setRoleEmail('');
      setRoleName('');
      onNotice(`Peran ${ADMIN_ROLE_LABELS[roleValue]} berhasil ditetapkan.`);
      await loadEcoData('roles');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal menyimpan peran admin.');
    } finally {
      setSavingRole(false);
    }
  };

  const handleRemoveRole = async (uid: string) => {
    if (!isSuperAdmin) {
      onNotice('Hanya Super Admin yang dapat mencabut peran admin.');
      return;
    }
    try {
      await removeAdminRole(uid);
      onNotice(`Peran admin untuk ${uid} dicabut.`);
      await loadEcoData('roles');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mencabut peran.');
    }
  };

  const formatUptime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return `${h}j ${m}m ${s}d`;
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'inbox' as EcoTab, label: 'Inbox & Broadcast', Icon: Mail },
          { id: 'cms' as EcoTab, label: 'Website CMS', Icon: FileEdit },
          { id: 'roles' as EcoTab, label: 'Admin Roles & Audit', Icon: ShieldCheck },
          { id: 'health' as EcoTab, label: 'System Health', Icon: Activity },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setEcoTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border-2 cursor-pointer transition-colors ${
              ecoTab === id
                ? 'bg-[#2563EB] text-white border-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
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

      {/* 1. INBOX & BROADCAST */}
      {!loading && ecoTab === 'inbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handleSendAdminMessage}
            className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-extrabold text-lg">Kirim Pesan Resmi</h2>
              <span className="text-[11px] font-bold text-[#2563EB] bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-lg">
                Official Badge
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MESSAGE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setMsgTitle(tpl.title);
                    setMsgBody(tpl.body);
                    setMsgPriority(tpl.priority);
                  }}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Template: {tpl.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Target Penerima (ALL / UID)
                </label>
                <input
                  type="text"
                  value={recipientUid}
                  onChange={(e) => setRecipientUid(e.target.value)}
                  placeholder="ALL atau UID pemain"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Prioritas</label>
                <select
                  value={msgPriority}
                  onChange={(e) => setMsgPriority(e.target.value as InboxPriority)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value="normal">Normal</option>
                  <option value="high">Tinggi</option>
                  <option value="urgent">Darurat (Urgent)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Judul Pesan</label>
              <input
                type="text"
                required
                maxLength={120}
                value={msgTitle}
                onChange={(e) => setMsgTitle(e.target.value)}
                placeholder="Contoh: Pembaruan Musim Baru"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Isi Pesan</label>
              <textarea
                rows={4}
                required
                maxLength={600}
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Tulis pengumuman atau pesan resmi untuk pemain..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Lampiran Tautan HTTPS (Opsional)
              </label>
              <input
                type="url"
                value={msgAttachment}
                onChange={(e) => setMsgAttachment(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={sendingMsg}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-sm py-3 border-2 border-slate-900 cursor-pointer disabled:opacity-50"
            >
              {sendingMsg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Kirim ke Inbox
            </button>
          </form>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-extrabold text-lg">Riwayat Pesan Terkirim</h2>
              <button
                type="button"
                onClick={() => loadEcoData('inbox')}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Segarkan pesan"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            {sentMessages.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Belum ada pesan resmi admin yang dikirim.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {sentMessages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold uppercase tracking-wide text-[#2563EB]">
                        {m.recipientUid === 'ALL' ? 'GLOBAL' : `UID: ${m.recipientUid.slice(0, 10)}`} · {m.priority}
                      </span>
                      <span className="font-mono text-slate-500">
                        Dibaca: {m.readByUids?.length || 0}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white">{m.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{m.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. WEBSITE CMS */}
      {!loading && ecoTab === 'cms' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handlePublishCms}
            className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-extrabold text-lg">Website CMS</h2>
                <p className="text-xs text-slate-500">
                  Versi aktif saat ini: <strong>v{cmsCurrent.version}</strong> · oleh {cmsCurrent.updatedBy}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCmsPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 dark:border-slate-600 px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                {cmsPreview ? 'Tutup Preview' : 'Preview Sebelum Publish'}
              </button>
            </div>

            {cmsPreview && (
              <div className="rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#A855F7] to-[#FF5C8A] text-white p-5 space-y-2 border-2 border-slate-900">
                {cmsDraft.bannerActive && cmsDraft.bannerText && (
                  <p className="text-[11px] font-bold bg-black/25 rounded-lg px-3 py-1 inline-block">
                    {cmsDraft.bannerText}
                  </p>
                )}
                <h3 className="font-display font-extrabold text-2xl leading-tight">
                  {cmsDraft.heroHeadline}
                </h3>
                <p className="text-xs text-white/90">{cmsDraft.heroSubtitle}</p>
                <p className="text-[11px] text-white/75 pt-2 border-t border-white/20">
                  {cmsDraft.footerText}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Hero Headline</label>
                <input
                  type="text"
                  maxLength={120}
                  value={cmsDraft.heroHeadline}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroHeadline: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Hero Subtitle</label>
                <textarea
                  rows={2}
                  maxLength={260}
                  value={cmsDraft.heroSubtitle}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroSubtitle: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Banner Teks Atas</label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    maxLength={220}
                    value={cmsDraft.bannerText}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, bannerText: e.target.value })}
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold shrink-0">
                    <input
                      type="checkbox"
                      checked={cmsDraft.bannerActive}
                      onChange={(e) => setCmsDraft({ ...cmsDraft, bannerActive: e.target.checked })}
                    />
                    Aktif
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Tentang HAH?!</label>
                <textarea
                  rows={2}
                  maxLength={1200}
                  value={cmsDraft.aboutText}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, aboutText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Ketentuan Layanan (ToS)</label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={cmsDraft.tosText}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, tosText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Kebijakan Privasi</label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={cmsDraft.privacyText}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, privacyText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Teks Footer</label>
                <input
                  type="text"
                  maxLength={120}
                  value={cmsDraft.footerText}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, footerText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Instagram</label>
                <input
                  type="url"
                  value={cmsDraft.socialInstagram}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, socialInstagram: e.target.value })}
                  placeholder="https://instagram.com/..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">TikTok</label>
                <input
                  type="url"
                  value={cmsDraft.socialTiktok}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, socialTiktok: e.target.value })}
                  placeholder="https://tiktok.com/@..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">YouTube</label>
                <input
                  type="url"
                  value={cmsDraft.socialYoutube}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, socialYoutube: e.target.value })}
                  placeholder="https://youtube.com/@..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <input
                type="text"
                maxLength={80}
                value={cmsLabel}
                onChange={(e) => setCmsLabel(e.target.value)}
                placeholder="Catatan versi (mis. Update banner event)"
                className="flex-1 min-w-[180px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={publishingCms}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] text-white text-xs font-bold px-5 py-2.5 border-2 border-slate-900 cursor-pointer disabled:opacity-50"
              >
                {publishingCms && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Publikasikan Versi Baru
              </button>
            </div>
          </form>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#A855F7]" />
              <h3 className="font-display font-extrabold text-base">Riwayat Versi CMS</h3>
            </div>
            {cmsVersions.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada versi tersimpan selain bawaan.</p>
            ) : (
              <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                {cmsVersions.map((ver) => (
                  <div
                    key={ver.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold">v{ver.version}</span>
                      <button
                        type="button"
                        onClick={() => setRestoreTarget(ver)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{ver.label}</p>
                    <p className="text-[11px] text-slate-500">{ver.savedBy}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. ADMIN ROLES & AUDIT */}
      {!loading && ecoTab === 'roles' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={handleAssignRole}
              className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#2563EB]" />
                <h2 className="font-display font-extrabold text-lg">Tetapkan Peran Staf</h2>
              </div>
              {!isSuperAdmin && (
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Mode baca: hanya Super Admin yang dapat menambah atau mencabut peran.
                </p>
              )}
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={roleUid}
                onChange={(e) => setRoleUid(e.target.value)}
                placeholder="Firebase UID pengguna"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-mono disabled:opacity-60"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  disabled={!isSuperAdmin}
                  value={roleEmail}
                  onChange={(e) => setRoleEmail(e.target.value)}
                  placeholder="Email staf"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm disabled:opacity-60"
                />
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  placeholder="Nama tampilan"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  disabled={!isSuperAdmin}
                  value={roleValue}
                  onChange={(e) => setRoleValue(e.target.value as ExtendedAdminRole)}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm disabled:opacity-60"
                >
                  {MANAGEABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ADMIN_ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!isSuperAdmin || savingRole}
                  className="rounded-xl bg-[#2563EB] text-white text-xs font-bold px-5 py-2.5 cursor-pointer disabled:opacity-50"
                >
                  Simpan Peran
                </button>
              </div>
            </form>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h3 className="font-display font-extrabold text-base">Daftar Peran Aktif</h3>
              {rolesList.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada penugasan peran tambahan.</p>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {rolesList.map((item) => (
                    <div
                      key={item.uid}
                      className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-3 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">
                          {item.displayName} · <span className="text-[#2563EB]">{ADMIN_ROLE_LABELS[item.role]}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono truncate">{item.email}</p>
                      </div>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRole(item.uid)}
                          aria-label="Cabut peran"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Matrix Table */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 overflow-x-auto">
            <h3 className="font-display font-extrabold text-base mb-3">Matriks Hak Akses (RBAC)</h3>
            <table className="w-full text-xs border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                  <th className="py-2 pr-3 font-bold">Peran</th>
                  {ALL_PERMS.map((p) => (
                    <th key={p} className="py-2 px-2 text-center font-mono">
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {MANAGEABLE_ROLES.map((r) => (
                  <tr key={r}>
                    <td className="py-2.5 pr-3 font-bold text-slate-900 dark:text-white">
                      {ADMIN_ROLE_LABELS[r]}
                    </td>
                    {ALL_PERMS.map((p) => (
                      <td key={p} className="py-2.5 px-2 text-center">
                        {ROLE_PERMISSIONS[r].includes(p) ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 inline-block" />
                        ) : (
                          <span className="text-slate-300 dark:text-slate-700">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Audit Logs */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="font-display font-extrabold text-base">Audit Log Ekosistem (Immutable)</h3>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada log aktivitas baru.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[320px] overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{log.action}</span>{' '}
                      <span className="text-slate-500">[{log.section}]</span> — {log.summary}
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {log.actorEmail} · {log.timestampIso?.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. SYSTEM HEALTH */}
      {!loading && ecoTab === 'health' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-extrabold text-lg">Status Kesehatan Sistem</h2>
            <button
              type="button"
              onClick={() => loadEcoData('health')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Cek Ulang
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 font-semibold">API Playroom & Socket</p>
              <p className={`mt-1 font-display font-extrabold text-xl ${health?.apiOk ? 'text-emerald-600' : 'text-rose-600'}`}>
                {health?.apiOk ? 'Normal' : 'Tidak Terhubung'}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 font-semibold">Room Playroom Aktif</p>
              <p className="mt-1 font-display font-extrabold text-xl tabular-nums text-slate-900 dark:text-white">
                {health?.activePlayroomRooms ?? 0}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 font-semibold">Uptime Server</p>
              <p className="mt-1 font-display font-extrabold text-xl tabular-nums text-slate-900 dark:text-white">
                {formatUptime(health?.uptimeSec ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 font-semibold">Environment</p>
              <p className="mt-1 font-display font-extrabold text-xl uppercase text-slate-900 dark:text-white">
                {health?.environment || 'unknown'}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Terakhir diperiksa:{' '}
            {health?.checkedAtMs ? new Date(health.checkedAtMs).toLocaleString('id-ID') : '-'}
            . Tidak ada kunci rahasia atau kredensial internal yang diekspos di halaman ini.
          </p>
        </div>
      )}

      {/* Confirm Restore CMS Dialog */}
      {restoreTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 p-6 space-y-4">
            <h3 className="font-display font-extrabold text-lg">
              Pulihkan CMS v{restoreTarget.version}?
            </h3>
            <p className="text-sm text-slate-500">
              Snapshot &ldquo;{restoreTarget.label}&rdquo; akan dipublikasikan sebagai versi baru tanpa menghapus riwayat sebelumnya.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRestoreTarget(null)}
                className="rounded-xl bg-slate-200 dark:bg-slate-800 text-sm font-bold py-2.5 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={publishingCms}
                onClick={handleConfirmRestoreCms}
                className="rounded-xl bg-[#A855F7] text-white text-sm font-bold py-2.5 cursor-pointer disabled:opacity-50"
              >
                Ya, Pulihkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
