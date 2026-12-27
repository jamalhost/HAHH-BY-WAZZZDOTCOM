import { AnswerResult, CategoryId, GameSessionSummary, PlayerProgress, Question } from '../types';
import { INDONESIA_PROVINCES } from '../data/atlasNusantara';

// ---------------------------------------------------------------------------
// #3 Toko Koin & Kosmetik (Non-Pay-to-Win)
// ---------------------------------------------------------------------------
export type CosmeticSlot = 'frame' | 'tv_theme' | 'profile_theme' | 'chat_badge';

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  price: number;
  previewClass: string;
  accentHex: string;
  badgeText?: string;
  imageUrl?: string;
  customBgHex?: string;
  customTextHex?: string;
  isAdminUploaded?: boolean;
  isAnimated?: boolean;
}

export type CustomBadgeAnimation =
  | 'none'
  | 'shimmer'
  | 'pulse'
  | 'rgb'
  | 'lightning'
  | 'fire'
  | 'gold'
  | 'aurora'
  | 'neon'
  | 'galaxy';

export interface CustomBadgeAnimMeta {
  id: CustomBadgeAnimation;
  label: string;
  className: string;
}

export const CUSTOM_BADGE_ANIMATIONS: CustomBadgeAnimMeta[] = [
  { id: 'none', label: 'Polos', className: '' },
  { id: 'shimmer', label: 'Shimmer', className: 'cos-cbadge-base cos-cbadge-shimmer' },
  { id: 'pulse', label: 'Denyut', className: 'cos-cbadge-base cos-cbadge-pulse' },
  { id: 'rgb', label: 'RGB Neon', className: 'cos-cbadge-base cos-cbadge-rgb' },
  { id: 'lightning', label: 'Petir', className: 'cos-cbadge-base cos-cbadge-lightning' },
  { id: 'fire', label: 'Api', className: 'cos-cbadge-base cos-cbadge-fire' },
  { id: 'gold', label: 'Emas Kilau', className: 'cos-cbadge-base cos-cbadge-gold' },
  { id: 'aurora', label: 'Aurora', className: 'cos-cbadge-base cos-cbadge-aurora' },
  { id: 'neon', label: 'Neon Halo', className: 'cos-cbadge-base cos-cbadge-neon' },
  { id: 'galaxy', label: 'Galaxy', className: 'cos-cbadge-base cos-cbadge-galaxy' },
];

const VALID_CUSTOM_BADGE_ANIMS = new Set<string>(CUSTOM_BADGE_ANIMATIONS.map((a) => a.id));

export function normalizeCustomBadgeAnimation(anim: unknown): CustomBadgeAnimation {
  return typeof anim === 'string' && VALID_CUSTOM_BADGE_ANIMS.has(anim)
    ? (anim as CustomBadgeAnimation)
    : 'none';
}

export function getCustomBadgeAnimClass(anim?: CustomBadgeAnimation): string {
  const safe = normalizeCustomBadgeAnimation(anim);
  return CUSTOM_BADGE_ANIMATIONS.find((a) => a.id === safe)?.className || '';
}

export interface CustomBadgeConfig {
  text: string;
  bgHex: string;
  textHex: string;
  animation?: CustomBadgeAnimation;
}

