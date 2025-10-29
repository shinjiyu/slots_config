# 老虎机关系编码算法流程整理

## 名词对照表

### 核心概念
| 代码中的名称 | 标准术语 | 英文术语 | 说明 |
|-------------|---------|----------|------|
| ConnectionGroupInterface | 关系编码组 | Relation Encoding Group | 包含9位编码及其衍生属性的数据结构 |
| encoding | 核心关系编码 | Core Relation Encoding | 9位布尔数组，描述3x3连接关系 |
| entryCode | 右接口状态 | Right Interface State | 3位二进制，表示右列哪些位置有连接进来 |
| exitCode | 左接口状态 | Left Interface State | 3位二进制，表示左列哪些位置有连接出去 |
| entryPattern | 右相等模式 | Right Equality Pattern | 右列位置间的相等关系模式 |
| exitPattern | 左相等模式 | Left Equality Pattern | 左列位置间的相等关系模式 |
| compatibilityTable | 接口兼容性查找表 | Interface Compatibility Lookup Table | 4维数组，快速判断编码组间兼容性 |

### 算法阶段
| 代码中的名称 | 标准术语 | 英文术语 | 说明 |
|-------------|---------|----------|------|
| precompute() | 关系编码预计算 | Relation Encoding Precomputation | 算法的预处理阶段 |
| generateValidConnectionGroups() | 有效编码组生成 | Valid Encoding Group Generation | 从2^9种可能中筛选有效编码 |
| isValidConnectionEncoding() | 连通性一致性验证 | Connectivity Consistency Validation | 使用并查集检查传递性约束 |
| buildCompatibilityTable() | 兼容性表构建 | Compatibility Table Construction | 建立4维兼容性查找表 |
| buildIndices() | 索引构建 | Index Construction | 建立多种查询索引 |
| generateAllValidSequences() | 连线序列生成 | Payline Sequence Generation | 生成所有有效的4组连续序列 |
| sequenceToFullEncoding() | 完整编码转换 | Full Encoding Conversion | 4组序列转36位完整编码 |
| generatePaylineConnections() | 连线连接组映射 | Payline Connection Mapping | 为具体连线生成连接组描述 |

### 数据结构
| 代码中的名称 | 标准术语 | 英文术语 | 说明 |
|-------------|---------|----------|------|
| UnionFind | 并查集 | Disjoint Set Union | 用于检测连通性的数据结构 |
| EqualityPattern | 相等模式枚举 | Equality Pattern Enum | 5种位置相等关系模式 |
| groupsByExitCode | 左接口索引 | Left Interface Index | 按左接口状态分组的索引 |
| groupsByEntryCode | 右接口索引 | Right Interface Index | 按右接口状态分组的索引 |
| PaylineConnectionGroup | 连线连接组 | Payline Connection Group | 单条连线的完整连接组描述 |
| sequence | 4组序列 | 4-Group Sequence | 4个连续关系编码组的序列 |
| fullEncoding | 36位完整编码 | 36-bit Full Encoding | 完整的老虎机关系编码 |
| bitIndex | 位索引 | Bit Index | 36位编码中的位位置 (0-35) |
| getConnectionBit | 连接位计算 | Connection Bit Calculation | 位置坐标到位索引的转换函数 |
| 组偏移 | 列组偏移 | Column Group Offset | 每组9位在36位中的起始位置 |

### 相等模式
| 枚举值 | 标准术语 | 英文术语 | 数学表示 | 说明 |
|-------|---------|----------|----------|------|
| ALL_DIFFERENT | 全不同 | All Different | 0≠1≠2 | 三个位置互不相等 |
| ALL_SAME | 全相同 | All Same | 0=1=2 | 三个位置完全相等 |
| FIRST_TWO | 前二相同 | First Two Same | 0=1≠2 | 第1、2位置相等，第3位置不同 |
| LAST_TWO | 后二相同 | Last Two Same | 0≠1=2 | 第2、3位置相等，第1位置不同 |
| FIRST_LAST | 首尾相同 | First Last Same | 0=2≠1 | 第1、3位置相等，第2位置不同 |

### 兼容性规则
| 规则名称 | 数学表达式 | 说明 |
|---------|-----------|------|
| 交集兼容性 | (exitCode & entryCode) ≠ 0 | 左右接口必须有重叠 |
| 子集兼容性 | (exitCode \| entryCode) = exitCode | 右接口是左接口的子集 |
| 模式一致性 | exitPattern = entryPattern | 左右相等模式必须匹配 |

