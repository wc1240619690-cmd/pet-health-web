/* ===================================================================
   health-intelligence.test.js — 纯函数行为测试
   测试对外公开接口，不关心内部实现。
   在浏览器控制台中加载此文件以运行测试。
   =================================================================== */

(function testGetAgeStage() {
  const ASSERT = {
    equal(actual, expected, label) {
      const pass = JSON.stringify(actual) === JSON.stringify(expected);
      const icon = pass ? '✅' : '❌';
      const detail = pass ? '' : `\n    期望: ${JSON.stringify(expected)}\n    实际: ${JSON.stringify(actual)}`;
      console.log(`${icon} ${label}${detail}`);
      return pass;
    },
    notNull(actual, label) {
      const pass = actual !== null && actual !== undefined;
      const icon = pass ? '✅' : '❌';
      console.log(`${icon} ${label}${pass ? '' : ` (got ${actual})`}`);
      return pass;
    }
  };

  console.log('\n━━━ getAgeStage ━━━');

  let pass = 0, fail = 0;
  function tally(result) { result ? pass++ : fail++; }

  // --- Kitten: < 12 months ---
  const kitten = HealthIntelligence.getAgeStage(null, 3);
  tally(ASSERT.notNull(kitten, 'returns result for 3-month-old'));
  tally(ASSERT.equal(kitten && kitten.stage, 'kitten', '3 months → stage = kitten'));
  tally(ASSERT.equal(kitten && kitten.months, 3, '3 months → months = 3'));
  tally(ASSERT.equal(kitten && kitten.label, '幼年期', '3 months → label = 幼年期'));

  // --- Young: 12–23 months ---
  const young = HealthIntelligence.getAgeStage(null, 18);
  tally(ASSERT.equal(young && young.stage, 'young', '18 months → stage = young'));
  tally(ASSERT.equal(young && young.label, '青年期', '18 months → label = 青年期'));

  // --- Adult: 24–83 months ---
  const adult = HealthIntelligence.getAgeStage(null, 48);
  tally(ASSERT.equal(adult && adult.stage, 'adult', '48 months → stage = adult'));
  tally(ASSERT.equal(adult && adult.label, '成年期', '48 months → label = 成年期'));

  // --- Senior: ≥ 84 months ---
  const senior = HealthIntelligence.getAgeStage(null, 96);
  tally(ASSERT.equal(senior && senior.stage, 'senior', '96 months → stage = senior'));
  tally(ASSERT.equal(senior && senior.label, '老年期', '96 months → label = 老年期'));

  // --- Boundaries ---
  const boundaryKitten = HealthIntelligence.getAgeStage(null, 11);
  tally(ASSERT.equal(boundaryKitten && boundaryKitten.stage, 'kitten', '11 months boundary → still kitten'));
  const boundaryYoung = HealthIntelligence.getAgeStage(null, 12);
  tally(ASSERT.equal(boundaryYoung && boundaryYoung.stage, 'young', '12 months boundary → young'));
  const boundaryAdult = HealthIntelligence.getAgeStage(null, 24);
  tally(ASSERT.equal(boundaryAdult && boundaryAdult.stage, 'adult', '24 months boundary → adult'));
  const boundarySenior = HealthIntelligence.getAgeStage(null, 84);
  tally(ASSERT.equal(boundarySenior && boundarySenior.stage, 'senior', '84 months boundary → senior'));

  // --- Birthday-based ---
  const byBirthday = HealthIntelligence.getAgeStage('2020-06-11', 0);
  tally(ASSERT.notNull(byBirthday, 'returns result from birthday'));
  // birthday 2020-06-11 vs today 2026-06-11 = 6 years = 72 months → adult
  tally(ASSERT.equal(byBirthday && byBirthday.stage, 'adult', '6-year-old from birthday → adult'));
  tally(ASSERT.equal(byBirthday && byBirthday.months, 72, '6-year-old → months = 72'));

  console.log(`\n  结果: ${pass}/${pass + fail} 通过`);
  if (fail > 0) console.error(`  ${fail} 个测试失败！`);
})();