export const CUSTOM_BADGE_PRICE = 1000;
export const CUSTOM_BADGE_ID = 'badge_custom_user';

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // Avatar Frames (26 static + 22 animated = 48)
  { id: 'frame_default', slot: 'frame', name: 'Klasik HAH?!', description: 'Bingkai standar bersih.', price: 0, previewClass: 'ring-2 ring-slate-900 dark:ring-slate-600', accentHex: '#111827' },
  { id: 'frame_electric', slot: 'frame', name: 'Biru Elektrik', description: 'Cincin neon biru penuh energi.', price: 120, previewClass: 'ring-4 ring-[#2563EB] shadow-[0_0_16px_rgba(37,99,235,0.55)]', accentHex: '#2563EB' },
  { id: 'frame_pink', slot: 'frame', name: 'Neon Magenta', description: 'Aksen merah muda arcade retro.', price: 180, previewClass: 'ring-4 ring-[#FF5C8A] shadow-[0_0_16px_rgba(255,92,138,0.55)]', accentHex: '#FF5C8A' },
  { id: 'frame_purple', slot: 'frame', name: 'Aura Kosmik', description: 'Bingkai ungu misterius penuh gaya.', price: 200, previewClass: 'ring-4 ring-[#A855F7] shadow-[0_0_18px_rgba(168,85,247,0.55)]', accentHex: '#A855F7' },
  { id: 'frame_gold', slot: 'frame', name: 'Emas Juara', description: 'Kilau emas untuk sang penakluk kuis.', price: 250, previewClass: 'ring-4 ring-[#FACC15] shadow-[0_0_18px_rgba(250,204,21,0.65)]', accentHex: '#FACC15' },
  { id: 'frame_emerald', slot: 'frame', name: 'Zamrud Cyber', description: 'Hijau neon tajam ala hacker pro.', price: 220, previewClass: 'ring-4 ring-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.6)]', accentHex: '#10B981' },
  { id: 'frame_ice', slot: 'frame', name: 'Samudra Es', description: 'Bingkai kristal biru muda yang sejuk.', price: 210, previewClass: 'ring-4 ring-cyan-300 shadow-[0_0_18px_rgba(103,232,249,0.65)]', accentHex: '#06B6D4' },
  { id: 'frame_fire', slot: 'frame', name: 'Api Inferno', description: 'Gradasi oranye-merah membara penuh semangat.', price: 320, previewClass: 'bg-gradient-to-tr from-red-600 via-orange-500 to-yellow-400 p-[4px] shadow-[0_0_20px_rgba(249,115,22,0.65)]', accentHex: '#F97316' },
  { id: 'frame_rainbow', slot: 'frame', name: 'Pelangi Prisma', description: 'Gradasi spektrum penuh yang mencuri perhatian.', price: 420, previewClass: 'bg-gradient-to-tr from-pink-500 via-yellow-400 to-cyan-400 p-[4px] shadow-[0_0_20px_rgba(236,72,153,0.5)]', accentHex: '#EC4899' },
  { id: 'frame_sakura', slot: 'frame', name: 'Sakura Blossom', description: 'Nuansa merah muda lembut musim semi.', price: 260, previewClass: 'bg-gradient-to-tr from-rose-300 via-pink-400 to-fuchsia-400 p-[4px] shadow-[0_0_16px_rgba(244,114,182,0.55)]', accentHex: '#F472B6' },
  { id: 'frame_royal', slot: 'frame', name: 'Royal Obsidian', description: 'Hitam pekat berbalut garis emas mewah.', price: 380, previewClass: 'bg-gradient-to-tr from-slate-900 via-amber-400 to-slate-900 p-[4px] shadow-[0_0_18px_rgba(251,191,36,0.55)]', accentHex: '#FBBF24' },
  { id: 'frame_meteor', slot: 'frame', name: 'Meteor Merah', description: 'Energi merah menyala untuk juara duel.', price: 300, previewClass: 'ring-4 ring-rose-600 shadow-[0_0_20px_rgba(225,29,72,0.65)]', accentHex: '#E11D48' },
  { id: 'frame_holo', slot: 'frame', name: 'Hologram Neon', description: 'Kombinasi ungu-biru futuristik mengkilap.', price: 480, previewClass: 'bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-300 p-[4px] shadow-[0_0_22px_rgba(99,102,241,0.65)]', accentHex: '#6366F1' },
  { id: 'frame_diamond', slot: 'frame', name: 'Emas Berlian', description: 'Bingkai legendaris khusus kolektor koin.', price: 650, previewClass: 'bg-gradient-to-tr from-amber-300 via-white to-sky-300 p-[5px] shadow-[0_0_24px_rgba(255,255,255,0.85)]', accentHex: '#38BDF8' },
  { id: 'frame_teal', slot: 'frame', name: 'Teal Tropis', description: 'Segar biru-hijau lautan Nusantara.', price: 150, previewClass: 'ring-4 ring-teal-400 shadow-[0_0_14px_rgba(45,212,191,0.5)]', accentHex: '#14B8A6' },
  { id: 'frame_copper', slot: 'frame', name: 'Perunggu Klasik', description: 'Nuansa tembaga hangat berkelas.', price: 140, previewClass: 'bg-gradient-to-tr from-amber-800 via-orange-400 to-amber-700 p-[3px] shadow-[0_0_12px_rgba(217,119,6,0.45)]', accentHex: '#B45309' },
  { id: 'frame_silver', slot: 'frame', name: 'Perak Platinum', description: 'Bingkai metalik silver bersih & modern.', price: 190, previewClass: 'bg-gradient-to-tr from-slate-400 via-white to-slate-500 p-[3px] shadow-[0_0_14px_rgba(203,213,225,0.6)]', accentHex: '#94A3B8' },
  { id: 'frame_lime', slot: 'frame', name: 'Lime Energy', description: 'Hijau terang penuh semangat bertanding.', price: 160, previewClass: 'ring-4 ring-lime-400 shadow-[0_0_14px_rgba(163,230,53,0.55)]', accentHex: '#84CC16' },
  { id: 'frame_coral', slot: 'frame', name: 'Coral Sunset', description: 'Gradasi koral hangat musim panas.', price: 230, previewClass: 'bg-gradient-to-tr from-orange-400 via-rose-400 to-pink-400 p-[4px]', accentHex: '#FB7185' },
  { id: 'frame_midnight', slot: 'frame', name: 'Biru Malam', description: 'Indigo gelap beraksen garis biru langit.', price: 240, previewClass: 'bg-gradient-to-tr from-slate-950 via-indigo-700 to-sky-400 p-[4px]', accentHex: '#312E81' },
  { id: 'frame_lavender', slot: 'frame', name: 'Lavender Pastel', description: 'Ungu pastel lembut yang estetik.', price: 170, previewClass: 'ring-4 ring-violet-300 shadow-[0_0_14px_rgba(196,181,253,0.55)]', accentHex: '#A78BFA' },
  { id: 'frame_matcha', slot: 'frame', name: 'Matcha Cream', description: 'Hijau teh Jepang yang kalem & manis.', price: 185, previewClass: 'bg-gradient-to-tr from-emerald-200 via-lime-200 to-emerald-500 p-[4px]', accentHex: '#34D399' },
  { id: 'frame_ruby_static', slot: 'frame', name: 'Batu Delima', description: 'Merah ruby pekat penuh wibawa.', price: 290, previewClass: 'bg-gradient-to-tr from-rose-900 via-red-500 to-rose-300 p-[4px] shadow-[0_0_16px_rgba(225,29,72,0.5)]', accentHex: '#BE123C' },
  { id: 'frame_glacier', slot: 'frame', name: 'Gletser Kutub', description: 'Kristal putih-biru tajam minimalis.', price: 270, previewClass: 'bg-gradient-to-tr from-sky-200 via-white to-cyan-400 p-[4px]', accentHex: '#7DD3FC' },
  { id: 'frame_amber_gold', slot: 'frame', name: 'Bintang Emas', description: 'Bingkai ganda kuning-oranye juara.', price: 310, previewClass: 'ring-4 ring-amber-400 outline outline-2 outline-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.5)]', accentHex: '#F59E0B' },
  { id: 'frame_carbon', slot: 'frame', name: 'Karbon Stealth', description: 'Hitam matte sporty ala esports.', price: 260, previewClass: 'ring-4 ring-zinc-700 outline outline-2 outline-zinc-400', accentHex: '#3F3F46' },
  // Animated Avatar Frames (22)
  { id: 'frame_anim_aurora', slot: 'frame', name: 'Aurora Berputar', description: 'Cahaya aurora warna-warni berputar halus.', price: 580, previewClass: 'cos-frame-anim cos-frame-aurora', accentHex: '#22D3EE', isAnimated: true },
  { id: 'frame_anim_rgb', slot: 'frame', name: 'RGB Gamer Pro', description: 'Cincin spektrum RGB menyala berputar cepat.', price: 720, previewClass: 'cos-frame-anim cos-frame-rgb', accentHex: '#EC4899', isAnimated: true },
  { id: 'frame_anim_inferno', slot: 'frame', name: 'Api Inferno Hidup', description: 'Kobaran api berputar & berdenyut panas.', price: 680, previewClass: 'cos-frame-anim cos-frame-inferno', accentHex: '#F97316', isAnimated: true },
  { id: 'frame_anim_lightning', slot: 'frame', name: 'Petir Elektrik', description: 'Kilatan arus listrik biru bertegangan tinggi.', price: 750, previewClass: 'cos-frame-anim cos-frame-lightning', accentHex: '#38BDF8', isAnimated: true },
  { id: 'frame_anim_galaxy', slot: 'frame', name: 'Orbit Galaksi', description: 'Pusaran bintang & nebula ungu mendalam.', price: 820, previewClass: 'cos-frame-anim cos-frame-galaxy', accentHex: '#A855F7', isAnimated: true },
  { id: 'frame_anim_nebula', slot: 'frame', name: 'Nebula Pulse', description: 'Cincin neon pink-ungu berdenyut futuristik.', price: 690, previewClass: 'cos-frame-anim cos-frame-nebula', accentHex: '#FF5C8A', isAnimated: true },
  { id: 'frame_anim_diamond', slot: 'frame', name: 'Berlian Berkilau', description: 'Pantulan cahaya kristal putih-biru berputar.', price: 950, previewClass: 'cos-frame-anim cos-frame-diamond-shine', accentHex: '#7DD3FC', isAnimated: true },
  { id: 'frame_anim_gold', slot: 'frame', name: 'Emas Sultan Shine', description: 'Kilau emas murni berputar megah.', price: 900, previewClass: 'cos-frame-anim cos-frame-gold-shine', accentHex: '#FACC15', isAnimated: true },
  { id: 'frame_anim_matrix', slot: 'frame', name: 'Matrix Cyber', description: 'Energi hijau digital berputar & berdenyut.', price: 660, previewClass: 'cos-frame-anim cos-frame-matrix', accentHex: '#10B981', isAnimated: true },
  { id: 'frame_anim_sakura', slot: 'frame', name: 'Sakura Vortex', description: 'Putaran kelopak merah muda lembut & manis.', price: 620, previewClass: 'cos-frame-anim cos-frame-sakura-spin', accentHex: '#F472B6', isAnimated: true },
  { id: 'frame_anim_lava', slot: 'frame', name: 'Lava Magma', description: 'Aliran magma merah-kuning menyala dramatis.', price: 780, previewClass: 'cos-frame-anim cos-frame-lava', accentHex: '#EF4444', isAnimated: true },
  { id: 'frame_anim_prism', slot: 'frame', name: 'Prisma Spektrum', description: 'Pantulan prisma pelangi modern penuh kilau.', price: 850, previewClass: 'cos-frame-anim cos-frame-prism', accentHex: '#C084FC', isAnimated: true },
  { id: 'frame_anim_cyber_pink', slot: 'frame', name: 'Cyber Pink Pulse', description: 'Neon magenta-cyan berdenyut ala Tokyo.', price: 740, previewClass: 'cos-frame-anim cos-frame-cyber-pink', accentHex: '#EC4899', isAnimated: true },
  { id: 'frame_anim_emerald', slot: 'frame', name: 'Zamrud Pulse', description: 'Cincin hijau zamrud & lime bergerak hidup.', price: 640, previewClass: 'cos-frame-anim cos-frame-emerald-pulse', accentHex: '#10B981', isAnimated: true },
  { id: 'frame_anim_plasma', slot: 'frame', name: 'Plasma Volt', description: 'Listrik plasma ungu-biru berkedip cepat.', price: 840, previewClass: 'cos-frame-anim cos-frame-plasma', accentHex: '#7C3AED', isAnimated: true },
  { id: 'frame_anim_candy', slot: 'frame', name: 'Candy Pop Spin', description: 'Putaran pastel ceria pink, kuning & biru.', price: 560, previewClass: 'cos-frame-anim cos-frame-candy', accentHex: '#F9A8D4', isAnimated: true },
  { id: 'frame_anim_obsidian_gold', slot: 'frame', name: 'Obsidian Gold', description: 'Hitam gelap berputaran garis emas mewah.', price: 920, previewClass: 'cos-frame-anim cos-frame-obsidian-gold', accentHex: '#FACC15', isAnimated: true },
  { id: 'frame_anim_ice_storm', slot: 'frame', name: 'Badai Es', description: 'Cincin es biru-putih berdenyut dingin.', price: 760, previewClass: 'cos-frame-anim cos-frame-ice-storm', accentHex: '#38BDF8', isAnimated: true },
  { id: 'frame_anim_ruby', slot: 'frame', name: 'Ruby Flame', description: 'Cahaya permata merah menyala anggun.', price: 730, previewClass: 'cos-frame-anim cos-frame-ruby', accentHex: '#E11D48', isAnimated: true },
  { id: 'frame_anim_sunset', slot: 'frame', name: 'Sunset Glow', description: 'Putaran gradasi senja hangat & hidup.', price: 610, previewClass: 'cos-frame-anim cos-frame-sunset-glow', accentHex: '#F97316', isAnimated: true },
  { id: 'frame_anim_venom', slot: 'frame', name: 'Venom Lime', description: 'Energi hijau neon tajam berputar agresif.', price: 700, previewClass: 'cos-frame-anim cos-frame-venom', accentHex: '#84CC16', isAnimated: true },
  { id: 'frame_anim_phoenix', slot: 'frame', name: 'Phoenix Wing', description: 'Api emas legendaris berdenyut memukau.', price: 980, previewClass: 'cos-frame-anim cos-frame-phoenix', accentHex: '#F59E0B', isAnimated: true },

  // TV Scoreboard Themes (22 static + 16 animated = 38)
  { id: 'tv_default', slot: 'tv_theme', name: 'Arena Gelap', description: 'Tema papan skor TV bawaan.', price: 0, previewClass: 'bg-[#111827] text-white', accentHex: '#111827' },
  { id: 'tv_emerald', slot: 'tv_theme', name: 'Stadion Hijau', description: 'Nuansa turnamen olahraga malam.', price: 220, previewClass: 'bg-gradient-to-br from-emerald-950 to-slate-950 text-emerald-100', accentHex: '#10B981' },
  { id: 'tv_royal', slot: 'tv_theme', name: 'Studio Royal', description: 'Biru tua & emas bergaya game show TV.', price: 320, previewClass: 'bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-950 text-yellow-200', accentHex: '#3B82F6' },
  { id: 'tv_sunset', slot: 'tv_theme', name: 'Festival Senja', description: 'Gradasi ungu-pink hangat untuk acara keluarga.', price: 280, previewClass: 'bg-gradient-to-br from-purple-950 via-fuchsia-950 to-slate-950 text-pink-100', accentHex: '#EC4899' },
  { id: 'tv_cyber', slot: 'tv_theme', name: 'Cyber Neon 2099', description: 'Kontras cyan-magenta tajam ala esports.', price: 360, previewClass: 'bg-gradient-to-br from-slate-950 via-cyan-950 to-fuchsia-950 text-cyan-200', accentHex: '#06B6D4' },
  { id: 'tv_crimson', slot: 'tv_theme', name: 'Merah Turnamen', description: 'Panggung final megah penuh ketegangan.', price: 340, previewClass: 'bg-gradient-to-br from-red-950 via-rose-950 to-slate-950 text-amber-100', accentHex: '#EF4444' },
  { id: 'tv_ocean', slot: 'tv_theme', name: 'Samudra Dalam', description: 'Biru laut menenangkan & tetap tajam di TV.', price: 260, previewClass: 'bg-gradient-to-br from-sky-950 via-blue-950 to-slate-950 text-sky-100', accentHex: '#0EA5E9' },
  { id: 'tv_warmwood', slot: 'tv_theme', name: 'Ruang Keluarga Hangat', description: 'Cokelat kopi hangat untuk kumpul malam.', price: 240, previewClass: 'bg-gradient-to-br from-stone-900 via-amber-950 to-slate-950 text-amber-100', accentHex: '#D97706' },
  { id: 'tv_grandgold', slot: 'tv_theme', name: 'Grand Final Emas', description: 'Eksklusif hitam-emas berkelas internasional.', price: 520, previewClass: 'bg-gradient-to-br from-zinc-950 via-yellow-950 to-neutral-950 text-yellow-300', accentHex: '#FACC15' },
  { id: 'tv_retro80', slot: 'tv_theme', name: 'Retro Arcade 80s', description: 'Atmosfer synthwave ungu & oranye klasik.', price: 400, previewClass: 'bg-gradient-to-br from-indigo-950 via-purple-900 to-orange-950 text-yellow-200', accentHex: '#F97316' },
  { id: 'tv_forest', slot: 'tv_theme', name: 'Hutan Malam', description: 'Hijau pinus adem untuk kuis santai.', price: 230, previewClass: 'bg-gradient-to-br from-teal-950 via-emerald-950 to-neutral-950 text-teal-100', accentHex: '#14B8A6' },
  { id: 'tv_studio_light', slot: 'tv_theme', name: 'Studio Putih Bersih', description: 'Tema terang kontras tinggi ala TV kuis pagi.', price: 300, previewClass: 'bg-gradient-to-br from-white via-blue-50 to-slate-100 text-slate-900', accentHex: '#2563EB' },
  { id: 'tv_indigo_night', slot: 'tv_theme', name: 'Malam Indigo', description: 'Biru indigo dalam elegan tanpa silau.', price: 250, previewClass: 'bg-gradient-to-br from-indigo-950 via-slate-950 to-violet-950 text-indigo-100', accentHex: '#6366F1' },
  { id: 'tv_plum', slot: 'tv_theme', name: 'Plum Velour', description: 'Ungu berry mewah untuk pesta kuis.', price: 270, previewClass: 'bg-gradient-to-br from-fuchsia-950 via-slate-950 to-purple-950 text-fuchsia-100', accentHex: '#C026D3' },
  { id: 'tv_slate_pro', slot: 'tv_theme', name: 'Slate Broadcast', description: 'Abu metalik bersih bergaya studio berita.', price: 210, previewClass: 'bg-gradient-to-br from-slate-800 via-slate-900 to-zinc-950 text-slate-100', accentHex: '#64748B' },
  { id: 'tv_coffee_night', slot: 'tv_theme', name: 'Kafe Malam', description: 'Suasana espresso hangat untuk kuis santai.', price: 245, previewClass: 'bg-gradient-to-br from-neutral-900 via-stone-900 to-amber-950 text-amber-100', accentHex: '#A16207' },
  { id: 'tv_lagoon', slot: 'tv_theme', name: 'Laguna Biru', description: 'Turquoise gelap jernih memanjakan mata.', price: 290, previewClass: 'bg-gradient-to-br from-cyan-950 via-teal-950 to-slate-950 text-cyan-100', accentHex: '#0891B2' },
  { id: 'tv_ruby_stage', slot: 'tv_theme', name: 'Panggung Ruby', description: 'Merah maroon berwibawa untuk grand final.', price: 370, previewClass: 'bg-gradient-to-br from-rose-950 via-neutral-950 to-red-950 text-rose-100', accentHex: '#BE123C' },
  { id: 'tv_olive', slot: 'tv_theme', name: 'Hutan Zaitun', description: 'Nuansa army elegan nyaman dilihat lama.', price: 235, previewClass: 'bg-gradient-to-br from-stone-950 via-lime-950 to-emerald-950 text-lime-100', accentHex: '#65A30D' },
  { id: 'tv_copper_hall', slot: 'tv_theme', name: 'Aula Tembaga', description: 'Nuansa bronze hangat ala kuis klasik.', price: 310, previewClass: 'bg-gradient-to-br from-zinc-950 via-orange-950 to-stone-950 text-orange-100', accentHex: '#EA580C' },
  { id: 'tv_tokyo', slot: 'tv_theme', name: 'Tokyo Night', description: 'Biru malam & sentuhan pink neon tipis.', price: 380, previewClass: 'bg-gradient-to-br from-slate-950 via-indigo-950 to-pink-950 text-pink-100', accentHex: '#EC4899' },
  { id: 'tv_arctic', slot: 'tv_theme', name: 'Kutub Malam', description: 'Biru es gelap dengan aksen kristal sejuk.', price: 330, previewClass: 'bg-gradient-to-br from-slate-950 via-sky-950 to-cyan-950 text-sky-100', accentHex: '#38BDF8' },
  // Animated TV Themes (16)
  { id: 'tv_anim_aurora', slot: 'tv_theme', name: 'Aurora Utara Live', description: 'Layar TV beranimasi cahaya kutub mengalir.', price: 540, previewClass: 'cos-tv-aurora', accentHex: '#22D3EE', isAnimated: true },
  { id: 'tv_anim_synthwave', slot: 'tv_theme', name: 'Synthwave Grid 80s', description: 'Grid neon bergerak retro futuristik.', price: 620, previewClass: 'cos-tv-synthwave', accentHex: '#EC4899', isAnimated: true },
  { id: 'tv_anim_cyber', slot: 'tv_theme', name: 'Cyberpunk Pulse', description: 'Cahaya cyan-ungu mengalir dinamis di arena.', price: 590, previewClass: 'cos-tv-cyber-pulse', accentHex: '#06B6D4', isAnimated: true },
  { id: 'tv_anim_galaxy', slot: 'tv_theme', name: 'Galaxy Drift', description: 'Gradasi luar angkasa bergerak tenang di TV.', price: 650, previewClass: 'cos-tv-galaxy-drift', accentHex: '#A855F7', isAnimated: true },
  { id: 'tv_anim_sunset', slot: 'tv_theme', name: 'Sunset Shimmer', description: 'Nuansa senja berkilau hangat untuk keluarga.', price: 560, previewClass: 'cos-tv-sunset-shimmer', accentHex: '#F97316', isAnimated: true },
  { id: 'tv_anim_lava', slot: 'tv_theme', name: 'Lava Arena Live', description: 'Panggung merah membara penuh adrenalin.', price: 680, previewClass: 'cos-tv-lava', accentHex: '#EF4444', isAnimated: true },
  { id: 'tv_anim_gold', slot: 'tv_theme', name: 'Grand Gold Sweep', description: 'Kilau emas mewah mengalir ala final besar.', price: 780, previewClass: 'cos-tv-gold-sweep', accentHex: '#FACC15', isAnimated: true },
  { id: 'tv_anim_esports', slot: 'tv_theme', name: 'Esports Spotlight', description: 'Sorot lampu turnamen biru-ungu dinamis.', price: 720, previewClass: 'cos-tv-esports', accentHex: '#3B82F6', isAnimated: true },
  { id: 'tv_anim_neon_arcade', slot: 'tv_theme', name: 'Neon Arcade Grid', description: 'Grid cyan-ungu bergerak ala game center.', price: 690, previewClass: 'cos-tv-neon-arcade', accentHex: '#38BDF8', isAnimated: true },
  { id: 'tv_anim_deep_ocean', slot: 'tv_theme', name: 'Deep Ocean Wave', description: 'Arus biru laut dalam mengalir tenang.', price: 610, previewClass: 'cos-tv-deep-ocean', accentHex: '#0E7490', isAnimated: true },
  { id: 'tv_anim_sakura_night', slot: 'tv_theme', name: 'Sakura Night Live', description: 'Langit malam sakura bernuansa ungu-pink.', price: 640, previewClass: 'cos-tv-sakura-night', accentHex: '#F472B6', isAnimated: true },
  { id: 'tv_anim_emerald_stadium', slot: 'tv_theme', name: 'Stadion Emerald Live', description: 'Sorot lapangan hijau menyala dinamis.', price: 600, previewClass: 'cos-tv-emerald-stadium', accentHex: '#10B981', isAnimated: true },
  { id: 'tv_anim_crimson_final', slot: 'tv_theme', name: 'Crimson Grand Final', description: 'Atmosfer merah tua dramatis bergerak.', price: 740, previewClass: 'cos-tv-crimson-final', accentHex: '#E11D48', isAnimated: true },
  { id: 'tv_anim_midnight_vip', slot: 'tv_theme', name: 'Midnight VIP Show', description: 'Panggung gelap eksklusif berlapis emas.', price: 820, previewClass: 'cos-tv-midnight-vip', accentHex: '#FACC15', isAnimated: true },
  { id: 'tv_anim_northern_lights', slot: 'tv_theme', name: 'Northern Lights', description: 'Spektrum hijau-biru kutub memukau.', price: 670, previewClass: 'cos-tv-northern-lights', accentHex: '#22D3EE', isAnimated: true },
  { id: 'tv_anim_electric_storm', slot: 'tv_theme', name: 'Badai Elektrik TV', description: 'Gelombang biru petir cepat penuh energi.', price: 760, previewClass: 'cos-tv-electric-storm', accentHex: '#60A5FA', isAnimated: true },

  // Profile Card Themes (22 static + 16 animated = 38)
  { id: 'prof_default', slot: 'profile_theme', name: 'Polos Bersih', description: 'Kartu profil standar.', price: 0, previewClass: 'bg-white dark:bg-slate-900', accentHex: '#64748B' },
  { id: 'prof_sky', slot: 'profile_theme', name: 'Langit Cerah', description: 'Gradasi biru halus di kartu profil.', price: 150, previewClass: 'bg-gradient-to-r from-blue-50 via-white to-cyan-50 dark:from-blue-950/60 dark:via-slate-900 dark:to-cyan-950/40', accentHex: '#0EA5E9' },
  { id: 'prof_amber', slot: 'profile_theme', name: 'Emas Hangat', description: 'Sentuhan kuning hangat penuh prestasi.', price: 240, previewClass: 'bg-gradient-to-r from-amber-50 via-white to-yellow-50 dark:from-amber-950/50 dark:via-slate-900 dark:to-yellow-950/30', accentHex: '#F59E0B' },
  { id: 'prof_violet', slot: 'profile_theme', name: 'Galaksi Ungu', description: 'Nuansa futuristik modern di profil.', price: 260, previewClass: 'bg-gradient-to-r from-purple-50 via-white to-pink-50 dark:from-purple-950/60 dark:via-slate-900 dark:to-pink-950/40', accentHex: '#A855F7' },
  { id: 'prof_sakura', slot: 'profile_theme', name: 'Sakura Lembut', description: 'Merah muda manis penuh keceriaan.', price: 220, previewClass: 'bg-gradient-to-r from-rose-50 via-pink-50 to-white dark:from-rose-950/60 dark:via-pink-950/40 dark:to-slate-900', accentHex: '#F472B6' },
  { id: 'prof_emerald', slot: 'profile_theme', name: 'Hutan Zamrud', description: 'Hijau segar bernuansa alam tenang.', price: 200, previewClass: 'bg-gradient-to-r from-emerald-50 via-white to-teal-50 dark:from-emerald-950/60 dark:via-slate-900 dark:to-teal-950/40', accentHex: '#10B981' },
  { id: 'prof_sunset', slot: 'profile_theme', name: 'Api Senja', description: 'Gradasi oranye-coral cerah energik.', price: 280, previewClass: 'bg-gradient-to-r from-orange-50 via-rose-50 to-amber-50 dark:from-orange-950/60 dark:via-rose-950/40 dark:to-amber-950/40', accentHex: '#F97316' },
  { id: 'prof_ice', slot: 'profile_theme', name: 'Es Kristal', description: 'Sejuk, jernih, dan super modern.', price: 240, previewClass: 'bg-gradient-to-r from-cyan-50 via-sky-50 to-indigo-50 dark:from-cyan-950/60 dark:via-sky-950/50 dark:to-indigo-950/50', accentHex: '#06B6D4' },
  { id: 'prof_coffee', slot: 'profile_theme', name: 'Kopi Hangat', description: 'Nuansa krem-cokelat estetik & nyaman.', price: 210, previewClass: 'bg-gradient-to-r from-stone-100 via-amber-50/70 to-white dark:from-stone-900 dark:via-amber-950/30 dark:to-slate-900', accentHex: '#B45309' },
  { id: 'prof_pastel', slot: 'profile_theme', name: 'Pelangi Pastel', description: 'Perpaduan warna pastel ceria & elegan.', price: 360, previewClass: 'bg-gradient-to-r from-pink-50 via-yellow-50 to-cyan-50 dark:from-pink-950/50 dark:via-indigo-950/50 dark:to-cyan-950/50', accentHex: '#EC4899' },
  { id: 'prof_midnight', slot: 'profile_theme', name: 'Midnight Neon', description: 'Kartu gelap elegan dengan aksen biru-ungu.', price: 420, previewClass: 'bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 text-white', accentHex: '#6366F1' },
  { id: 'prof_carbon', slot: 'profile_theme', name: 'Karbon Pro', description: 'Gaya minimalis sporty hitam-emas.', price: 450, previewClass: 'bg-gradient-to-r from-neutral-900 via-zinc-900 to-amber-950 text-amber-100', accentHex: '#FACC15' },
  { id: 'prof_mint_static', slot: 'profile_theme', name: 'Mint Segar', description: 'Hijau mint cerah dan rapi.', price: 165, previewClass: 'bg-gradient-to-r from-teal-50 via-emerald-50 to-white dark:from-teal-950/60 dark:via-emerald-950/40 dark:to-slate-900', accentHex: '#14B8A6' },
  { id: 'prof_lavender', slot: 'profile_theme', name: 'Lavender Soft', description: 'Ungu pastel manis bergaya estetik.', price: 175, previewClass: 'bg-gradient-to-r from-violet-50 via-purple-50 to-white dark:from-violet-950/60 dark:via-purple-950/40 dark:to-slate-900', accentHex: '#8B5CF6' },
  { id: 'prof_peach', slot: 'profile_theme', name: 'Peach Cream', description: 'Nuansa persik hangat bersahabat.', price: 190, previewClass: 'bg-gradient-to-r from-orange-50 via-amber-50 to-rose-50 dark:from-orange-950/50 dark:via-amber-950/30 dark:to-rose-950/40', accentHex: '#FB923C' },
  { id: 'prof_slate', slot: 'profile_theme', name: 'Slate Minimal', description: 'Abu-biru modern bersih & profesional.', price: 140, previewClass: 'bg-gradient-to-r from-slate-100 via-slate-50 to-blue-50 dark:from-slate-800 dark:via-slate-900 dark:to-blue-950/50', accentHex: '#475569' },
  { id: 'prof_ruby_dark', slot: 'profile_theme', name: 'Ruby Night', description: 'Kartu merah gelap dramatis & berani.', price: 370, previewClass: 'bg-gradient-to-r from-rose-950 via-red-950 to-slate-950 text-rose-100', accentHex: '#E11D48' },
  { id: 'prof_forest_dark', slot: 'profile_theme', name: 'Dark Forest', description: 'Hijau gelap mewah untuk pecinta alam.', price: 340, previewClass: 'bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-950 text-emerald-100', accentHex: '#059669' },
  { id: 'prof_deep_sea', slot: 'profile_theme', name: 'Abyss Blue', description: 'Biru laut dalam elegan beraksen cyan.', price: 390, previewClass: 'bg-gradient-to-r from-slate-950 via-sky-950 to-blue-950 text-sky-100', accentHex: '#0284C7' },
  { id: 'prof_matcha', slot: 'profile_theme', name: 'Matcha Latte', description: 'Nuansa hijau-krem tenang bergaya kafe.', price: 215, previewClass: 'bg-gradient-to-r from-lime-50 via-emerald-50 to-stone-50 dark:from-lime-950/40 dark:via-emerald-950/40 dark:to-stone-900', accentHex: '#65A30D' },
  { id: 'prof_berry', slot: 'profile_theme', name: 'Berry Velvet', description: 'Fuchsia-plum pekat elegan di malam hari.', price: 355, previewClass: 'bg-gradient-to-r from-fuchsia-950 via-purple-950 to-slate-950 text-fuchsia-100', accentHex: '#C026D3' },
  { id: 'prof_obsidian', slot: 'profile_theme', name: 'Obsidian Luxe', description: 'Hitam legam bersih dengan aura premium.', price: 480, previewClass: 'bg-gradient-to-r from-zinc-950 via-neutral-900 to-zinc-950 text-yellow-200', accentHex: '#FACC15' },
  // Animated Profile Themes (16)
  { id: 'prof_anim_aurora', slot: 'profile_theme', name: 'Aurora Borealis', description: 'Gradasi aurora mengalir lembut di kartu profil.', price: 520, previewClass: 'cos-prof-aurora', accentHex: '#22D3EE', isAnimated: true },
  { id: 'prof_anim_cosmic', slot: 'profile_theme', name: 'Cosmic Nebula', description: 'Latar galaksi bergerak gelap elegan.', price: 620, previewClass: 'cos-prof-cosmic', accentHex: '#A855F7', isAnimated: true },
  { id: 'prof_anim_holo', slot: 'profile_theme', name: 'Holo Shimmer', description: 'Warna hologram berkilau modern.', price: 580, previewClass: 'cos-prof-holo', accentHex: '#EC4899', isAnimated: true },
  { id: 'prof_anim_sunset', slot: 'profile_theme', name: 'Sunset Wave', description: 'Ombak warna senja hangat yang hidup.', price: 540, previewClass: 'cos-prof-sunset', accentHex: '#F97316', isAnimated: true },
  { id: 'prof_anim_matrix', slot: 'profile_theme', name: 'Cyber Matrix', description: 'Aliran hijau neon khas pro player.', price: 640, previewClass: 'cos-prof-matrix', accentHex: '#10B981', isAnimated: true },
  { id: 'prof_anim_sakura', slot: 'profile_theme', name: 'Sakura Breeze', description: 'Nuansa pastel merah muda bergerak lembut.', price: 560, previewClass: 'cos-prof-sakura', accentHex: '#F472B6', isAnimated: true },
  { id: 'prof_anim_gold', slot: 'profile_theme', name: 'Gold Prestige', description: 'Kartu hitam-emas berkilau eksklusif.', price: 760, previewClass: 'cos-prof-gold', accentHex: '#FACC15', isAnimated: true },
  { id: 'prof_anim_ice', slot: 'profile_theme', name: 'Ice Prism', description: 'Kilauan es biru kristal yang dinamis.', price: 590, previewClass: 'cos-prof-ice', accentHex: '#38BDF8', isAnimated: true },
  { id: 'prof_anim_ocean', slot: 'profile_theme', name: 'Ocean Drift', description: 'Aliran biru samudra dalam bergerak halus.', price: 610, previewClass: 'cos-prof-ocean', accentHex: '#0284C7', isAnimated: true },
  { id: 'prof_anim_neon_violet', slot: 'profile_theme', name: 'Neon Violet', description: 'Gradasi ungu-magenta hidup memukau.', price: 660, previewClass: 'cos-prof-neon-violet', accentHex: '#A855F7', isAnimated: true },
  { id: 'prof_anim_emerald_glow', slot: 'profile_theme', name: 'Emerald Glow', description: 'Latar zamrud gelap berkilau lembut.', price: 600, previewClass: 'cos-prof-emerald-glow', accentHex: '#10B981', isAnimated: true },
  { id: 'prof_anim_crimson', slot: 'profile_theme', name: 'Crimson Flame', description: 'Merah menyala elegan bergerak dramatis.', price: 680, previewClass: 'cos-prof-crimson', accentHex: '#E11D48', isAnimated: true },
  { id: 'prof_anim_mint', slot: 'profile_theme', name: 'Mint Breeze', description: 'Nuansa mint pastel mengalir segar.', price: 530, previewClass: 'cos-prof-mint', accentHex: '#14B8A6', isAnimated: true },
  { id: 'prof_anim_royal', slot: 'profile_theme', name: 'Royal Crown', description: 'Biru-emas kerajaan bergerak mewah.', price: 790, previewClass: 'cos-prof-royal', accentHex: '#FACC15', isAnimated: true },
  { id: 'prof_anim_cyber_pink', slot: 'profile_theme', name: 'Cyber Pink Wave', description: 'Atmosfer neon malam Tokyo bergerak.', price: 710, previewClass: 'cos-prof-cyber-pink', accentHex: '#EC4899', isAnimated: true },
  { id: 'prof_anim_champagne', slot: 'profile_theme', name: 'Champagne Glow', description: 'Kilau krem-emas lembut penuh pesona.', price: 570, previewClass: 'cos-prof-champagne', accentHex: '#F59E0B', isAnimated: true },

  // Chat Badges (30 static + 20 animated = 50)
  { id: 'badge_none', slot: 'chat_badge', name: 'Tanpa Badge', description: 'Tampilan nama polos di obrolan.', price: 0, previewClass: 'bg-slate-100 text-slate-600', accentHex: '#94A3B8', badgeText: '' },
  { id: 'badge_kilat', slot: 'chat_badge', name: 'Badge Kilat', description: 'Penanda pemain super cepat.', price: 140, previewClass: 'bg-[#2563EB] text-[#FACC15]', accentHex: '#2563EB', badgeText: 'KILAT' },
  { id: 'badge_jenius', slot: 'chat_badge', name: 'Badge Jenius', description: 'Tampil cerdas di ruang obrolan.', price: 220, previewClass: 'bg-[#A855F7] text-white', accentHex: '#A855F7', badgeText: 'JENIUS' },
  { id: 'badge_kontributor', slot: 'chat_badge', name: 'Badge Kontributor', description: 'Untuk pembuat soal komunitas terpilih.', price: 300, previewClass: 'bg-emerald-600 text-white', accentHex: '#059669', badgeText: 'KONTRIBUTOR' },
  { id: 'badge_mvp', slot: 'chat_badge', name: 'Badge MVP', description: 'Pemain paling berpengaruh di room.', price: 340, previewClass: 'bg-rose-600 text-white', accentHex: '#E11D48', badgeText: 'MVP' },
  { id: 'badge_juara', slot: 'chat_badge', name: 'Badge Juara', description: 'Mental pemenang sejati.', price: 320, previewClass: 'bg-amber-500 text-[#111827]', accentHex: '#F59E0B', badgeText: 'JUARA' },
  { id: 'badge_pro', slot: 'chat_badge', name: 'Badge PRO', description: 'Status pemain berpengalaman.', price: 280, previewClass: 'bg-slate-900 text-cyan-300 border border-cyan-400/50', accentHex: '#06B6D4', badgeText: 'PRO' },
  { id: 'badge_onfire', slot: 'chat_badge', name: 'Badge On Fire', description: 'Selalu panas di setiap ronde!', price: 260, previewClass: 'bg-gradient-to-r from-orange-500 to-red-600 text-white', accentHex: '#F97316', badgeText: 'ON FIRE' },
  { id: 'badge_sultan', slot: 'chat_badge', name: 'Badge Kolektor', description: 'Kolektor koin murni dari bermain!', price: 450, previewClass: 'bg-[#FACC15] text-[#111827]', accentHex: '#FACC15', badgeText: 'KOLEKTOR' },
  { id: 'badge_legend', slot: 'chat_badge', name: 'Badge Legend', description: 'Nama yang disegani di leaderboard.', price: 580, previewClass: 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-[#111827]', accentHex: '#F59E0B', badgeText: 'LEGEND' },
  { id: 'badge_master', slot: 'chat_badge', name: 'Badge Master', description: 'Penguasa semua mode kuis.', price: 520, previewClass: 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white', accentHex: '#6366F1', badgeText: 'MASTER' },
  { id: 'badge_boss', slot: 'chat_badge', name: 'Badge Boss', description: 'Aura pemimpin yang tak tertandingi.', price: 500, previewClass: 'bg-neutral-950 text-[#FACC15]', accentHex: '#111827', badgeText: 'BOSS' },
  { id: 'badge_sultan_max', slot: 'chat_badge', name: 'Badge Sultan', description: 'Gelar bergengsi para penabung koin.', price: 750, previewClass: 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950', accentHex: '#FACC15', badgeText: 'SULTAN' },
  { id: 'badge_idola', slot: 'chat_badge', name: 'Badge Idola', description: 'Favorit semua pemain di chat!', price: 360, previewClass: 'bg-gradient-to-r from-pink-500 to-rose-500 text-white', accentHex: '#EC4899', badgeText: 'IDOLA' },
  { id: 'badge_detektif', slot: 'chat_badge', name: 'Badge Detektif', description: 'Jago bongkar soal jebakan.', price: 290, previewClass: 'bg-teal-700 text-white', accentHex: '#0F766E', badgeText: 'DETEKTIF' },
  { id: 'badge_star', slot: 'chat_badge', name: 'Badge Bintang', description: 'Selalu bersinar di layar TV.', price: 310, previewClass: 'bg-sky-500 text-white', accentHex: '#0EA5E9', badgeText: 'BINTANG' },
  { id: 'badge_santai', slot: 'chat_badge', name: 'Badge Santai', description: 'Main santai tapi tetap jago.', price: 110, previewClass: 'bg-teal-100 text-teal-800 border border-teal-300', accentHex: '#14B8A6', badgeText: 'SANTAI' },
  { id: 'badge_sniper', slot: 'chat_badge', name: 'Badge Sniper', description: 'Akurasi jawaban selalu tepat sasaran.', price: 270, previewClass: 'bg-slate-800 text-lime-300 border border-lime-400/50', accentHex: '#84CC16', badgeText: 'SNIPER' },
  { id: 'badge_host_fav', slot: 'chat_badge', name: 'Badge Host', description: 'Pengendali seru di setiap sesi keluarga.', price: 240, previewClass: 'bg-blue-700 text-white', accentHex: '#1D4ED8', badgeText: 'HOST' },
  { id: 'badge_rookie', slot: 'chat_badge', name: 'Badge Rookie', description: 'Pendatang baru penuh potensi.', price: 90, previewClass: 'bg-emerald-100 text-emerald-800 border border-emerald-300', accentHex: '#10B981', badgeText: 'ROOKIE' },
  { id: 'badge_veteran', slot: 'chat_badge', name: 'Badge Veteran', description: 'Pemain senior segudang pengalaman.', price: 380, previewClass: 'bg-stone-800 text-amber-300 border border-amber-400/40', accentHex: '#D97706', badgeText: 'VETERAN' },
  { id: 'badge_ace', slot: 'chat_badge', name: 'Badge ACE', description: 'Kartu as kemenangan tim.', price: 350, previewClass: 'bg-gradient-to-r from-red-600 to-rose-500 text-white', accentHex: '#DC2626', badgeText: 'ACE' },
  { id: 'badge_ninja', slot: 'chat_badge', name: 'Badge Ninja', description: 'Pencet bel super cepat tanpa suara.', price: 330, previewClass: 'bg-zinc-900 text-fuchsia-300 border border-fuchsia-500/40', accentHex: '#D946EF', badgeText: 'NINJA' },
  { id: 'badge_otak', slot: 'chat_badge', name: 'Badge Otak Encer', description: 'Jawaban cepat & selalu tepat.', price: 295, previewClass: 'bg-violet-600 text-white', accentHex: '#7C3AED', badgeText: 'ENCER' },
  { id: 'badge_hebat', slot: 'chat_badge', name: 'Badge Hebat', description: 'Pujian singkat untuk performa mantap.', price: 150, previewClass: 'bg-cyan-600 text-white', accentHex: '#0891B2', badgeText: 'HEBAT' },
  { id: 'badge_wibu', slot: 'chat_badge', name: 'Badge Otaku', description: 'Untuk penggemar pop culture & anime.', price: 210, previewClass: 'bg-pink-100 text-pink-700 border border-pink-300', accentHex: '#EC4899', badgeText: 'OTAKU' },
  { id: 'badge_gamer', slot: 'chat_badge', name: 'Badge Gamer', description: 'Jiwa kompetitif di semua mini game.', price: 250, previewClass: 'bg-indigo-900 text-cyan-300 border border-cyan-400/50', accentHex: '#38BDF8', badgeText: 'GAMER' },
  { id: 'badge_keluarga', slot: 'chat_badge', name: 'Bintang Keluarga', description: 'Juara tawa di ruang tamu.', price: 230, previewClass: 'bg-gradient-to-r from-amber-400 to-pink-500 text-white', accentHex: '#F59E0B', badgeText: 'KELUARGA' },
  { id: 'badge_captain', slot: 'chat_badge', name: 'Badge Kapten', description: 'Pemimpin tim yang solid.', price: 345, previewClass: 'bg-sky-700 text-yellow-300', accentHex: '#0369A1', badgeText: 'KAPTEN' },
  { id: 'badge_kocak', slot: 'chat_badge', name: 'Badge Kocak', description: 'Paling sering bikin room ketawa.', price: 180, previewClass: 'bg-orange-400 text-slate-950', accentHex: '#FB923C', badgeText: 'KOCAK' },
  // Animated Chat Badges (20)
  { id: 'badge_anim_vip', slot: 'chat_badge', name: 'VIP Glow', description: 'Badge emas berkilau bergerak eksklusif.', price: 580, previewClass: 'cos-badge-anim cos-badge-vip', accentHex: '#FACC15', badgeText: 'VIP', isAnimated: true },
  { id: 'badge_anim_rgb', slot: 'chat_badge', name: 'RGB PRO', description: 'Gradasi RGB mengalir cepat ala esports.', price: 680, previewClass: 'cos-badge-anim cos-badge-rgb', accentHex: '#EC4899', badgeText: 'RGB PRO', isAnimated: true },
  { id: 'badge_anim_mythic', slot: 'chat_badge', name: 'MYTHIC', description: 'Aura ungu-pink menyala langka.', price: 760, previewClass: 'cos-badge-anim cos-badge-mythic', accentHex: '#A855F7', badgeText: 'MYTHIC', isAnimated: true },
  { id: 'badge_anim_fire', slot: 'chat_badge', name: 'API DEWA', description: 'Kilauan api merah-kuning membara.', price: 640, previewClass: 'cos-badge-anim cos-badge-fire', accentHex: '#F97316', badgeText: 'API DEWA', isAnimated: true },
  { id: 'badge_anim_thunder', slot: 'chat_badge', name: 'PETIR', description: 'Efek kilatan listrik biru hidup.', price: 690, previewClass: 'cos-badge-anim cos-badge-thunder', accentHex: '#38BDF8', badgeText: 'PETIR', isAnimated: true },
  { id: 'badge_anim_aura', slot: 'chat_badge', name: 'AURA', description: 'Kilau cyan-indigo berkelas.', price: 620, previewClass: 'cos-badge-anim cos-badge-aura', accentHex: '#06B6D4', badgeText: 'AURA', isAnimated: true },
  { id: 'badge_anim_galaxy', slot: 'chat_badge', name: 'GALAXY', description: 'Shimmer nebula biru-ungu kosmik.', price: 740, previewClass: 'cos-badge-anim cos-badge-galaxy', accentHex: '#7E22CE', badgeText: 'GALAXY', isAnimated: true },
  { id: 'badge_anim_diamond', slot: 'chat_badge', name: 'DIAMOND', description: 'Pantulan berlian putih-biru tajam.', price: 820, previewClass: 'cos-badge-anim cos-badge-diamond', accentHex: '#7DD3FC', badgeText: 'DIAMOND', isAnimated: true },
  { id: 'badge_anim_champs', slot: 'chat_badge', name: 'CHAMPS', description: 'Badge juara dengan sapuan kilau emas.', price: 710, previewClass: 'cos-badge-anim cos-badge-champs', accentHex: '#F59E0B', badgeText: 'CHAMPS', isAnimated: true },
  { id: 'badge_anim_godlike', slot: 'chat_badge', name: 'GODLIKE', description: 'Badge legendaris efek neon paling langka.', price: 950, previewClass: 'cos-badge-anim cos-badge-godlike', accentHex: '#FACC15', badgeText: 'GODLIKE', isAnimated: true },
  { id: 'badge_anim_cyber', slot: 'chat_badge', name: 'CYBER 2099', description: 'Neon cyan-magenta bergerak futuristik.', price: 660, previewClass: 'cos-badge-anim cos-badge-cyber', accentHex: '#06B6D4', badgeText: 'CYBER', isAnimated: true },
  { id: 'badge_anim_emerald', slot: 'chat_badge', name: 'EMERALD', description: 'Kilauan zamrud hijau berkelas.', price: 600, previewClass: 'cos-badge-anim cos-badge-emerald', accentHex: '#10B981', badgeText: 'EMERALD', isAnimated: true },
  { id: 'badge_anim_sakura', slot: 'chat_badge', name: 'SAKURA', description: 'Shimmer kelopak pink lembut & manis.', price: 590, previewClass: 'cos-badge-anim cos-badge-sakura', accentHex: '#F472B6', badgeText: 'SAKURA', isAnimated: true },
  { id: 'badge_anim_obsidian', slot: 'chat_badge', name: 'OBSIDIAN', description: 'Hitam legam disapu cahaya emas.', price: 780, previewClass: 'cos-badge-anim cos-badge-obsidian', accentHex: '#FACC15', badgeText: 'OBSIDIAN', isAnimated: true },
  { id: 'badge_anim_plasma', slot: 'chat_badge', name: 'PLASMA', description: 'Energi plasma ungu-biru hidup.', price: 730, previewClass: 'cos-badge-anim cos-badge-plasma', accentHex: '#7C3AED', badgeText: 'PLASMA', isAnimated: true },
  { id: 'badge_anim_lava', slot: 'chat_badge', name: 'MAGMA', description: 'Merah magma panas mengalir terang.', price: 700, previewClass: 'cos-badge-anim cos-badge-lava', accentHex: '#DC2626', badgeText: 'MAGMA', isAnimated: true },
  { id: 'badge_anim_ice', slot: 'chat_badge', name: 'FROST', description: 'Kilauan kristal es biru super dingin.', price: 650, previewClass: 'cos-badge-anim cos-badge-ice', accentHex: '#38BDF8', badgeText: 'FROST', isAnimated: true },
  { id: 'badge_anim_toxic', slot: 'chat_badge', name: 'TOXIC', description: 'Neon hijau lime menyala tajam.', price: 670, previewClass: 'cos-badge-anim cos-badge-toxic', accentHex: '#84CC16', badgeText: 'TOXIC', isAnimated: true },
  { id: 'badge_anim_royal', slot: 'chat_badge', name: 'ROYAL', description: 'Biru-emas kerajaan bergerak elegan.', price: 790, previewClass: 'cos-badge-anim cos-badge-royal', accentHex: '#2563EB', badgeText: 'ROYAL', isAnimated: true },
  { id: 'badge_anim_phoenix', slot: 'chat_badge', name: 'PHOENIX', description: 'Badge api emas legendaris berkobar.', price: 920, previewClass: 'cos-badge-anim cos-badge-phoenix', accentHex: '#F59E0B', badgeText: 'PHOENIX', isAnimated: true },
];

export interface CosmeticWallet {
  coins: number;
  ownedIds: string[];
  equipped: Record<CosmeticSlot, string>;
  customBadge?: CustomBadgeConfig | null;
}

const COSMETICS_KEY = 'hah_cosmetics_v1';

export function createDefaultWallet(): CosmeticWallet {
  return {
    coins: 200, // Starter welcome coins earned purely in-game
    ownedIds: ['frame_default', 'tv_default', 'prof_default', 'badge_none'],
    equipped: {
      frame: 'frame_default',
      tv_theme: 'tv_default',
      profile_theme: 'prof_default',
      chat_badge: 'badge_none',
    },
    customBadge: null,
  };
}

export function loadCosmeticWallet(): CosmeticWallet {
  if (typeof window === 'undefined') return createDefaultWallet();
  try {
    const raw = window.localStorage.getItem(COSMETICS_KEY);
    if (!raw) return createDefaultWallet();
    const parsed = JSON.parse(raw) as Partial<CosmeticWallet>;
    const base = createDefaultWallet();
    return {
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : base.coins,
      ownedIds: Array.isArray(parsed.ownedIds)
        ? Array.from(new Set([...base.ownedIds, ...parsed.ownedIds]))
        : base.ownedIds,
      equipped: {
        ...base.equipped,
        ...(parsed.equipped || {}),
      },
      customBadge:
        parsed.customBadge && typeof parsed.customBadge.text === 'string'
          ? {
              text: parsed.customBadge.text.slice(0, 14),
              bgHex: /^#[0-9a-fA-F]{6}$/.test(parsed.customBadge.bgHex || '')
                ? parsed.customBadge.bgHex
                : '#111827',
              textHex: /^#[0-9a-fA-F]{6}$/.test(parsed.customBadge.textHex || '')
                ? parsed.customBadge.textHex
                : '#FACC15',
              animation: normalizeCustomBadgeAnimation(parsed.customBadge.animation),
            }
          : null,
    };
  } catch {
    return createDefaultWallet();
  }
}

export function saveCosmeticWallet(wallet: CosmeticWallet): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COSMETICS_KEY, JSON.stringify(wallet));
  } catch {
    // ignore quota error
  }
}

