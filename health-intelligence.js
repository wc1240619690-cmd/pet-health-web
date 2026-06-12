/* ===================================================================
   health-intelligence.js — 纯函数健康分析模块
   所有函数：数据入，结果出。无 DOM，无 localStorage，无副作用。
   =================================================================== */

window.HealthIntelligence = (() => {

  // =====================================================================
  // daysBetween: 计算两个日期的天数差（纯工具函数）
  // =====================================================================
  function daysBetween(date1, date2) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
  }

  // =====================================================================
  // getAgeStage: 根据生日或月龄判断宠物的生命阶段
  // =====================================================================
  function getAgeStage(birthday, ageMonths) {
    var months;

    if (birthday) {
      // 从生日计算月龄
      var birth = new Date(birthday);
      var now = new Date();
      var years = now.getFullYear() - birth.getFullYear();
      var monthDiff = now.getMonth() - birth.getMonth();
      var dayDiff = now.getDate() - birth.getDate();
      months = years * 12 + monthDiff + (dayDiff < 0 ? -1 : 0);
    } else {
      months = ageMonths || 0;
    }

    var stage;
    var label;

    if (months < 12) {
      stage = 'kitten';
      label = '幼年期';
    } else if (months < 24) {
      stage = 'young';
      label = '青年期';
    } else if (months < 84) {
      stage = 'adult';
      label = '成年期';
    } else {
      stage = 'senior';
      label = '老年期';
    }

    return {
      stage: stage,
      months: months,
      label: label
    };
  }

  // =====================================================================
  // analyzeWeightTrend: 最近体重记录的 3 点移动平均趋势分析
  // dailyLogs: Array<{ date: string, data: { weight?: number } }>，按日期升序
  // 返回 null 当少于 3 条体重记录，否则返回趋势分析对象
  // =====================================================================
  function analyzeWeightTrend(dailyLogs) {
    // 筛选有体重记录的条目
    var entries = [];
    for (var i = 0; i < dailyLogs.length; i++) {
      var w = dailyLogs[i].data && dailyLogs[i].data.weight;
      if (w != null) {
        entries.push({ date: dailyLogs[i].date, weight: w });
      }
    }

    if (entries.length < 3) return null;

    // 取首个与末个有效体重值，计算变化率
    var firstWeight = entries[0].weight;
    var lastWeight = entries[entries.length - 1].weight;

    if (firstWeight === 0) firstWeight = 0.001; // 避免除以零

    var changePercent = ((lastWeight - firstWeight) / firstWeight) * 100;
    var absChange = Math.abs(changePercent);

    var direction;
    var severity;

    if (absChange < 3) {
      direction = 'stable';
      severity = 'info';
    } else if (changePercent > 0) {
      direction = 'rising';
      severity = absChange >= 10 ? 'danger' : 'warning';
    } else {
      direction = 'falling';
      severity = absChange >= 10 ? 'danger' : 'warning';
    }

    var dirLabel = direction === 'rising' ? '上升' : direction === 'falling' ? '下降' : '保持稳定';
    var message = '体重' + dirLabel + ' ' + absChange.toFixed(1) + '%（' + entries.length + ' 条记录）';

    return {
      direction: direction,
      changePercent: Math.round(changePercent * 10) / 10,
      severity: severity,
      message: message
    };
  }

  // =====================================================================
  // analyzePoopPattern: 检测最近的便便模式，发现连续异常
  // dailyLogs: Array<{ date: string, data: { poop?: { type: string } } }>，按日期升序
  // daysToCheck: 检查最近 N 条记录
  // 返回 null 当不足 3 条便便记录，否则返回模式分析对象
  // =====================================================================
  function analyzePoopPattern(dailyLogs, daysToCheck) {
    // 筛选有便便记录的条目
    var entries = [];
    for (var i = 0; i < dailyLogs.length; i++) {
      var p = dailyLogs[i].data && dailyLogs[i].data.poop;
      if (p && p.type) {
        entries.push({ date: dailyLogs[i].date, type: p.type });
      }
    }

    // 取最近 daysToCheck 条记录
    if (entries.length > daysToCheck) {
      entries = entries.slice(entries.length - daysToCheck);
    }

    // 至少需要 3 条记录
    if (entries.length < 3) return null;

    // 检查是否全部正常
    var allNormal = true;
    for (var j = 0; j < entries.length; j++) {
      if (entries[j].type !== 'normal') {
        allNormal = false;
        break;
      }
    }

    if (allNormal) {
      return {
        pattern: 'all_normal',
        consecutiveDays: 0,
        description: '近 ' + entries.length + ' 天便便状态全部正常，消化系统健康状况良好。'
      };
    }

    // 扫描全部条目，找到最长的同类型异常连续段
    var maxType = null;
    var maxRun = 0;
    var curType = null;
    var curRun = 0;

    for (var k = 0; k < entries.length; k++) {
      if (entries[k].type === curType) {
        curRun++;
      } else {
        // 结算上一段（排除 normal）
        if (curType !== null && curType !== 'normal' && curRun > maxRun) {
          maxType = curType;
          maxRun = curRun;
        }
        curType = entries[k].type;
        curRun = 1;
      }
    }
    // 结算最后一段
    if (curType !== null && curType !== 'normal' && curRun > maxRun) {
      maxType = curType;
      maxRun = curRun;
    }

    // 连续 3 天以上同类型异常
    var typeLabels = { soft: '软便', hard: '干硬', diarrhea: '腹泻', bloody: '带血便' };
    if (maxRun >= 3) {
      var typeLabel = typeLabels[maxType] || maxType;
      return {
        pattern: 'recurring_' + maxType,
        consecutiveDays: maxRun,
        description: '连续 ' + maxRun + ' 天出现' + typeLabel + '，建议密切观察，如持续不退请及时就医。'
      };
    }

    // 混合异常（有异常但不构成连续趋势）
    return {
      pattern: 'mixed_abnormal',
      consecutiveDays: maxRun,
      description: '近期便便状态不稳定，存在异常情况但未形成持续趋势。建议继续观察并记录每日便便状态。'
    };
  }

  // =====================================================================
  // calculateRiskScore: 多维度综合风险评分（0-100）
  // pet: 完整 pet 对象（含 medical, dailyLogs, breed 等字段）
  // 返回 { score: number, level: 'low'|'medium'|'high', factors: string[] }
  // =====================================================================

  // 高风险品种列表（有严重遗传疾病倾向）
  var HIGH_RISK_BREEDS = [
    '缅因猫', '布偶猫', '波斯猫', '苏格兰折耳猫', '异国短毛猫', '斯芬克斯猫',
    '金毛寻回犬', '拉布拉多', '柯基', '法国斗牛犬', '德国牧羊犬', '哈士奇',
    '萨摩耶', '边境牧羊犬', '约克夏', '吉娃娃', '博美', '比熊', '泰迪/贵宾', '柴犬'
  ];

  function calculateRiskScore(pet) {
    var score = 0;
    var factors = [];

    // ---- 1. 逾期医疗项目（最多 30 分）----
    var overdueCount = 0;
    var vaxes = pet.medical && pet.medical.vaccinations || [];
    var dews = pet.medical && pet.medical.deworming || [];

    for (var vi = 0; vi < vaxes.length; vi++) {
      if (vaxes[vi].nextDate) {
        var vDate = new Date(vaxes[vi].nextDate);
        var now = new Date();
        now.setHours(0, 0, 0, 0);
        vDate.setHours(0, 0, 0, 0);
        if (vDate < now) overdueCount++;
      }
    }
    for (var di = 0; di < dews.length; di++) {
      if (dews[di].nextDate) {
        var dDate = new Date(dews[di].nextDate);
        var now2 = new Date();
        now2.setHours(0, 0, 0, 0);
        dDate.setHours(0, 0, 0, 0);
        if (dDate < now2) overdueCount++;
      }
    }

    if (overdueCount > 0) {
      var medicalScore = Math.min(overdueCount * 30, 30);
      score += medicalScore;
      factors.push(overdueCount + ' 项医疗项目已逾期（疫苗/驱虫）');
    }

    // ---- 2. 品种遗传风险（最多 25 分）----
    if (pet.breed && HIGH_RISK_BREEDS.indexOf(pet.breed) >= 0) {
      score += 25;
      factors.push('品种「' + pet.breed + '」存在已知遗传健康风险');
    }

    // ---- 3. 体重趋势（最多 20 分）----
    var dailyLogsArr = [];
    if (pet.dailyLogs) {
      var dates = Object.keys(pet.dailyLogs).sort();
      for (var di2 = 0; di2 < dates.length; di2++) {
        dailyLogsArr.push({ date: dates[di2], data: pet.dailyLogs[dates[di2]] });
      }
    }

    var weightTrend = analyzeWeightTrend(dailyLogsArr);
    if (weightTrend) {
      if (weightTrend.severity === 'danger') {
        score += 20;
        factors.push('体重' + weightTrend.message);
      } else if (weightTrend.severity === 'warning') {
        score += 10;
        factors.push('体重' + weightTrend.message);
      }
    }

    // ---- 4. 便便模式（最多 15 分）----
    var poopPattern = analyzePoopPattern(dailyLogsArr, 7);
    if (poopPattern) {
      if (poopPattern.pattern.indexOf('recurring_') === 0) {
        score += 15;
        factors.push('便便异常：' + poopPattern.description);
      } else if (poopPattern.pattern === 'mixed_abnormal') {
        score += 7;
        factors.push('便便状态不稳定：' + poopPattern.description);
      }
    }

    // ---- 5. 日志缺失（最多 10 分）----
    var lastLogDate = null;
    if (dates && dates.length > 0) {
      lastLogDate = dates[dates.length - 1];
    }
    if (lastLogDate) {
      var lastDate = new Date(lastLogDate);
      var now3 = new Date();
      now3.setHours(0, 0, 0, 0);
      lastDate.setHours(0, 0, 0, 0);
      var daysSince = Math.floor((now3 - lastDate) / (1000 * 60 * 60 * 24));
      if (daysSince >= 3) {
        score += 10;
        factors.push('最近日志记录于 ' + daysSince + ' 天前，已连续 ' + daysSince + ' 天未打卡');
      } else if (daysSince >= 1) {
        score += 5;
        factors.push('最近 ' + daysSince + ' 天未更新日志');
      }
    } else {
      score += 10;
      factors.push('尚无任何日常打卡记录');
    }

    // ---- 6. 肠胃敏感附加分（最多 10 分）----
    if (pet.sensitiveStomach) {
      score += 10;
      factors.push('肠胃敏感体质，需特殊饮食关照');
    }

    // ---- 汇总 ----
    score = Math.min(score, 100);

    var level;
    if (score <= 25) {
      level = 'low';
    } else if (score <= 60) {
      level = 'medium';
    } else {
      level = 'high';
    }

    return {
      score: score,
      level: level,
      factors: factors
    };
  }

  // =====================================================================
  // detectHealthGaps: 多源健康缺口检测
  // pet: 完整 pet 对象
  // 返回按 severity 排序的 HealthGap[]（danger → warning → info）
  // =====================================================================

  // 高风险品种的遗传疾病数据库（精简自 app.js BREED_DATABASE）
  var BREED_RISKS = {
    '缅因猫':     ['肥厚性心肌病（HCM）高风险', '髋关节发育不良', '脊髓性肌萎缩（SMA）'],
    '布偶猫':     ['肥厚性心肌病（HCM）', '多囊肾（PKD）', '膀胱结石'],
    '波斯猫':     ['多囊肾病（PKD）高风险', '短头颅呼吸道综合征', '泪痕/眼部问题'],
    '苏格兰折耳猫': ['骨软骨发育不良（遗传性软骨病）', '关节疼痛退化', '多囊肾（PKD）'],
    '异国短毛猫':   ['多囊肾病（PKD）', '短头颅呼吸道综合征', '泪痕问题', '肥胖倾向'],
    '斯芬克斯猫':   ['肥厚性心肌病（HCM）', '皮肤油脂分泌过剩', '体温调节能力差'],
    '英短':       ['肥厚性心肌病（HCM）', '肥胖倾向', '多囊肾（PKD）低风险'],
    '英国短毛猫':   ['肥厚性心肌病（HCM）', '肥胖倾向', '多囊肾（PKD）低风险'],
    '金毛寻回犬':   ['髋关节发育不良高风险', '肘关节发育不良', '癌症（血管肉瘤/淋巴瘤）', '肥胖', '皮肤过敏'],
    '拉布拉多':     ['髋/肘关节发育不良', '肥胖（贪吃基因）', '进行性视网膜萎缩（PRA）', '运动诱导性虚脱（EIC）'],
    '柯基':       ['椎间盘疾病（IVDD）高风险', '髋关节发育不良', '肥胖', '进行性视网膜萎缩'],
    '法国斗牛犬':   ['短头颅呼吸道综合征', '椎间盘疾病（IVDD）', '皮肤褶皱感染', '过敏性皮肤病'],
    '德国牧羊犬':   ['髋/肘关节发育不良高风险', '胃扩张扭转（GDV/胃胀气）', '退行性脊髓病（DM）', '胰腺外分泌功能不全'],
    '哈士奇':     ['髋关节发育不良', '进行性视网膜萎缩', '自身免疫性皮肤病', '锌缺乏症'],
    '萨摩耶':     ['髋关节发育不良', '糖尿病', '皮肤过敏', '甲状腺功能减退'],
    '边境牧羊犬':   ['髋关节发育不良', '癫痫', '柯利犬眼异常（CEA）', '运动不耐受'],
    '柴犬':       ['过敏性皮肤病', '髌骨脱位', '青光眼', '甲状腺功能减退'],
    '泰迪/贵宾':   ['髌骨脱位', '进行性视网膜萎缩（PRA）', '牙齿问题', '皮脂腺炎'],
    '博美':       ['气管塌陷', '髌骨脱位', '牙齿问题', '甲状腺功能减退'],
    '吉娃娃':     ['髌骨脱位', '牙齿问题', '心脏二尖瓣疾病', '低血糖'],
    '约克夏':     ['气管塌陷', '髌骨脱位', '牙齿问题高发', '肝脏分流'],
    '比熊':       ['过敏性皮肤病', '髌骨脱位', '牙齿问题', '膀胱结石']
  };

  function detectHealthGaps(pet) {
    var gaps = [];
    var pid = pet.id || 'unknown';

    // ---- 1. 疫苗检查 ----
    var vaxes = pet.medical && pet.medical.vaccinations || [];
    var today = new Date();
    today.setHours(0, 0, 0, 0);

    for (var vi = 0; vi < vaxes.length; vi++) {
      var v = vaxes[vi];
      if (!v.nextDate) continue;
      var nextD = new Date(v.nextDate);
      nextD.setHours(0, 0, 0, 0);
      var diffDays = Math.floor((nextD - today) / (1000 * 60 * 60 * 24));

      if (diffDays < 0) {
        gaps.push({
          id: pid + '_overdue_vax_' + v.id,
          type: 'overdue_vaccine',
          severity: 'danger',
          title: '疫苗过期：' + v.name,
          description: '上次接种 ' + (v.date || '?') + '，应在 ' + v.nextDate + ' 前加强接种'
        });
      } else if (diffDays <= 30) {
        gaps.push({
          id: pid + '_due_soon_vax_' + v.id,
          type: 'due_soon_vaccine',
          severity: 'warning',
          title: '疫苗即将到期：' + v.name,
          description: '下次接种日期 ' + v.nextDate + '（' + diffDays + ' 天后），请提前预约'
        });
      }
    }

    // ---- 2. 驱虫检查（阈值 60 天）----
    var dews = pet.medical && pet.medical.deworming || [];
    for (var di = 0; di < dews.length; di++) {
      var dw = dews[di];
      if (!dw.nextDate) continue;
      var dewNext = new Date(dw.nextDate);
      dewNext.setHours(0, 0, 0, 0);
      var dewDiff = Math.floor((dewNext - today) / (1000 * 60 * 60 * 24));
      var dewLabel = dw.type === 'internal' ? '体内驱虫' : '体外驱虫';

      if (dewDiff < 0) {
        gaps.push({
          id: pid + '_overdue_dew_' + dw.id,
          type: 'overdue_deworming',
          severity: 'danger',
          title: '驱虫过期：' + dewLabel,
          description: '上次驱虫 ' + (dw.date || '?') + '，应在 ' + dw.nextDate + ' 前进行'
        });
      } else if (dewDiff <= 60) {
        gaps.push({
          id: pid + '_due_soon_dew_' + dw.id,
          type: 'due_soon_deworming',
          severity: 'warning',
          title: '驱虫即将到期：' + dewLabel,
          description: '下次驱虫日期 ' + dw.nextDate + '（' + dewDiff + ' 天后）'
        });
      }
    }

    // ---- 3. 品种遗传风险 ----
    if (pet.breed && BREED_RISKS[pet.breed]) {
      var risks = BREED_RISKS[pet.breed];
      for (var ri = 0; ri < risks.length; ri++) {
        gaps.push({
          id: pid + '_breed_risk_' + ri,
          type: 'breed_risk',
          severity: 'info',
          title: '品种风险：' + risks[ri],
          description: '「' + pet.breed + '」的已知遗传健康风险，建议定期筛查。查看完整档案了解预防措施。'
        });
      }
    }

    // ---- 4. 日志缺失检查 ----
    var dates = Object.keys(pet.dailyLogs || {}).sort();
    var lastLogDate = dates.length > 0 ? dates[dates.length - 1] : null;
    var daysSince = 0;
    if (lastLogDate) {
      var lastD = new Date(lastLogDate);
      lastD.setHours(0, 0, 0, 0);
      daysSince = Math.floor((today - lastD) / (1000 * 60 * 60 * 24));
    } else {
      daysSince = 999; // 从未记录
    }

    if (daysSince >= 3) {
      gaps.push({
        id: pid + '_missed_logging',
        type: 'missed_logging',
        severity: 'warning',
        title: daysSince >= 999 ? '尚无日常打卡记录' : '打卡中断 ' + daysSince + ' 天',
        description: daysSince >= 999
          ? '还未开始日常打卡，建议每日记录体重、便便和饮水数据。'
          : '最近一次打卡在 ' + daysSince + ' 天前，持续记录有助于及早发现健康变化。'
      });
    }

    // ---- 5. 年龄阶段检查 ----
    var ageStage = getAgeStage(pet.birthday, pet.age);
    if (ageStage) {
      if (ageStage.stage === 'senior') {
        gaps.push({
          id: pid + '_age_stage_senior',
          type: 'age_stage',
          severity: 'info',
          title: '已进入老年期（' + ageStage.months + ' 个月）',
          description: '老年宠物需每 6 个月体检一次，重点关注肾功能、心脏和关节健康。适当降低运动强度，调整饮食配方。'
        });
      } else if (ageStage.stage === 'kitten' && ageStage.months >= 9) {
        // 接近青年期过渡
        gaps.push({
          id: pid + '_age_stage_transition',
          type: 'age_stage',
          severity: 'info',
          title: '即将进入青年期（当前 ' + ageStage.months + ' 个月）',
          description: '幼年期即将结束，可逐步过渡到成猫/成犬粮，注意控制喂食量避免肥胖。'
        });
      }
    }

    // ---- 排序：danger → warning → info ----
    var severityOrder = { danger: 0, warning: 1, info: 2 };
    gaps.sort(function(a, b) {
      return (severityOrder[a.severity] || 2) - (severityOrder[b.severity] || 2);
    });

    return gaps;
  }

  // =====================================================================
  // generateContextualTips: 根据今日上下文生成智能健康小贴士
  // pet: 完整 pet 对象
  // todayLog: 今日打卡数据对象（可为 null）
  // 返回 ContextualTip[]，每项含 id/category/severity/title/message/icon
  // =====================================================================
  function generateContextualTips(pet, todayLog) {
    var tips = [];
    var pid = pet.id || 'unknown';
    var isCat = pet.type === 'cat';
    var waterTarget = pet.type === 'dog' ? 600 : 500;

    // ---- 无今日日志 ----
    if (!todayLog) {
      tips.push({
        id: pid + '_tip_no_log',
        category: 'general',
        severity: 'info',
        icon: 'fa-clipboard-list',
        title: '今天还没打卡哦',
        message: '花 10 秒钟记录体重、便便和饮水，就能获得智能健康分析啦！'
      });
      return tips;
    }

    var water = todayLog.water || 0;
    var poopType = todayLog.poop && todayLog.poop.type || null;

    // ---- 饮水检查 ----
    if (water < waterTarget * 0.5) {
      tips.push({
        id: pid + '_tip_water_low',
        category: 'water',
        severity: 'warning',
        icon: 'fa-droplet',
        title: '今日饮水严重不足',
        message: '只喝了 ' + water + 'ml（目标 ' + waterTarget + 'ml）。试试用流动饮水机、湿粮或冻干泡水来增加水分摄入。'
      });
    } else if (water < waterTarget) {
      tips.push({
        id: pid + '_tip_water_medium',
        category: 'water',
        severity: 'info',
        icon: 'fa-droplet',
        title: '饮水接近达标，继续加油',
        message: '已喝 ' + water + 'ml，离目标还差 ' + (waterTarget - water) + 'ml。' + (isCat ? '猫咪' : '狗狗') + '充足饮水有助于预防泌尿系统问题。'
      });
    } else {
      tips.push({
        id: pid + '_tip_water_ok',
        category: 'water',
        severity: 'success',
        icon: 'fa-droplet',
        title: '今日饮水达标',
        message: '已喝 ' + water + 'ml，达到每日目标！保持优质饮水习惯对' + (isCat ? '猫咪' : '狗狗') + '健康至关重要。'
      });
    }

    // ---- 便便检查 ----
    if (poopType === 'bloody') {
      tips.push({
        id: pid + '_tip_poop_bloody',
        category: 'poop',
        severity: 'danger',
        icon: 'fa-circle-exclamation',
        title: '便血警告',
        message: '发现便血！可能由寄生虫、肠炎等引起，建议尽快带' + (isCat ? '猫咪' : '狗狗') + '就医检查。'
      });
    } else if (poopType === 'diarrhea') {
      tips.push({
        id: pid + '_tip_poop_diarrhea',
        category: 'poop',
        severity: 'warning',
        icon: 'fa-triangle-exclamation',
        title: '腹泻提醒',
        message: '今日出现腹泻，建议暂时简化饮食（只喂易消化食物），观察 24 小时。如持续不退请就医。'
      });
    } else if (poopType === 'soft') {
      tips.push({
        id: pid + '_tip_poop_soft',
        category: 'poop',
        severity: 'warning',
        icon: 'fa-droplet',
        title: '软便观察',
        message: '今日便便偏软，可能是食物不耐受或轻微肠胃不适。尝试减少零食，观察下次便便状态。'
      });
    } else if (poopType === 'hard') {
      tips.push({
        id: pid + '_tip_poop_hard',
        category: 'poop',
        severity: 'warning',
        icon: 'fa-circle-info',
        title: '便便偏干硬',
        message: '便便干硬可能是饮水不足或纤维摄入不够的信号。' + (isCat ? '可尝试喂化毛膏或在罐头中加水。' : '可在食物中加少量南瓜泥促进肠道蠕动。')
      });
    } else if (poopType === 'normal') {
      tips.push({
        id: pid + '_tip_poop_normal',
        category: 'poop',
        severity: 'success',
        icon: 'fa-circle-check',
        title: '便便状态满分',
        message: '今日便便成形良好，消化系统运转正常！继续保持优质饮食结构。'
      });
    }

    // ---- 品种专属饮食提示 ----
    if (pet.breed && BREED_RISKS[pet.breed]) {
      var breedRisks = BREED_RISKS[pet.breed];
      tips.push({
        id: pid + '_tip_breed',
        category: 'breed',
        severity: 'info',
        icon: 'fa-dna',
        title: '品种关注：' + pet.breed,
        message: pet.breed + '需特别关注：' + breedRisks.slice(0, 2).join('、') + '。定期体检和针对性护理很重要。查看完整档案了解详细预防措施。'
      });
    }

    // ---- 肠胃敏感 ----
    if (pet.sensitiveStomach) {
      var foodRef = '';
      if (todayLog.foodType) {
        var foodMap = { dry: '干粮', wet: '湿粮/罐头', freeze_dried: '冻干', homemade: '自制饭' };
        foodRef = '今天喂了' + (foodMap[todayLog.foodType] || todayLog.foodType) + '，';
      }
      tips.push({
        id: pid + '_tip_sensitive',
        category: 'sensitive',
        severity: 'info',
        icon: 'fa-heart-circle-exclamation',
        title: '肠胃敏感呵护',
        message: foodRef + '对于肠胃敏感的' + (isCat ? '猫咪' : '狗狗') + '，换粮务必 7-10 天渐进过渡，避免人食和频繁更换品牌。建议记录饮食日记追踪过敏原。'
      });
    }

    // ---- 年龄阶段 ----
    var ageStage = getAgeStage(pet.birthday, pet.age);
    if (ageStage) {
      if (ageStage.stage === 'kitten') {
        tips.push({
          id: pid + '_tip_age_kitten',
          category: 'age',
          severity: 'info',
          icon: 'fa-baby',
          title: '幼年期喂养指南',
          message: '正处于快速生长发育期（' + ageStage.months + ' 个月），建议每日 ' + (isCat ? '4-5' : '4-5') + ' 餐，选用高蛋白幼' + (isCat ? '猫' : '犬') + '配方，满足成长所需。'
        });
      } else if (ageStage.stage === 'senior') {
        tips.push({
          id: pid + '_tip_age_senior',
          category: 'age',
          severity: 'info',
          icon: 'fa-clock',
          title: '老年期特别关照',
          message: '已步入老年期（' + ageStage.months + ' 个月），建议每 6 个月体检一次，关注肾功能和关节健康。适当降低运动强度，选用老年' + (isCat ? '猫' : '犬') + '配方粮。'
        });
      }
    }

    return tips;
  }

  // ---- 公开接口 ---------------------------------------------------------
  return {
    daysBetween,
    getAgeStage,
    analyzeWeightTrend,
    analyzePoopPattern,
    calculateRiskScore,
    detectHealthGaps,
    generateContextualTips
  };
})();