// =====================================================================
// analyzeWeightTrend 测试
// =====================================================================
(function testAnalyzeWeightTrend() {
  const ASSERT = {
    equal(actual, expected, label) {
      const pass = JSON.stringify(actual) === JSON.stringify(expected);
      const icon = pass ? '✅' : '❌';
      const detail = pass ? '' : `\n    期望: ${JSON.stringify(expected)}\n    实际: ${JSON.stringify(actual)}`;
      console.log(`${icon} ${label}${detail}`);
      return pass;
    },
    isNull(actual, label) {
      const pass = actual === null;
      const icon = pass ? '✅' : '❌';
      console.log(`${icon} ${label}${pass ? '' : ` (got ${JSON.stringify(actual)})`}`);
      return pass;
    }
  };

  console.log('\n━━━ analyzeWeightTrend ━━━');

  let pass = 0, fail = 0;
  function tally(result) { result ? pass++ : fail++; }

  // --- 辅助函数：生成连续的每日日志 ---
  function makeLogs(weights) {
    // weights: [null, 4.2, null, 4.3, ...] — null 表示当天无体重记录
    var logs = [];
    var base = new Date('2026-05-25');
    for (var i = 0; i < weights.length; i++) {
      var d = new Date(base);
      d.setDate(d.getDate() + i);
      var dateStr = d.toISOString().slice(0, 10);
      var entry = { date: dateStr, data: {} };
      if (weights[i] !== null) {
        entry.data.weight = weights[i];
      }
      logs.push(entry);
    }
    return logs;
  }

  // --- 不足 3 条体重记录 → null ---
  var empty = [];
  tally(ASSERT.isNull(HealthIntelligence.analyzeWeightTrend(empty), '空数组 → null'));

  var onePoint = makeLogs([4.2]);
  tally(ASSERT.isNull(HealthIntelligence.analyzeWeightTrend(onePoint), '1 条记录 → null'));

  var twoPoints = makeLogs([4.2, 4.3]);
  tally(ASSERT.isNull(HealthIntelligence.analyzeWeightTrend(twoPoints), '2 条记录 → null'));

  // --- 稳定趋势（±3% 以内） ---
  var stable = makeLogs([10.0, 10.1, 10.0, 10.15, 10.05]);
  // 最近 3 点: 10.0, 10.15, 10.05 → 平均 ≈ 10.067, 变化 ≈ 0.5% → stable
  var stableResult = HealthIntelligence.analyzeWeightTrend(stable);
  tally(ASSERT.equal(stableResult && stableResult.direction, 'stable', '小波动 → direction = stable'));
  tally(ASSERT.equal(stableResult && stableResult.severity, 'info', '稳定趋势 → severity = info'));
  tally(ASSERT.equal(typeof (stableResult && stableResult.changePercent), 'number', 'changePercent 是数值'));
  tally(ASSERT.equal(typeof (stableResult && stableResult.message), 'string', 'message 是字符串'));

  // --- 上升趋势：≥5% — warning ---
  var rising = makeLogs([10.0, 10.2, 10.4, 10.55]);
  // 最近 3 点: 10.2, 10.4, 10.55 → 趋势上升 ~5.4% → warning
  var risingResult = HealthIntelligence.analyzeWeightTrend(rising);
  tally(ASSERT.equal(risingResult && risingResult.direction, 'rising', '持续上升 → direction = rising'));
  tally(ASSERT.equal(risingResult && risingResult.severity, 'warning', '上升 ≥5% → severity = warning'));

  // --- 上升趋势：≥10% — danger ---
  var risingDanger = makeLogs([10.0, 10.5, 10.8, 11.2]);
  // 最近 3 点: 10.5, 10.8, 11.2 → 趋势上升 ~10.8% → danger
  var risingDangerResult = HealthIntelligence.analyzeWeightTrend(risingDanger);
  tally(ASSERT.equal(risingDangerResult && risingDangerResult.direction, 'rising', '大幅上升 → direction = rising'));
  tally(ASSERT.equal(risingDangerResult && risingDangerResult.severity, 'danger', '上升 ≥10% → severity = danger'));

  // --- 下降趋势：≥5% — warning ---
  var falling = makeLogs([5.5, 5.3, 5.15, 5.0]);
  // 最近 3 点: 5.3, 5.15, 5.0 → 趋势下降 ~5.7% → warning
  var fallingResult = HealthIntelligence.analyzeWeightTrend(falling);
  tally(ASSERT.equal(fallingResult && fallingResult.direction, 'falling', '持续下降 → direction = falling'));
  tally(ASSERT.equal(fallingResult && fallingResult.severity, 'warning', '下降 ≥5% → severity = warning'));

  // --- 正好 3 条记录（边界） ---
  var exactly3 = makeLogs([8.0, 8.4, 8.6]);
  var exactly3Result = HealthIntelligence.analyzeWeightTrend(exactly3);
  tally(ASSERT.equal(exactly3Result && exactly3Result.direction, 'rising', '恰好 3 条 → 能正常分析'));
  // 8.0 → 8.6: 7.5% change → warning
  tally(ASSERT.equal(exactly3Result && exactly3Result.severity, 'warning', '恰好 3 条 → severity 正确'));

  console.log(`\n  结果: ${pass}/${pass + fail} 通过`);
  if (fail > 0) console.error(`  ${fail} 个测试失败！`);
})();

