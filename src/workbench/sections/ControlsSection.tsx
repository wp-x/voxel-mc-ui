import React, { useMemo, useState } from "react";
import {
  McStoneButton,
  PixelCardFrame,
  PixelCheckbox,
  PixelIconButton,
  PixelInput,
  PixelRadioGroup,
  PixelSearchBox,
  PixelSelect,
  PixelSlider,
  PixelSwitch,
  PixelTextarea,
  QuickActionDock,
  SegmentedControl,
  useMcUi,
  usePixelToast,
} from "../../lib";
import type {
  ControlSize,
  McStoneButtonVariant,
  PixelSelectOption,
} from "../../lib";
import { CodeSnippetBox } from "../CodeSnippetBox";
import { SectionHeader } from "../SectionHeader";

const BIOME_SELECT_OPTIONS: PixelSelectOption[] = [
  {
    value: "dawn",
    label: "通用晨光",
    description: "中性青岩与暖金高光",
    icon: "sunrise",
    rarity: "common",
  },
  {
    value: "spring",
    label: "青玉春芽",
    description: "翡翠绿与亮金辅助色",
    icon: "harvest_basket",
    rarity: "uncommon",
  },
  {
    value: "summer",
    label: "晴空天青",
    description: "清透水青与冰晶高光",
    icon: "potion_iced",
    rarity: "rare",
  },
  {
    value: "autumn",
    label: "暖阳琥珀",
    description: "温暖焦糖与金叶光泽",
    icon: "golden_ginkgo",
    rarity: "legendary",
  },
  {
    value: "hidden",
    label: "紫金秘境",
    description: "隐藏跑马灯与秘境紫雾",
    icon: "mystic_flower",
    rarity: "hidden",
  },
];

