import React from 'react';
import { Composition } from 'remotion';
import { ArchFlow, ArchFlowProps } from './templates/ArchFlow';
import { CodeSpotlight, CodeSpotlightProps } from './templates/CodeSpotlight';
import { MetricImpact, MetricImpactProps } from './templates/MetricImpact';
import { SplitCompare, SplitCompareProps } from './templates/SplitCompare';
import { StepLadder, StepLadderProps } from './templates/StepLadder';
import { NewsSpotlight, NewsSpotlightProps } from './templates/NewsSpotlight';
import { BrollHud, BrollHudProps } from './templates/BrollHud';
import { BleedCard } from './custom/BleedCard';
import { CapitalCompare } from './custom/CapitalCompare';
import { DepreciationFull } from './custom/DepreciationFull';
import { LatencyWall } from './custom/LatencyWall';
import { PolicyShift } from './custom/PolicyShift';
import { QuoteFull } from './custom/QuoteFull';
import { SourceDocCard } from './custom/SourceDocCard';
import { StageMode, TOKENS } from './tokens';

const dynamicMeta = ({ props }: { props: { mode?: StageMode; durationInFrames?: number } }) => {
  const mode: StageMode =
    props.mode === 'arch_pip' ? 'arch_pip' : props.mode === 'full' ? 'full' : 'top_card';
  return {
    durationInFrames: Math.max(30, props.durationInFrames || 150),
    width: TOKENS.stage[mode].width,
    height: TOKENS.stage[mode].height,
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MetricImpact"
        component={MetricImpact as React.FC<any>}
        durationInFrames={150}
        fps={30}
        width={TOKENS.stage.top_card.width}
        height={TOKENS.stage.top_card.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{
          mode: 'top_card',
          title: '核心指标',
          value: 100,
        } as MetricImpactProps}
      />

      <Composition
        id="CodeSpotlight"
        component={CodeSpotlight as React.FC<any>}
        durationInFrames={180}
        fps={30}
        width={TOKENS.stage.arch_pip.width}
        height={TOKENS.stage.arch_pip.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{
          mode: 'arch_pip',
          filename: 'terminal.sh',
          lines: [],
        } as CodeSpotlightProps}
      />

      <Composition
        id="ArchFlow"
        component={ArchFlow as React.FC<any>}
        durationInFrames={180}
        fps={30}
        width={TOKENS.stage.arch_pip.width}
        height={TOKENS.stage.arch_pip.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{
          mode: 'arch_pip',
          headline: '架构演示',
          cols: 2,
          rows: 2,
          nodes: [],
          edges: [],
        } as ArchFlowProps}
      />

      <Composition
        id="SplitCompare"
        component={SplitCompare as React.FC<any>}
        durationInFrames={150}
        fps={30}
        width={TOKENS.stage.top_card.width}
        height={TOKENS.stage.top_card.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{
          mode: 'top_card',
          headline: '结构对比',
          left: { tag: '旧逻辑', title: '表面现象', accent: 'alert', points: [] },
          right: { tag: '新架构', title: '底层真相', accent: 'emerald', points: [] },
        } as SplitCompareProps}
      />

      <Composition
        id="StepLadder"
        component={StepLadder as React.FC<any>}
        durationInFrames={180}
        fps={30}
        width={TOKENS.stage.top_card.width}
        height={TOKENS.stage.top_card.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{
          mode: 'top_card',
          headline: '三步拆解',
          steps: [],
        } as StepLadderProps}
      />

      <Composition
        id="SourceDocCard"
        component={SourceDocCard as React.FC<any>}
        durationInFrames={300}
        fps={30}
        width={TOKENS.stage.arch_pip.width}
        height={TOKENS.stage.arch_pip.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{ mode: 'arch_pip', lines: [] }}
      />

      <Composition
        id="CapitalCompare"
        component={CapitalCompare as React.FC<any>}
        durationInFrames={300}
        fps={30}
        width={TOKENS.stage.arch_pip.width}
        height={TOKENS.stage.arch_pip.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{ mode: 'arch_pip', phase: 'both' }}
      />

      <Composition
        id="LatencyWall"
        component={LatencyWall as React.FC<any>}
        durationInFrames={300}
        fps={30}
        width={TOKENS.stage.arch_pip.width}
        height={TOKENS.stage.arch_pip.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{ mode: 'arch_pip' }}
      />

      <Composition
        id="DepreciationFull"
        component={DepreciationFull as React.FC<any>}
        durationInFrames={300}
        fps={30}
        width={TOKENS.stage.full.width}
        height={TOKENS.stage.full.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{ mode: 'full' }}
      />

      <Composition
        id="BleedCard"
        component={BleedCard as React.FC<any>}
        durationInFrames={300}
        fps={30}
        width={TOKENS.stage.arch_pip.width}
        height={TOKENS.stage.arch_pip.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{ mode: 'arch_pip' }}
      />

      <Composition
        id="PolicyShift"
        component={PolicyShift as React.FC<any>}
        durationInFrames={300}
        fps={30}
        width={TOKENS.stage.arch_pip.width}
        height={TOKENS.stage.arch_pip.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{ mode: 'arch_pip', state: 'tighten' }}
      />

      <Composition
        id="QuoteFull"
        component={QuoteFull as React.FC<any>}
        durationInFrames={300}
        fps={30}
        width={TOKENS.stage.full.width}
        height={TOKENS.stage.full.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{ mode: 'full' }}
      />

      <Composition
        id="NewsSpotlight"
        component={NewsSpotlight as React.FC<any>}
        durationInFrames={240}
        fps={30}
        width={TOKENS.stage.top_card.width}
        height={TOKENS.stage.top_card.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{
          mode: 'top_card',
          src: '',
          sourceName: '来源',
          publishDate: '',
          headline: '新闻实证',
          highlights: [],
        } as NewsSpotlightProps}
      />

      <Composition
        id="BrollHud"
        component={BrollHud as React.FC<any>}
        durationInFrames={240}
        fps={30}
        width={TOKENS.stage.arch_pip.width}
        height={TOKENS.stage.arch_pip.height}
        calculateMetadata={dynamicMeta}
        defaultProps={{
          mode: 'arch_pip',
          badgeLabel: '资料画面',
          sourceName: '来源',
          publishDate: '',
          keywords: [],
        } as BrollHudProps}
      />
    </>
  );
};
