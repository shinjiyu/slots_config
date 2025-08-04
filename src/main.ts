import './style.css';
import { PaylineEditor } from './components/PaylineEditor';
import { SymbolEditor } from './components/SymbolEditor';
import { ResultDisplay } from './components/ResultDisplay';
import { StructureAnalysisDisplay } from './components/StructureAnalysisDisplay';
import { ConstraintGenerator } from './components/ConstraintGenerator';
import { PatternGenerator } from './utils/PatternGenerator';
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
          <button id="generateBtn">生成图案</button>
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
});

// 添加生成按钮事件监听器
document.querySelector<HTMLButtonElement>('#generateBtn')?.addEventListener('click', async () => {
  console.log('生成按钮被点击');
  
  try {
    const generateBtn = document.querySelector<HTMLButtonElement>('#generateBtn')!;
    generateBtn.disabled = true;
    generateBtn.textContent = '生成中...';

    // 创建生成器实例
    const generator = new PatternGenerator();
    console.log('生成器已创建');

    // 开始生成
    console.log('开始生成图案...');
    const { results, stats, constraints } = await generator.generatePatterns();
    console.log('生成完成:', { results, stats, constraints });

    // 显示结果
    resultDisplay.displayResults(results, stats, constraints);
    console.log('结果已显示');

  } catch (error) {
    console.error('生成失败:', error);
    document.querySelector<HTMLDivElement>('#results')!.innerHTML = 
      `错误: ${(error as Error).message}`;
  } finally {
    const generateBtn = document.querySelector<HTMLButtonElement>('#generateBtn')!;
    generateBtn.disabled = false;
    generateBtn.textContent = '生成图案';
    console.log('生成过程结束');
  }
});