export const ControlsSection: React.FC = () => {
  const { playSound } = useMcUi();
  const { push } = usePixelToast();

  // Interactive McStoneButton playground
  const [btnVariant, setBtnVariant] = useState<McStoneButtonVariant>("emerald");
  const [btnSize, setBtnSize] = useState<ControlSize>("md");
  const [btnLoading, setBtnLoading] = useState(false);
  const [btnDisabled, setBtnDisabled] = useState(false);
  const [btnSparkle, setBtnSparkle] = useState(true);
  const [btnHotkey, setBtnHotkey] = useState(true);

  // Forms state
  const [segValue, setSegValue] = useState("all");
  const [inputVal, setInputVal] = useState("VoxelMC_Builder");
  const [inputError, setInputError] = useState<string | undefined>(undefined);
  const [textareaVal, setTextareaVal] = useState(
    "所有表单槽位使用内凹深色像素边与 1px 高光唇缘，校验失败时播放 redstone 蜂鸣并触发水平抖动。"
  );
  const [searchVal, setSearchVal] = useState("");
  const [selectVal, setSelectVal] = useState("hidden");
  const [checkA, setCheckA] = useState(true);
  const [checkB, setCheckB] = useState(false);
  const [checkInd, setCheckInd] = useState(true);
  const [radioVal, setRadioVal] = useState("snappy");
  const [swRedstone, setSwRedstone] = useState(true);
  const [swEmerald, setSwEmerald] = useState(true);
  const [swGold, setSwGold] = useState(false);
  const [swAmethyst, setSwAmethyst] = useState(true);
  const [sliderVal, setSliderVal] = useState(65);
  const [dockActive, setDockActive] = useState("build");

  const buttonJsx = useMemo(() => {
    const props: string[] = [
      `variant="${btnVariant}"`,
      `size="${btnSize}"`,
      `leftIcon="hud_miner_pickaxe"`,
      `label="锻造方块"`,
    ];
    if (btnLoading) props.push("loading");
    if (btnDisabled) props.push("disabled");
    if (btnSparkle) props.push("sparkleOnClick");
    if (btnHotkey) props.push(`hotkey="E"`);
    return `<McStoneButton\n  ${props.join("\n  ")}\n/>`;
  }, [btnVariant, btnSize, btnLoading, btnDisabled, btnSparkle, btnHotkey]);

  return (
    <div className="wb-stack" style={{ gap: 22 }}>
      <SectionHeader
        icon="hud_miner_pickaxe"
        eyebrow="04 · ACTIONS & FORMS"
        title="按钮与表单控件（全部 12 枚交互控件）"
        description="覆盖石材浮雕按钮、快捷图标坞、分段切换器、带抖动校验的输入框与多行文本域、搜索框、稀有度下拉选择、复选/半选框、单选组、四色红石开关及刻度滑块。"
        badgeText="12 CONTROLS"
      />

      {/* 1. McStoneButton Live Playground */}
      <PixelCardFrame
        mode="gilded"
        header={<span style={{ fontWeight: 800, fontSize: 13 }}>McStoneButton 交互工坊（实时生成 JSX）</span>}
      >
        <div className="wb-grid-2" style={{ alignItems: "start" }}>
          <div className="wb-stack" style={{ gap: 14 }}>
            <div
              className="wb-preview-stage"
              style={{
                minHeight: 120,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <McStoneButton
                variant={btnVariant}
                size={btnSize}
                loading={btnLoading}
                disabled={btnDisabled}
                sparkleOnClick={btnSparkle}
                hotkey={btnHotkey ? "E" : undefined}
                leftIcon="hud_miner_pickaxe"
                label="锻造方块"
                onClick={() =>
                  push({
                    variant: "reward_delta",
                    title: "石钮点击触发",
                    rewardDelta: `变体: ${btnVariant}`,
                    durationMs: 1600,
                    sound: false,
                  })
                }
              />
            </div>

            <div className="wb-row" style={{ gap: 8 }}>
              {(
                ["stone", "emerald", "gold", "redstone", "amethyst", "plaque", "ghost"] as McStoneButtonVariant[]
              ).map((v) => (
                <McStoneButton
                  key={v}
                  size="sm"
                  variant={btnVariant === v ? v : "stone"}
                  pressed={btnVariant === v}
                  label={v}
                  onClick={() => setBtnVariant(v)}
                />
              ))}
            </div>

            <SegmentedControl<ControlSize>
              size="sm"
              accent="gold"
              value={btnSize}
              onChange={setBtnSize}
              options={[
                { value: "sm", label: "SM" },
                { value: "md", label: "MD" },
                { value: "lg", label: "LG" },
                { value: "xl", label: "XL" },
              ]}
            />

            <div className="wb-row" style={{ gap: 16 }}>
              <PixelCheckbox checked={btnLoading} onChange={setBtnLoading} label="loading" />
              <PixelCheckbox checked={btnDisabled} onChange={setBtnDisabled} label="disabled" />
              <PixelCheckbox checked={btnSparkle} onChange={setBtnSparkle} label="sparkleOnClick" />
              <PixelCheckbox checked={btnHotkey} onChange={setBtnHotkey} label="hotkey" />
            </div>
          </div>

          <CodeSnippetBox title="实时 JSX 代码" language="TSX" code={buttonJsx} />
        </div>
      </PixelCardFrame>

      {/* 2. PixelIconButton + QuickActionDock + SegmentedControl */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelIconButton & QuickActionDock</span>}
        >
          <div className="wb-stack" style={{ gap: 16 }}>
            <div className="wb-row" style={{ gap: 10 }}>
              <PixelIconButton icon="hud_home" ariaLabel="主页" variant="plaque" label="主页" />
              <PixelIconButton icon="hud_coin" ariaLabel="金币" variant="gold" badge={9} label="金币" />
              <PixelIconButton icon="hud_diamond" ariaLabel="核心" variant="stone" label="核心" />
              <PixelIconButton
                icon="mystic_flower"
                ariaLabel="秘境"
                variant="hidden"
                badge="!"
                active
                label="秘境"
              />
            </div>

            <QuickActionDock
              ariaLabel="示例快捷操作坞"
              items={[
                {
                  id: "build",
                  icon: "hud_miner_pickaxe",
                  label: "建造",
                  ariaLabel: "建造模式",
                  active: dockActive === "build",
                  onClick: () => setDockActive("build"),
                },
                {
                  id: "bag",
                  icon: "map_backpack",
                  label: "背包",
                  ariaLabel: "打开背包",
                  badge: 12,
                  active: dockActive === "bag",
                  onClick: () => setDockActive("bag"),
                },
                {
                  id: "scroll",
                  icon: "map_scroll",
                  label: "任务",
                  ariaLabel: "任务日志",
                  active: dockActive === "scroll",
                  onClick: () => setDockActive("scroll"),
                },
                {
                  id: "chat",
                  icon: "map_chat",
                  label: "对话",
                  ariaLabel: "对话记录",
                  variant: "hidden",
                  active: dockActive === "chat",
                  onClick: () => setDockActive("chat"),
                },
              ]}
            />
          </div>
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>SegmentedControl（4 种强调色）</span>}
        >
          <div className="wb-stack" style={{ gap: 12 }}>
            <SegmentedControl
              accent="gold"
              value={segValue}
              onChange={setSegValue}
              options={[
                { value: "all", label: "全部" },
                { value: "hud", label: "HUD" },
                { value: "fx", label: "特效" },
              ]}
            />
            <SegmentedControl
              accent="plaque"
              value={segValue}
              onChange={setSegValue}
              options={[
                { value: "all", label: "晨光" },
                { value: "hud", label: "春芽" },
                { value: "fx", label: "天青" },
              ]}
            />
            <SegmentedControl
              accent="emerald"
              value={segValue}
              onChange={setSegValue}
              options={[
                { value: "all", label: "实时 60fps" },
                { value: "hud", label: "逐帧控制" },
                { value: "fx", label: "静态模式" },
              ]}
            />
            <SegmentedControl
              accent="amethyst"
              value={segValue}
              onChange={setSegValue}
              options={[
                { value: "all", label: "普通" },
                { value: "hud", label: "传说" },
                { value: "fx", label: "隐藏" },
              ]}
            />
          </div>
        </PixelCardFrame>
      </div>

      {/* 3. Inputs, Textarea, SearchBox, Select */}
      <div className="wb-grid-2">
        <PixelCardFrame
          mode="standard"
          header={
            <div className="wb-row" style={{ justifyContent: "space-between", width: "100%" }}>
              <span style={{ fontWeight: 800, fontSize: 13 }}>
                PixelInput / PixelSearchBox / PixelTextarea
              </span>
              <McStoneButton
                size="sm"
                variant="redstone"
                label={inputError ? "清除错误" : "触发错误抖动"}
                onClick={() => {
                  if (inputError) {
                    setInputError(undefined);
                    playSound("click");
                  } else {
                    setInputError("工坊名称格式不正确，请勿包含保留字符");
                  }
                }}
              />
            </div>
          }
        >
          <div className="wb-stack" style={{ gap: 14 }}>
            <PixelInput
              label="工坊标识名"
              leftIcon="hud_miner_pickaxe"
              value={inputVal}
              onChange={(e) => {
                setInputVal(e.target.value);
                if (inputError) setInputError(undefined);
              }}
              clearable
              showCount
              maxLength={24}
              error={inputError}
              success={!inputError ? "校验通过" : undefined}
              hint="点击右上角红石按钮可体验错误抖动 + error_buzz 音效"
            />
            <PixelSearchBox
              label="组件搜索槽"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              onSearch={(q) =>
                push({
                  variant: "standard",
                  title: `执行搜索：${q || "（空）"}`,
                  durationMs: 1800,
                })
              }
            />
            <PixelTextarea
              label="设计说明备注"
              value={textareaVal}
              onChange={(e) => setTextareaVal(e.target.value)}
              maxLength={120}
              rows={3}
            />
          </div>
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelSelect / PixelSlider</span>}
        >
          <div className="wb-stack" style={{ gap: 18 }}>
            <PixelSelect
              label="生态稀有度选择（含色点与像素图标）"
              options={BIOME_SELECT_OPTIONS}
              value={selectVal}
              onChange={setSelectVal}
              hint="支持方向键 ↑/↓、Enter 选择与 Esc 收起"
            />

            <PixelSlider
              label="粒子爆发密度"
              min={0}
              max={100}
              step={5}
              value={sliderVal}
              onChange={setSliderVal}
              unit="%"
              accent="gold"
              showTicks
            />
            <PixelSlider
              label="弹簧阻尼比"
              min={6}
              max={30}
              step={2}
              defaultValue={14}
              accent="emerald"
              showTicks
            />
            <PixelSlider
              label="秘境辉光强度"
              min={0}
              max={100}
              step={10}
              defaultValue={80}
              unit="%"
              accent="amethyst"
              showTicks
            />
          </div>
        </PixelCardFrame>
      </div>

      {/* 4. Checkbox, RadioGroup, Switch */}
      <div className="wb-grid-3">
        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelCheckbox（含半选）</span>}
        >
          <div className="wb-stack" style={{ gap: 12 }}>
            <PixelCheckbox
              checked={checkA}
              onChange={setCheckA}
              label="启用斜向光泽扫掠"
              description="悬停或解锁时触发 specular sheen"
            />
            <PixelCheckbox
              checked={checkB}
              onChange={setCheckB}
              label="自动保存工作台状态"
              description="本地预览保持零外部依赖"
            />
            <PixelCheckbox
              indeterminate={checkInd}
              checked={!checkInd}
              onChange={() => setCheckInd((i) => !i)}
              label="半选态 (indeterminate)"
              description="点击可在半选与选中间切换"
            />
          </div>
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelRadioGroup</span>}
        >
          <PixelRadioGroup
            label="物理弹簧预设"
            value={radioVal}
            onChange={setRadioVal}
            options={[
              { value: "snappy", label: "Snappy 干脆弹跳", description: "damping 14 / stiffness 230" },
              { value: "standard", label: "Standard 标准阻尼", description: "damping 16 / stiffness 210" },
              { value: "bump", label: "Bump 顽皮肩撞", description: "damping 10 / stiffness 215" },
            ]}
          />
        </PixelCardFrame>

        <PixelCardFrame
          mode="standard"
          header={<span style={{ fontWeight: 800, fontSize: 13 }}>PixelSwitch（4 种红石色系）</span>}
        >
          <div className="wb-stack" style={{ gap: 12 }}>
            <PixelSwitch
              accent="redstone"
              checked={swRedstone}
              onChange={setSwRedstone}
              label="Redstone 红石充能"
            />
            <PixelSwitch
              accent="emerald"
              checked={swEmerald}
              onChange={setSwEmerald}
              label="Emerald 翡翠护盾"
            />
            <PixelSwitch
              accent="gold"
              checked={swGold}
              onChange={setSwGold}
              label="Gold 鎏金光晕"
            />
            <PixelSwitch
              accent="amethyst"
              checked={swAmethyst}
              onChange={setSwAmethyst}
              label="Amethyst 紫晶秘境"
            />
          </div>
        </PixelCardFrame>
      </div>
    </div>
  );
};