// =====================================================================
// analyzePoopPattern 测试
// =====================================================================
(function testAnalyzePoopPattern() {
  const ASSERT = {
    equal(actual, expected, label) {
      const pass = JSON.stringify(actual) === JSON.stringify(expected);
      const icon = pass ? '✅' : '❌';
      const detail = pass ? '' : `\n    期望: ${JSON.stringify(expected)}\n    实际: ${JSON.stringify(actual)}`;
      console.log(`${icon} ${label}${detail}`);
      return pass;
    },
    isNull(actual, label) {
      const pass = actual === null;
      const icon = pass ? '✅' : '❌';
      console.log(`${icon} ${label}${pass ? '' : ` (got ${JSON.stringify(actual)})`}`);
      return pass;
    },
    notNull(actual, label) {
      const pass = actual !== null && actual !== undefined;
      const icon = pass ? '✅' : '❌';
      console.log(`${icon} ${label}${pass ? '' : ` (got ${actual})`}`);
      return pass;
    }
  };

  console.log('\n━━━ analyzePoopPattern ━━━');

  var pass = 0, fail = 0;
  function tally(result) { result ? pass++ : fail++; }

  // --- 辅助函数：生成带便便记录的日志 ---
  function makeLogs(poopTypes) {
    var logs = [];
    var base = new Date('2026-06-01');
    for (var i = 0; i < poopTypes.length; i++) {
      var d = new Date(base);
      d.setDate(d.getDate() + i);
      var dateStr = d.toISOString().slice(0, 10);
      var entry = { date: dateStr, data: {} };
      if (poopTypes[i] !== null) {
        entry.data.poop = { type: poopTypes[i], color: 'brown', notes: '' };
      }
      logs.push(entry);
    }
    return logs;
  }

  // --- 空数组 → null ---
  tally(ASSERT.isNull(HealthIntelligence.analyzePoopPattern([], 7), '空数组 → null'));

  // --- 全是无便便记录的日志 → null ---
  var noPoopLogs = makeLogs([null, null, null, null, null]);
  tally(ASSERT.isNull(HealthIntelligence.analyzePoopPattern(noPoopLogs, 7), '无便便记录 → null'));

  // --- 仅 2 条便便记录 → null ---
  var twoRecords = makeLogs(['normal', null, 'normal']);
  tally(ASSERT.isNull(HealthIntelligence.analyzePoopPattern(twoRecords, 7), '仅 2 条记录 → null'));

  // --- 全部正常 → all_normal ---
  var allNormal = makeLogs(['normal', 'normal', 'normal', 'normal', 'normal']);
  var allNormalResult = HealthIntelligence.analyzePoopPattern(allNormal, 7);
  tally(ASSERT.notNull(allNormalResult, '5 条 normal → 非 null'));
  tally(ASSERT.equal(allNormalResult && allNormalResult.pattern, 'all_normal', '全部 normal → pattern = all_normal'));
  tally(ASSERT.equal(allNormalResult && allNormalResult.consecutiveDays, 0, '全部 normal → consecutiveDays = 0'));
  tally(ASSERT.equal(typeof (allNormalResult && allNormalResult.description), 'string', 'description 是字符串'));

  // --- 3 条连续软便 → recurring_soft ---
  var consecutiveSoft = makeLogs(['normal', 'normal', 'soft', 'soft', 'soft']);
  var softResult = HealthIntelligence.analyzePoopPattern(consecutiveSoft, 7);
  tally(ASSERT.notNull(softResult, '3 条连续软便 → 非 null'));
  tally(ASSERT.equal(softResult && softResult.pattern, 'recurring_soft', '连续 3 天软便 → pattern = recurring_soft'));
  tally(ASSERT.equal(softResult && softResult.consecutiveDays, 3, '连续 3 天 → consecutiveDays = 3'));

  // --- 4 条连续干硬 → recurring_hard ---
  var consecutiveHard = makeLogs(['normal', 'hard', 'hard', 'hard', 'hard']);
  var hardResult = HealthIntelligence.analyzePoopPattern(consecutiveHard, 7);
  tally(ASSERT.notNull(hardResult, '4 条连续干硬 → 非 null'));
  tally(ASSERT.equal(hardResult && hardResult.pattern, 'recurring_hard', '连续 4 天干硬 → pattern = recurring_hard'));
  tally(ASSERT.equal(hardResult && hardResult.consecutiveDays, 4, '连续 4 天 → consecutiveDays = 4'));

  // --- 3 条连续腹泻 → recurring_diarrhea ---
  var consecutiveDiarrhea = makeLogs(['diarrhea', 'diarrhea', 'diarrhea', 'normal']);
  var diarrheaResult = HealthIntelligence.analyzePoopPattern(consecutiveDiarrhea, 7);
  tally(ASSERT.notNull(diarrheaResult, '3 条连续腹泻 → 非 null'));
  tally(ASSERT.equal(diarrheaResult && diarrheaResult.pattern, 'recurring_diarrhea', '连续腹泻 → pattern = recurring_diarrhea'));

  // --- 3 条连续带血便 → recurring_bloody ---
  var consecutiveBloody = makeLogs(['bloody', 'bloody', 'bloody']);
  var bloodyResult = HealthIntelligence.analyzePoopPattern(consecutiveBloody, 7);
  tally(ASSERT.notNull(bloodyResult, '3 条连续血便 → 非 null'));
  tally(ASSERT.equal(bloodyResult && bloodyResult.pattern, 'recurring_bloody', '连续血便 → pattern = recurring_bloody'));

  // --- 混合异常但不成连续 3 天 → mixed_abnormal ---
  var mixedAbnormal = makeLogs(['normal', 'soft', 'normal', 'hard', 'normal']);
  var mixedResult = HealthIntelligence.analyzePoopPattern(mixedAbnormal, 7);
  tally(ASSERT.notNull(mixedResult, '混合异常 → 非 null'));
  tally(ASSERT.equal(mixedResult && mixedResult.pattern, 'mixed_abnormal', '散在异常 → pattern = mixed_abnormal'));

  // --- daysToCheck 限制时间窗口 ---
  var windowLogs = makeLogs(['normal', 'normal', 'normal', 'soft', 'soft']);
  var windowResult = HealthIntelligence.analyzePoopPattern(windowLogs, 2);
  tally(ASSERT.isNull(windowResult, 'daysToCheck=2 限制窗口 → <3 条记录 → null'));

  // --- daysToCheck 配合足够数据 ---
  var windowLogs2 = makeLogs(['normal', 'normal', 'soft', 'soft', 'soft']);
  var windowResult2 = HealthIntelligence.analyzePoopPattern(windowLogs2, 4);
  tally(ASSERT.notNull(windowResult2, 'daysToCheck=4 覆盖连续软便 → 非 null'));
  tally(ASSERT.equal(windowResult2 && windowResult2.pattern, 'recurring_soft', '窗口内连续软便 → recurring_soft'));

  // --- 边界值：恰好 3 条，全部正常 ---
  var exactly3Normal = makeLogs(['normal', 'normal', 'normal']);
  var exactly3Result = HealthIntelligence.analyzePoopPattern(exactly3Normal, 7);
  tally(ASSERT.equal(exactly3Result && exactly3Result.pattern, 'all_normal', '恰好 3 条 normal → all_normal'));

  // --- 恰好 3 条连续同类型异常 ---
  var exactly3Soft = makeLogs(['soft', 'soft', 'soft']);
  var exactly3SoftResult = HealthIntelligence.analyzePoopPattern(exactly3Soft, 7);
  tally(ASSERT.equal(exactly3SoftResult && exactly3SoftResult.pattern, 'recurring_soft', '恰好 3 条连续软便 → recurring_soft'));

  console.log(`\n  结果: ${pass}/${pass + fail} 通过`);
  if (fail > 0) console.error(`  ${fail} 个测试失败！`);
})();

