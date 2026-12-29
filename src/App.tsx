import { Backpack, CloudDownload, Compass, Hammer, Swords, Users } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BagTab } from './components/BagTab';
import { ForgeTab } from './components/ForgeTab';
import { HuntTab } from './components/HuntTab';
import { MaterialSourceModal } from './components/MaterialSourceModal';
import { NpcsTab } from './components/NpcsTab';
import { OfflineReportModal } from './components/OfflineReportModal';
import { SkillBuildPlannerModal } from './components/SkillBuildPlannerModal';
import { SurvivorsMiniGame } from './components/SurvivorsMiniGame';
import { TopHud } from './components/TopHud';
import { WeaponTalentTreeModal } from './components/WeaponTalentTreeModal';
import { ZonesTab } from './components/ZonesTab';
import { LIVE_PACE_SCALE, OFFLINE_THRESHOLD_SEC } from './config/gameplay';
import {
  abandonInvestigation,
  acceptInvestigation,
  applyAutoSocketDecorations,
  applyDesiredSkillsLoadout,
  applyEquipmentLoadout,
  applyMetaBuildTemplate,
  applyRecommendedLoadout,
  buyPotionPack,
  claimSurvivorsReward,
  craftArtianWeapon,
  craftDecoration,
  craftOrEquipArmor,
  unequipArmorSlot,
  craftOrEquipWeapon,
  craftPotionsFromHerbs,
  deleteEquipmentLoadout,
  dismantleArtianWeapon,
  dismantleMeldedCharm,
  dismantleUnlockedCharms,
  dispatchGatherZone,
  dispatchTargetHunt,
  enhanceArmor,
  enhanceEquippedWeapon,
  exchangeSosFlare,
  fireSosFlare,
  manualUsePotion,
  meldCharms,
  refreshInvestigations,
  reinforceArtianWeapon,
  resetArtianRolls,
  resetWeaponTalents,
  saveEquipmentLoadout,
  selectSupportNpc,
  sellMaterial,
  setEncounterPolicy,
  setFinishPolicy,
  setHunterTactics,
  setHuntDifficulty,
  socketDecoration,
  socketWeaponDecoration,
  toggleCharmLock,
  unlockWeaponTalent,
} from './engine/actions';
import {
  computeOfflineProgress,
  resolveRandomEventChoice,
  stepGameState,
} from './engine/simulation';
import { playCrownChime, playLootFanfare, playTurfWarRoar } from './engine/soundFx';
import { computeHunterStats } from './engine/stats';
import { clearGameState, importSaveCode, loadGameState, saveGameState } from './engine/storage';
import {
  getAppInfo,
  subscribeUpdateEvents,
  triggerCheckUpdate,
  triggerDownloadAndInstall,
  type UpdateCheckResult,
} from './engine/updater';
import type { FloatingDamage, GameState, WeaponType } from './types/game';

type TabId = 'hunt' | 'zones' | 'forge' | 'npcs' | 'bag';