### 36位编码规范
| 规范项 | 定义 | 说明 |
|-------|------|------|
| 位序 | 从右到左，低位到高位 | 位0在最右，位35在最左 |
| 分组 | 4组×9位 | 每组对应相邻两列间的连接 |
| 组序 | 从左到右的列顺序 | 组0(列0→1), 组1(列1→2), 组2(列2→3), 组3(列3→4) |
| 组内序 | 行优先，3×3矩阵按行展开 | 位0-2(行0), 位3-5(行1), 位6-8(行2) |
| 位计算 | bitIndex = colGroup×9 + fromRow×3 + toRow | 标准位索引计算公式 |

---

## 算法概述

### 算法名称
老虎机关系编码算法 (Slot Machine Relation Encoding Algorithm)

### 核心思想
通过预计算所有可能的连接关系编码，将复杂的连线检测转化为高效的编码匹配和查表操作

### 主要目标
1. 将连线检测的时间复杂度从O(n²)降低到O(1)
2. 通过预计算压缩搜索空间
3. 支持复杂的连线规则和约束


---

## 算法组件分析

### 1. 核心类/模块

#### 类名：
- **功能**：
- **主要方法**：
- **输入**：
- **输出**：
- **备注**：

#### 类名：
- **功能**：
- **主要方法**：
- **输入**：
- **输出**：
- **备注**：

---

## 算法流程步骤

### 步骤1：连接编码结构预处理 (预计算阶段)
- **描述**：生成所有有效的连接关系编码，与具体符号和连线数量无关
- **输入**：无 (纯理论计算)
- **处理逻辑**：
  1. 枚举所有2^9=512种可能的9位连接编码
  2. 使用并查集检查传递性约束，排除无效编码
  3. 为每个有效编码计算4个附加属性：
     - 出口状态 (exitCode): 3位二进制，表示左列哪些位置有连接出去
     - 入口状态 (entryCode): 3位二进制，表示右列哪些位置有连接进来  
     - 出口相等模式 (exitPattern): 左列位置间的相等关系模式
     - 入口相等模式 (entryPattern): 右列位置间的相等关系模式
- **输出**：有效连接组集合 (约127个)
- **时间复杂度**：O(1) - 预计算一次，后续直接使用

### 步骤2：兼容性表构建
- **描述**：建立4维兼容性查找表，用于快速判断连接组间的兼容性
- **输入**：有效连接组集合
- **处理逻辑**：
  1. 构建4维数组 [exitCode][entryCode][exitPattern][entryPattern]
  2. 应用兼容性规则：
     - 交集兼容性：(exitCode & entryCode) != 0
     - 子集兼容性：(exitCode | entryCode) == exitCode  
     - 模式一致性：exitPattern == entryPattern
- **输出**：4维兼容性表
- **时间复杂度**：O(1) - 预计算

### 步骤3：索引建立
- **描述**：建立多种索引以加速查询
- **输入**：有效连接组集合
- **处理逻辑**：
  1. 按出口状态建立索引 (groupsByExitCode)
  2. 按入口状态建立索引 (groupsByEntryCode)  
  3. 按出口模式建立索引 (groupsByExitPattern)
- **输出**：多个Map索引结构
- **时间复杂度**：O(1) - 预计算

### 步骤4：连线序列预计算 (Payline预计算)
- **描述**：基于有效关系编码组，生成所有可能的4组连续序列
- **输入**：有效关系编码组集合 + 接口兼容性查找表
- **处理逻辑**：
  1. 使用回溯算法生成4组序列：[G1, G2, G3, G4]
  2. 第一组任选有效编码组
  3. 后续组通过兼容性表查找：查表判断Gi.exitCode与G(i+1).entryCode的兼容性
  4. 应用兼容性约束：
     - 交集兼容性：(Gi.exitCode & G(i+1).entryCode) ≠ 0
     - 模式一致性：Gi.exitPattern = G(i+1).entryPattern
  5. 限制序列数量防止内存溢出 (maxSequences = 100,000)
- **输出**：有效4组序列集合
- **时间复杂度**：O(k^4) 其中k为平均兼容选择数

### 步骤5：完整编码生成
- **描述**：将4组序列转换为36位完整关系编码
- **输入**：4组序列 [G1, G2, G3, G4]
- **处理逻辑**：
  1. 创建36位布尔数组 (4组 × 9位/组)
  2. 按顺序填充：
     - 位置0-8：G1的9位编码
     - 位置9-17：G2的9位编码  
     - 位置18-26：G3的9位编码
     - 位置27-35：G4的9位编码
- **输出**：36位完整关系编码
- **时间复杂度**：O(1)

