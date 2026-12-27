import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Award,
  Check,
  Copy,
  Flag,
  Gamepad2,
  Loader2,
  Lock,
  LogIn,
  Play,
  Radio,
  Search,
  Sparkles,
  Trophy,
  Tv,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { InviteFriendModal } from '../components/InviteFriendModal';
import {
  ArcadeAiDifficulty,
  ArcadeBroadcastDoc,
  ArcadeBroadcastPlayerSnap,
  ArcadeCategory,
  ArcadeGameDef,
  ArcadeGameId,
  ArcadeGameSettingsDoc,
  ArcadeLiveStateSnapshot,
  ArcadeMatchDoc,
  ArcadePlayerStatsDoc,
  ArcadePlayMode,
  ArcadeWordEntry,
  LocalArcadeStats,
} from '../types/arcade';
import {
  ARCADE_ACHIEVEMENTS,
  ARCADE_CATEGORY_META,
  ARCADE_GAMES,
  ARCADE_GAMES_BY_ID,
  DEFAULT_ARCADE_RATING,
  evaluateArcadeAchievements,
  loadLocalArcadeStats,
  saveLocalArcadeStats,
} from '../arcade/registry';
import {
  cancelMatchmakingQueue,
  createArcadeBroadcast,
  createArcadeMatch,
  endArcadeBroadcast,
  enterMatchmakingQueue,
  fetchArcadeGameSettings,
  fetchArcadeLeaderboard,
  fetchArcadeWordBank,
  findArcadeMatchByCode,
  joinArcadeMatch,
  recordArcadeMatchResult,
  submitArcadePartyScore,
  submitArcadeReport,
  subscribeArcadeMatch,
  subscribeQueueEntry,
  syncArcadePlayerStats,
  updateArcadeBroadcastSnapshot,
  updateArcadeMatchState,
} from '../lib/arcadeService';
import type { FeatureLockConfig } from '../types/adminControl';
import { ArcadePartyHud, ArcadePartyLobby } from '../components/arcade/ArcadePartyLobby';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';
import { UnifiedArcadeDiscovery } from '../components/arcade/UnifiedArcadeDiscovery';
import { submitBestRecordForArcade } from '../lib/bestRecordService';
import { isRatingGame } from '../game/bestRecords';
import { ChessGame } from '../components/arcade/ChessGame';
import { XoGame } from '../components/arcade/XoGame';
import { ConnectGame } from '../components/arcade/ConnectGame';
import { CheckersGame } from '../components/arcade/CheckersGame';
import { MemoryGame } from '../components/arcade/MemoryGame';
import { WordGame } from '../components/arcade/WordGame';
import { SudokuGame } from '../components/arcade/SudokuGame';
import { MinesGame } from '../components/arcade/MinesGame';
import { ReactionGame } from '../components/arcade/ReactionGame';
import { Game2048 } from '../components/arcade/Game2048';
import { BlocksGame } from '../components/arcade/BlocksGame';
import { DrawGame } from '../components/arcade/DrawGame';
import { BattleshipGame } from '../components/arcade/BattleshipGame';
import { MazeGame } from '../components/arcade/MazeGame';

const ONLINE_SYNC_GAMES = new Set<ArcadeGameId>(['chess', 'xo', 'connect', 'checkers']);

interface ArcadeHubPageProps {
  user: FirebaseUser | null;
  displayName: string;
  avatarId: string;
  isOnline: boolean;
  isMuted?: boolean;
  arcadeGameLocks?: Record<string, FeatureLockConfig>;
  onSignIn: () => void;
  onOpenTv: (broadcastId?: string) => void;
  onOpenTournaments: () => void;
  onOpenPlayroom?: (gameId?: string) => void;
  onOpenFamily?: () => void;
  onOpenJoinPage?: (code?: string) => void;
  onOpenDailyQuiz?: () => void;
  onShowToast: (msg: string) => void;
}

