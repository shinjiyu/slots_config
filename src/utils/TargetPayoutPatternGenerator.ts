/**
 * 实用算法：给定连线和目标赔率，输出达到该赔率的 3×5 符号图案
 * 流程：关系编码候选 → 连通域分析 → 按目标赔率做符号分配 → 输出网格
 */

import { Payline, Position, Symbol } from '../types';
import { RelationEncodingTraversal, TraversalResult } from './RelationEncodingTraversal';
import { ConsecutiveDetector } from './ConsecutiveDetector';
import { ConnectedComponentAnalyzer, EnhancedConsecutiveMatch } from './ConnectedComponentAnalyzer';

export interface TargetPayoutPatternResult {
  /** 3×5 符号矩阵，每格为 symbol.id */
  pattern: string[][];
  /** 关系编码 (36 位) */
  encoding: boolean[];
  /** 实际总赔率 */
  totalPayout: number;
  /** 连通域 → 分配的符号 */
  componentAssignment: Map<number, string>;
  /** 序列/组合标识，便于追溯 */
  sequenceIds?: number[];
}

export interface GeneratePatternsForPayoutOptions {
  /** 赔率容差，默认 5 */
  tolerance?: number;
  /** 最多返回几个图案，默认 5 */
  maxPatterns?: number;
  /** 搜索时最多遍历多少组合，默认 100000 */
  maxSearch?: number;
}

/**
 * 为每个连通域汇总「若分配某符号，该域贡献的赔率」
 * matches 中同一 (componentId, symbolId) 可能有多条（多条线穿过同一域），需按 symbol 汇总
 */
function getPayoutPerComponentBySymbol(
  matches: EnhancedConsecutiveMatch[]
): Map<number, Map<string, number>> {
  const byComponent = new Map<number, Map<string, number>>();
  for (const m of matches) {
    if (!byComponent.has(m.componentId)) {
      byComponent.set(m.componentId, new Map());
    }
    const symMap = byComponent.get(m.componentId)!;
    symMap.set(m.symbolId, (symMap.get(m.symbolId) ?? 0) + m.payout);
  }
  return byComponent;
}

/**
 * 为各连通域选一个符号，使总赔率等于 targetPayout
 * 回溯枚举，分量通常较小
 */
function findSymbolAssignment(
  componentIds: number[],
  payoutByComponentBySymbol: Map<number, Map<string, number>>,
  targetPayout: number
): Map<number, string> | null {
  if (componentIds.length === 0) {
    return targetPayout === 0 ? new Map() : null;
  }
  const compId = componentIds[0];
  const rest = componentIds.slice(1);
  const options = payoutByComponentBySymbol.get(compId);
  if (!options || options.size === 0) return null;
  for (const [symbolId, payout] of options) {
    const sub = findSymbolAssignment(rest, payoutByComponentBySymbol, targetPayout - payout);
    if (sub !== null) {
      sub.set(compId, symbolId);
      return sub;
    }
  }
  return null;
}

/**
 * 从连通域 + 符号分配 生成 3×5 网格；未出现在 assignment 中的域用 defaultSymbolId 填充
 */
function buildGridFromAssignment(
  components: { id: number; positions: Position[] }[],
  assignment: Map<number, string>,
  defaultSymbolId?: string
): string[][] {
  const grid: string[][] = Array(3)
    .fill(null)
    .map(() => Array(5).fill(''));
  for (const comp of components) {
    const symbolId = assignment.get(comp.id) ?? defaultSymbolId ?? '';
    for (const pos of comp.positions) {
      grid[pos.row][pos.col] = symbolId;
    }
  }
  if (defaultSymbolId) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        if (!grid[r][c]) grid[r][c] = defaultSymbolId;
      }
    }
  }
  return grid;
}

/**
 * 给定一个关系编码（TraversalResult），尝试找到符号分配使总赔率在 [targetPayout - tolerance, targetPayout + tolerance]，并生成图案
 * 注意：遍历阶段用的是「矩阵总赔率」，实际可达成的是「每域选一符号」的增强总赔率，故以解析后的 totalPayout 为准
 */
function tryResolvePatternFromResult(
  result: TraversalResult,
  paylines: Payline[],
  symbols: Symbol[],
  targetPayout: number,
  tolerance: number
): TargetPayoutPatternResult | null {
  const encoding = result.encoding;
  const defaultSymbolId = symbols[0]?.id ?? '';
  const { matches, components, payoutMatrix } = ConsecutiveDetector.detectConsecutiveWithComponents(
    encoding,
    paylines,
    symbols
  );
  const payoutByComponentBySymbol = getPayoutPerComponentBySymbol(matches);
  const componentIds = components.map((c) => c.id);
  const assigned = findSymbolAssignment(componentIds, payoutByComponentBySymbol, targetPayout);
  if (assigned) {
    let total = 0;
    for (const [cid, symId] of assigned) {
      total += payoutByComponentBySymbol.get(cid)?.get(symId) ?? 0;
    }
    const pattern = buildGridFromAssignment(components, assigned, defaultSymbolId);
    return {
      pattern,
      encoding,
      totalPayout: total,
      componentAssignment: assigned,
    };
  }
  const bestTotal = payoutMatrix.totalPayout;
  if (Math.abs(bestTotal - targetPayout) <= tolerance) {
    const bestAssignment = new Map<number, string>();
    for (const r of payoutMatrix.resolvedMatches) {
      bestAssignment.set(r.componentId, r.symbolId);
    }
    const pattern = buildGridFromAssignment(components, bestAssignment, defaultSymbolId);
    return {
      pattern,
      encoding,
      totalPayout: bestTotal,
      componentAssignment: bestAssignment,
    };
  }
  return null;
}

/**
 * 给定连线和目标赔率，生成若干达到该赔率的 3×5 符号图案
 * 使用现有 RelationEncodingTraversal 做目标赔率搜索，再对每个候选做连通域 + 符号分配
 */
export async function generatePatternsForPayout(
  paylines: Payline[],
  symbols: Symbol[],
  targetPayout: number,
  options: GeneratePatternsForPayoutOptions = {}
): Promise<TargetPayoutPatternResult[]> {
  const {
    tolerance = 5,
    maxPatterns = 5,
    maxSearch = 100000,
  } = options;

  const traversal = new RelationEncodingTraversal();
  // 不按矩阵总赔率过滤，直接收集前 N 个编码（矩阵总赔率与可达成总赔率尺度不同），后续按解析后的 totalPayout 过滤
  const { results: rawCandidates } = await traversal.traverseAllCombinations(paylines, symbols, {
    minPayout: 0,
    maxPayout: Infinity,
    maxResults: Math.min(maxSearch, 10000),
    onProgress: undefined,
  });
  const candidates = rawCandidates;

  const results: TargetPayoutPatternResult[] = [];
  const seen = new Set<string>();

  for (const result of candidates) {
    if (results.length >= maxPatterns) break;
    const resolved = tryResolvePatternFromResult(
      result,
      paylines,
      symbols,
      targetPayout,
      tolerance
    );
    if (!resolved) continue;
    if (Math.abs(resolved.totalPayout - targetPayout) > tolerance) continue;
    const key = resolved.pattern.map((r) => r.join(',')).join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(resolved);
  }

  return results;
}