### 步骤6：连线连接组映射
- **描述**：为具体的40条连线生成对应的连接组描述
- **输入**：预定义的40条连线路径 + 有效关系编码组
- **处理逻辑**：
  1. 遍历每条连线的5个位置：[P0, P1, P2, P3, P4]
  2. 生成4个相邻列连接组：L1(P0→P1), L2(P1→P2), L3(P2→P3), L4(P3→P4)
  3. 为每个连接组计算：
     - 9位连接编码：只有对应位置连接为true
     - 左接口状态：起始位置的行号
     - 右接口状态：目标位置的行号
     - 相等模式：单连线情况下均为"全不同"(0)
  4. 验证连接组有效性：检查是否在预计算的有效集合中
  5. 验证兼容性链：检查相邻连接组间的兼容性
- **输出**：40条连线的连接组描述数据
- **时间复杂度**：O(40 × 4) = O(1)

---

## 数据结构分析

### 输入数据结构
```
类型：老虎机符号矩阵
格式：3行5列二维数组 number[][]
示例：[[1,2,3,4,5], [2,1,4,3,2], [3,4,1,2,1]]
```

### 核心数据结构：36位关系编码

#### 编码结构总览
```
36位 = 4组连接 × 9位/组
位索引：0-35 (从右到左，低位到高位)

组织结构：
[列0→列1] [列1→列2] [列2→列3] [列3→列4]
  9位      9位      9位      9位
 位0-8    位9-17   位18-26  位27-35
```

#### 单组9位编码详解 (以列i→列i+1为例)
```
9位编码表示3×3连接矩阵：
从行\到行  0  1  2
    0     b0 b1 b2
    1     b3 b4 b5  
    2     b6 b7 b8

位索引计算公式：
bitIndex = 组偏移 + fromRow×3 + toRow
组偏移 = fromCol × 9

具体位分配：
位0: 行0→行0  位1: 行0→行1  位2: 行0→行2
位3: 行1→行0  位4: 行1→行1  位5: 行1→行2
位6: 行2→行0  位7: 行2→行1  位8: 行2→行2
```

#### 完整36位编码示例
```
老虎机布局：
列0  列1  列2  列3  列4
 0    1    2    1    0   ← 行0
 1    1    1    1    1   ← 行1  
 2    0    2    0    2   ← 行2

连线路径：(0,0)→(1,1)→(2,1)→(3,1)→(4,1)

对应的36位编码：
组1(列0→列1): 位置(0,0)→(1,1) → 位4=1 → 000010000
组2(列1→列2): 位置(1,1)→(2,1) → 位13=1 → 000000000000100000000000000000000000
组3(列2→列3): 位置(2,1)→(3,1) → 位22=1 → (类推)
组4(列3→列4): 位置(3,1)→(4,1) → 位31=1 → (类推)

最终36位编码：000010000000100000100000010000000000
```

#### 位索引映射表
```
列组 | 位范围  | 起始位 | 说明
----|--------|-------|------
 0  | 0-8    |   0   | 列0→列1的连接
 1  | 9-17   |   9   | 列1→列2的连接  
 2  | 18-26  |  18   | 列2→列3的连接
 3  | 27-35  |  27   | 列3→列4的连接

每组内部位分配 (相对于组起始位)：
从行\到行 | 0 | 1 | 2
---------|---|---|---
    0    | +0| +1| +2
    1    | +3| +4| +5
    2    | +6| +7| +8
```

#### getConnectionBit函数的位计算
```typescript
// 计算两个相邻位置间连接的位索引
function getConnectionBit(pos1: Position, pos2: Position): bigint {
  const fromCol = Math.min(pos1.col, pos2.col);     // 起始列 (0-3)
  const fromRow = pos1.col < pos2.col ? pos1.row : pos2.row;  // 起始行 (0-2)
  const toRow = pos1.col < pos2.col ? pos2.row : pos1.row;    // 目标行 (0-2)
  
  const bitIndex = fromCol * 9 + fromRow * 3 + toRow;
  return 1n << BigInt(bitIndex);
}

示例计算：
位置(1,1) → 位置(2,0)：
- fromCol = 1, fromRow = 1, toRow = 0  
- bitIndex = 1×9 + 1×3 + 0 = 12
- 返回：1 << 12 (第12位的位掩码)
```

### 输出数据结构
```
类型：连线检测结果
格式：PaylineResult[]
示例：[{lineId: 1, positions: [...], payout: 10, isWin: true}]
```

---

## 关键算法逻辑

### 关系编码生成
**目标**：从2^9=512种可能中筛选出有效的关系编码
**核心算法**：
1. 枚举所有9位二进制编码
2. 使用并查集验证传递性一致性
3. 计算4个衍生属性：左右接口状态、左右相等模式
4. 压缩到约127个有效编码组

### 连线序列生成  
**目标**：生成所有可能的4组连续序列
**核心算法**：
```
backtrack(sequence, level):
  if level == 4:
    sequences.add(sequence.copy())
    return
  
  candidates = level == 0 ? 
    all_valid_groups : 
    getCompatibleGroups(sequence[level-1])
  
  for group in candidates:
    sequence.append(group)
    backtrack(sequence, level+1)
    sequence.pop()
```

