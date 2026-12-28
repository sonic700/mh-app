import {
  BookOpen,
  Clock,
  CloudDownload,
  Coins,
  Copy,
  Download,
  FlaskConical,
  Package,
  RefreshCw,
  RotateCcw,
  Settings2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { POTION_HERB_COST, POTION_PACK_COST, POTION_PACK_QTY, SOS_FLARE_POINT_COST } from '../config/economy';
import { OFFLINE_CAP_SEC, OFFLINE_THRESHOLD_SEC, SOS_ALLY_DURATION_MS, SOS_FLARE_LIMIT } from '../config/gameplay';
import { MATERIALS } from '../data/materials';
import { MONSTER_LIST } from '../data/monsters';
import { DEFAULT_SOS_HUNTERS, buildMySosCard, fetchCloudSosPool } from '../data/sosHunters';
import { ZONES } from '../data/zones';
import { ELEMENT_META } from '../engine/stats';
import { exportSaveCode } from '../engine/storage';
import {
  getAppInfo,
  saveUpdateConfig,
  triggerCheckUpdate,
  triggerDownloadAndInstall,
  type UpdateCheckResult,
} from '../engine/updater';
import type { GameState } from '../types/game';
import { MonsterIcon } from './sprites/ArtSprites';

interface BagTabProps {
  state: GameState;
  updateCheck: UpdateCheckResult | null;
  updateChecking: boolean;
  downloadProgress: { percent: number; text: string } | null;
  updateMessage: string | null;
  onStartCheckUpdate: () => void;
  onRenameProfile: (hunterName: string, palicoName: string) => void;
  onSyncCloudSos: (hunters: GameState['cloudSosPool']) => void;
  onExchangeSosFlare: () => void;
  onCraftPotions: () => void;
  onBuyPotions: () => void;
  onToggleAutoBuy: () => void;
  onSetPotionThreshold: (threshold: number) => void;
  onSellMaterial: (matId: string, qty: number) => void;
  onSimulateOffline: () => void;
  onImportSave: (code: string) => boolean;
  onResetSave: () => void;
}

export function BagTab({
  state,
  updateCheck,
  updateChecking,
  downloadProgress,
  updateMessage,
  onStartCheckUpdate,
  onRenameProfile,
  onSyncCloudSos,
  onExchangeSosFlare,
  onCraftPotions,
  onBuyPotions,
  onToggleAutoBuy,
  onSetPotionThreshold,
  onSellMaterial,
  onSimulateOffline,
  onImportSave,
  onResetSave,
}: BagTabProps) {
  const [subTab, setSubTab] = useState<'materials' | 'codex' | 'system'>('materials');
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [appInfo, setAppInfo] = useState(() => getAppInfo());
  const [updateSourceInput, setUpdateSourceInput] = useState(appInfo.source);
  const [updateTokenInput, setUpdateTokenInput] = useState('');
  const [configSavedHint, setConfigSavedHint] = useState<string | null>(null);
  const [hunterNameInput, setHunterNameInput] = useState(state.hunterName);
  const [palicoNameInput, setPalicoNameInput] = useState(state.palicoName);
  const [renameHint, setRenameHint] = useState<string | null>(null);
  const [sosSyncMsg, setSosSyncMsg] = useState<string | null>(null);
  const [sosSyncing, setSosSyncing] = useState(false);

  useEffect(() => {
    setAppInfo(getAppInfo());
  }, []);

  useEffect(() => {
    setHunterNameInput(state.hunterName);
    setPalicoNameInput(state.palicoName);
  }, [state.hunterName, state.palicoName]);

  const ownedMaterials = Object.entries(state.materials)
    .filter(([id, qty]) => qty > 0 && Boolean(MATERIALS[id]))
    .sort((a, b) => (MATERIALS[b[0]]?.rarity ?? 1) - (MATERIALS[a[0]]?.rarity ?? 1));

  const canCraftPotion = (state.materials.herb ?? 0) >= POTION_HERB_COST;

  const handleCopySave = () => {
    const code = exportSaveCode(state);
    navigator.clipboard?.writeText(code).catch(() => {});
    setFeedback('已生成并尝试复制 Base64 存档码！');
    setImportText(code);
  };

  const handleImport = () => {
    const ok = onImportSave(importText);
    setFeedback(ok ? '存档导入成功！' : '存档码格式无效，请检查后重试。');
  };

  return (
    <div className="flex flex-col gap-3 p-3 pb-4">
      {/* Camp Supply & Auto-Idle Control Box */}
      <section className="guild-card rounded-2xl p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#f5d896] flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
            营地补给箱与自动挂机策略
          </span>
          <span className="text-xs font-bold text-emerald-300 tabular-nums">
            恢复药 ×{state.potions}
          </span>
        </div>

        <p className="mt-2 text-[10px] text-stone-400 leading-4">恢复 40% 体力，攻击推迟 0.8 秒。手动与自动共用冷却：下位 2 秒、上位 3 秒、历战 3.5 秒。</p>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!canCraftPotion}
            onClick={onCraftPotions}
            className="py-2 px-2.5 rounded-xl bg-emerald-500/16 border border-emerald-500/35 text-[11px] font-bold text-emerald-200 disabled:opacity-40 active:scale-95 transition"
          >
            调合恢复药 (药草×{POTION_HERB_COST})
          </button>
          <button
            type="button"
            disabled={state.zenny < POTION_PACK_COST}
            onClick={onBuyPotions}
            className="py-2 px-2.5 rounded-xl bg-[#d6a34a]/16 border border-[#d6a34a]/40 text-[11px] font-bold text-[#f6d99a] disabled:opacity-40 active:scale-95 transition"
          >
            购入×{POTION_PACK_QTY} ({POTION_PACK_COST}z)
          </button>
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-white/6 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#b4aca0]">自动喝药血线</span>
          <div className="flex items-center gap-1">
            {[0.4, 0.55, 0.7].map((th) => (
              <button
                key={th}
                type="button"
                onClick={() => onSetPotionThreshold(th)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                  Math.abs(state.autoPotionThreshold - th) < 0.01
                    ? 'bg-[#d6a34a]/24 border-[#d6a34a]/55 text-[#f6d99a]'
                    : 'bg-black/30 border-white/8 text-[#8f887b]'
                }`}
              >
                {Math.round(th * 100)}%
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px]">
          <span className="text-[#b4aca0]">药水耗尽时自动向公会补购 ({POTION_PACK_COST}z/{POTION_PACK_QTY}瓶)</span>
          <button
            type="button"
            onClick={onToggleAutoBuy}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition ${
              state.autoBuyPotions
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-white/5 border-white/10 text-[#8d867a]'
            }`}
          >
            {state.autoBuyPotions ? '已开启' : '已关闭'}
          </button>
        </div>
      </section>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#14161b] border border-white/6">
        <button
          type="button"
          onClick={() => setSubTab('materials')}
          className={`py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 ${
            subTab === 'materials'
              ? 'bg-[#d6a34a]/22 text-[#f6d99a] border border-[#d6a34a]/45'
              : 'text-[#8e877a]'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          素材箱
        </button>
        <button
          type="button"
          onClick={() => setSubTab('codex')}
          className={`py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 ${
            subTab === 'codex'
              ? 'bg-[#d6a34a]/22 text-[#f6d99a] border border-[#d6a34a]/45'
              : 'text-[#8e877a]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          猎人图鉴
        </button>
        <button
          type="button"
          onClick={() => setSubTab('system')}
          className={`py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 ${
            subTab === 'system'
              ? 'bg-[#d6a34a]/22 text-[#f6d99a] border border-[#d6a34a]/45'
              : 'text-[#8e877a]'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          更新/存档
        </button>
      </div>

      {/* MATERIALS */}
      {subTab === 'materials' && (
        <div className="flex flex-col gap-1.5">
          {ownedMaterials.length === 0 ? (
            <div className="guild-card rounded-2xl p-6 text-center text-xs text-[#8d867a]">
              素材箱空空如也，稍等猎人采集与讨伐归来吧！
            </div>
          ) : (
            ownedMaterials.map(([matId, qty]) => {
              const mat = MATERIALS[matId];
              return (
                <div
                  key={matId}
                  className="guild-card rounded-xl p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {mat.highRankOnly && (
                        <span className="text-[9px] px-1 py-[1px] rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold">
                          上位
                        </span>
                      )}
                      <span className="text-xs font-bold text-[#f2e8d4]">{mat.name}</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/6 text-[#d6a34a]">
                        R{mat.rarity}
                      </span>
                      <span className="text-xs font-extrabold text-[#f2c97d] tabular-nums">
                        ×{qty}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#948d80] truncate mt-0.5">
                      {mat.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSellMaterial(matId, Math.max(1, Math.floor(qty / 2)))}
                    className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] text-[#e5d2a4] flex items-center gap-1 shrink-0 active:scale-95"
                    title="出售一半换取 Zenny"
                  >
                    <Coins className="w-3 h-3 text-[#eab85c]" />
                    卖{Math.max(1, Math.floor(qty / 2))}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MONSTER CODEX */}
      {subTab === 'codex' && (
        <div className="flex flex-col gap-2">
          {MONSTER_LIST.map((m) => {
            const rec = state.codex[m.id];
            const kills = rec?.kills ?? 0;
            const weakEls = (
              Object.entries(m.elemHitzones) as Array<[keyof typeof ELEMENT_META, number]>
            )
              .filter(([el, val]) => el !== 'none' && val >= 18)
              .sort((a, b) => b[1] - a[1]);

            return (
              <div key={m.id} className="guild-card rounded-2xl p-2.5 flex items-start gap-2.5">
                <MonsterIcon monsterId={m.id} className="w-12 h-12 rounded-xl shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <div className="truncate">
                      <span className="text-xs font-extrabold text-[#f7ebd1]">{m.name}</span>
                      <span className="ml-1.5 text-[10px] text-[#9b9589]">
                        {ZONES[m.zoneId].name}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[#f2c97d] tabular-nums shrink-0">
                      总讨伐 {kills}（历战{rec?.temperedKills ?? 0}）
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-[#a8a194] flex-wrap gap-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] text-[#d6c9ae] tabular-nums">
                        斩{m.hitzones.slash}/打{m.hitzones.blunt}/弹{m.hitzones.ammo}
                      </span>
                      {weakEls.slice(0, 2).map(([el, val]) => (
                        <span
                          key={el}
                          className="px-1 py-[1px] rounded text-[9px] font-bold tabular-nums"
                          style={{
                            color: ELEMENT_META[el].color,
                            backgroundColor: ELEMENT_META[el].bg,
                          }}
                        >
                          {ELEMENT_META[el].label}{val}
                        </span>
                      ))}
                    </div>
                    <span className="tabular-nums text-[9px]">
                      破位{rec?.partBreaks ?? 0} · 断尾{rec?.tailSevers ?? 0}
                    </span>
                  </div>
                  <div className="mt-1 text-[9px] text-[#8d867a] truncate">
                    掉落：
                    {Array.from(new Set(m.drops.map((d) => MATERIALS[d.materialId]?.name))).join('、')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SYSTEM, OTA AUTO-UPDATE & OFFLINE SAVE */}
      {subTab === 'system' && (
        <div className="flex flex-col gap-2.5">
          {/* Custom Hunter & Palico Name Card */}
          <div className="guild-card rounded-2xl p-3">
            <div className="text-xs font-extrabold text-[#f5d896]">
              猎人名片 · 自定义角色名
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <div className="text-[10px] text-[#9b9589] mb-1">猎人名称（最多12字）</div>
                <input
                  type="text"
                  maxLength={12}
                  value={hunterNameInput}
                  onChange={(e) => setHunterNameInput(e.target.value)}
                  placeholder="输入猎人名字"
                  className="w-full px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/10 text-xs text-[#f2ead8] focus:outline-none focus:border-[#d6a34a]/55"
                />
              </div>
              <div>
                <div className="text-[10px] text-[#9b9589] mb-1">随从艾露猫名（最多8字）</div>
                <input
                  type="text"
                  maxLength={8}
                  value={palicoNameInput}
                  onChange={(e) => setPalicoNameInput(e.target.value)}
                  placeholder="输入艾露猫名字"
                  className="w-full px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/10 text-xs text-[#f2ead8] focus:outline-none focus:border-[#d6a34a]/55"
                />
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] text-emerald-300">{renameHint ?? ''}</span>
              <button
                type="button"
                onClick={() => {
                  const h = hunterNameInput.trim() || '封禁之地猎人';
                  const p = palicoNameInput.trim() || '艾露';
                  onRenameProfile(h, p);
                  setRenameHint(`已更名为「${h}」&「${p}」`);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#d6a34a]/22 border border-[#d6a34a]/50 text-[11px] font-bold text-[#f6d99a] active:scale-95"
              >
                保存名字
              </button>
            </div>
          </div>

          {/* SOS Flare Async Multiplayer Card (Phase 1) */}
          <div className="guild-card rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#f5d896]">
                🎆 救难信号 · 异步猛男助战池
              </span>
              <span className="text-[10px] text-amber-200 font-bold tabular-nums">
                烟火 ×{state.sosFlares}/{SOS_FLARE_LIMIT}
              </span>
            </div>
            <p className="mt-1 text-[10px] text-[#a8a194] leading-snug">
              当前猛男池：内置传说猛男 {DEFAULT_SOS_HUNTERS.length} 位 + 云端好友{' '}
              {state.cloudSosPool.length} 位。放烟火无延迟空降猛男帮砍 {SOS_ALLY_DURATION_MS / 1000}s 并撒广域生命粉尘！
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={state.sosFlares >= SOS_FLARE_LIMIT || state.guildPoints < SOS_FLARE_POINT_COST}
                onClick={onExchangeSosFlare}
                className="py-1.5 px-2 rounded-xl bg-amber-500/16 border border-amber-400/40 text-[10px] font-bold text-amber-200 disabled:opacity-40 active:scale-95"
              >
                {SOS_FLARE_POINT_COST}pts换烟火
              </button>
              <button
                type="button"
                disabled={sosSyncing}
                onClick={async () => {
                  setSosSyncing(true);
                  const res = await fetchCloudSosPool(updateSourceInput || appInfo.defaultSource);
                  setSosSyncing(false);
                  if (res.success) onSyncCloudSos(res.hunters);
                  setSosSyncMsg(res.message);
                }}
                className="py-1.5 px-2 rounded-xl bg-sky-500/16 border border-sky-400/40 text-[10px] font-bold text-sky-200 disabled:opacity-40 active:scale-95"
              >
                {sosSyncing ? '同步中...' : '拉取好友猛男'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const cardJson = JSON.stringify(buildMySosCard(state), null, 2);
                  navigator.clipboard?.writeText(cardJson).catch(() => {});
                  setImportText(cardJson);
                  setSosSyncMsg('已导出你的猛男援助名片 JSON（可贴入仓库 app/sos_hunters.json 供好友摇人）');
                }}
                className="py-1.5 px-2 rounded-xl bg-white/8 border border-white/12 text-[10px] font-bold text-[#eee5d2] active:scale-95"
              >
                导出我的名片
              </button>
            </div>
            {sosSyncMsg && (
              <div className="mt-1.5 text-[10px] text-amber-200 leading-snug">{sosSyncMsg}</div>
            )}
          </div>

          {/* App OTA Auto-Update Panel (PMEXAxisClicker multi-mirror pattern) */}
          <div className="guild-card-active rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#f5d896] flex items-center gap-1.5">
                <CloudDownload className="w-4 h-4 text-[#f2c97d]" />
                App 在线自动更新（多源 OTA）
              </span>
              <span className="px-1.5 py-0.5 rounded bg-white/8 text-[9px] font-bold text-[#dfd6c5] tabular-nums">
                v{appInfo.versionName} (code {appInfo.versionCode})
              </span>
            </div>

            <div className="mt-1 text-[10px] text-[#a8a194] leading-snug">
              运行形态：{appInfo.isNative ? 'Android 独立原生包（支持内建下载 + SHA-256 校验 + 原地覆盖安装不丢存档）' : 'Web/PWA 预览模式'}
            </div>

            {/* Source Repo & Optional Token */}
            <div className="mt-2 flex flex-col gap-1.5">
              <input
                type="text"
                value={updateSourceInput}
                onChange={(e) => setUpdateSourceInput(e.target.value)}
                placeholder={`更新源（留空默认 ${appInfo.defaultSource}）`}
                className="w-full px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/10 text-[11px] text-[#eee5d2] focus:outline-none focus:border-[#d6a34a]/55"
              />
              {appInfo.isNative && (
                <input
                  type="password"
                  value={updateTokenInput}
                  onChange={(e) => setUpdateTokenInput(e.target.value)}
                  placeholder={appInfo.hasToken ? '已配置 GitHub Token（留空保持不变）' : '可选：私有库 GitHub Token'}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/10 text-[11px] text-[#eee5d2] focus:outline-none focus:border-[#d6a34a]/55"
                />
              )}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    saveUpdateConfig(updateSourceInput, updateTokenInput);
                    setAppInfo(getAppInfo());
                    setConfigSavedHint('更新源配置已保存');
                  }}
                  className="py-1.5 rounded-xl bg-white/8 border border-white/10 text-[11px] font-semibold text-[#e6decb] active:scale-95"
                >
                  保存更新源
                </button>
                <button
                  type="button"
                  disabled={updateChecking}
                  onClick={() => {
                    saveUpdateConfig(updateSourceInput, updateTokenInput);
                    onStartCheckUpdate();
                    void triggerCheckUpdate();
                  }}
                  className="py-1.5 rounded-xl bg-[#d6a34a]/22 border border-[#d6a34a]/50 text-[11px] font-bold text-[#f6d99a] flex items-center justify-center gap-1 disabled:opacity-50 active:scale-95"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${updateChecking ? 'animate-spin' : ''}`} />
                  {updateChecking ? '检查中...' : '检查更新'}
                </button>
              </div>
              {configSavedHint && <div className="text-[10px] text-emerald-300">{configSavedHint}</div>}
            </div>

            {/* Check Result / Download Progress */}
            {updateCheck && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-black/45 border border-white/8 text-[10px]">
                {!updateCheck.success ? (
                  <div className="text-rose-300 whitespace-pre-wrap leading-snug">
                    {updateCheck.errorMessage}
                  </div>
                ) : updateCheck.hasUpdate && updateCheck.info ? (
                  <div>
                    <div className="flex items-center justify-between text-emerald-300 font-bold">
                      <span>✨ 发现新版本 v{updateCheck.info.versionName}</span>
                      <span className="text-[#9b9589]">
                        {updateCheck.sourceLabel} {updateCheck.info.sizeText}
                      </span>
                    </div>
                    {updateCheck.info.changelog && (
                      <div className="mt-1 text-[#dfd5c1] leading-snug">
                        {updateCheck.info.changelog}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => triggerDownloadAndInstall()}
                      className="mt-2 w-full py-2 rounded-xl bg-gradient-to-r from-[#b8822c] via-[#d6a34a] to-[#b8822c] text-[#141008] font-extrabold text-xs active:scale-[0.98]"
                    >
                      立即下载并覆盖安装 v{updateCheck.info.versionName}
                    </button>
                  </div>
                ) : (
                  <div className="text-emerald-300">
                    ✓ 已是最新版本 v{updateCheck.currentVersionName}（{updateCheck.sourceLabel}）
                  </div>
                )}
              </div>
            )}

            {downloadProgress && (
              <div className="mt-2">
                <div className="text-[10px] text-[#f2c97d] mb-1">{downloadProgress.text}</div>
                <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#b8822c] to-[#f2c97d] transition-all"
                    style={{ width: `${downloadProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {updateMessage && (
              <div className="mt-2 text-[10px] text-amber-200 whitespace-pre-wrap leading-snug">
                {updateMessage}
              </div>
            )}
          </div>

          <div className="guild-card rounded-2xl p-3">
            <div className="text-xs font-bold text-[#f4d898] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              离线挂机补算体验
            </div>
            <p className="mt-1 text-[10px] text-[#9b9589] leading-relaxed">
              离线满 {OFFLINE_THRESHOLD_SEC} 秒后重新打开会自动按当前配装与区域补算最高 {OFFLINE_CAP_SEC / 3600} 小时离线收益。你也可以点下方按钮立即模拟一次 30 分钟离线结算：
            </p>
            <button
              type="button"
              onClick={onSimulateOffline}
              className="mt-2.5 w-full py-2 rounded-xl bg-[#d6a34a]/20 border border-[#d6a34a]/45 text-xs font-bold text-[#f6d99a] active:scale-[0.98] transition"
            >
              模拟 30 分钟离线挂机结算
            </button>
          </div>

          <div className="guild-card rounded-2xl p-3">
            <div className="text-xs font-bold text-[#f4d898]">跨设备存档迁移 (Base64)</div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="导出后会显示存档码，或粘贴存档码导入..."
              rows={3}
              className="mt-2 w-full p-2 rounded-xl bg-black/45 border border-white/10 text-[10px] text-[#e5decb] font-mono focus:outline-none focus:border-[#d6a34a]/50"
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopySave}
                className="py-1.5 rounded-xl bg-white/8 border border-white/10 text-[11px] font-semibold text-[#eee5d3] flex items-center justify-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                导出存档码
              </button>
              <button
                type="button"
                onClick={handleImport}
                className="py-1.5 rounded-xl bg-[#d6a34a]/20 border border-[#d6a34a]/40 text-[11px] font-semibold text-[#f6d99a] flex items-center justify-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                导入覆盖
              </button>
            </div>
            {feedback && <div className="mt-2 text-[10px] text-emerald-300">{feedback}</div>}
          </div>

          <div className="guild-card rounded-2xl p-3 flex items-center justify-between">
            <span className="text-xs text-rose-300 font-semibold">重置本地存档</span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-[11px] font-bold text-rose-200 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重置档案
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-lg bg-white/8 text-[10px] text-[#cfc7b8]"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-[10px] font-bold text-white"
                >
                  确认清空
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