// =====================================================================
// calculateRiskScore 测试
// =====================================================================
(function testCalculateRiskScore() {
  const ASSERT = {
    equal(actual, expected, label) {
      const pass = JSON.stringify(actual) === JSON.stringify(expected);
      const icon = pass ? '✅' : '❌';
      const detail = pass ? '' : `\n    期望: ${JSON.stringify(expected)}\n    实际: ${JSON.stringify(actual)}`;
      console.log(`${icon} ${label}${detail}`);
      return pass;
    },
    inRange(actual, min, max, label) {
      const pass = actual >= min && actual <= max;
      const icon = pass ? '✅' : '❌';
      console.log(`${icon} ${label}${pass ? '' : ` (got ${actual}, expected ${min}-${max})`}`);
      return pass;
    },
    notNull(actual, label) {
      const pass = actual !== null && actual !== undefined;
      const icon = pass ? '✅' : '❌';
      console.log(`${icon} ${label}${pass ? '' : ` (got ${actual})`}`);
      return pass;
    }
  };

  console.log('\n━━━ calculateRiskScore ━━━');

  var pass = 0, fail = 0;
  function tally(result) { result ? pass++ : fail++; }

  // --- 辅助：生成模拟 pet 对象 ---
  function makePet(overrides) {
    var pet = {
      id: 'test_pet_1',
      name: '测试',
      type: 'cat',
      breed: '中华田园猫',
      birthday: '2024-01-01',
      age: 30,
      sensitiveStomach: false,
      medical: {
        vaccinations: [],
        deworming: []
      },
      dailyLogs: {}
    };
    if (overrides) {
      var keys = Object.keys(overrides);
      for (var i = 0; i < keys.length; i++) {
        pet[keys[i]] = overrides[keys[i]];
      }
    }
    return pet;
  }

  // --- 辅助：快速生成每日日志对象 ---
  function makeDailyLogsObj(records) {
    var obj = {};
    var today = new Date('2026-06-11');
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      var d = new Date(today);
      d.setDate(d.getDate() - r.daysAgo);
      var dateStr = d.toISOString().slice(0, 10);
      var entry = {};
      if (r.weight != null) entry.weight = r.weight;
      if (r.poopType) entry.poop = { type: r.poopType, color: 'brown', notes: '' };
      obj[dateStr] = entry;
    }
    return obj;
  }

  // --- 1. 健康的宠物 → score 0-25, level = 'low' ---
  var healthy = makePet({
    dailyLogs: makeDailyLogsObj([
      { daysAgo: 0, weight: 4.2, poopType: 'normal' },
      { daysAgo: 1, weight: 4.2, poopType: 'normal' },
      { daysAgo: 2, weight: 4.15, poopType: 'normal' }
    ])
  });
  var healthyResult = HealthIntelligence.calculateRiskScore(healthy);
  tally(ASSERT.notNull(healthyResult, '健康宠物 → 返回非 null'));
  tally(ASSERT.equal(typeof (healthyResult && healthyResult.score), 'number', 'score 是数值'));
  tally(ASSERT.inRange(healthyResult && healthyResult.score, 0, 25, '健康宠物 → score ≤ 25'));
  tally(ASSERT.equal(healthyResult && healthyResult.level, 'low', '健康宠物 → level = low'));
  tally(ASSERT.equal(Array.isArray(healthyResult && healthyResult.factors), true, 'factors 是数组'));

  // --- 2. 有逾期疫苗 → 加 30 分，level = 'medium' ---
  var overdueVax = makePet({
    medical: {
      vaccinations: [
        { id: 'v1', name: '猫三联', date: '2025-06-01', nextDate: '2025-12-01', notes: '', completed: true }
      ],
      deworming: []
    },
    dailyLogs: makeDailyLogsObj([
      { daysAgo: 0, weight: 4.2, poopType: 'normal' },
      { daysAgo: 1, weight: 4.2, poopType: 'normal' },
      { daysAgo: 2, weight: 4.15, poopType: 'normal' }
    ])
  });
  var overdueResult = HealthIntelligence.calculateRiskScore(overdueVax);
  tally(ASSERT.notNull(overdueResult, '逾期疫苗宠物 → 返回非 null'));
  tally(ASSERT.equal(overdueResult && overdueResult.level, 'medium', '1 项逾期疫苗 → level = medium'));
  tally(ASSERT.inRange(overdueResult && overdueResult.score, 30, 55, '逾期疫苗 → score 30±'));
  tally(ASSERT.equal((overdueResult && overdueResult.factors || []).length > 0, true, 'factors 不为空'));

  // --- 3. 多风险叠加 → level = 'high' ---
  var highRisk = makePet({
    breed: '缅因猫',
    medical: {
      vaccinations: [
        { id: 'v1', name: '猫三联', date: '2025-01-01', nextDate: '2025-07-01', notes: '', completed: true }
      ],
      deworming: [
        { id: 'd1', type: 'internal', date: '2025-08-01', nextDate: '2025-11-01', notes: '', completed: true }
      ]
    },
    dailyLogs: makeDailyLogsObj([
      { daysAgo: 0, weight: 5.8, poopType: 'soft' },
      { daysAgo: 1, weight: 5.5, poopType: 'soft' },
      { daysAgo: 2, weight: 5.2, poopType: 'soft' },
      { daysAgo: 3, weight: 4.9, poopType: 'normal' }
    ])
  });
  var highResult = HealthIntelligence.calculateRiskScore(highRisk);
  tally(ASSERT.notNull(highResult, '高风险宠物 → 返回非 null'));
  tally(ASSERT.equal(highResult && highResult.level, 'high', '多重风险叠加 → level = high'));
  tally(ASSERT.inRange(highResult && highResult.score, 61, 100, '多风险叠加 → score ≥ 61'));

  // --- 4. 无品种（未知品种）→ 不加品种风险分 ---
  var noBreed = makePet({
    breed: '',
    dailyLogs: makeDailyLogsObj([
      { daysAgo: 0, weight: 4.2, poopType: 'normal' },
      { daysAgo: 1, weight: 4.2, poopType: 'normal' },
      { daysAgo: 2, weight: 4.15, poopType: 'normal' }
    ])
  });
  var noBreedResult = HealthIntelligence.calculateRiskScore(noBreed);
  tally(ASSERT.inRange(noBreedResult && noBreedResult.score, 0, 10, '无品种信息 → score 不因品种增加'));

  // --- 5. 胃肠敏感标签 → 增加一定风险分 ---
  var sensitive = makePet({
    sensitiveStomach: true,
    dailyLogs: makeDailyLogsObj([
      { daysAgo: 0, weight: 4.2, poopType: 'normal' },
      { daysAgo: 1, weight: 4.2, poopType: 'normal' },
      { daysAgo: 2, weight: 4.15, poopType: 'normal' }
    ])
  });
  var sensitiveResult = HealthIntelligence.calculateRiskScore(sensitive);
  tally(ASSERT.inRange(sensitiveResult && sensitiveResult.score, 5, 25, '肠胃敏感 → score 增加'));

  // --- 6. 缺少日志（≥3天空白）→ 加 10 分 ---
  var missedLogs = makePet({
    dailyLogs: makeDailyLogsObj([
      { daysAgo: 5, weight: 4.2, poopType: 'normal' }
    ])
  });
  var missedResult = HealthIntelligence.calculateRiskScore(missedLogs);
  tally(ASSERT.inRange(missedResult && missedResult.score, 5, 20, '日志缺失 ≥3天 → score 增加'));

  // --- 7. 边界：score 恰好 0 ---
  var perfect = makePet({
    breed: '中华田园猫',
    dailyLogs: makeDailyLogsObj([
      { daysAgo: 0, weight: 4.2, poopType: 'normal' },
      { daysAgo: 1, weight: 4.2, poopType: 'normal' },
      { daysAgo: 2, weight: 4.2, poopType: 'normal' }
    ])
  });
  var perfectResult = HealthIntelligence.calculateRiskScore(perfect);
  tally(ASSERT.equal(perfectResult && perfectResult.score, 0, '完美健康 → score = 0'));

  // --- 8. level 边界 ---
  var mediumBorder = makePet({
    medical: {
      vaccinations: [
        { id: 'v1', name: '狂犬', date: '2025-05-01', nextDate: '2025-11-01', notes: '', completed: true }
      ],
      deworming: []
    },
    dailyLogs: makeDailyLogsObj([
      { daysAgo: 0, weight: 4.2, poopType: 'normal' },
      { daysAgo: 1, weight: 4.2, poopType: 'normal' },
      { daysAgo: 2, weight: 4.15, poopType: 'normal' }
    ])
  });
  var mediumResult = HealthIntelligence.calculateRiskScore(mediumBorder);
  tally(ASSERT.equal(mediumResult && mediumResult.level, 'medium', '单项逾期 → level = medium'));

  console.log(`\n  结果: ${pass}/${pass + fail} 通过`);
  if (fail > 0) console.error(`  ${fail} 个测试失败！`);
})();