### 兼容性快速查找
**目标**：O(1)时间判断两个编码组是否兼容
**核心算法**：
```
isCompatible(groupA, groupB):
  return compatibilityTable[groupA.exitCode]
                          [groupB.entryCode]
                          [groupA.exitPattern]
                          [groupB.entryPattern]
```

### 连线映射算法
**目标**：将抽象的关系编码映射到具体连线
**核心算法**：
1. 解析连线路径：[P0, P1, P2, P3, P4]
2. 生成4个连接组：Li(Pi → Pi+1)
3. 计算每组的接口状态和相等模式
4. 验证连接组有效性和兼容性链


---

## 预计算数据

### 数据类型1：
- **内容**：
- **大小**：
- **生成方式**：
- **使用场景**：

### 数据类型2：
- **内容**：
- **大小**：
- **生成方式**：
- **使用场景**：

---

## 性能分析

### 时间复杂度
- **最好情况**：
- **平均情况**：
- **最坏情况**：

### 空间复杂度
- **预计算数据**：
- **运行时内存**：
- **总体评估**：

---

## 边界情况

### 情况1：
- **描述**：
- **处理方式**：
- **预期结果**：

### 情况2：
- **描述**：
- **处理方式**：
- **预期结果**：

---

## 算法优势

### 相比传统方法的优势
1. 
2. 
3. 

### 技术创新点
1. 
2. 
3. 

---

## 潜在问题

### 已识别问题
1. 
2. 
3. 

### 待验证问题
1. 
2. 
3. 

---

## 改进方向

### 短期优化
1. 
2. 
3. 

### 长期改进
1. 
2. 
3. 

---

## 测试要点

### 功能测试
- [ ] 基本连线检测
- [ ] 复杂连线模式
- [ ] 边界情况处理

### 性能测试
- [ ] 执行时间测量
- [ ] 内存使用分析
- [ ] 并发性能测试

### 正确性验证
- [ ] 与已知结果对比
- [ ] 随机数据验证
- [ ] 极端情况测试

---

## 实现细节记录

### 关键代码片段


### 重要配置参数


### 依赖关系


---

## 当前进展状态

### ✅ 已完成的步骤
1. **步骤1-3：关系编码预计算** - 已实现并文档化
   - 有效关系编码组生成 (127个)
   - 兼容性表构建 (4维查找表)
   - 索引建立 (多维索引)

2. **步骤4-6：连线预计算** - 已实现并文档化
   - 连线序列生成算法设计
   - 36位完整编码转换规范
   - 连线连接组映射逻辑

3. **核心数据结构** - 已详细文档化
   - 36位编码表示法详细规范
   - 位索引计算公式和映射表
   - getConnectionBit函数解析

### 🎯 数据分层落地策略

#### 核心理念：模式与连线的分离
```
第一层：纯模式数据 (与payline无关)
├── 关系编码组 (127个)
├── 兼容性表 (4维查找表)  
└── 有效序列 (51.6万个) ← 当前目标

第二层：连通域数据 (与payline无关，但用于计算几连)
├── 每个序列的连通域结构
├── 连通域-倍率映射表
└── 符号分配枚举 (8^连通域数量)

第三层：连线映射数据 (与payline相关)
├── 40条payline的连接组描述
├── payline-序列匹配表
└── 最终游戏逻辑
```

#### 第一层落地：模式序列生成 ✅进行中

**目标**：执行 `generateAllValidSequences()` 生成完整的有效4组序列集合

**数据特征**：
- **完全抽象**：不涉及具体符号或连线
- **纯组合逻辑**：只考虑关系编码组的兼容性
- **一次计算**：生成后可重复使用

**具体任务**：
1. **运行序列生成算法**
   ```typescript
   const generator = new RelationEncodingGenerator();
   const allSequences = generator.generateAllValidSequences();
   ```

2. **数据规模评估**
   - 预期序列数量：≤100,000个 (算法限制)
   - 每个序列：4个关系编码组
   - 总数据量：约400,000个编码组引用

#### 第二层落地：连通域数据预计算 🎯下一步

**目标**：为每个序列预计算连通域结构，支持快速倍率查询

**数据特征**：
- **半抽象**：涉及连通域但不涉及具体符号
- **倍率相关**：用于计算几连长度
- **可独立存储**：与payline解耦