export function calculateCoinsEarned(correctCount: number, totalQuestions: number, isNewBest = false): number {
  const safeCorrect = Math.max(0, Math.floor(correctCount));
  const safeTotal = Math.max(1, Math.floor(totalQuestions));
  const accuracyBonus = safeCorrect / safeTotal >= 0.8 ? 20 : 0;
  const bestBonus = isNewBest ? 30 : 0;
  return 10 + safeCorrect * 5 + accuracyBonus + bestBonus;
}

export function getAllCosmetics(extraCatalog: CosmeticItem[] = []): CosmeticItem[] {
  const seen = new Set<string>();
  const out: CosmeticItem[] = [];
  for (const item of [...COSMETIC_CATALOG, ...extraCatalog]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export function buyCosmeticItem(
  wallet: CosmeticWallet,
  itemId: string,
  extraCatalog: CosmeticItem[] = []
): { ok: boolean; reason?: string; wallet: CosmeticWallet } {
  const item = getAllCosmetics(extraCatalog).find((c) => c.id === itemId);
  if (!item) return { ok: false, reason: 'Item tidak ditemukan.', wallet };
  if (wallet.ownedIds.includes(item.id)) return { ok: false, reason: 'Item sudah dimiliki.', wallet };
  if (wallet.coins < item.price) return { ok: false, reason: 'Koin belum cukup.', wallet };
  return {
    ok: true,
    wallet: {
      ...wallet,
      coins: wallet.coins - item.price,
      ownedIds: [...wallet.ownedIds, item.id],
      equipped: { ...wallet.equipped, [item.slot]: item.id },
    },
  };
}

export function buyCustomBadge(
  wallet: CosmeticWallet,
  draft: CustomBadgeConfig
): { ok: boolean; reason?: string; wallet: CosmeticWallet } {
  const cleanText = draft.text.replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 14);
  if (cleanText.length < 2) {
    return { ok: false, reason: 'Teks badge custom minimal 2 karakter.', wallet };
  }
  if (wallet.coins < CUSTOM_BADGE_PRICE) {
    return { ok: false, reason: `Koin belum cukup (butuh ${CUSTOM_BADGE_PRICE.toLocaleString('id-ID')} koin).`, wallet };
  }
  const safeBg = /^#[0-9a-fA-F]{6}$/.test(draft.bgHex) ? draft.bgHex : '#111827';
  const safeTxt = /^#[0-9a-fA-F]{6}$/.test(draft.textHex) ? draft.textHex : '#FACC15';
  const safeAnim = normalizeCustomBadgeAnimation(draft.animation);
  const ownedIds = Array.from(new Set([...wallet.ownedIds, CUSTOM_BADGE_ID]));
  return {
    ok: true,
    wallet: {
      ...wallet,
      coins: wallet.coins - CUSTOM_BADGE_PRICE,
      ownedIds,
      equipped: { ...wallet.equipped, chat_badge: CUSTOM_BADGE_ID },
      customBadge: { text: cleanText, bgHex: safeBg, textHex: safeTxt, animation: safeAnim },
    },
  };
}

export function equipCosmeticItem(
  wallet: CosmeticWallet,
  itemId: string,
  extraCatalog: CosmeticItem[] = []
): CosmeticWallet {
  if (itemId === CUSTOM_BADGE_ID && wallet.customBadge) {
    return { ...wallet, equipped: { ...wallet.equipped, chat_badge: CUSTOM_BADGE_ID } };
  }
  const item = getAllCosmetics(extraCatalog).find((c) => c.id === itemId);
  if (!item || !wallet.ownedIds.includes(item.id)) return wallet;
  return {
    ...wallet,
    equipped: {
      ...wallet.equipped,
      [item.slot]: item.id,
    },
  };
}

export function getCosmeticById(
  id: string | undefined,
  extraCatalog: CosmeticItem[] = []
): CosmeticItem | undefined {
  if (!id) return undefined;
  return getAllCosmetics(extraCatalog).find((c) => c.id === id);
}

// ---------------------------------------------------------------------------
// #4 Latihan Cerdas / Review Salah (Spaced Repetition)
// ---------------------------------------------------------------------------
export interface WrongQuestionRecord {
  questionId: string;
  category: CategoryId;
  missCount: number;
  streakCorrect: number;
  lastMissedAtMs: number;
  nextReviewAtMs: number;
}

export interface SmartReviewState {
  records: Record<string, WrongQuestionRecord>;
  categoryStats: Record<string, { answered: number; correct: number; totalTimeUsedMs: number; fastestMs: number }>;
}

const SMART_REVIEW_KEY = 'hah_smart_review_v1';

export function createEmptySmartReview(): SmartReviewState {
  return { records: {}, categoryStats: {} };
}

export function loadSmartReview(): SmartReviewState {
  if (typeof window === 'undefined') return createEmptySmartReview();
  try {
    const raw = window.localStorage.getItem(SMART_REVIEW_KEY);
    if (!raw) return createEmptySmartReview();
    const parsed = JSON.parse(raw) as Partial<SmartReviewState>;
    return {
      records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
      categoryStats:
        parsed.categoryStats && typeof parsed.categoryStats === 'object' ? parsed.categoryStats : {},
    };
  } catch {
    return createEmptySmartReview();
  }
}

export function saveSmartReview(state: SmartReviewState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SMART_REVIEW_KEY, JSON.stringify(state));
  } catch {
    // ignore quota error
  }
}