// =====================================================================
// detectHealthGaps 测试
// =====================================================================
(function testDetectHealthGaps() {
  const ASSERT = {
    equal(actual, expected, label) {
      const pass = JSON.stringify(actual) === JSON.stringify(expected);
      const icon = pass ? '✅' : '❌';
      const detail = pass ? '' : `\n    期望: ${JSON.stringify(expected)}\n    实际: ${JSON.stringify(actual)}`;
      console.log(`${icon} ${label}${detail}`);
      return pass;
    },
    isTrue(actual, label) {
      const pass = actual === true;
      const icon = pass ? '✅' : '❌';
      console.log(`${icon} ${label}${pass ? '' : ` (got ${actual})`}`);
      return pass;
    }
  };

  console.log('\n━━━ detectHealthGaps ━━━');

  var pass = 0, fail = 0;
  function tally(result) { result ? pass++ : fail++; }

  // --- 辅助：生成模拟 pet ---
  function makePet(overrides) {
    var pet = {
      id: 'test_pet_1',
      name: '测试',
      type: 'cat',
      breed: '中华田园猫',
      birthday: '2024-01-01',
      age: 30,
      sensitiveStomach: false,
      medical: { vaccinations: [], deworming: [] },
      dailyLogs: {}
    };
    if (overrides) {
      var keys = Object.keys(overrides);
      for (var i = 0; i < keys.length; i++) {
        pet[keys[i]] = overrides[keys[i]];
      }
    }
    return pet;
  }

  // --- 辅助：每日日志对象 ---
  function makeLogsObj(daysAgoList) {
    var obj = {};
    var today = new Date('2026-06-11');
    for (var i = 0; i < daysAgoList.length; i++) {
      var d = new Date(today);
      d.setDate(d.getDate() - daysAgoList[i]);
      obj[d.toISOString().slice(0, 10)] = { weight: 4.2, poop: { type: 'normal', color: 'brown', notes: '' } };
    }
    return obj;
  }

  // --- 1. 健康宠物 → 空数组 ---
  var healthy = makePet({
    dailyLogs: makeLogsObj([0, 1, 2])
  });
  var healthyGaps = HealthIntelligence.detectHealthGaps(healthy);
  tally(ASSERT.equal(Array.isArray(healthyGaps), true, '健康宠物 → 返回数组'));
  tally(ASSERT.equal(healthyGaps.length, 0, '健康宠物 → 空数组'));

  // --- 2. 有逾期疫苗 → danger gap ---
  var overdueVax = makePet({
    medical: {
      vaccinations: [
        { id: 'v1', name: '猫三联', date: '2025-06-01', nextDate: '2025-12-01', notes: '', completed: true }
      ],
      deworming: []
    },
    dailyLogs: makeLogsObj([0, 1, 2])
  });
  var vaxGaps = HealthIntelligence.detectHealthGaps(overdueVax);
  tally(ASSERT.isTrue(vaxGaps.length >= 1, '逾期疫苗 → 至少 1 个 gap'));
  var vaxGap = vaxGaps[0];
  tally(ASSERT.equal(vaxGap && vaxGap.type, 'overdue_vaccine', '逾期疫苗 → type = overdue_vaccine'));
  tally(ASSERT.equal(vaxGap && vaxGap.severity, 'danger', '逾期疫苗 → severity = danger'));
  tally(ASSERT.equal(typeof (vaxGap && vaxGap.id), 'string', 'gap.id 是字符串'));
  tally(ASSERT.equal(typeof (vaxGap && vaxGap.title), 'string', 'gap.title 是字符串'));

  // --- 3. 有逾期驱虫 → danger gap ---
  var overdueDew = makePet({
    medical: {
      vaccinations: [],
      deworming: [
        { id: 'd1', type: 'internal', date: '2025-08-01', nextDate: '2025-11-01', notes: '', completed: true }
      ]
    },
    dailyLogs: makeLogsObj([0, 1, 2])
  });
  var dewGaps = HealthIntelligence.detectHealthGaps(overdueDew);
  tally(ASSERT.isTrue(dewGaps.length >= 1, '逾期驱虫 → 至少 1 个 gap'));
  tally(ASSERT.equal(dewGaps[0] && dewGaps[0].type, 'overdue_deworming', '逾期驱虫 → type = overdue_deworming'));
  tally(ASSERT.equal(dewGaps[0] && dewGaps[0].severity, 'danger', '逾期驱虫 → severity = danger'));

  // --- 4. 即将到期疫苗（30天内）→ warning gap ---
  var futureDate = new Date('2026-06-11');
  futureDate.setDate(futureDate.getDate() + 15);
  var dueSoonStr = futureDate.toISOString().slice(0, 10);
  var dueSoon = makePet({
    medical: {
      vaccinations: [
        { id: 'v2', name: '狂犬疫苗', date: '2025-06-01', nextDate: dueSoonStr, notes: '', completed: true }
      ],
      deworming: []
    },
    dailyLogs: makeLogsObj([0, 1, 2])
  });
  var dueSoonGaps = HealthIntelligence.detectHealthGaps(dueSoon);
  var dueVaxGaps = dueSoonGaps.filter(function(g) { return g.type === 'due_soon_vaccine'; });
  tally(ASSERT.isTrue(dueVaxGaps.length >= 1, '疫苗 15 天后到期 → warning gap'));
  if (dueVaxGaps.length > 0) {
    tally(ASSERT.equal(dueVaxGaps[0].severity, 'warning', '即将到期疫苗 → severity = warning'));
  } else {
    tally(false, '即将到期疫苗 → severity = warning (未找到)');
  }

  // --- 5. 品种遗传风险 → info gaps ---
  var maineCoon = makePet({
    breed: '缅因猫',
    dailyLogs: makeLogsObj([0, 1, 2])
  });
  var breedGaps = HealthIntelligence.detectHealthGaps(maineCoon);
  var breedRiskGaps = breedGaps.filter(function(g) { return g.type === 'breed_risk'; });
  tally(ASSERT.isTrue(breedRiskGaps.length >= 1, '缅因猫 → 有品种风险 gap'));
  if (breedRiskGaps.length > 0) {
    tally(ASSERT.equal(breedRiskGaps[0].severity, 'info', '品种风险 → severity = info'));
  } else {
    tally(false, '品种风险 → severity = info (未找到)');
  }

  // --- 6. 日志缺失 → warning gap ---
  var missed = makePet({
    dailyLogs: makeLogsObj([5])  // 最近 5 天前
  });
  var missedGaps = HealthIntelligence.detectHealthGaps(missed);
  var logGaps = missedGaps.filter(function(g) { return g.type === 'missed_logging'; });
  tally(ASSERT.isTrue(logGaps.length >= 1, '日志缺失 ≥3天 → warning gap'));
  if (logGaps.length > 0) {
    tally(ASSERT.equal(logGaps[0].severity, 'warning', '日志缺失 → severity = warning'));
  } else {
    tally(false, '日志缺失 → severity = warning (未找到)');
  }

  // --- 7. 老年宠物 → info gap ---
  var senior = makePet({
    birthday: '2015-01-01',
    dailyLogs: makeLogsObj([0, 1, 2])
  });
  var seniorGaps = HealthIntelligence.detectHealthGaps(senior);
  var ageGaps = seniorGaps.filter(function(g) { return g.type === 'age_stage'; });
  tally(ASSERT.isTrue(ageGaps.length >= 1, '老年宠物 → 有 age_stage gap'));

  // --- 8. 多 gap 排序：danger 在前 ---
  var multiGap = makePet({
    breed: '缅因猫',
    medical: {
      vaccinations: [
        { id: 'v1', name: '猫三联', date: '2025-01-01', nextDate: '2025-07-01', notes: '', completed: true }
      ],
      deworming: []
    },
    dailyLogs: makeLogsObj([0, 1, 2])
  });
  var multiGaps = HealthIntelligence.detectHealthGaps(multiGap);
  if (multiGaps.length >= 2) {
    var firstIsDanger = multiGaps[0].severity === 'danger';
    tally(ASSERT.isTrue(firstIsDanger, '多 gap → danger 排在首位'));
  } else {
    tally(false, '多 gap → danger 排在首位（不足2条）');
  }

  // --- 9. 确定性 id ---
  var idPet = makePet({
    id: 'my_pet_123',
    medical: {
      vaccinations: [
        { id: 'v99', name: '猫三联', date: '2025-06-01', nextDate: '2025-12-01', notes: '', completed: true }
      ],
      deworming: []
    },
    dailyLogs: makeLogsObj([0, 1, 2])
  });
  var idGaps = HealthIntelligence.detectHealthGaps(idPet);
  tally(ASSERT.isTrue(idGaps.length >= 1, '有 gap → 可检查 id'));
  if (idGaps.length > 0) {
    tally(ASSERT.equal(idGaps[0].id.indexOf('my_pet_123'), 0, 'gap id 包含 petId 前缀'));
    // 再次调用应返回相同 id
    var idGaps2 = HealthIntelligence.detectHealthGaps(idPet);
    tally(ASSERT.equal(idGaps[0].id, idGaps2[0] && idGaps2[0].id, '两次调用 → 相同 id（确定性）'));
  } else {
    tally(false, '两次调用 → 相同 id（无 gap）');
  }

  console.log(`\n  结果: ${pass}/${pass + fail} 通过`);
  if (fail > 0) console.error(`  ${fail} 个测试失败！`);
})();