**预期数据结构**：
```typescript
interface SequenceConnectedData {
  sequenceId: string;                    // 序列唯一标识
  encoding: bigint;                      // 36位完整编码
  connectedComponents: {                 // 连通域结构
    [componentId: string]: {
      positions: Position[];             // 连通域包含的位置
      maxConsecutiveLength: number;      // 最大连续长度
      possiblePaylines: number[];        // 可能匹配的连线ID
    }
  };
  componentCount: number;                // 连通域数量
  maxConsecutive: number;                // 全局最大连续长度
  symbolAllocationSpace: number;         // 符号分配空间 (8^componentCount)
}
```

**存储策略**：
```javascript
// 分块存储连通域数据
const connectedDataChunks = [
  'connected-components-chunk-1.json',   // 序列1-10000的连通域数据
  'connected-components-chunk-2.json',   // 序列10001-20000的连通域数据
  // ...
];
```

#### 第三层落地：连线映射 (已完成)

**目标**：将抽象序列映射到具体的40条连线
**状态**：✅ 已在算法中实现

#### 分层优势分析

1. **存储效率**
   ```
   第一层：51.6万序列 × 4个编码组ID = ~2MB
   第二层：51.6万序列 × 连通域结构 = ~50MB  
   第三层：运行时计算，无需存储
   ```

2. **计算效率**
   ```
   模式匹配：O(1) 查表
   连通域查询：O(1) 预计算结果
   符号分配：O(8^k) k为连通域数量
   ```

3. **维护性**
   ```
   修改payline：只影响第三层
   修改符号：只影响第二层的符号分配
   修改编码规则：需要重新生成第一层
   ```

#### 验证要点
- [ ] 第一层：序列数量是否在预期范围内
- [ ] 第一层：每个序列是否满足兼容性约束  
- [ ] 第二层：连通域检测是否准确
- [ ] 第二层：倍率计算是否正确
- [ ] 整体：分层架构是否支持独立更新

## 概率反推功能分析

### 🎯 核心功能：指定目标倍率，反推符号模式

当前代码实现了多种**概率反推**功能，可以根据指定的目标概率/倍率来反向生成符号模式：

#### 1. WaveFunctionCollapse (波函数塌缩算法)
**文件**: `src/utils/WaveFunctionCollapse.ts`
**功能**: 根据目标倍率生成符号矩阵

```typescript
class WaveFunctionCollapse {
  constructor(
    symbols: Symbol[],
    paylines: Payline[],
    targetPayout: number,    // 目标倍率
    errorMargin: number      // 误差范围
  )
  
  // 核心方法：生成满足目标倍率的符号矩阵
  public generate(): string[][] | null
}
```

**实现原理**:
1. **约束传播**: 根据目标倍率约束每个位置的符号可能性
2. **熵值计算**: 计算每个位置的不确定性(可能符号数量)
3. **权重调整**: 动态调整符号权重以接近目标倍率
4. **迭代优化**: 通过多次尝试找到最优解

#### 2. RelationEncodingTester (关系编码测试器)
**文件**: `src/utils/RelationEncodingTester.ts`
**功能**: 查找特定倍率的连线序列

```typescript
// 查找目标倍率的序列组合
public findSequencesForPayout(
  targetPayout: number, 
  tolerance: number = 1
): ConnectionGroupInterface[][]
```

**实现原理**:
1. **遍历所有序列**: 从51.6万个预计算序列中搜索
2. **倍率计算**: 计算每个序列对应的理论倍率
3. **误差匹配**: 找到倍率在容差范围内的所有序列
4. **结果返回**: 返回匹配的序列集合

#### 3. RelationEncodingTraversal (关系编码遍历器)
**文件**: `src/utils/RelationEncodingTraversal.ts`
**功能**: 大规模搜索目标倍率的组合

```typescript
// 搜索目标倍率的组合
public async searchByTargetPayout(
  paylines: Payline[],
  symbols: Symbol[],
  targetPayout: number,
  tolerance: number = 5,
  maxResults: number = 100
): Promise<TraversalResult[]>
```

**实现原理**:
1. **异步遍历**: 异步遍历所有可能的符号组合
2. **实时过滤**: 在遍历过程中实时过滤目标倍率
3. **进度反馈**: 提供搜索进度和中间结果
4. **结果限制**: 限制最大结果数量防止内存溢出

#### 4. LineStructureAnalyzer (连线结构分析器)
**文件**: `src/utils/LineStructureAnalyzer.ts`
**功能**: 枚举倍率组合模式

```typescript
// 枚举所有可能的赔率组合模式
private enumeratePayoutPatterns(targetPayout: number): PayoutPattern[]

// 为目标倍率选择连线结构
public selectStructuresForPayout(targetPayout: number): {
  success: boolean;
  structures?: MergedStructure[];
}
```

**实现原理**:
1. **组合枚举**: 枚举2连、3连、4连、5连的所有可能组合
2. **倍率计算**: 计算每种组合的总倍率
3. **精确匹配**: 找到总倍率等于目标值的组合
4. **结构选择**: 为匹配的组合选择具体的连线结构