export function applyAnswersToSmartReview(
  prev: SmartReviewState,
  answers: AnswerResult[],
  nowMs = Date.now()
): SmartReviewState {
  const nextRecords: Record<string, WrongQuestionRecord> = { ...prev.records };
  const nextCatStats: SmartReviewState['categoryStats'] = { ...prev.categoryStats };

  for (const ans of answers) {
    const catKey = ans.category || 'umum';
    const currentCat = nextCatStats[catKey] || {
      answered: 0,
      correct: 0,
      totalTimeUsedMs: 0,
      fastestMs: 999999,
    };
    const usedMs = Math.max(200, Math.round((ans.timeLimit - ans.remainingTime) * 1000));
    nextCatStats[catKey] = {
      answered: currentCat.answered + 1,
      correct: currentCat.correct + (ans.isCorrect ? 1 : 0),
      totalTimeUsedMs: currentCat.totalTimeUsedMs + usedMs,
      fastestMs: ans.isCorrect ? Math.min(currentCat.fastestMs, usedMs) : currentCat.fastestMs,
    };

    if (!ans.isCorrect) {
      const existing = nextRecords[ans.questionId];
      nextRecords[ans.questionId] = {
        questionId: ans.questionId,
        category: ans.category,
        missCount: (existing?.missCount || 0) + 1,
        streakCorrect: 0,
        lastMissedAtMs: nowMs,
        nextReviewAtMs: nowMs, // immediately due
      };
    } else if (nextRecords[ans.questionId]) {
      const existing = nextRecords[ans.questionId];
      const newStreak = existing.streakCorrect + 1;
      if (newStreak >= 2) {
        delete nextRecords[ans.questionId]; // mastered after 2 consecutive correct reviews!
      } else {
        nextRecords[ans.questionId] = {
          ...existing,
          streakCorrect: newStreak,
          nextReviewAtMs: nowMs + 6 * 60 * 60 * 1000, // 6 hours spaced repetition
        };
      }
    }
  }

  return {
    records: nextRecords,
    categoryStats: nextCatStats,
  };
}