export function App() {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const [activeTab, setActiveTab] = useState<TabId>('hunt');
  const [floatingDamages, setFloatingDamages] = useState<FloatingDamage[]>([]);
  const [updateCheck, setUpdateCheck] = useState<UpdateCheckResult | null>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{ percent: number; text: string } | null>(null);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [nightParadeOpen, setNightParadeOpen] = useState(false);
  const [talentModalWeapon, setTalentModalWeapon] = useState<WeaponType | null>(null);
  const [skillPlannerOpen, setSkillPlannerOpen] = useState(false);
  const [inspectMaterial, setInspectMaterial] = useState<{
    materialId: string;
    neededQty?: number;
  } | null>(null);
  const nightParadeOpenRef = useRef(nightParadeOpen);
  useEffect(() => {
    nightParadeOpenRef.current = nightParadeOpen;
  }, [nightParadeOpen]);
  const [draftHunterName, setDraftHunterName] = useState('');
  const [draftPalicoName, setDraftPalicoName] = useState('');

  const stateRef = useRef(state);
  stateRef.current = state;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const lastTickRef = useRef<number>(Date.now());

  const stats = useMemo(() => computeHunterStats(state), [state]);

  // Subscribe to native/web OTA auto-update events & auto-check silently on Android APK launch
  useEffect(() => {
    const unsub = subscribeUpdateEvents((evt) => {
      if (evt.type === 'check_result') {
        setUpdateChecking(false);
        setUpdateCheck(evt.payload as UpdateCheckResult);
      } else if (evt.type === 'download_progress') {
        const p = evt.payload as { percent: number; statusText: string };
        setDownloadProgress({ percent: p.percent, text: p.statusText });
        setUpdateMessage(null);
      } else if (evt.type === 'download_complete') {
        setDownloadProgress({ percent: 100, text: String(evt.payload) });
        setUpdateMessage(String(evt.payload));
      } else if (evt.type === 'download_error' || evt.type === 'permission_needed') {
        setDownloadProgress(null);
        setUpdateMessage(String(evt.payload));
      }
    });

    if (getAppInfo().isNative) {
      const bootCheck = window.setTimeout(() => {
        void triggerCheckUpdate();
      }, 2500);
      return () => {
        window.clearTimeout(bootCheck);
        unsub();
      };
    }
    return unsub;
  }, []);

  // Core Idle Simulation Loop (150ms cadence, scaled by LIVE_PACE_SCALE for comfortable reading)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      const rawDelta = now - lastTickRef.current;
      lastTickRef.current = now;

      if (pausedRef.current || nightParadeOpenRef.current) return;

      // Long pauses use the offline model instead of a single simulation tick.
      if (rawDelta >= OFFLINE_THRESHOLD_SEC * 1000) {
        setState((prev) => {
          const offline = computeOfflineProgress(prev, rawDelta / 1000);
          return offline ? offline.nextState : prev;
        });
        return;
      }

      setState((prev) => {
        const res = stepGameState(prev, rawDelta * LIVE_PACE_SCALE, Math.random, now);
        if (res.floatingDamages.length > 0) {
          setFloatingDamages((cur) => {
            const fresh = cur.filter((d) => now - d.createdAt < 1250);
            return [...fresh, ...res.floatingDamages].slice(-14);
          });
        }
        return res.state;
      });
    }, 150);

    return () => window.clearInterval(timer);
  }, []);

  const lastVictorySoundRef = useRef<string | null>(null);
  const lastTurfSoundRef = useRef<number | null>(null);

  useEffect(() => {
    const vic = state.lastVictory;
    if (vic && vic.id !== lastVictorySoundRef.current) {
      lastVictorySoundRef.current = vic.id;
      if (vic.newCrownUnlocked === 'gold_large' || vic.newCrownUnlocked === 'gold_small') {
        playCrownChime(state.soundEnabled);
      } else if (vic.researchLeveledUp || vic.rewards.some((r) => r.includes('💎') || r.includes('⚙') || r.includes('玉') || r.includes('逆鳞'))) {
        playLootFanfare(true, state.soundEnabled);
      }
    }
  }, [state.lastVictory, state.soundEnabled]);

  useEffect(() => {
    const tw = state.combat?.turfWar;
    if (tw && tw.triggeredAt !== lastTurfSoundRef.current) {
      lastTurfSoundRef.current = tw.triggeredAt;
      playTurfWarRoar(state.soundEnabled);
    }
  }, [state.combat?.turfWar, state.soundEnabled]);

  // Periodic floating damage cleanup
  useEffect(() => {
    const cleaner = window.setInterval(() => {
      const now = Date.now();
      setFloatingDamages((cur) => cur.filter((d) => now - d.createdAt < 1250));
    }, 450);
    return () => window.clearInterval(cleaner);
  }, []);

  // Auto-save every 4s & on page hide
  useEffect(() => {
    const saveTimer = window.setInterval(() => {
      saveGameState(stateRef.current);
    }, 4000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveGameState(stateRef.current);
      } else {
        const now = Date.now();
        const elapsed = (now - lastTickRef.current) / 1000;
        lastTickRef.current = now;
        if (elapsed >= OFFLINE_THRESHOLD_SEC) {
          setState((prev) => {
            const offline = computeOfflineProgress(prev, elapsed);
            return offline ? offline.nextState : prev;
          });
        }
      }
    };

    const handleUnload = () => saveGameState(stateRef.current);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.clearInterval(saveTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  const navItems: Array<{ id: TabId; label: string; icon: typeof Swords; badge?: boolean }> = [
    { id: 'hunt', label: '狩猎', icon: Swords, badge: Boolean(state.activeEvent) },
    { id: 'zones', label: '原野', icon: Compass },
    { id: 'forge', label: '工坊', icon: Hammer },
    { id: 'npcs', label: '同行', icon: Users },
    { id: 'bag', label: '行囊', icon: Backpack },
  ];

  return (
    <div className="xiaomi14-viewport-stage">
      <div className="xiaomi14-shell">
        {/* Top Status HUD */}
        <TopHud
          state={state}
          paused={paused}
          onTogglePause={() => {
            lastTickRef.current = Date.now();
            setPaused((v) => !v);
          }}
          onToggleSpeed={() =>
            setState((prev) => ({
              ...prev,
              gameSpeed: prev.gameSpeed === 1 ? 0.5 : prev.gameSpeed === 0.5 ? 2 : 1,
            }))
          }
          onOpenRename={() => {
            setDraftHunterName(state.hunterName);
            setDraftPalicoName(state.palicoName);
            setRenameModalOpen(true);
          }}
        />

        {/* Silent Startup OTA Update Notification Banner */}
        {updateCheck?.success && updateCheck.hasUpdate && updateCheck.info && (
          <div className="shrink-0 px-3 py-1.5 bg-gradient-to-r from-[#3a2a10] via-[#2b2112] to-[#3a2a10] border-b border-[#f2c97d]/45 flex flex-col gap-1 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#f7dca0] flex items-center gap-1.5 truncate">
                <CloudDownload className="w-3.5 h-3.5 shrink-0" />
                发现新版本 v{updateCheck.info.versionName}
                {updateCheck.info.sizeText ? ` (${updateCheck.info.sizeText})` : ''}
              </span>
              <button
                type="button"
                disabled={Boolean(downloadProgress && downloadProgress.percent < 100)}
                onClick={() => {
                  setUpdateMessage(null);
                  setDownloadProgress({ percent: 0, text: '正在连接更新源...' });
                  triggerDownloadAndInstall();
                }}
                className="px-2.5 py-0.5 rounded-lg bg-[#d6a34a] disabled:opacity-50 text-[#141008] font-extrabold text-[10px] shrink-0 active:scale-95"
              >
                {downloadProgress && downloadProgress.percent < 100
                  ? `${downloadProgress.percent}%`
                  : '一键更新'}
              </button>
            </div>
            {downloadProgress && (
              <div className="flex flex-col gap-0.5">
                <div className="text-[10px] text-[#f2c97d] truncate">{downloadProgress.text}</div>
                <div className="h-1 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full bg-[#f2c97d] transition-all"
                    style={{ width: `${downloadProgress.percent}%` }}
                  />
                </div>
              </div>
            )}
            {updateMessage && !downloadProgress && (
              <div className="text-[10px] text-rose-300 leading-snug whitespace-pre-wrap">
                {updateMessage}
              </div>
            )}
          </div>
        )}

        {/* Scrollable Viewport Body */}
        <main className="flex-1 overflow-y-auto wilds-scroll bg-[#0d0e11]">
          {activeTab === 'hunt' && (
            <HuntTab
              state={state}
              stats={stats}
              floatingDamages={floatingDamages}
              onSetTactics={(tactics) => setState(prev => setHunterTactics(prev, tactics))}
              onSetEncounterPolicy={(p) => setState((prev) => setEncounterPolicy(prev, p))}
              onSetFinishPolicy={(p) => setState((prev) => setFinishPolicy(prev, p))}
              onSetDifficulty={(d) => setState((prev) => setHuntDifficulty(prev, d))}
              onUsePotion={() => setState((prev) => manualUsePotion(prev))}
              onDismissVictory={() => setState((prev) => ({ ...prev, lastVictory: null }))}
              onFireSos={() => setState((prev) => fireSosFlare(prev))}
              onToggleAutoSos={() =>
                setState((prev) => ({ ...prev, autoSosOnDanger: !prev.autoSosOnDanger }))
              }
              onResolveEvent={(idx) =>
                setState((prev) => resolveRandomEventChoice(prev, idx, false))
              }
              onQuickSwitchMode={() =>
                setState((prev) =>
                  prev.mode === 'gather'
                    ? dispatchTargetHunt(prev, prev.targetMonsterId)
                    : dispatchGatherZone(prev, prev.activeZoneId)
                )
              }
              onAbandonInvestigation={() => setState((prev) => abandonInvestigation(prev))}
              onOpenNightParade={() => setNightParadeOpen(true)}
              onOpenZonesTab={() => setActiveTab('zones')}
              onOpenForgeTab={() => setActiveTab('forge')}
            />
          )}

          {activeTab === 'zones' && (
            <ZonesTab
              state={state}
              onSetDifficulty={(d) => setState((prev) => setHuntDifficulty(prev, d))}
              onAcceptInvestigation={(cid) => {
                setState((prev) => acceptInvestigation(prev, cid));
                setActiveTab('hunt');
              }}
              onRefreshInvestigations={() => setState((prev) => refreshInvestigations(prev, false))}
              onOpenNightParade={() => setNightParadeOpen(true)}
              onDispatchGather={(zid) => {
                setState((prev) => dispatchGatherZone(prev, zid));
                setActiveTab('hunt');
              }}
              onDispatchHunt={(mid) => {
                setState((prev) => dispatchTargetHunt(prev, mid));
                setActiveTab('hunt');
              }}
            />
          )}

          {activeTab === 'forge' && (
            <ForgeTab
              state={state}
              stats={stats}
              onCraftOrEquipWeapon={(wid) => setState((prev) => craftOrEquipWeapon(prev, wid))}
              onEnhanceWeapon={(wid) => setState((prev) => enhanceEquippedWeapon(prev, wid))}
              onEnhanceArmor={(aid) => setState((prev) => enhanceArmor(prev, aid))}
              onCraftDecoration={(did) => setState((prev) => craftDecoration(prev, did))}
              onSocketDecoration={(aid, slotIdx, did) =>
                setState((prev) => socketDecoration(prev, aid, slotIdx, did))
              }
              onUnequip={(slot) => setState(prev => unequipArmorSlot(prev, slot))}
              onCraftOrEquipArmor={(aid) => setState((prev) => craftOrEquipArmor(prev, aid))}
              onSaveLoadout={(name, overwriteId) =>
                setState((prev) => saveEquipmentLoadout(prev, name, overwriteId))
              }
              onApplyLoadout={(id) => setState((prev) => applyEquipmentLoadout(prev, id))}
              onDeleteLoadout={(id) => setState((prev) => deleteEquipmentLoadout(prev, id))}
              onApplyRecommended={(mode, opts) =>
                setState((prev) => applyRecommendedLoadout(prev, mode, opts))
              }
              onAutoSocketDecorations={() =>
                setState((prev) => applyAutoSocketDecorations(prev, 'target_dps'))
              }
              onOpenSkillPlanner={() => setSkillPlannerOpen(true)}
              onApplyMetaTemplate={(tplId) => setState((prev) => applyMetaBuildTemplate(prev, tplId))}
              onCraftArtian={(type, element, partBonus, customName) =>
                setState((prev) => craftArtianWeapon(prev, type, element, partBonus, customName))
              }
              onReinforceArtian={(aid) => setState((prev) => reinforceArtianWeapon(prev, aid))}
              onResetArtianRolls={(aid) => setState((prev) => resetArtianRolls(prev, aid))}
              onDismantleArtian={(aid) => setState((prev) => dismantleArtianWeapon(prev, aid))}
              onSocketWeaponDecoration={(wid, slotIdx, did) =>
                setState((prev) => socketWeaponDecoration(prev, wid, slotIdx, did))
              }
              onMeldCharms={(tier, count) => setState((prev) => meldCharms(prev, tier, count))}
              onToggleCharmLock={(cid) => setState((prev) => toggleCharmLock(prev, cid))}
              onDismantleCharm={(cid) => setState((prev) => dismantleMeldedCharm(prev, cid))}
              onDismantleUnlockedCharms={() => setState((prev) => dismantleUnlockedCharms(prev))}
              onOpenTalentTree={(wt) => setTalentModalWeapon(wt)}
              onInspectMaterial={(materialId, neededQty) =>
                setInspectMaterial({ materialId, neededQty })
              }
            />
          )}

          {activeTab === 'npcs' && (
            <NpcsTab
              state={state}
              onSelectNpc={(nid) => setState((prev) => selectSupportNpc(prev, nid))}
            />
          )}

          {activeTab === 'bag' && (
            <BagTab
              state={state}
              updateCheck={updateCheck}
              updateChecking={updateChecking}
              downloadProgress={downloadProgress}
              updateMessage={updateMessage}
              onStartCheckUpdate={() => {
                setUpdateChecking(true);
                setUpdateMessage(null);
              }}
              onRenameProfile={(hName, pName) =>
                setState((prev) => ({
                  ...prev,
                  hunterName: hName,
                  palicoName: pName,
                }))
              }
              onSyncCloudSos={(hunters) =>
                setState((prev) => ({ ...prev, cloudSosPool: hunters }))
              }
              onExchangeSosFlare={() => setState((prev) => exchangeSosFlare(prev))}
              onCraftPotions={() => setState((prev) => craftPotionsFromHerbs(prev))}
              onBuyPotions={() => setState((prev) => buyPotionPack(prev))}
              onToggleAutoBuy={() =>
                setState((prev) => ({ ...prev, autoBuyPotions: !prev.autoBuyPotions }))
              }
              onSetPotionThreshold={(th) =>
                setState((prev) => ({ ...prev, autoPotionThreshold: th }))
              }
              onSellMaterial={(matId, qty) => setState((prev) => sellMaterial(prev, matId, qty))}
              onSimulateOffline={() =>
                setState((prev) => {
                  const res = computeOfflineProgress(prev, 1800);
                  return res ? res.nextState : prev;
                })
              }
              onImportSave={(code) => {
                const loaded = importSaveCode(code);
                if (!loaded) return false;
                setState(loaded);
                saveGameState(loaded);
                return true;
              }}
              onResetSave={() => setState(clearGameState())}
            />
          )}
        </main>

        {/* Bottom 5-Tab Thumb Navigation (Xiaomi 14 Gesture Safe Area) */}
        <nav
          className="shrink-0 grid grid-cols-5 border-t border-[#d6a34a]/18 bg-[#12141a]/95 backdrop-blur-md px-1.5 pt-1.5"
          style={{ paddingBottom: 'max(var(--safe-bottom), 10px)' }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                  active
                    ? 'text-[#f6d99a] bg-[#d6a34a]/14'
                    : 'text-[#847e72] hover:text-[#cbc3b4]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.4 : 1.9} />
                  {item.badge && !active && (
                    <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-purple-400 animate-ping" />
                  )}
                </div>
                <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Offline Hunt Report Modal */}
        {state.pendingOfflineReport && (
          <OfflineReportModal
            report={state.pendingOfflineReport}
            onDismiss={() => setState((prev) => ({ ...prev, pendingOfflineReport: null }))}
          />
        )}

        {/* 百兽夜行 Full-Screen Vertical Roguelike Mini-Game */}
        {nightParadeOpen && (
          <SurvivorsMiniGame
            state={state}
            stats={stats}
            onFinishRun={(summary) => {
              const res = claimSurvivorsReward(stateRef.current, summary);
              setState(res.state);
              saveGameState(res.state);
              return res.bundle;
            }}
            onClose={() => setNightParadeOpen(false)}
          />
        )}

        {/* 14-Weapon 3-Branch Talent Tree Modal */}
        {talentModalWeapon && (
          <WeaponTalentTreeModal
            state={state}
            initialWeaponType={talentModalWeapon}
            onUnlockTalent={(wt, nodeId) => setState((prev) => unlockWeaponTalent(prev, wt, nodeId))}
            onResetTalents={(wt) => setState((prev) => resetWeaponTalents(prev, wt))}
            onClose={() => setTalentModalWeapon(null)}
          />
        )}

        {/* Desired-Skill Auto-Builder Modal (指定技能自动配装器) */}
        {skillPlannerOpen && (
          <SkillBuildPlannerModal
            state={state}
            onApplyDesiredBuild={(desiredSkills, opts) =>
              setState((prev) => applyDesiredSkillsLoadout(prev, desiredSkills, opts))
            }
            onCraftDecoration={(decoId) => setState((prev) => craftDecoration(prev, decoId))}
            onInspectMaterial={(matId, neededQty) => setInspectMaterial({ materialId: matId, neededQty })}
            onClose={() => setSkillPlannerOpen(false)}
          />
        )}

        {/* Click-Any-Missing-Material Quick Source Picker Modal */}
        {inspectMaterial && (
          <MaterialSourceModal
            state={state}
            materialId={inspectMaterial.materialId}
            neededQty={inspectMaterial.neededQty}
            onDispatchGather={(zid, diff) => {
              setState((prev) => {
                const s = prev.difficulty !== diff ? setHuntDifficulty(prev, diff) : prev;
                return dispatchGatherZone(s, zid);
              });
              setActiveTab('hunt');
            }}
            onDispatchHunt={(mid, diff) => {
              setState((prev) => {
                const s = prev.difficulty !== diff ? setHuntDifficulty(prev, diff) : prev;
                return dispatchTargetHunt(s, mid);
              });
              setActiveTab('hunt');
            }}
            onOpenNightParade={() => setNightParadeOpen(true)}
            onClose={() => setInspectMaterial(null)}
          />
        )}

        {/* Quick Hunter & Palico Rename Modal */}
        {renameModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div className="w-full max-w-[348px] guild-card-active rounded-2xl p-4 text-[#efe8d8]">
              <h3 className="text-sm font-extrabold text-[#f7ebd1]">自定义猎人名片</h3>
              <p className="mt-0.5 text-[10px] text-[#9b9589]">
                将同步显示于顶部信息栏、实时战斗舞台与未来联机救难信号中。
              </p>
              <div className="mt-3 flex flex-col gap-2.5">
                <div>
                  <label className="text-[10px] text-[#b8b0a1] block mb-1">猎人名字（最多12字）</label>
                  <input
                    type="text"
                    maxLength={12}
                    value={draftHunterName}
                    onChange={(e) => setDraftHunterName(e.target.value)}
                    placeholder="输入你的猎人名"
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-[#d6a34a]/35 text-xs text-[#f6ecd7] focus:outline-none focus:border-[#f2c97d]"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#b8b0a1] block mb-1">随从艾露猫名字（最多8字）</label>
                  <input
                    type="text"
                    maxLength={8}
                    value={draftPalicoName}
                    onChange={(e) => setDraftPalicoName(e.target.value)}
                    placeholder="输入艾露猫名字"
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-[#f6ecd7] focus:outline-none focus:border-[#f2c97d]"
                  />
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRenameModalOpen(false)}
                  className="py-2 rounded-xl bg-white/8 text-xs font-semibold text-[#cfc7b8]"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const h = draftHunterName.trim() || '封禁之地猎人';
                    const p = draftPalicoName.trim() || '艾露';
                    setState((prev) => ({ ...prev, hunterName: h, palicoName: p }));
                    setRenameModalOpen(false);
                  }}
                  className="py-2 rounded-xl bg-gradient-to-r from-[#b8822c] to-[#d6a34a] text-[#141008] text-xs font-extrabold"
                >
                  确认改名
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