### 🔄 反推算法的工作流程

```
指定目标倍率 → 约束求解 → 符号模式生成
     ↓              ↓           ↓
   40倍率    →   符号权重调整  →  具体符号矩阵
   ±5%误差   →   连线约束     →  [A,B,C,D,E]
                              [B,B,B,B,B]
                              [C,A,D,C,A]
```

### 💡 算法优势

1. **精确控制**: 可以精确控制游戏的RTP(返还率)
2. **快速生成**: 基于预计算数据，生成速度快
3. **多种策略**: 提供多种不同的反推算法
4. **实用性强**: 直接应用于游戏开发和测试

### 🎲 应用场景

1. **游戏测试**: 生成特定倍率的测试用例
2. **RTP调优**: 调整游戏的返还率到目标值
3. **概率验证**: 验证理论概率计算的正确性
4. **模式分析**: 分析不同倍率下的符号分布特征

## RelationEncodingTraversal 内部实现详解

### 🎯 核心功能
`RelationEncodingTraversal` 是一个**大规模遍历引擎**，用于在所有可能的连接组组合中搜索满足特定条件的模式。

### 🏗️ 类结构设计

#### 核心数据结构
```typescript
class RelationEncodingTraversal {
  private generator: RelationEncodingGenerator;     // 关系编码生成器
  private validGroups: ConnectionGroupInterface[];  // 127个有效连接组
  private allGroups: ConnectionGroupInterface[];    // 包含0连接组的完整列表
  private compatibilityTable: boolean[][][][];     // 4维兼容性查找表
  private zeroGroup: ConnectionGroupInterface;     // 特殊的0连接组
}
```

#### 0连接组的创新设计
```typescript
// 创建0连接组（不含任何连接）
this.zeroGroup = {
  id: 0,
  encoding: 0,        // 9位全为0
  entryCode: 0,       // 无入口
  exitCode: 0,        // 无出口
  entryPattern: 0,    // 无模式
  exitPattern: 0,     // 无模式
  connections: []     // 空连接数组
};
```

### 🔄 核心算法：递归遍历

#### 主遍历函数
```typescript
public async traverseAllCombinations(
  paylines: Payline[],
  symbols: Symbol[],
  config: TraversalConfig = {}
): Promise<{results: TraversalResult[]; statistics: TraversalStatistics;}>
```

#### 递归遍历逻辑
```typescript
const traverse = (
  currentSequence: ConnectionGroupInterface[],
  level: number
): void => {
  // 1. 序列完成检查 (支持1-4个连接组)
  if (level >= 1 && level <= 4) {
    // 用0连接组填充到4个位置
    const paddedSequence = [...currentSequence];
    while (paddedSequence.length < 4) {
      paddedSequence.push(this.zeroGroup);
    }
    
    // 2. 编码转换
    const encoding = this.sequenceToFullEncoding(paddedSequence);
    
    // 3. 连线检测
    const consecutiveAnalysis = ConsecutiveDetector.detectConsecutiveFromRelationEncoding(
      encoding, paylines, symbols
    );
    
    // 4. 条件过滤
    if (满足所有条件) {
      results.push({...});
    }
  }
  
  // 5. 递归扩展
  if (level < 4) {
    const candidateGroups = level === 0 ?
      this.validGroups :  // 第一个位置：只能选有效组
      this.getEnhancedCompatibleGroups(currentSequence[level - 1]); // 后续位置：兼容组
      
    for (const group of candidateGroups) {
      currentSequence.push(group);
      traverse(currentSequence, level + 1);  // 递归
      currentSequence.pop();                 // 回溯
    }
  }
};
```

### 🧠 增强兼容性算法

#### 兼容性扩展策略
```typescript
private getEnhancedCompatibleGroups(currentGroup: ConnectionGroupInterface): ConnectionGroupInterface[] {
  if (currentGroup.id === 0) {
    // 0连接组后面只能接0连接组
    return [this.zeroGroup];
  } else {
    // 有效连接组后面可以接：兼容的有效组 + 0连接组
    const compatibleValid = this.getCompatibleNextGroups(currentGroup);
    return [...compatibleValid, this.zeroGroup];
  }
}
```

### 📊 组合数估算算法

#### 分层估算策略
```typescript
private estimateTotalCombinations(): number {
  let totalCombinations = 0;
  
  // 1个有效连接组 + 3个0连接组
  totalCombinations += this.validGroups.length;
  
  // 2个有效连接组 + 2个0连接组
  for (const firstGroup of this.validGroups) {
    const compatibleSecond = this.getCompatibleNextGroups(firstGroup);
    totalCombinations += compatibleSecond.length;
  }
  
  // 3个有效连接组 + 1个0连接组
  for (const firstGroup of this.validGroups) {
    const compatibleSecond = this.getCompatibleNextGroups(firstGroup);
    for (const secondGroup of compatibleSecond) {
      const compatibleThird = this.getCompatibleNextGroups(secondGroup);
      totalCombinations += compatibleThird.length;
    }
  }
  
  // 4个有效连接组
  // ... 四重循环计算
  
  return totalCombinations;
}
```