export function getDueReviewQuestionIds(state: SmartReviewState, limitCount = 15): string[] {
  return Object.values(state.records)
    .sort((a, b) => {
      if (b.missCount !== a.missCount) return b.missCount - a.missCount;
      return a.lastMissedAtMs - b.lastMissedAtMs;
    })
    .slice(0, Math.max(1, limitCount))
    .map((r) => r.questionId);
}

// ---------------------------------------------------------------------------
// #9 Deep Profile Stats
// ---------------------------------------------------------------------------
export interface CategoryAccuracyRow {
  category: string;
  answered: number;
  correct: number;
  accuracy: number;
  fastestSec: number | null;
}

export function computeCategoryAccuracyStats(
  review: SmartReviewState,
  progress?: Pick<PlayerProgress, 'history'>
): CategoryAccuracyRow[] {
  const rows: CategoryAccuracyRow[] = [];
  const seen = new Set<string>();

  for (const [category, s] of Object.entries(review.categoryStats)) {
    if (s.answered <= 0) continue;
    seen.add(category);
    rows.push({
      category,
      answered: s.answered,
      correct: s.correct,
      accuracy: Math.round((s.correct / s.answered) * 100),
      fastestSec: s.fastestMs < 999999 ? Number((s.fastestMs / 1000).toFixed(1)) : null,
    });
  }

  // Fallback enrichment from history when smart review doesn't yet have per-question logs
  if (progress?.history && progress.history.length > 0) {
    const agg = new Map<string, { answered: number; correct: number }>();
    for (const h of progress.history) {
      const cat = h.category && h.category !== 'semua' ? h.category : 'umum';
      if (seen.has(cat)) continue;
      const cur = agg.get(cat) || { answered: 0, correct: 0 };
      cur.answered += h.totalQuestions;
      cur.correct += h.correctCount;
      agg.set(cat, cur);
    }
    for (const [category, s] of agg.entries()) {
      if (s.answered <= 0) continue;
      rows.push({
        category,
        answered: s.answered,
        correct: s.correct,
        accuracy: Math.round((s.correct / s.answered) * 100),
        fastestSec: null,
      });
    }
  }

  return rows.sort((a, b) => b.accuracy - a.accuracy || b.answered - a.answered);
}