// =====================================================================
// generateContextualTips 测试
// =====================================================================
(function testGenerateContextualTips() {
  const ASSERT = {
    equal(actual, expected, label) {
      const pass = JSON.stringify(actual) === JSON.stringify(expected);
      const icon = pass ? '✅' : '❌';
      const detail = pass ? '' : `\n    期望: ${JSON.stringify(expected)}\n    实际: ${JSON.stringify(actual)}`;
      console.log(`${icon} ${label}${detail}`);
      return pass;
    },
    isTrue(actual, label) {
      const pass = actual === true;
      const icon = pass ? '✅' : '❌';
      console.log(`${icon} ${label}${pass ? '' : ` (got ${actual})`}`);
      return pass;
    }
  };

  console.log('\n━━━ generateContextualTips ━━━');

  var pass = 0, fail = 0;
  function tally(result) { result ? pass++ : fail++; }

  function makePet(overrides) {
    var pet = {
      id: 'tip_pet_1',
      name: '小咪',
      type: 'cat',
      breed: '中华田园猫',
      birthday: '2024-01-01',
      age: 30,
      sensitiveStomach: false
    };
    if (overrides) {
      var keys = Object.keys(overrides);
      for (var i = 0; i < keys.length; i++) {
        pet[keys[i]] = overrides[keys[i]];
      }
    }
    return pet;
  }

  // --- 1. todayLog 为 null → "等待打卡" tip ---
  var pet1 = makePet();
  var noLogTips = HealthIntelligence.generateContextualTips(pet1, null);
  tally(ASSERT.isTrue(Array.isArray(noLogTips), 'todayLog=null → 返回数组'));
  tally(ASSERT.isTrue(noLogTips.length >= 1, 'todayLog=null → 至少 1 条 tip'));
  if (noLogTips.length > 0) {
    tally(ASSERT.equal(noLogTips[0].category, 'general', '无日志 → category = general'));
    tally(ASSERT.equal(typeof noLogTips[0].id, 'string', 'tip.id 是字符串'));
  }

  // --- 2. 饮水 < 50% 目标 → 饮水 warning tip ---
  var lowWaterTips = HealthIntelligence.generateContextualTips(makePet(), { water: 80 });
  var waterTips = lowWaterTips.filter(function(t) { return t.category === 'water'; });
  tally(ASSERT.isTrue(waterTips.length >= 1, '饮水 80ml → 饮水 tip'));
  if (waterTips.length > 0) {
    tally(ASSERT.equal(waterTips[0].severity, 'warning', '饮水不足 → severity = warning'));
  }

  // --- 3. 饮水达标 → 无 warning 饮水 tip ---
  var goodWaterTips = HealthIntelligence.generateContextualTips(makePet(), { water: 500 });
  var goodW = goodWaterTips.filter(function(t) { return t.category === 'water' && t.severity === 'warning'; });
  tally(ASSERT.equal(goodW.length, 0, '饮水达标 → 无 warning 饮水 tip'));

  // --- 4. 软便 → poop warning tip ---
  var softTips = HealthIntelligence.generateContextualTips(makePet(), { poop: { type: 'soft' } });
  var poopWarn = softTips.filter(function(t) { return t.category === 'poop'; });
  tally(ASSERT.isTrue(poopWarn.length >= 1, '软便 → poop tip'));
  if (poopWarn.length > 0) {
    tally(ASSERT.equal(poopWarn[0].severity, 'warning', '软便 → severity = warning'));
  }

  // --- 5. 便血 → danger tip ---
  var bloodTips = HealthIntelligence.generateContextualTips(makePet(), { poop: { type: 'bloody' } });
  var bloodF = bloodTips.filter(function(t) { return t.category === 'poop'; });
  tally(ASSERT.isTrue(bloodF.length >= 1, '便血 → poop tip'));
  if (bloodF.length > 0) {
    tally(ASSERT.equal(bloodF[0].severity, 'danger', '便血 → severity = danger'));
  }

  // --- 6. 品种专属 tip ---
  var maineCoon = makePet({ breed: '缅因猫' });
  var breedTipResult = HealthIntelligence.generateContextualTips(maineCoon, { water: 250, poop: { type: 'normal' } });
  var breedF = breedTipResult.filter(function(t) { return t.category === 'breed'; });
  tally(ASSERT.isTrue(breedF.length >= 1, '缅因猫 → 品种 tip'));

  // --- 7. 肠胃敏感 → sensitive tip ---
  var sensPet = makePet({ sensitiveStomach: true });
  var sensTips = HealthIntelligence.generateContextualTips(sensPet, { water: 250, poop: { type: 'normal' } });
  var sensF = sensTips.filter(function(t) { return t.category === 'sensitive'; });
  tally(ASSERT.isTrue(sensF.length >= 1, '肠胃敏感 → sensitive tip'));

  // --- 8. 幼年宠物 → age tip ---
  var kitten = makePet({ birthday: '2025-10-01' });
  var kittenTips = HealthIntelligence.generateContextualTips(kitten, { water: 200, poop: { type: 'normal' } });
  var ageF = kittenTips.filter(function(t) { return t.category === 'age'; });
  tally(ASSERT.isTrue(ageF.length >= 1, '幼年宠物 → age tip'));

  // --- 9. 老年宠物 → age tip ---
  var oldPet = makePet({ birthday: '2015-01-01' });
  var oldTips = HealthIntelligence.generateContextualTips(oldPet, { water: 300, poop: { type: 'normal' } });
  var oldAgeF = oldTips.filter(function(t) { return t.category === 'age'; });
  tally(ASSERT.isTrue(oldAgeF.length >= 1, '老年宠物 → age tip'));

  // --- 10. 正常状态 → wellness tip ---
  var normalTips = HealthIntelligence.generateContextualTips(makePet(), { water: 400, poop: { type: 'normal' } });
  tally(ASSERT.isTrue(normalTips.length >= 1, '正常状态 → 至少 1 条 tip'));

  // --- 11. 确定性 id ---
  var idTips1 = HealthIntelligence.generateContextualTips(makePet(), { water: 80 });
  var idTips2 = HealthIntelligence.generateContextualTips(makePet(), { water: 80 });
  if (idTips1.length > 0 && idTips2.length > 0) {
    var wt1 = idTips1.filter(function(t) { return t.category === 'water'; })[0];
    var wt2 = idTips2.filter(function(t) { return t.category === 'water'; })[0];
    tally(ASSERT.equal(wt1 && wt1.id, wt2 && wt2.id, '相同输入 → 相同 id（确定性）'));
  }

  console.log(`\n  结果: ${pass}/${pass + fail} 通过`);
  if (fail > 0) console.error(`  ${fail} 个测试失败！`);
})();