### 🎯 多条件过滤系统

#### 过滤条件配置
```typescript
interface TraversalConfig {
  targetPayout?: number;        // 目标倍率
  minPayout?: number;          // 最小倍率
  maxPayout?: number;          // 最大倍率
  maxResults?: number;         // 最大结果数
  payoutTolerance?: number;    // 倍率容差
  requireMinConsecutive?: number; // 最小连续长度
  onProgress?: (current, total, found) => void; // 进度回调
}
```

#### 实时过滤逻辑
```typescript
let isValid = true;

// 检查倍率范围
if (totalPayout < minPayout || totalPayout > maxPayout) {
  isValid = false;
}

// 检查目标倍率
if (targetPayout !== undefined) {
  if (Math.abs(totalPayout - targetPayout) > payoutTolerance) {
    isValid = false;
  }
}

// 检查最小连续长度
if (consecutiveAnalysis.maxConsecutive < requireMinConsecutive) {
  isValid = false;
}
```

### 📈 实时统计系统

#### 统计信息收集
```typescript
interface TraversalStatistics {
  totalCombinations: number;      // 总组合数
  processedCombinations: number;  // 已处理数
  validResults: number;          // 有效结果数
  averagePayout: number;         // 平均倍率
  minPayout: number;             // 最小倍率
  maxPayout: number;             // 最大倍率
  timeSpent: number;             // 耗时
  payoutDistribution: Map<number, number>; // 倍率分布
}
```

### 🚀 性能优化策略

#### 1. 早期终止
```typescript
// 如果已找到足够的结果，停止遍历
if (foundCount >= maxResults) {
  return;
}
```

#### 2. 进度回调
```typescript
// 每处理10000个组合回调一次
if (onProgress && processedCount % 10000 === 0) {
  onProgress(processedCount, estimatedTotal, foundCount);
}
```

#### 3. 内存优化
- 使用回溯算法，避免存储所有中间状态
- 实时过滤，减少无效结果的存储
- 分批处理，控制内存使用

### 💡 算法创新点

1. **0连接组设计** - 支持不完整连线的模式匹配
2. **增强兼容性** - 扩展了传统的兼容性规则
3. **分层估算** - 精确估算搜索空间大小
4. **实时过滤** - 在遍历过程中即时应用多重条件
5. **异步处理** - 支持大规模数据的异步遍历

### 🎲 实际应用场景

1. **目标倍率搜索** - 找到所有产生特定倍率的符号组合
2. **概率分析** - 统计不同倍率区间的组合数量
3. **游戏平衡** - 验证游戏设计的合理性
4. **性能基准** - 为算法优化提供测试数据

这个遍历器是整个算法系统的**验证引擎**，通过穷举搜索确保算法的完备性和正确性！

## 符号排列与位置映射解决方案

### 🎯 核心问题
```
问题：每个模板最多3种符号可中奖，不同符号倍率不同
挑战：需要从所有符号中选3个进行全排列，并映射到具体位置
```

### 🔄 完整解决方案

#### 第1步：连通域检测 (位置分组)
```javascript
// 使用Union-Find算法检测连通域
const detectionResult = ColoringTest.detectConnectedComponents(encoding);

// 结果示例：
{
  matchResult: {
    "component_1": [
      {lineId: 1, matchLength: 3, positions: [(0,0), (0,1), (0,2)]},
      {lineId: 5, matchLength: 4, positions: [(0,0), (0,1), (0,2), (0,3)]}
    ],
    "component_2": [
      {lineId: 2, matchLength: 2, positions: [(1,0), (1,1)]}
    ],
    "component_3": [
      {lineId: 3, matchLength: 5, positions: [(2,0), (2,1), (2,2), (2,3), (2,4)]}
    ]
  }
}
```