// ---------------------------------------------------------------------------
// #8 Kartu Hasil "Share ke Story" (PNG 9:16 - 1080x1920)
// ---------------------------------------------------------------------------
export function renderStoryCardCanvas(
  canvas: HTMLCanvasElement,
  params: {
    summary: GameSessionSummary;
    playerName: string;
    level: number;
    titleLabel?: string;
    rankLabel?: string;
  }
): void {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(0.5, '#1E3A8A');
  grad.addColorStop(1, '#581C87');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Decorative circles
  ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
  ctx.beginPath();
  ctx.arc(920, 220, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 92, 138, 0.18)';
  ctx.beginPath();
  ctx.arc(140, 1680, 280, 0, Math.PI * 2);
  ctx.fill();

  // Brand badge
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.roundRect(350, 130, 380, 108, 28);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = '800 68px Poppins, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HAH?!', W / 2, 208);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 32px Inter, sans-serif';
  ctx.fillText('THINK. GUESS. WHAT?!', W / 2, 305);

  // Main card container
  ctx.fillStyle = 'rgba(17, 24, 39, 0.88)';
  ctx.beginPath();
  ctx.roundRect(80, 370, 920, 1180, 48);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Player avatar circle
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.arc(W / 2, 540, 104, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 8;
  ctx.stroke();

  const initials = (params.playerName || 'P')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 76px Poppins, sans-serif';
  ctx.fillText(initials || 'H', W / 2, 566);

  // Name & Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px Poppins, sans-serif';
  ctx.fillText((params.playerName || 'Pemain').slice(0, 22), W / 2, 725);

  ctx.fillStyle = '#FACC15';
  ctx.font = '700 32px Inter, sans-serif';
  const badgeStr = params.titleLabel
    ? `Level ${params.level} · ${params.titleLabel}`
    : `Level ${params.level} · ${params.rankLabel || 'Penakluk Kuis'}`;
  ctx.fillText(badgeStr, W / 2, 782);

  // Mode pill
  ctx.fillStyle = '#A855F7';
  ctx.beginPath();
  ctx.roundRect(270, 835, 540, 74, 24);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px Inter, sans-serif';
  ctx.fillText(`MODE: ${params.summary.mode.toUpperCase()}`, W / 2, 884);

  // Score hero box
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.roundRect(140, 960, 800, 260, 36);
  ctx.fill();
  ctx.fillStyle = '#DBEAFE';
  ctx.font = '700 32px Inter, sans-serif';
  ctx.fillText('TOTAL SKOR', W / 2, 1028);
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 128px Poppins, sans-serif';
  ctx.fillText(params.summary.score.toLocaleString('id-ID'), W / 2, 1168);

  // 3 stats grid
  const stats = [
    { label: 'BENAR', value: `${params.summary.correctCount}/${params.summary.totalQuestions}` },
    { label: 'AKURASI', value: `${params.summary.accuracy}%` },
    { label: 'COMBO', value: `${params.summary.maxCombo}x` },
  ];
  stats.forEach((st, i) => {
    const x = 140 + i * 276;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(x, 1270, 248, 170, 28);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 26px Inter, sans-serif';
    ctx.fillText(st.label, x + 124, 1326);
    ctx.fillStyle = i === 2 ? '#FF5C8A' : '#FFFFFF';
    ctx.font = '800 54px Poppins, sans-serif';
    ctx.fillText(st.value, x + 124, 1396);
  });

  // Footer CTA
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 42px Poppins, sans-serif';
  ctx.fillText('Berani kalahin skorku?', W / 2, 1665);
  ctx.fillStyle = '#FACC15';
  ctx.font = '600 32px Inter, sans-serif';
  ctx.fillText('Main sekarang di HAH?! Quiz & Arcade', W / 2, 1725);
}