export const ArcadeHubPage: React.FC<ArcadeHubPageProps> = ({
  user,
  displayName,
  avatarId,
  isOnline,
  isMuted,
  arcadeGameLocks,
  onSignIn,
  onOpenTv,
  onOpenTournaments,
  onOpenPlayroom,
  onOpenFamily,
  onOpenJoinPage,
  onOpenDailyQuiz,
  onShowToast,
}) => {
  const [hubTab, setHubTab] = useState<'games' | 'stats' | 'leaderboard'>('games');
  const [category, setCategory] = useState<ArcadeCategory | 'all'>('all');
  const [search, setSearch] = useState('');

  const [localStats, setLocalStats] = useState<LocalArcadeStats>(() => loadLocalArcadeStats());
  const [gameSettings, setGameSettings] = useState<Record<string, ArcadeGameSettingsDoc>>({});
  const [wordBank, setWordBank] = useState<ArcadeWordEntry[]>([]);

  // Leaderboard state
  const [lbGameId, setLbGameId] = useState<ArcadeGameId>('chess');
  const [lbRows, setLbRows] = useState<ArcadePlayerStatsDoc[]>([]);
  const [lbLoading, setLbLoading] = useState(false);

  // Active Game Arena
  const [selectedGameId, setSelectedGameId] = useState<ArcadeGameId | null>(null);
  const [selectedMode, setSelectedMode] = useState<ArcadePlayMode>('solo');
  const [timerControl, setTimerControl] = useState('5+0');
  const [xoVariant, setXoVariant] = useState<'3x3' | '5x5'>('3x3');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [busyLobby, setBusyLobby] = useState(false);
  const [lobbyError, setLobbyError] = useState('');

  const [activeMatch, setActiveMatch] = useState<ArcadeMatchDoc | null>(null);
  const [queueId, setQueueId] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // TV Broadcast Modal
  const [tvModalOpen, setTvModalOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [tvIsPublic, setTvIsPublic] = useState(true);
  const [tvChatEnabled, setTvChatEnabled] = useState(true);
  const [tvBusy, setTvBusy] = useState(false);
  const [activeBroadcast, setActiveBroadcast] = useState<ArcadeBroadcastDoc | null>(null);

  // Report Modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Perilaku tidak sportif / curang');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const recordedOnlineMatchesRef = useRef<Set<string>>(new Set());
  const latestLiveSnapRef = useRef<ArcadeLiveStateSnapshot | null>(null);
  const lastPushedSnapKeyRef = useRef<string>('');
  const pushTimerRef = useRef<number | null>(null);
  const activeBroadcastRef = useRef<ArcadeBroadcastDoc | null>(null);
  const activeMatchRef = useRef<ArcadeMatchDoc | null>(null);
  const userRef = useRef<FirebaseUser | null>(user);
  const displayNameRef = useRef<string>(displayName);

  activeBroadcastRef.current = activeBroadcast;
  activeMatchRef.current = activeMatch;
  userRef.current = user;
  displayNameRef.current = displayName;
  const activeMatchPlayerUids = activeMatch
    ? Object.values(activeMatch.players).map((p) => p.uid)
    : [];
  const activeMatchAvatarMap = usePlayerAvatars(activeMatchPlayerUids);
  const { appearanceMap: activeMatchAppearanceMap, adminCosmetics: activeMatchAdminCosmetics } =
    usePublicAppearances(activeMatchPlayerUids);

  const buildPlayersSnap = useCallback(
    (m: ArcadeMatchDoc | null, fallbackScore = 0): ArcadeBroadcastPlayerSnap[] => {
      if (m) {
        return Object.values(m.players)
          .sort((a, b) => a.seat - b.seat)
          .map((p) => ({
            uid: p.uid,
            displayName: p.displayName,
            seat: p.seat,
            score: p.score || 0,
            ready: p.ready,
          }));
      }
      return [
        {
          uid: userRef.current?.uid || 'solo',
          displayName: displayNameRef.current || 'Pemain',
          seat: 0,
          score: fallbackScore,
          ready: true,
        },
      ];
    },
    []
  );

  const flushBroadcastSnapshot = useCallback(
    (immediate = false) => {
      const b = activeBroadcastRef.current;
      const u = userRef.current;
      if (!b || b.status !== 'live' || !u || b.hostUid !== u.uid) return;

      const doPush = () => {
        pushTimerRef.current = null;
        const currB = activeBroadcastRef.current;
        const currU = userRef.current;
        if (!currB || currB.status !== 'live' || !currU || currB.hostUid !== currU.uid) return;
        const snap = latestLiveSnapRef.current;
        const m = activeMatchRef.current;
        const players = buildPlayersSnap(m, snap?.score || 0);
        const liveStatus: 'waiting' | 'playing' | 'finished' =
          m?.status === 'finished' || snap?.status === 'finished'
            ? 'finished'
            : m?.status === 'waiting'
              ? 'waiting'
              : 'playing';
        const winnerText =
          m?.status === 'finished' && m.winReason
            ? m.winnerUid === 'draw'
              ? `Seri · ${m.winReason}`
              : `${m.players[m.winnerUid]?.displayName || 'Pemenang'} · ${m.winReason}`
            : snap?.winnerText || '';
        const payload = {
          ...(snap ? { liveStateJson: snap.stateJson } : {}),
          liveStatus,
          liveLabel: m?.lastMoveText || snap?.label || '',
          liveScore: typeof snap?.score === 'number' ? snap.score : 0,
          livePlayers: players,
          liveWinnerText: winnerText,
          liveMoveHistory: (m?.moveHistory?.length ? m.moveHistory : snap?.moveHistory) || [],
          ...(m ? { liveRound: m.roundNumber, liveMaxRounds: m.maxRounds } : {}),
        };
        const dedupeKey = JSON.stringify(payload);
        if (dedupeKey === lastPushedSnapKeyRef.current) return;
        lastPushedSnapKeyRef.current = dedupeKey;
        void updateArcadeBroadcastSnapshot(currB.id, payload);
      };

      if (immediate) {
        if (pushTimerRef.current) {
          window.clearTimeout(pushTimerRef.current);
          pushTimerRef.current = null;
        }
        doPush();
        return;
      }
      if (pushTimerRef.current !== null) return;
      pushTimerRef.current = window.setTimeout(doPush, 750);
    },
    [buildPlayersSnap]
  );

  const handleLiveState = useCallback(
    (snap: ArcadeLiveStateSnapshot) => {
      latestLiveSnapRef.current = snap;
      flushBroadcastSnapshot(false);
    },
    [flushBroadcastSnapshot]
  );

  useEffect(() => {
    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOnline) return;
    fetchArcadeGameSettings().then(setGameSettings).catch(() => {});
    fetchArcadeWordBank().then(setWordBank).catch(() => {});
  }, [isOnline]);

  useEffect(() => {
    if (hubTab !== 'leaderboard') return;
    setLbLoading(true);
    fetchArcadeLeaderboard(lbGameId)
      .then(setLbRows)
      .finally(() => setLbLoading(false));
  }, [hubTab, lbGameId]);

  // Subscribe active online match (also handles kick removal & live TV sync)
  useEffect(() => {
    if (!activeMatch?.id) return;
    const unsub = subscribeArcadeMatch(activeMatch.id, (updated) => {
      if (!updated) {
        setActiveMatch(null);
        setActiveBroadcast(null);
        onShowToast('Ruang pertandingan sudah ditutup.');
        return;
      }
      if (user && !updated.playerUids.includes(user.uid)) {
        setActiveMatch(null);
        setActiveBroadcast(null);
        onShowToast('Kamu dikeluarkan dari room oleh host.');
        return;
      }
      setActiveMatch(updated);
      activeMatchRef.current = updated;
      flushBroadcastSnapshot(false);
    });
    return () => unsub();
  }, [activeMatch?.id, user?.uid, flushBroadcastSnapshot, onShowToast]);

  // Subscribe matchmaking queue
  useEffect(() => {
    if (!queueId) return;
    const unsub = subscribeQueueEntry(queueId, (entry) => {
      if (entry?.status === 'matched' && entry.matchedMatchId) {
        const matchedId = entry.matchedMatchId;
        setQueueId('');
        if (user && user.emailVerified) {
          joinArcadeMatch(matchedId, { uid: user.uid, displayName, avatarId })
            .then((joined) => setActiveMatch(joined))
            .catch(() => subscribeOnceAndOpenMatch(matchedId));
        } else {
          subscribeOnceAndOpenMatch(matchedId);
        }
      }
    });
    return () => unsub();
  }, [queueId, user, displayName, avatarId]);

  const subscribeOnceAndOpenMatch = (matchId: string) => {
    const stop = subscribeArcadeMatch(matchId, (m) => {
      if (m) {
        setActiveMatch(m);
        stop();
      }
    });
  };

  const selectedGame: ArcadeGameDef | null = selectedGameId
    ? ARCADE_GAMES_BY_ID[selectedGameId]
    : null;

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ARCADE_GAMES.filter((g) => {
      if (category === 'party') {
        if (g.category !== 'party' && !g.modes.includes('party')) return false;
      } else if (category !== 'all' && g.category !== category) {
        return false;
      }
      if (q) {
        return (
          g.name.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, search]);

  const persistStatsAndSync = (
    next: LocalArcadeStats,
    ctx?: { gameId?: ArcadeGameId; reactionBestMs?: number; chessHardWin?: boolean }
  ) => {
    const newly = evaluateArcadeAchievements(next, ctx);
    const merged: LocalArcadeStats = {
      ...next,
      unlockedAchievements: Array.from(new Set([...next.unlockedAchievements, ...newly])),
    };
    setLocalStats(merged);
    saveLocalArcadeStats(merged);

    if (newly.length > 0) {
      const titles = newly
        .map((id) => ARCADE_ACHIEVEMENTS.find((a) => a.id === id)?.title || id)
        .join(', ');
      onShowToast(`Achievement baru terbuka: ${titles}!`);
    }

    if (user && user.emailVerified && navigator.onLine) {
      const docData: ArcadePlayerStatsDoc = {
        uid: user.uid,
        displayName,
        avatarId,
        totalGames: merged.totalGames,
        totalWins: merged.totalWins,
        totalLosses: merged.totalLosses,
        totalDraws: merged.totalDraws,
        totalPlayTimeSec: merged.totalPlayTimeSec,
        ratings: merged.ratings,
        bestScores: merged.bestScores,
        winsByGame: merged.winsByGame,
        gamesByGame: merged.gamesByGame,
        currentWinStreak: merged.currentWinStreak,
        bestWinStreak: merged.bestWinStreak,
        gamesPlayedIds: merged.gamesPlayedIds,
        unlockedAchievements: merged.unlockedAchievements,
        updatedAtMs: Date.now(),
      };
      syncArcadePlayerStats(docData).catch(() => {});
    }
  };

  const handleFinishLocal = (
    gameId: ArcadeGameId,
    params: {
      result: 'win' | 'loss' | 'draw';
      score: number;
      durationSec: number;
      difficulty?: ArcadeAiDifficulty;
      reactionBestMs?: number;
    }
  ) => {
    const prev = localStats;
    const isWin = params.result === 'win';
    const isLoss = params.result === 'loss';
    const nextStreak = isWin ? prev.currentWinStreak + 1 : isLoss ? 0 : prev.currentWinStreak;
    const nextPlayed = prev.gamesPlayedIds.includes(gameId)
      ? prev.gamesPlayedIds
      : [...prev.gamesPlayedIds, gameId];

    const next: LocalArcadeStats = {
      ...prev,
      totalGames: prev.totalGames + 1,
      totalWins: prev.totalWins + (isWin ? 1 : 0),
      totalLosses: prev.totalLosses + (isLoss ? 1 : 0),
      totalDraws: prev.totalDraws + (params.result === 'draw' ? 1 : 0),
      totalPlayTimeSec: prev.totalPlayTimeSec + Math.max(1, Math.round(params.durationSec || 1)),
      bestScores: {
        ...prev.bestScores,
        [gameId]: Math.max(prev.bestScores[gameId] || 0, params.score || 0),
      },
      gamesByGame: {
        ...prev.gamesByGame,
        [gameId]: (prev.gamesByGame[gameId] || 0) + 1,
      },
      winsByGame: {
        ...prev.winsByGame,
        [gameId]: (prev.winsByGame[gameId] || 0) + (isWin ? 1 : 0),
      },
      currentWinStreak: nextStreak,
      bestWinStreak: Math.max(prev.bestWinStreak, nextStreak),
      gamesPlayedIds: nextPlayed,
      history: [
        {
          id: `${gameId}_${Date.now()}`,
          gameId,
          mode: 'solo' as const,
          result: params.result,
          score: params.score,
          durationSec: Math.max(1, Math.round(params.durationSec || 1)),
          playedAtIso: new Date().toISOString(),
        },
        ...prev.history,
      ].slice(0, 60),
    };

    const chessHardWin =
      gameId === 'chess' &&
      isWin &&
      (params.difficulty === 'hard' || params.difficulty === 'expert');

    persistStatsAndSync(next, {
      gameId,
      reactionBestMs: params.reactionBestMs,
      chessHardWin,
    });

    // If currently in an active simultaneous Arcade Party match, sync round score to Firestore!
    if (
      activeMatch &&
      activeMatch.mode === 'party' &&
      activeMatch.status === 'playing' &&
      !ONLINE_SYNC_GAMES.has(gameId) &&
      user &&
      user.emailVerified &&
      navigator.onLine
    ) {
      const roundScore = Math.max(params.result === 'win' ? 100 : 25, Math.round(params.score || 0));
      submitArcadePartyScore(activeMatch.id, user.uid, roundScore, true)
        .then(() => {
          onShowToast(`Skor Party +${roundScore} tercatat untuk Ronde ${activeMatch.roundNumber}!`);
        })
        .catch(() => {});
    }

    // Submit score-based Arcade best record (Chess/XO/Connect/Checkers use competitive Elo rating instead!)
    if (!isRatingGame(gameId) && params.score > 0 && user && user.emailVerified && navigator.onLine) {
      submitBestRecordForArcade({
        gameId,
        mode: activeMatch?.mode === 'party' ? 'party' : 'solo',
        metricType: 'score',
        value: params.score,
        username: displayName,
        avatarId,
        durationSec: Math.max(1, Math.round(params.durationSec || 1)),
        sourceMatchId: `${gameId}_${Date.now()}`,
      }).catch(() => {});
    }
  };

  const handleFinishOnline = async (winnerUid: string, reason: string) => {
    if (!activeMatch || !user) return;
    if (recordedOnlineMatchesRef.current.has(activeMatch.id)) return;
    recordedOnlineMatchesRef.current.add(activeMatch.id);

    const gameDef = ARCADE_GAMES_BY_ID[activeMatch.gameId];
    const resultDoc = await recordArcadeMatchResult(
      activeMatch,
      winnerUid,
      reason,
      Boolean(gameDef?.rated)
    ).catch(() => null);

    const delta = resultDoc?.ratingDeltas?.[user.uid] || 0;
    const myRes: 'win' | 'loss' | 'draw' =
      winnerUid === 'draw' ? 'draw' : winnerUid === user.uid ? 'win' : 'loss';
    const currRating = localStats.ratings[activeMatch.gameId] || DEFAULT_ARCADE_RATING;
    const nextRating = Math.max(100, currRating + delta);

    const nextStreak =
      myRes === 'win' ? localStats.currentWinStreak + 1 : myRes === 'loss' ? 0 : localStats.currentWinStreak;
    const nextPlayed = localStats.gamesPlayedIds.includes(activeMatch.gameId)
      ? localStats.gamesPlayedIds
      : [...localStats.gamesPlayedIds, activeMatch.gameId];

    const opp = Object.values(activeMatch.players).find((p) => p.uid !== user.uid);
    const next: LocalArcadeStats = {
      ...localStats,
      totalGames: localStats.totalGames + 1,
      totalWins: localStats.totalWins + (myRes === 'win' ? 1 : 0),
      totalLosses: localStats.totalLosses + (myRes === 'loss' ? 1 : 0),
      totalDraws: localStats.totalDraws + (myRes === 'draw' ? 1 : 0),
      totalPlayTimeSec:
        localStats.totalPlayTimeSec + Math.max(1, Math.round((Date.now() - activeMatch.createdAtMs) / 1000)),
      ratings: {
        ...localStats.ratings,
        [activeMatch.gameId]: nextRating,
      },
      gamesByGame: {
        ...localStats.gamesByGame,
        [activeMatch.gameId]: (localStats.gamesByGame[activeMatch.gameId] || 0) + 1,
      },
      winsByGame: {
        ...localStats.winsByGame,
        [activeMatch.gameId]: (localStats.winsByGame[activeMatch.gameId] || 0) + (myRes === 'win' ? 1 : 0),
      },
      currentWinStreak: nextStreak,
      bestWinStreak: Math.max(localStats.bestWinStreak, nextStreak),
      gamesPlayedIds: nextPlayed,
      history: [
        {
          id: activeMatch.id,
          gameId: activeMatch.gameId,
          mode: activeMatch.mode,
          result: myRes,
          score: activeMatch.players[user.uid]?.score || 0,
          opponent: opp?.displayName,
          durationSec: Math.max(1, Math.round((Date.now() - activeMatch.createdAtMs) / 1000)),
          playedAtIso: new Date().toISOString(),
        },
        ...localStats.history,
      ].slice(0, 60),
    };

    persistStatsAndSync(next, { gameId: activeMatch.gameId });
    if (gameDef?.rated && user.emailVerified && navigator.onLine) {
      submitBestRecordForArcade({
        gameId: activeMatch.gameId,
        mode: 'ranked',
        metricType: 'rating',
        value: nextRating,
        username: displayName,
        avatarId,
        durationSec: Math.max(1, Math.round((Date.now() - activeMatch.createdAtMs) / 1000)),
        sourceMatchId: activeMatch.id,
      }).catch(() => {});
    }
    if (gameDef?.rated && delta !== 0) {
      onShowToast(
        `Rating ${gameDef.name}: ${nextRating} (${delta > 0 ? `+${delta}` : delta})`
      );
    }
  };

  const openGame = (game: ArcadeGameDef) => {
    const adminLock = arcadeGameLocks?.[game.id];
    if (adminLock && adminLock.status !== 'open') {
      onShowToast(
        adminLock.message?.trim() ||
          `${game.name} sedang ${adminLock.status === 'closed' ? 'ditutup' : 'dalam pemeliharaan'} oleh admin.`
      );
      return;
    }
    const cfg = gameSettings[game.id];
    if (cfg && (!cfg.enabled || cfg.maintenance)) {
      onShowToast(
        cfg.maintenanceNote?.trim() || `${game.name} sedang dalam pemeliharaan oleh admin.`
      );
      return;
    }
    setSelectedGameId(game.id);
    setSelectedMode(game.modes.includes('solo') ? 'solo' : game.modes[0]);
    setActiveMatch(null);
    setActiveBroadcast(null);
    latestLiveSnapRef.current = null;
    lastPushedSnapKeyRef.current = '';
    setLobbyError('');
    if (queueId) {
      cancelMatchmakingQueue(queueId).catch(() => {});
      setQueueId('');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const leaveArena = () => {
    if (queueId) {
      cancelMatchmakingQueue(queueId).catch(() => {});
      setQueueId('');
    }
    if (activeBroadcast && activeBroadcast.status === 'live') {
      endArcadeBroadcast(activeBroadcast.id).catch(() => {});
    }
    setSelectedGameId(null);
    setActiveMatch(null);
    setActiveBroadcast(null);
    latestLiveSnapRef.current = null;
    lastPushedSnapKeyRef.current = '';
    setLobbyError('');
  };

  const handleQuickMatch = async () => {
    if (!selectedGame) return;
    if (!user || !user.emailVerified) {
      onSignIn();
      return;
    }
    setBusyLobby(true);
    setLobbyError('');
    try {
      const res = await enterMatchmakingQueue({
        uid: user.uid,
        displayName,
        avatarId,
        gameId: selectedGame.id,
        rating: localStats.ratings[selectedGame.id] || DEFAULT_ARCADE_RATING,
        timerControl: selectedGame.id === 'chess' ? timerControl : 'none',
      });
      if (res.matchedMatchId) {
        subscribeOnceAndOpenMatch(res.matchedMatchId);
      } else {
        setQueueId(res.queueId);
      }
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Gagal masuk antrean Quick Match.');
    } finally {
      setBusyLobby(false);
    }
  };

  const handleCreateRoom = async (
    mode: 'duel' | 'party',
    partyOpts?: { maxPlayers: number; maxRounds: number; roundDurationSec: number; isPublic: boolean }
  ) => {
    if (!selectedGame) return;
    if (!user || !user.emailVerified) {
      onSignIn();
      return;
    }
    setBusyLobby(true);
    setLobbyError('');
    try {
      const m = await createArcadeMatch({
        gameId: selectedGame.id,
        mode,
        host: { uid: user.uid, displayName, avatarId },
        maxPlayers: mode === 'duel' ? 2 : partyOpts?.maxPlayers ?? Math.max(4, selectedGame.maxPlayers),
        timerControl: selectedGame.id === 'chess' ? timerControl : 'none',
        isPublic: partyOpts ? partyOpts.isPublic : false,
        variant: selectedGame.id === 'xo' ? xoVariant : undefined,
        maxRounds: partyOpts?.maxRounds,
        roundDurationSec: partyOpts?.roundDurationSec,
      });
      setActiveMatch(m);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Gagal membuat ruang.');
    } finally {
      setBusyLobby(false);
    }
  };

  const joinRoomByCodeDirect = async (code: string) => {
    if (!user || !user.emailVerified) {
      onSignIn();
      return;
    }
    setBusyLobby(true);
    setLobbyError('');
    try {
      const found = await findArcadeMatchByCode(code);
      if (!found) {
        setLobbyError('Kode room tidak ditemukan.');
        return;
      }
      if (selectedGame && found.gameId !== selectedGame.id) {
        setSelectedGameId(found.gameId);
      }
      const joined = await joinArcadeMatch(found.id, { uid: user.uid, displayName, avatarId });
      setActiveMatch(joined);
      setSelectedMode(joined.mode);
      setRoomCodeInput('');
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Gagal bergabung ke room.');
    } finally {
      setBusyLobby(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    await joinRoomByCodeDirect(roomCodeInput);
  };

  const handleStartBroadcast = async () => {
    if (!selectedGame) return;
    if (!user || !user.emailVerified) {
      onSignIn();
      return;
    }
    setTvBusy(true);
    try {
      const snap = latestLiveSnapRef.current;
      const sourceType: ArcadePlayMode = activeMatch ? activeMatch.mode : selectedMode;
      const title = activeMatch
        ? `${selectedGame.name} · ${activeMatch.mode === 'party' ? 'Party' : 'Duel'} ${activeMatch.code}`
        : `${selectedGame.name} · Solo ${displayName}`;
      const b = await createArcadeBroadcast({
        matchId: activeMatch ? activeMatch.id : '',
        gameId: selectedGame.id,
        sourceType,
        title,
        hostUid: user.uid,
        hostName: displayName,
        isPublic: tvIsPublic,
        chatEnabled: tvChatEnabled,
        liveStateJson: snap?.stateJson,
        liveStatus:
          activeMatch?.status === 'finished' || snap?.status === 'finished'
            ? 'finished'
            : activeMatch?.status === 'waiting'
              ? 'waiting'
              : 'playing',
        liveLabel: activeMatch?.lastMoveText || snap?.label || '',
        liveScore: typeof snap?.score === 'number' ? snap.score : 0,
        livePlayers: buildPlayersSnap(activeMatch, snap?.score || 0),
        liveWinnerText: snap?.winnerText || '',
        liveMoveHistory: (activeMatch?.moveHistory?.length ? activeMatch.moveHistory : snap?.moveHistory) || [],
        ...(activeMatch ? { liveRound: activeMatch.roundNumber, liveMaxRounds: activeMatch.maxRounds } : {}),
      });
      lastPushedSnapKeyRef.current = '';
      setActiveBroadcast(b);
      activeBroadcastRef.current = b;
      onShowToast(`Siaran HAH?! TV aktif: ${b.id}`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal memulai siaran TV.');
    } finally {
      setTvBusy(false);
    }
  };

  const handleStopBroadcast = async () => {
    if (!activeBroadcast) return;
    setTvBusy(true);
    try {
      await endArcadeBroadcast(activeBroadcast.id);
      setActiveBroadcast(null);
      onShowToast('Siaran HAH?! TV dihentikan.');
    } catch {
      onShowToast('Gagal menghentikan siaran TV.');
    } finally {
      setTvBusy(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGame || !activeMatch) return;
    setReportBusy(true);
    try {
      await submitArcadeReport({
        matchId: activeMatch.id,
        gameId: selectedGame.id,
        reason: reportReason,
        details: reportDetails,
        reporterName: displayName,
      });
      setReportOpen(false);
      setReportDetails('');
      onShowToast('Laporan pertandingan berhasil dikirim ke admin.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
    } finally {
      setReportBusy(false);
    }
  };

  const copyText = async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const renderGameBody = (game: ArcadeGameDef) => {
    const isPartyMode = selectedMode === 'party';
    const isDuelSync = ONLINE_SYNC_GAMES.has(game.id) && selectedMode === 'duel';
    const canOnline = isDuelSync || (isPartyMode && ONLINE_SYNC_GAMES.has(game.id));

    // Universal real-time Party Lobby for ALL party-capable Arcade games!
    if (isPartyMode && !activeMatch) {
      return (
        <ArcadePartyLobby
          game={game}
          isSignedIn={Boolean(user && user.emailVerified)}
          busy={busyLobby}
          error={lobbyError}
          onSignIn={onSignIn}
          onCreateParty={(opts) => handleCreateRoom('party', opts)}
          onJoinByCode={(code) => joinRoomByCodeDirect(code)}
          onOpenPlayroom={onOpenPlayroom}
        />
      );
    }

    if (isDuelSync && !activeMatch) {
      return (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-5 hah-card-shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-extrabold text-xl">
                Lobby Duel 1v1 · {game.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Main real-time lewat Firestore bersama teman atau lawan acak.
              </p>
            </div>
            {!user && (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Masuk dengan Google
              </button>
            )}
          </div>

          {lobbyError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {lobbyError}
            </div>
          )}

          {/* Options */}
          <div className="flex flex-wrap items-center gap-3">
            {game.id === 'chess' && (
              <label className="text-xs font-bold flex items-center gap-2">
                Jam Catur:
                <select
                  value={timerControl}
                  onChange={(e) => setTimerControl(e.target.value)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                >
                  <option value="none">Santai (∞)</option>
                  <option value="1+0">1+0 Bullet</option>
                  <option value="3+0">3+0 Blitz</option>
                  <option value="3+2">3+2 Blitz</option>
                  <option value="5+0">5+0 Blitz</option>
                  <option value="10+0">10+0 Rapid</option>
                </select>
              </label>
            )}
            {game.id === 'xo' && (
              <label className="text-xs font-bold flex items-center gap-2">
                Papan:
                <select
                  value={xoVariant}
                  onChange={(e) => setXoVariant(e.target.value as '3x3' | '5x5')}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                >
                  <option value="3x3">3×3 Klasik</option>
                  <option value="5x5">5×5 Taktis</option>
                </select>
              </label>
            )}
          </div>

          {queueId ? (
            <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border-2 border-[#2563EB] p-6 text-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mx-auto" />
              <p className="font-display font-bold text-base">Mencari lawan untuk {game.name}...</p>
              <button
                type="button"
                onClick={async () => {
                  await cancelMatchmakingQueue(queueId);
                  setQueueId('');
                }}
                className="rounded-xl bg-slate-900 text-white text-xs font-bold px-5 py-2 cursor-pointer"
              >
                Batalkan Pencarian
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                disabled={busyLobby}
                onClick={handleQuickMatch}
                className="rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] p-5 text-left space-y-1.5 hah-card-shadow-dark cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-5 h-5" />
                <p className="font-display font-extrabold text-base">Quick Match</p>
                <p className="text-xs font-medium text-slate-900/80">
                  Cocokkan otomatis dengan pemain berating serupa.
                </p>
              </button>

              <button
                type="button"
                disabled={busyLobby}
                onClick={() => handleCreateRoom('duel')}
                className="rounded-2xl bg-[#2563EB] text-white border-2 border-slate-900 p-5 text-left space-y-1.5 cursor-pointer disabled:opacity-50"
              >
                <Users className="w-5 h-5" />
                <p className="font-display font-extrabold text-base">Buat Room Privat</p>
                <p className="text-xs text-blue-100">
                  Dapatkan kode 6 karakter & bagikan ke teman.
                </p>
              </button>

              <form
                onSubmit={handleJoinRoom}
                className="rounded-2xl bg-slate-50 dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 p-4 flex flex-col justify-between gap-2.5"
              >
                <label className="text-xs font-bold">Gabung pakai Kode Room</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    maxLength={6}
                    placeholder="ABC123"
                    className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 font-mono font-bold text-sm uppercase tracking-widest"
                  />
                  <button
                    type="submit"
                    disabled={busyLobby || roomCodeInput.trim().length < 6}
                    className="rounded-xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] text-xs font-bold px-4 py-2 cursor-pointer disabled:opacity-40"
                  >
                    Masuk
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      );
    }

    // Notice only for non-party duel games lacking direct turn-based sync
    if (!ONLINE_SYNC_GAMES.has(game.id) && selectedMode === 'duel') {
      return (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-400 p-6 space-y-4">
          <p className="font-display font-extrabold text-lg">
            Mode Duel 1v1 sinkronisasi papan langsung hanya untuk Chess, XO, Connect & Checkers
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Untuk bermain bersama teman di <strong>{game.name}</strong>, kamu bisa memakai mode{' '}
            <strong>PARTY</strong> (kompetisi skor real-time!) atau mode <strong>SOLO</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            {game.modes.includes('party') && (
              <button
                type="button"
                onClick={() => setSelectedMode('party')}
                className="rounded-xl bg-[#A855F7] text-white text-xs font-extrabold px-5 py-2.5 cursor-pointer"
              >
                Buka Mode Party
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedMode('solo')}
              className="rounded-xl bg-[#2563EB] text-white text-xs font-bold px-5 py-2.5 cursor-pointer"
            >
              Mainkan Mode Solo
            </button>
          </div>
        </div>
      );
    }

    // Active online match toolbar
    const onlineToolbar =
      canOnline && activeMatch ? (
        <div className="rounded-2xl bg-[#111827] text-white border-2 border-slate-800 p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase text-slate-400">Kode Room</p>
              <button
                type="button"
                onClick={() => copyText(activeMatch.code)}
                className="inline-flex items-center gap-1.5 font-mono font-extrabold text-lg text-[#FACC15] cursor-pointer"
              >
                {activeMatch.code}
                {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <div className="h-8 w-px bg-slate-700 hidden sm:block" />
            <div className="text-xs space-y-1">
              <p className="font-bold">
                Pemain: {activeMatch.playerUids.length}/{activeMatch.maxPlayers} · Status:{' '}
                <span className="text-[#FACC15] uppercase">{activeMatch.status}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {Object.values(activeMatch.players)
                  .sort((a, b) => a.seat - b.seat)
                  .map((p) => {
                    const app = resolvePlayerAppearance({
                      uid: p.uid,
                      isMe: Boolean(user?.uid && p.uid === user.uid),
                      appearanceMap: activeMatchAppearanceMap,
                      localUserUid: user?.uid,
                    });
                    return (
                    <span
                      key={p.uid}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-2 py-1 text-slate-100"
                    >
                      <FramedAvatar
                        avatarId={p.avatarId || 'petir'}
                        photoUrl={activeMatchAvatarMap[p.uid]}
                        size="sm"
                        appearance={app}
                        adminCosmetics={activeMatchAdminCosmetics}
                      />
                      <span className="font-bold truncate max-w-[110px]">{p.displayName}</span>
                      <PlayerChatBadge appearance={app} adminCosmetics={activeMatchAdminCosmetics} />
                      <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />
                    </span>
                    );
                  })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeMatch.status === 'waiting' &&
              activeMatch.hostUid === user?.uid &&
              activeMatch.playerUids.length >= 2 && (
                <button
                  type="button"
                  onClick={() =>
                    updateArcadeMatchState(activeMatch.id, {
                      status: 'playing',
                      turnStartedAtMs: Date.now(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold px-4 py-2 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Mulai Game
                </button>
              )}

            {user && activeMatch.status === 'waiting' && (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5C8A] hover:bg-pink-600 text-white text-xs font-extrabold px-3.5 py-2 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Undang Teman
              </button>
            )}

            {game.supportsTv && (
              <button
                type="button"
                onClick={() => setTvModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
              >
                <Tv className="w-3.5 h-3.5" />
                {activeBroadcast ? 'Kelola TV' : 'WATCH ON TV'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              aria-label="Laporkan pertandingan"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-2 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              Laporkan
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMatch(null);
                setActiveBroadcast(null);
              }}
              className="rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold px-3 py-2 cursor-pointer"
            >
              Keluar Room
            </button>
          </div>
        </div>
      ) : null;

    const renderGame = () => {
      switch (game.id) {
        case 'chess':
          return (
            <ChessGame
              mode={selectedMode}
              myUid={user?.uid}
              onlineMatch={canOnline ? activeMatch : null}
              onFinishLocal={(p) => handleFinishLocal('chess', p)}
              onFinishOnline={handleFinishOnline}
              onLiveState={handleLiveState}
            />
          );
        case 'xo':
          return (
            <XoGame
              mode={selectedMode}
              myUid={user?.uid}
              onlineMatch={canOnline ? activeMatch : null}
              onFinishLocal={(p) => handleFinishLocal('xo', p)}
              onFinishOnline={handleFinishOnline}
              onLiveState={handleLiveState}
            />
          );
        case 'connect':
          return (
            <ConnectGame
              mode={selectedMode}
              myUid={user?.uid}
              onlineMatch={canOnline ? activeMatch : null}
              onFinishLocal={(p) => handleFinishLocal('connect', p)}
              onFinishOnline={handleFinishOnline}
              onLiveState={handleLiveState}
            />
          );
        case 'checkers':
          return (
            <CheckersGame
              mode={selectedMode}
              myUid={user?.uid}
              onlineMatch={canOnline ? activeMatch : null}
              onFinishLocal={(p) => handleFinishLocal('checkers', p)}
              onFinishOnline={handleFinishOnline}
              onLiveState={handleLiveState}
            />
          );
        case 'memory':
          return (
            <MemoryGame
              onFinishLocal={(p) => handleFinishLocal('memory', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'word':
          return (
            <WordGame
              customWords={wordBank}
              onFinishLocal={(p) => handleFinishLocal('word', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'sudoku':
          return (
            <SudokuGame
              onFinishLocal={(p) => handleFinishLocal('sudoku', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'mines':
          return (
            <MinesGame
              onFinishLocal={(p) => handleFinishLocal('mines', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'reaction':
          return (
            <ReactionGame
              onFinishLocal={(p) => handleFinishLocal('reaction', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'g2048':
          return (
            <Game2048
              onFinishLocal={(p) => handleFinishLocal('g2048', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'blocks':
          return (
            <BlocksGame
              onFinishLocal={(p) => handleFinishLocal('blocks', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'draw':
          return (
            <DrawGame
              onFinishLocal={(p) => handleFinishLocal('draw', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'battleship':
          return (
            <BattleshipGame
              onFinishLocal={(p) => handleFinishLocal('battleship', p)}
              onLiveState={handleLiveState}
            />
          );
        case 'maze':
          return (
            <MazeGame
              onFinishLocal={(p) => handleFinishLocal('maze', p)}
              onLiveState={handleLiveState}
            />
          );
      }
    };

    return (
      <div>
        {isPartyMode && activeMatch ? (
          <ArcadePartyHud
            match={activeMatch}
            myUid={user?.uid}
            myDisplayName={displayName}
            isMuted={isMuted}
            onOpenTvModal={() => setTvModalOpen(true)}
            isBroadcasting={Boolean(activeBroadcast && activeBroadcast.status === 'live')}
            broadcastCode={activeBroadcast?.id}
            onShowToast={onShowToast}
            onLeave={() => {
              if (activeBroadcast && activeBroadcast.status === 'live') {
                endArcadeBroadcast(activeBroadcast.id).catch(() => {});
              }
              setActiveMatch(null);
              setActiveBroadcast(null);
              lastPushedSnapKeyRef.current = '';
            }}
          />
        ) : (
          onlineToolbar
        )}
        {isPartyMode && activeMatch && activeMatch.status === 'waiting' ? (
          <div className="rounded-3xl bg-slate-50 dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
            <Users className="w-8 h-8 mx-auto text-[#A855F7]" />
            <p className="font-display font-extrabold text-lg">Menunggu Host Memulai Party...</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Bagikan kode <strong className="font-mono text-[#2563EB]">{activeMatch.code}</strong> ke temanmu. Begitu minimal 2 pemain bergabung, host bisa menekan <strong>Mulai Party</strong>!
            </p>
            {user && (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5C8A] hover:bg-pink-600 text-white text-xs font-extrabold px-5 py-2.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Undang Teman ke Party
              </button>
            )}
          </div>
        ) : (
          renderGame()
        )}
      </div>
    );
  };

  // ======================== ACTIVE GAME ARENA ========================
  if (selectedGame) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={leaveArena}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Arcade
            </button>
            <div>
              <h1 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white leading-tight">
                {selectedGame.name}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">{selectedGame.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedGame.supportsTv && (
              <button
                type="button"
                onClick={() => setTvModalOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl text-xs font-extrabold px-3.5 py-2 cursor-pointer border-2 border-slate-900 dark:border-slate-700 ${
                  activeBroadcast && activeBroadcast.status === 'live'
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#A855F7] text-white'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                {activeBroadcast && activeBroadcast.status === 'live'
                  ? `Live TV · ${activeBroadcast.id}`
                  : 'WATCH ON TV'}
              </button>
            )}

            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-2xl p-1">
              {selectedGame.modes.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    if (activeBroadcast && activeBroadcast.status === 'live') {
                      endArcadeBroadcast(activeBroadcast.id).catch(() => {});
                    }
                    setSelectedMode(m);
                    setActiveMatch(null);
                    setActiveBroadcast(null);
                    latestLiveSnapRef.current = null;
                    lastPushedSnapKeyRef.current = '';
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wide cursor-pointer ${
                    selectedMode === m
                      ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {renderGameBody(selectedGame)}

        {/* Watch on TV Modal — Works for Solo, Duel, AND Party! */}
        {tvModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-extrabold text-lg flex items-center gap-2">
                  <Tv className="w-5 h-5 text-[#A855F7]" />
                  Siarkan ke HAH?! TV
                </h3>
                <button
                  type="button"
                  onClick={() => setTvModalOpen(false)}
                  aria-label="Tutup"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {activeBroadcast ? (
                <div className="space-y-4 text-center">
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 text-white px-3 py-1 text-xs font-extrabold">
                    <Radio className="w-3.5 h-3.5" />
                    Sedang Live di HAH?! TV
                  </div>
                  <div className="inline-block rounded-2xl bg-white p-3 border-2 border-slate-200 mx-auto">
                    <QRCodeSVG
                      value={`${window.location.origin}/tv/watch/${activeBroadcast.id}`}
                      size={168}
                    />
                  </div>
                  <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3 text-xs space-y-1">
                    <p>
                      Kode Siaran:{' '}
                      <span className="font-mono font-extrabold text-sm">{activeBroadcast.id}</span>
                    </p>
                    {!activeBroadcast.isPublic && (
                      <p>
                        Kode Akses Privat:{' '}
                        <span className="font-mono font-extrabold text-[#A855F7]">
                          {activeBroadcast.accessCode}
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTvModalOpen(false);
                        onOpenTv(activeBroadcast.id);
                      }}
                      className="rounded-xl bg-[#2563EB] text-white text-xs font-bold py-2.5 cursor-pointer"
                    >
                      Buka Halaman TV
                    </button>
                    <button
                      type="button"
                      disabled={tvBusy}
                      onClick={handleStopBroadcast}
                      className="rounded-xl bg-rose-600 text-white text-xs font-bold py-2.5 cursor-pointer disabled:opacity-50"
                    >
                      Hentikan Siaran
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Siarkan permainan <strong>{selectedGame.name}</strong> ({activeMatch ? activeMatch.mode.toUpperCase() : 'SOLO'}) ke layar Smart TV, laptop, atau HP lain. Penonton dapat menonton <strong>tanpa login</strong> dalam mode hanya baca.
                  </p>
                  {!user || !user.emailVerified ? (
                    <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 text-center space-y-3">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Masuk dengan Google terlebih dahulu untuk membuat kode siaran HAH?! TV.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTvModalOpen(false);
                          onSignIn();
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold px-5 py-2.5 cursor-pointer"
                      >
                        <LogIn className="w-4 h-4" />
                        Masuk dengan Google
                      </button>
                    </div>
                  ) : (
                    <>
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={tvIsPublic}
                          onChange={(e) => setTvIsPublic(e.target.checked)}
                        />
                        Siaran Publik (tanpa kode akses)
                      </label>
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={tvChatEnabled}
                          onChange={(e) => setTvChatEnabled(e.target.checked)}
                        />
                        Aktifkan obrolan penonton
                      </label>
                      <button
                        type="button"
                        disabled={tvBusy}
                        onClick={handleStartBroadcast}
                        className="w-full rounded-xl bg-[#A855F7] text-white font-display font-extrabold text-sm py-3 cursor-pointer disabled:opacity-50"
                      >
                        {tvBusy ? 'Memulai...' : 'Mulai Siaran Live'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Report Match Modal */}
        {reportOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleSubmitReport}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 p-6 space-y-3"
            >
              <h3 className="font-display font-extrabold text-lg">Laporkan Pertandingan</h3>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="Perilaku tidak sportif / curang">Perilaku tidak sportif / curang</option>
                <option value="Bug papan / aturan">Bug papan / aturan</option>
                <option value="Nama atau chat tidak pantas">Nama atau chat tidak pantas</option>
              </select>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Detail singkat (opsional)..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold py-2.5 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="rounded-xl bg-rose-600 text-white text-xs font-bold py-2.5 cursor-pointer disabled:opacity-50"
                >
                  {reportBusy ? 'Mengirim...' : 'Kirim Laporan'}
                </button>
              </div>
            </form>
          </div>
        )}
        <InviteFriendModal
          open={inviteOpen}
          myUid={user?.uid || ''}
          myDisplayName={displayName}
          fixedPreset="arcade"
          roomCode={activeMatch?.code || ''}
          labelOverride={`${selectedGame.name} (${selectedMode.toUpperCase()})`}
          onClose={() => setInviteOpen(false)}
          onShowToast={onShowToast}
        />
      </div>
    );
  }

  // ======================== ARCADE HUB ========================
  const winRate =
    localStats.totalGames > 0
      ? Math.round((localStats.totalWins / localStats.totalGames) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Hub Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'games' as const, label: 'Semua Game', Icon: Gamepad2 },
            { id: 'stats' as const, label: 'Statistik & Badge', Icon: Award },
            { id: 'leaderboard' as const, label: 'Peringkat', Icon: Trophy },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setHubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 sm:px-4 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 border-2 cursor-pointer ${
                hubTab === id
                  ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-slate-900'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenTv('')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] px-3.5 py-2 text-xs font-extrabold cursor-pointer"
          >
            <Tv className="w-3.5 h-3.5" /> HAH?! TV Live
          </button>
          <button
            type="button"
            onClick={onOpenTournaments}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-[#A855F7]" /> Turnamen
          </button>
        </div>
      </div>

      {/* UNIFIED ARCADE × PLAYROOM DISCOVERY CATALOG */}
      {hubTab === 'games' && (
        <UnifiedArcadeDiscovery
          arcadeGameLocks={arcadeGameLocks}
          onLaunchArcadeGame={(gameId) => {
            const found = ARCADE_GAMES_BY_ID[gameId];
            if (found) openGame(found);
          }}
          onLaunchPlayroomTv={(pgId) => {
            onOpenPlayroom?.(pgId);
          }}
          onOpenFamily={() => onOpenFamily?.()}
          onOpenJoinPage={(code) => onOpenJoinPage?.(code)}
          onOpenTournaments={onOpenTournaments}
          onOpenDailyQuiz={() => onOpenDailyQuiz?.()}
        />
      )}

      {/* STATS & ACHIEVEMENTS */}
      {hubTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Total Game', val: localStats.totalGames, color: 'text-[#2563EB]' },
              { label: 'Menang', val: localStats.totalWins, color: 'text-emerald-600' },
              { label: 'Win Rate', val: `${winRate}%`, color: 'text-[#A855F7]' },
              { label: 'Streak Terbaik', val: localStats.bestWinStreak, color: 'text-[#FF5C8A]' },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4"
              >
                <p className="text-xs font-medium text-slate-500">{k.label}</p>
                <p className={`mt-1 font-display font-extrabold text-2xl tabular-nums ${k.color}`}>
                  {k.val}
                </p>
              </div>
            ))}
          </div>

          <section className="space-y-3">
            <h2 className="font-display font-extrabold text-lg">Pencapaian Arcade</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ARCADE_ACHIEVEMENTS.map((ach) => {
                const done = localStats.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-2xl border-2 p-4 flex items-start gap-3 ${
                      done
                        ? 'bg-white dark:bg-slate-900 border-slate-900 dark:border-[#FACC15]'
                        : 'bg-slate-100/80 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-70'
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: done ? ach.color : '#64748B' }}
                    >
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-display font-extrabold text-sm">{ach.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{ach.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display font-extrabold text-lg">Riwayat Pertandingan Terbaru</h2>
            {localStats.history.length === 0 ? (
              <p className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
                Belum ada riwayat. Mainkan game pertamamu sekarang!
              </p>
            ) : (
              <div className="space-y-2">
                {localStats.history.slice(0, 15).map((h) => {
                  const g = ARCADE_GAMES_BY_ID[h.gameId];
                  return (
                    <div
                      key={h.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">
                          {g?.name || h.gameId}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            · {h.mode.toUpperCase()}
                            {h.opponent ? ` vs ${h.opponent}` : ''}
                          </span>
                        </p>
                        <p className="text-xs text-slate-400">
                          {new Date(h.playedAtIso).toLocaleString('id-ID')} · {h.durationSec} dtk
                        </p>
                      </div>
                      <span
                        className={`text-xs font-extrabold uppercase shrink-0 ${
                          h.result === 'win'
                            ? 'text-emerald-600'
                            : h.result === 'loss'
                              ? 'text-rose-600'
                              : 'text-slate-500'
                        }`}
                      >
                        {h.result === 'win' ? 'Menang' : h.result === 'loss' ? 'Kalah' : 'Seri'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* LEADERBOARD */}
      {hubTab === 'leaderboard' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-extrabold text-lg">Peringkat per Game</h2>
            <select
              value={lbGameId}
              onChange={(e) => setLbGameId(e.target.value as ArcadeGameId)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-bold"
            >
              {ARCADE_GAMES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {lbLoading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
            </div>
          ) : lbRows.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              Belum ada pemain tercatat untuk {ARCADE_GAMES_BY_ID[lbGameId]?.name}. Jadilah yang pertama!
            </div>
          ) : (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 overflow-hidden">
              {lbRows.map((p, idx) => (
                <div
                  key={p.uid}
                  className="px-4 py-3 border-b last:border-b-0 border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-center font-display font-extrabold text-sm tabular-nums text-slate-500">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{p.displayName}</p>
                      <p className="text-[11px] text-slate-400">
                        {p.gamesByGame?.[lbGameId] || 0} game · {p.winsByGame?.[lbGameId] || 0} menang
                      </p>
                    </div>
                  </div>
                  <span className="font-display font-extrabold text-base text-[#2563EB] dark:text-[#FACC15] tabular-nums">
                    {p.ratings?.[lbGameId] || DEFAULT_ARCADE_RATING}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