#### 第2步：符号分配算法 (全排列生成)
```javascript
generateAllSymbolAllocations(matchResult) {
  const symbolTypes = ["Symbol1", "Symbol2", "Symbol3", "Symbol4", "Symbol5", "Symbol6", "Symbol7", "Symbol8"];
  const componentIds = Object.keys(matchResult); // ["component_1", "component_2", "component_3"]
  const allocations = [];

  // 递归生成所有可能的符号组合
  const generateCombinations = (index, currentAllocation) => {
    if (index >= componentIds.length) {
      // 计算当前分配的总倍率
      const totalPayout = this.calculateAllocationPayout(matchResult, currentAllocation);
      
      allocations.push({
        symbols: {...currentAllocation}, // {component_1: "Symbol1", component_2: "Symbol3", component_3: "Symbol5"}
        totalPayout,
        details: this.getComponentDetails(matchResult, currentAllocation)
      });
      return;
    }

    const componentId = componentIds[index];
    // 为当前连通域尝试所有可能的符号
    for (const symbolType of symbolTypes) {
      currentAllocation[componentId] = symbolType;
      generateCombinations(index + 1, currentAllocation);
    }
  };

  generateCombinations(0, {});
  return allocations; // 总共 8^连通域数量 种组合
}
```

#### 第3步：倍率计算 (符号-位置映射)
```javascript
calculateAllocationPayout(matchResult, allocation) {
  let totalPayout = 0;

  // 遍历每个连通域
  for (const [componentId, matches] of Object.entries(matchResult)) {
    const symbolType = allocation[componentId]; // 获取分配给该连通域的符号
    const symbolConfig = this.symbolsConfig.find(s => s.id === symbolType);

    // 计算该连通域的所有连线倍率
    for (const match of matches) {
      const lengthKey = this.getLengthKey(match.matchLength); // 2连->two, 3连->three, etc.
      const payout = symbolConfig.payouts[lengthKey] || 0;
      totalPayout += payout;
    }
  }

  return totalPayout;
}
```

### 📊 映射关系详解

#### 连通域 → 符号映射
```javascript
// 映射示例
const allocation = {
  "component_1": "Symbol1",  // 连通域1 → 符号1 (苹果)
  "component_2": "Symbol3",  // 连通域2 → 符号3 (橙子)  
  "component_3": "Symbol5"   // 连通域3 → 符号5 (葡萄)
};
```

#### 位置 → 符号映射
```javascript
// 根据连通域分配，生成3×5网格的符号分布
function generateSymbolGrid(allocation, connectedComponents) {
  const grid = Array(3).fill(null).map(() => Array(5).fill(null));
  
  // 遍历每个连通域的所有位置
  Object.entries(connectedComponents).forEach(([componentId, positions]) => {
    const symbolType = allocation[componentId];
    
    // 将符号分配到该连通域的所有位置
    positions.forEach(pos => {
      grid[pos.row][pos.col] = symbolType;
    });
  });
  
  return grid;
}

// 结果示例：
// [
//   ["Symbol1", "Symbol1", "Symbol1", "Symbol1", "Symbol2"],
//   ["Symbol3", "Symbol3", "Symbol2", "Symbol2", "Symbol2"], 
//   ["Symbol5", "Symbol5", "Symbol5", "Symbol5", "Symbol5"]
// ]
```

### 🎯 算法优势

#### 1. 完备性保证
```
所有可能的符号分配 = 8^连通域数量
最多3个连通域 → 最多8^3 = 512种分配
```

#### 2. 精确映射
```
连通域检测 → 确保相同符号的连续性
符号分配 → 确保倍率计算的准确性
位置映射 → 确保可视化的正确性
```

#### 3. 高效搜索
```javascript
// 目标倍率搜索
async getSymbolAllocationForPayout(encodingId, targetPayout) {
  // 1. 从编码ID构建测试案例
  const testCase = await this.buildTestCaseFromEncodingId(encodingId);
  
  // 2. 检测连通域
  const detectionResult = ColoringTest.detectConnectedComponents(testCase.encoding);
  
  // 3. 生成所有符号分配
  const allocations = this.generateAllSymbolAllocations(detectionResult.matchResult);
  
  // 4. 找到最接近目标倍率的分配
  let bestAllocation = null;
  let minDiff = Infinity;
  
  for (const allocation of allocations) {
    const diff = Math.abs(allocation.totalPayout - targetPayout);
    if (diff < minDiff) {
      minDiff = diff;
      bestAllocation = allocation;
    }
  }
  
  return bestAllocation;
}
```

### 💡 关键创新点

1. **连通域抽象** - 将位置问题转化为组件分配问题
2. **递归枚举** - 系统生成所有可能的符号组合
3. **双向映射** - 支持从符号到位置和从位置到符号的转换
4. **倍率优化** - 基于目标倍率选择最优分配方案

### 🔗 与主算法的集成

```
关系编码模式 → 连通域检测 → 符号分配 → 倍率计算 → 可视化展示
     ↓              ↓           ↓          ↓          ↓
   51.6万模式   →  位置分组   →  符号映射  →  精确倍率  →  游戏界面
```

这个解决方案完美地解决了**抽象模式**到**具体符号分布**的映射问题！🎯

## 备注和思考


---

*整理日期：*
*最后更新：*