import './style.css';
import { PaylineEditor } from './components/PaylineEditor';
import { SymbolEditor } from './components/SymbolEditor';
import { ResultDisplay } from './components/ResultDisplay';
import { StructureAnalysisDisplay } from './components/StructureAnalysisDisplay';
import { ConstraintGenerator } from './components/ConstraintGenerator';
import { PatternGenerator } from './utils/PatternGenerator';
import { RelationEncodingTraversal } from './utils/RelationEncodingTraversal';
import { DEFAULT_GENERATION_CONFIG } from './config/default';

// 创建应用容器
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div class="container">
    <h1>Slot Pattern Generator</h1>
    
    <!-- 符号配置部分 -->
    <div class="section">
      <div class="section-header" data-section="symbols">
        <h2>符号配置</h2>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="section-content" id="symbolsContent">
        <div id="symbolEditor"></div>
      </div>
    </div>

    <!-- 连线编辑部分 -->
    <div class="section">
      <div class="section-header" data-section="paylines">
        <h2>连线编辑</h2>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="section-content" id="paylinesContent">
        <div class="editor-container">
          <div id="paylineEditor"></div>
          <div id="paylinePreview"></div>
        </div>
      </div>
    </div>

    <!-- 连线结构分析 -->
    <div class="section">
      <div class="section-header" data-section="analysis">
        <h2>连线结构分析</h2>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="section-content" id="analysisContent">
        <div id="structureAnalysis"></div>
      </div>
    </div>

    <!-- 约束生成部分 -->
    <div class="section">
      <div class="section-header" data-section="constraints">
        <h2>约束生成</h2>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="section-content" id="constraintsContent">
        <div id="constraintGenerator"></div>
      </div>
    </div>

    <!-- 生成控制部分 -->
    <div class="section">
      <div class="section-header" data-section="control">
        <h2>生成控制</h2>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="section-content" id="controlContent">
        <div class="control-panel">
          <div class="input-group">
            <label>目标赔率:</label>
            <input type="number" id="targetPayout" value="100" min="1">
          </div>
          <div class="input-group">
            <label>生成数量:</label>
            <input type="number" id="combinationsCount" value="10" min="1">
          </div>
          <div class="input-group">
            <label>误差范围(%):</label>
            <input type="number" id="errorMargin" value="5" min="0" max="100">
          </div>
          <div class="input-group">
            <label>算法选择:</label>
            <select id="algorithmSelect">
              <option value="relation">关系编码算法 (推荐)</option>
              <option value="pattern">图案生成器 (旧版)</option>
            </select>
          </div>
          <button id="generateBtn">生成图案</button>
          <button id="traverseBtn">遍历所有组合</button>
          <button id="countBtn">测试编码计数</button>
        </div>
      </div>
    </div>

    <!-- 结果展示部分 -->
    <div class="section">
      <div class="section-header" data-section="results">
        <h2>生成结果</h2>
        <span class="toggle-icon">▼</span>
      </div>
      <div class="section-content" id="resultsContent">
        <div id="results"></div>
      </div>
    </div>
  </div>
