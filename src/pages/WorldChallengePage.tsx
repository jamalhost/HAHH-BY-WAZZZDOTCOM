import React, { useMemo, useState } from 'react';
import { ArrowLeft, Compass, Flag, Globe, MapPin, Play, Search, Shuffle } from 'lucide-react';
import {
  Difficulty,
  WorldContinent,
  WorldCountry,
  WorldQuizKind,
  WorldSessionConfig,
} from '../types';
import { WORLD_CONTINENTS } from '../data/worldCountries';
import { filterCountries } from '../game/world';
import { FlagIcon } from '../components/FlagIcon';

interface WorldChallengePageProps {
  countries: WorldCountry[];
  bestWorldScore: number;
  onStartWorld: (config: WorldSessionConfig) => void;
  onBack: () => void;
}

const KINDS: Array<{ id: WorldQuizKind; label: string; desc: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'flag', label: 'Tebak Bendera', desc: 'Lihat bendera, pilih nama negaranya', Icon: Flag },
  { id: 'capital', label: 'Tebak Ibu Kota', desc: 'Lihat nama negara, tebak ibu kotanya', Icon: MapPin },
  { id: 'mix', label: 'Campuran', desc: 'Kombinasi bendera & ibu kota bergantian', Icon: Shuffle },
];

const COUNTS: Array<5 | 10 | 15 | 20 | 30> = [5, 10, 15, 20, 30];

export const WorldChallengePage: React.FC<WorldChallengePageProps> = ({
  countries,
  bestWorldScore,
  onStartWorld,
  onBack,
}) => {
  const [kind, setKind] = useState<WorldQuizKind>('flag');
  const [region, setRegion] = useState<WorldContinent | 'semua'>('semua');
  const [count, setCount] = useState<5 | 10 | 15 | 20 | 30>(10);
  const [difficulty, setDifficulty] = useState<Difficulty | 'semua'>('semua');
  const [showAtlas, setShowAtlas] = useState(false);
  const [atlasSearch, setAtlasSearch] = useState('');

  const availableCount = useMemo(
    () => filterCountries(countries, region, difficulty).length,
    [countries, region, difficulty]
  );

  const atlasFiltered = useMemo(() => {
    const base = filterCountries(countries, region, difficulty);
    const q = atlasSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.capital.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q)
    );
  }, [countries, region, difficulty, atlasSearch]);

  const activeCountries = useMemo(
    () => countries.filter((c) => c.active !== false),
    [countries]
  );

  const previewFlags = useMemo(() => {
    const sample = ['id', 'jp', 'fr', 'br', 'eg', 'au'];
    return sample
      .map((iso) => activeCountries.find((c) => c.iso === iso))
      .filter((c): c is WorldCountry => Boolean(c));
  }, [activeCountries]);

  const continentTotal = useMemo(
    () => filterCountries(countries, region, 'semua').length,
    [countries, region]
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke mode"
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 inline-flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs font-bold text-[#0891B2] dark:text-cyan-400">
              {activeCountries.length} Negara Terverifikasi · Offline & Online
            </p>
            <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
              World Challenge
            </h1>
          </div>
        </div>
        <div className="rounded-2xl bg-[#111827] text-[#FACC15] px-4 py-2 font-display font-extrabold text-sm tabular-nums">
          Rekor: {bestWorldScore.toLocaleString('id-ID')}
        </div>
      </div>

      {/* Hero Flag Preview Strip */}
      <section className="rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-6 md:p-8 hah-card-shadow-dark relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#2563EB]/30 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-lg">
            <p className="text-xs font-bold tracking-[0.16em] text-[#FACC15] flex items-center gap-1.5">
              <Globe className="w-4 h-4" />
              BENDERA & IBU KOTA DUNIA
            </p>
            <h2 className="mt-2 font-display font-extrabold text-2xl md:text-3xl leading-tight">
              Keliling dunia dalam satu kuis cepat!
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Pilih jenis tantangan, benua favorit, tingkat kesulitan, dan jumlah soal. Semua bendera SVG tersimpan lokal sehingga tetap tajam tanpa internet.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            {previewFlags.map((c) => (
              <div
                key={c.iso}
                className="flex flex-col items-center gap-1 bg-white/10 rounded-xl p-2 border border-white/10"
              >
                <FlagIcon iso={c.iso} size="md" />
                <span className="text-[10px] font-bold text-slate-200 truncate max-w-[68px]">
                  {c.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Kind Picker */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
        {KINDS.map(({ id, label, desc, Icon }) => {
          const active = kind === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              className={`text-left rounded-2xl p-5 border-2 transition cursor-pointer ${
                active
                  ? 'bg-[#2563EB] text-white border-slate-900 hah-card-shadow-blue'
                  : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:border-[#2563EB]'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  active ? 'bg-white/20 text-[#FACC15]' : 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB]'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="mt-3 font-display font-extrabold text-base">{label}</h3>
              <p className={`mt-1 text-xs ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {desc}
              </p>
            </button>
          );
        })}
      </section>

      {/* Config Panel */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-5 hah-card-shadow-soft">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="world-region" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Pilih Wilayah / Benua
            </label>
            <select
              id="world-region"
              value={region}
              onChange={(e) => setRegion(e.target.value as WorldContinent | 'semua')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold"
            >
              <option value="semua">Semua Negara ({activeCountries.length})</option>
              {WORLD_CONTINENTS.map((cont) => (
                <option key={cont} value={cont}>
                  {cont} ({activeCountries.filter((c) => c.continent === cont).length})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="world-difficulty" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Tingkat Kesulitan
            </label>
            <select
              id="world-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty | 'semua')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold"
            >
              <option value="semua">Random (Semua Level)</option>
              <option value="mudah">Easy (Mudah)</option>
              <option value="sedang">Medium (Sedang)</option>
              <option value="sulit">Hard (Sulit)</option>
            </select>
          </div>

          <div>
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Jumlah Soal
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCount(n)}
                  className={`py-2.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer tabular-nums ${
                    count === n
                      ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-slate-900'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {availableCount} negara cocok dengan filter saat ini
            {availableCount < count && continentTotal > availableCount
              ? ` (kekurangan dilengkapi otomatis dari ${continentTotal} negara di wilayah ini).`
              : continentTotal < count && continentTotal > 0
                ? ` (maksimal ${continentTotal} soal tersedia di wilayah ini).`
                : '.'}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAtlas((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-bold px-4 py-3 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              {showAtlas ? 'Tutup Atlas' : 'Lihat Atlas Negara'}
            </button>
            <button
              type="button"
              disabled={continentTotal === 0}
              onClick={() => onStartWorld({ kind, region, count, difficulty })}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-7 py-3 hah-card-shadow-yellow hah-btn-press cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4 fill-current" />
              Mulai World Challenge
            </button>
          </div>
        </div>
      </section>

      {/* Collapsible Study Atlas */}
      {showAtlas && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Atlas Belajar ({atlasFiltered.length} Negara)
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={atlasSearch}
                onChange={(e) => setAtlasSearch(e.target.value)}
                placeholder="Cari negara atau ibu kota..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[460px] overflow-y-auto pr-1">
            {atlasFiltered.map((c) => (
              <div
                key={c.iso}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-start gap-3"
              >
                <FlagIcon iso={c.iso} size="md" />
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                    {c.name}
                    {c.specialStatus && (
                      <span className="ml-1.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                        (Pengamat PBB)
                      </span>
                    )}
                  </p>
                  <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                    {c.capital} · {c.continent}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {c.fact}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