// ---------------------------------------------------------------------------
// #10 Global Search Helper
// ---------------------------------------------------------------------------
export interface GlobalSearchItem {
  id: string;
  group: 'Halaman & Mode' | 'Atlas Nusantara' | 'Bank Soal';
  title: string;
  subtitle: string;
  route: string;
}

const STATIC_SEARCH_ROUTES: GlobalSearchItem[] = [
  { id: 'r_home', group: 'Halaman & Mode', title: 'Beranda', subtitle: 'Menu utama HAH?!', route: 'home' },
  { id: 'r_modes', group: 'Halaman & Mode', title: 'Mode Permainan', subtitle: 'Solo, Daily, Speed, Jebakan, Survival, Mix', route: 'modes' },
  { id: 'r_family', group: 'Halaman & Mode', title: 'Mode Keluarga TV', subtitle: 'TV + HP tanpa login, 12+ fitur keluarga', route: 'family' },
  { id: 'r_arcade', group: 'Halaman & Mode', title: 'HAH?! Arcade', subtitle: 'Mini-game multiplayer & turnamen', route: 'arcade' },
  { id: 'r_playroom', group: 'Halaman & Mode', title: 'Playroom TV + HP', subtitle: 'Stik HP & layar Smart TV', route: 'playroom' },
  { id: 'r_world', group: 'Halaman & Mode', title: 'World Challenge', subtitle: '195 negara, bendera & ibu kota dunia', route: 'world' },
  { id: 'r_nusantara', group: 'Halaman & Mode', title: 'Atlas Nusantara (38 Provinsi)', subtitle: 'Eksplorasi & kuis budaya Indonesia', route: 'nusantara' },
  { id: 'r_media', group: 'Halaman & Mode', title: 'Tebak Emoji, Siluet & Audio', subtitle: 'Kuis visual & melodi Web Audio', route: 'media_quiz' },
  { id: 'r_review', group: 'Halaman & Mode', title: 'Latihan Cerdas (Review Salah)', subtitle: 'Ulangi soal salah secara terarah', route: 'smart_review' },
  { id: 'r_shop', group: 'Halaman & Mode', title: 'Toko Koin & Kosmetik', subtitle: 'Bingkai avatar, tema TV, tema profil & badge custom', route: 'shop' },
  { id: 'r_creator', group: 'Halaman & Mode', title: 'Kirim Soal Komunitas', subtitle: 'Ajukan soal baru + moderasi admin', route: 'creator' },
  { id: 'r_friends', group: 'Halaman & Mode', title: 'Teman & Invite', subtitle: 'Cari teman & kirim undangan duel/party', route: 'friends' },
  { id: 'r_leaderboard', group: 'Halaman & Mode', title: 'Peringkat / Leaderboard', subtitle: 'Skor terbaik lokal & global', route: 'leaderboard' },
  { id: 'r_profile', group: 'Halaman & Mode', title: 'Profil & Statistik Mendalam', subtitle: 'Grafik akurasi, pencapaian & koin', route: 'profile' },
  { id: 'r_settings', group: 'Halaman & Mode', title: 'Pengaturan (Klasik/Modern & TV Rapi)', subtitle: 'Tema, ukuran teks, kontras, suara', route: 'settings' },
];