`;

// 初始化组件
const symbolEditor = SymbolEditor.initialize('symbolEditor');
const paylineEditor = PaylineEditor.initialize('paylineEditor');
const resultDisplay = ResultDisplay.initialize('results');
const structureAnalysis = StructureAnalysisDisplay.initialize('structureAnalysis');
const constraintGenerator = ConstraintGenerator.initialize('constraintGenerator', structureAnalysis.getAnalyzer());

// 设置收起展开功能
document.querySelectorAll('.section-header').forEach(header => {
  const section = header.getAttribute('data-section');
  const content = document.getElementById(`${section}Content`);
  const icon = header.querySelector('.toggle-icon');
  
  // 从localStorage恢复状态
  const isCollapsed = localStorage.getItem(`${section}Collapsed`) === 'true';
  if (isCollapsed) {
    content?.classList.add('collapsed');
    icon?.classList.add('collapsed');
  }

  header.addEventListener('click', () => {
    content?.classList.toggle('collapsed');
    icon?.classList.toggle('collapsed');
    
    // 保存状态到localStorage
    localStorage.setItem(
      `${section}Collapsed`,
      content?.classList.contains('collapsed').toString() || 'false'
    );
});

// 添加编码计数测试按钮事件监听器
document.querySelector<HTMLButtonElement>('#countBtn')?.addEventListener('click', async () => {
  console.log('编码计数测试按钮被点击');
  
  try {
    const generateBtn = document.querySelector<HTMLButtonButton>('#generateBtn')!;
    const traverseBtn = document.querySelector<HTMLButtonElement>('#traverseBtn')!;
    const countBtn = document.querySelector<HTMLButtonElement>('#countBtn')!;
    
    generateBtn.disabled = true;
    traverseBtn.disabled = true;
    countBtn.disabled = true;
    countBtn.textContent = '计算中...';

    console.log('开始计算不同编码结果的数量...');
    
    const result = await relationTraversal.countUniqueEncodings(
      (current, total) => {
        countBtn.textContent = `计算中... ${(current / total * 100).toFixed(1)}%`;
      }
    );

    console.log('编码计数完成:', result);

    // 显示计数结果
    let resultHtml = `
      <div class="count-results">
        <h3>🧮 编码计数测试结果</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <label>总序列数:</label>
            <span>${result.totalSequences.toLocaleString()}</span>
          </div>
          <div class="stat-item">
            <label>不同编码数:</label>
            <span>${result.uniqueEncodings.toLocaleString()}</span>
          </div>
          <div class="stat-item">
            <label>重复率:</label>
            <span>${((1 - result.uniqueEncodings / result.totalSequences) * 100).toFixed(2)}%</span>
          </div>
          <div class="stat-item">
            <label>耗时:</label>
            <span>${(result.timeSpent / 1000).toFixed(2)}秒</span>
          </div>
        </div>
        <div class="count-summary">
          <p>✅ 测试完成！在关系编码算法下，共遍历了 <strong>${result.totalSequences.toLocaleString()}</strong> 个序列组合，</p>
          <p>产生了 <strong>${result.uniqueEncodings.toLocaleString()}</strong> 个不同的36位编码结果。</p>
        </div>
      </div>
    `;

    document.querySelector<HTMLDivElement>('#results')!.innerHTML = resultHtml;

  } catch (error) {
    console.error('编码计数失败:', error);
    document.querySelector<HTMLDivElement>('#results')!.innerHTML = 
      `<div style="color: red;">计数错误: ${(error as Error).message}</div>`;
  } finally {
    const generateBtn = document.querySelector<HTMLButtonElement>('#generateBtn')!;
    const traverseBtn = document.querySelector<HTMLButtonElement>('#traverseBtn')!;
    const countBtn = document.querySelector<HTMLButtonElement>('#countBtn')!;
    
    generateBtn.disabled = false;
    traverseBtn.disabled = false;
    countBtn.disabled = false;
    countBtn.textContent = '测试编码计数';
  }
});


// 初始化关系编码遍历器
const relationTraversal = new RelationEncodingTraversal();

// 添加生成按钮事件监听器
document.querySelector<HTMLButtonElement>('#generateBtn')?.addEventListener('click', async () => {
  console.log('生成按钮被点击');
  
  try {
    const generateBtn = document.querySelector<HTMLButtonElement>('#generateBtn')!;
    const traverseBtn = document.querySelector<HTMLButtonElement>('#traverseBtn')!;
    generateBtn.disabled = true;
    traverseBtn.disabled = true;
    generateBtn.textContent = '生成中...';

    // 获取用户输入
    const targetPayout = parseInt((document.querySelector('#targetPayout') as HTMLInputElement).value);
    const combinationsCount = parseInt((document.querySelector('#combinationsCount') as HTMLInputElement).value);
    const errorMargin = parseInt((document.querySelector('#errorMargin') as HTMLInputElement).value);
    const algorithm = (document.querySelector('#algorithmSelect') as HTMLSelectElement).value;

    if (algorithm === 'relation') {
      // 使用关系编码算法
      console.log('使用关系编码算法生成...');
      
      const results = await relationTraversal.searchByTargetPayout(
        paylineEditor.getPaylines(),
        symbolEditor.getSymbols(),
        targetPayout,
        errorMargin,
        combinationsCount
      );

      console.log('关系编码算法生成完成:', results);

      // 转换结果格式以适配现有的显示组件
      const convertedResults = results.map(result => ({
        pattern: [['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', '']], // 占位符
        payout: result.totalPayout,
        winningLines: result.matchingPaylines.map(id => ({
          lineId: id,
          length: result.consecutiveAnalysis.maxConsecutive,
          payout: result.totalPayout / result.matchingPaylines.length
        }))
      }));

      const stats = {
        totalGenerated: results.length,
        totalValid: results.length,
        averagePayout: results.reduce((sum, r) => sum + r.totalPayout, 0) / results.length,
        minPayout: Math.min(...results.map(r => r.totalPayout)),
        maxPayout: Math.max(...results.map(r => r.totalPayout)),
        timeSpent: 0
      };

      resultDisplay.displayResults(convertedResults, stats, null);
      
    } else {
      // 使用旧的图案生成器
      console.log('使用图案生成器...');
      const generator = new PatternGenerator();
      const { results, stats, constraints } = await generator.generatePatterns();
      resultDisplay.displayResults(results, stats, constraints);
    }

  } catch (error) {
    console.error('生成失败:', error);
    document.querySelector<HTMLDivElement>('#results')!.innerHTML = 
      `<div style="color: red;">错误: ${(error as Error).message}</div>`;
  } finally {
    const generateBtn = document.querySelector<HTMLButtonElement>('#generateBtn')!;
    const traverseBtn = document.querySelector<HTMLButtonElement>('#traverseBtn')!;
    generateBtn.disabled = false;
    traverseBtn.disabled = false;
    generateBtn.textContent = '生成图案';
  }
});

// 添加遍历按钮事件监听器
document.querySelector<HTMLButtonElement>('#traverseBtn')?.addEventListener('click', async () => {
  console.log('遍历按钮被点击');
  
  try {
    const generateBtn = document.querySelector<HTMLButtonElement>('#generateBtn')!;
    const traverseBtn = document.querySelector<HTMLButtonElement>('#traverseBtn')!;
    generateBtn.disabled = true;
    traverseBtn.disabled = true;
    traverseBtn.textContent = '遍历中...';

    // 获取用户输入
    const targetPayout = parseInt((document.querySelector('#targetPayout') as HTMLInputElement).value);
    const errorMargin = parseInt((document.querySelector('#errorMargin') as HTMLInputElement).value);

    console.log('开始遍历所有有效组合...');
    
    const { results, statistics } = await relationTraversal.traverseAllCombinations(
      paylineEditor.getPaylines(),
      symbolEditor.getSymbols(),
      {
        targetPayout,
        payoutTolerance: errorMargin,
        maxResults: 1000,
        onProgress: (current, total, found) => {
          traverseBtn.textContent = `遍历中... ${(current / total * 100).toFixed(1)}% (找到${found}个)`;
        }
      }
    );

    console.log('遍历完成:', { results: results.length, statistics });

    // 显示统计信息
    const analysisResults = relationTraversal.analyzeResults(results);
    
    let resultHtml = `
      <div class="traversal-results">
        <h3>🔍 遍历统计结果</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <label>总组合数:</label>
            <span>${statistics.totalCombinations.toLocaleString()}</span>
          </div>
          <div class="stat-item">
            <label>已处理:</label>
            <span>${statistics.processedCombinations.toLocaleString()}</span>
          </div>
          <div class="stat-item">
            <label>有效结果:</label>
            <span>${statistics.validResults}</span>
          </div>
          <div class="stat-item">
            <label>平均倍率:</label>
            <span>${statistics.averagePayout.toFixed(2)}</span>
          </div>
          <div class="stat-item">
            <label>倍率范围:</label>
            <span>${statistics.minPayout} - ${statistics.maxPayout}</span>
          </div>
          <div class="stat-item">
            <label>耗时:</label>
            <span>${(statistics.timeSpent / 1000).toFixed(2)}秒</span>
          </div>
        </div>

        <h4>📊 倍率分布</h4>
        <div class="distribution-list">
          ${analysisResults.payoutDistribution.map(item => 
            `<div class="distribution-item">
              <span>${item.range}:</span>
              <span>${item.count}个 (${item.percentage.toFixed(1)}%)</span>
            </div>`
          ).join('')}
        </div>

        <h4>🎯 最高倍率结果 (前5个)</h4>
        <div class="top-results">
          ${analysisResults.topPayouts.slice(0, 5).map((result, index) => 
            `<div class="result-item">
              <span>第${index + 1}名:</span>
              <span>倍率 ${result.totalPayout}, 最长连续 ${result.consecutiveAnalysis.maxConsecutive}连</span>
              <span>匹配连线: ${result.matchingPaylines.join(', ')}</span>
            </div>`
          ).join('')}
        </div>
      </div>
    `;

    document.querySelector<HTMLDivElement>('#results')!.innerHTML = resultHtml;

  } catch (error) {
    console.error('遍历失败:', error);
    document.querySelector<HTMLDivElement>('#results')!.innerHTML = 
      `<div style="color: red;">遍历错误: ${(error as Error).message}</div>`;
  } finally {
    const generateBtn = document.querySelector<HTMLButtonElement>('#generateBtn')!;
    const traverseBtn = document.querySelector<HTMLButtonElement>('#traverseBtn')!;
    generateBtn.disabled = false;
    traverseBtn.disabled = false;
    traverseBtn.textContent = '遍历所有组合';
  }
});