export function searchGlobalItems(
  query: string,
  questions: Question[] = [],
  limitPerGroup = 6
): GlobalSearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return STATIC_SEARCH_ROUTES.slice(0, 10);

  const routeHits = STATIC_SEARCH_ROUTES.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q)
  ).slice(0, limitPerGroup);

  const provinceHits: GlobalSearchItem[] = INDONESIA_PROVINCES.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.capital.toLowerCase().includes(q) ||
      p.traditionalFood.toLowerCase().includes(q) ||
      p.region.toLowerCase().includes(q)
  )
    .slice(0, limitPerGroup)
    .map((p) => ({
      id: `p_${p.id}`,
      group: 'Atlas Nusantara',
      title: `${p.name} (${p.capital})`,
      subtitle: `${p.region} · ${p.traditionalFood} · ${p.traditionalHouse}`,
      route: 'nusantara',
    }));

  const questionHits: GlobalSearchItem[] = questions
    .filter((item) => item.question.toLowerCase().includes(q))
    .slice(0, 5)
    .map((item) => ({
      id: `q_${item.id}`,
      group: 'Bank Soal',
      title: item.question.slice(0, 72) + (item.question.length > 72 ? '…' : ''),
      subtitle: `${item.category.toUpperCase()} · ${item.difficulty}`,
      route: 'bookmarks',
    }));

  return [...routeHits, ...provinceHits, ...questionHits];
}

// ---------------------------------------------------------------------------
// #12 Community Question Validator
// ---------------------------------------------------------------------------
export interface CommunityQuestionDraft {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  category: CategoryId;
  difficulty: 'mudah' | 'sedang' | 'sulit';
  formula?: string;
}

export function validateCommunityQuestion(draft: CommunityQuestionDraft): { valid: boolean; error?: string } {
  const q = draft.question.trim();
  if (q.length < 10 || q.length > 320) {
    return { valid: false, error: 'Pertanyaan harus 10–320 karakter.' };
  }
  const cleanOpts = draft.options.map((o) => o.trim());
  if (cleanOpts.some((o) => o.length < 1 || o.length > 140)) {
    return { valid: false, error: 'Semua 4 pilihan jawaban wajib diisi (maks. 140 karakter).' };
  }
  const uniqueOpts = new Set(cleanOpts.map((o) => o.toLowerCase()));
  if (uniqueOpts.size < 4) {
    return { valid: false, error: 'Keempat pilihan jawaban tidak boleh kembar.' };
  }
  if (![0, 1, 2, 3].includes(draft.correctIndex)) {
    return { valid: false, error: 'Pilih salah satu jawaban benar (A–D).' };
  }
  const exp = draft.explanation.trim();
  if (exp.length < 5 || exp.length > 360) {
    return { valid: false, error: 'Penjelasan harus 5–360 karakter.' };
  }
  if (draft.formula && draft.formula.trim().length > 140) {
    return { valid: false, error: 'Rumus opsional maksimal 140 karakter.' };
  }
  return { valid: true };
}
