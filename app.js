/* ===================================================================
   app.js — 毛孩健康守护 2.0
   架构：SPA Router + 多视图 + 增强 DataService + 医疗/日常追踪
   设计理念：Vanilla JS SPA，iOS 风格导航过渡动画，Apple HIG 设计语言
   =================================================================== */

// =====================================================================
// 零、工具函数
// =====================================================================

/** HTML 转义，防止 XSS */
function escapeHTML(str) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(str).replace(/[&<>"']/g, c => map[c]);
}

/** 生成简易 UUID v4 */
function generateId() {
  return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

/** 格式化日期为 YYYY-MM-DD */
function formatDate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 计算两个日期的天数差（委托给 HealthIntelligence 统一实现） */
function daysBetween(date1, date2) {
  return HealthIntelligence.daysBetween(date1, date2);
}

/** 判断日期是否在 N 天内到期（含已过期），返回状态 */
function getDateStatus(targetDate, thresholdDays = 30) {
  if (!targetDate) return 'none';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(targetDate);
  target.setHours(0, 0, 0, 0);
  const diff = daysBetween(today, target);

  if (diff < 0) return 'overdue';   // 已过期
  if (diff === 0) return 'due';      // 今天到期
  if (diff <= thresholdDays) return 'due'; // 即将到期
  return 'completed';                 // 安全
}

/** 获取今天的日期字符串 */
function todayStr() {
  return formatDate(new Date());
}

/** 中文日期格式化 */
function formatDateCN(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

// =====================================================================
// 一、品种特征数据库（Breed Feature Dictionary）
// 数据结构：id, name, size, healthRisks[], dietNeeds
// 设计意图：为智能推荐引擎提供品种级精准数据支撑
// =====================================================================

const BREED_DATABASE = {
  cat: [
    {
      id: 'domestic_shorthair_cat', name: '中华田园猫', size: '中型',
      healthRisks: ['体质强健，遗传病较少', '需关注口腔健康'],
      dietNeeds: '适应性强的杂食猫，对蛋白质来源要求不苛刻。建议选择优质国产粮，蛋白质≥30%，注意牛磺酸补充。'
    },
    {
      id: 'british_shorthair', name: '英国短毛猫', size: '中型',
      healthRisks: ['肥厚性心肌病（HCM）', '肥胖倾向', '多囊肾（PKD）低风险'],
      dietNeeds: '易发胖体质，需控制碳水化合物摄入。推荐中蛋白（32-35%）、低脂配方，添加左旋肉碱辅助代谢。老年期需关注心脏健康成分（牛磺酸、Omega-3）。'
    },
    {
      id: 'american_shorthair', name: '美国短毛猫', size: '中型',
      healthRisks: ['肥厚性心肌病（HCM）', '髋关节发育不良', '口腔牙龈炎'],
      dietNeeds: '体格健壮但需控制体重。推荐高蛋白（≥35%）中脂配方，颗粒适中利于咀嚼。定期洁牙或选择有口腔护理功能的粮。'
    },
    {
      id: 'ragdoll', name: '布偶猫', size: '大型',
      healthRisks: ['肥厚性心肌病（HCM）', '多囊肾（PKD）', '膀胱结石'],
      dietNeeds: '大型长毛猫，肠胃偏敏感。推荐易消化的高蛋白粮，添加纤维素帮助毛球排出。需保证充足饮水以预防泌尿系统问题。'
    },
    {
      id: 'siamese', name: '暹罗猫', size: '中小型',
      healthRisks: ['呼吸道疾病（哮喘/支气管炎）', '牙齿问题', '遗传性淀粉样变性'],
      dietNeeds: '代谢率高，活动量大，需能量充足的饮食。推荐高蛋白（≥38%）配方，注意牙齿护理。肠胃偏敏感，换粮需渐进过渡。'
    },
    {
      id: 'persian', name: '波斯猫', size: '中型',
      healthRisks: ['多囊肾病（PKD）高风险', '短头颅呼吸道综合征', '泪痕/眼部问题'],
      dietNeeds: '扁平脸进食困难，需特殊形状颗粒（扁圆形/杏形）。添加Omega-3支持皮肤和毛发健康，控制镁含量预防尿结石。'
    },
    {
      id: 'maine_coon', name: '缅因猫', size: '大型',
      healthRisks: ['肥厚性心肌病（HCM）高风险', '髋关节发育不良', '脊髓性肌萎缩（SMA）'],
      dietNeeds: '大型猫成长周期长（达3-4年），幼年期需高蛋白高能量支持骨骼发育。成年后添加葡萄糖胺/软骨素保护关节，控制体重防心脏负担。'
    },
    {
      id: 'scottish_fold', name: '苏格兰折耳猫', size: '中型',
      healthRisks: ['骨软骨发育不良（遗传性软骨病）', '关节疼痛退化', '多囊肾（PKD）'],
      dietNeeds: '⚠️ 务必添加葡萄糖胺、软骨素、Omega-3脂肪酸以支持关节健康。避免高钙高磷饮食加重骨骼异常。选择易消化配方减少代谢负担。'
    },
    {
      id: 'exotic_shorthair', name: '异国短毛猫', size: '中型',
      healthRisks: ['多囊肾病（PKD）', '短头颅呼吸道综合征', '泪痕问题', '肥胖倾向'],
      dietNeeds: '扁平脸需特殊颗粒形状，易发胖需低脂配方。推荐含纤维素的体重控制粮，添加蔓越莓成分维护泌尿系统。'
    },
    {
      id: 'sphynx', name: '斯芬克斯猫', size: '中小型',
      healthRisks: ['肥厚性心肌病（HCM）', '皮肤油脂分泌过剩', '体温调节能力差'],
      dietNeeds: '无毛猫代谢率高，需高能量高蛋白饮食维持体温。推荐蛋白质≥38%的高能配方，添加Omega-3/6维护皮肤屏障。每日多餐维持能量。'
    },
    {
      id: 'bengal', name: '孟加拉豹猫', size: '中型',
      healthRisks: ['炎症性肠病（IBD）', '肥厚性心肌病（HCM）', '进行性视网膜萎缩（PRA）'],
      dietNeeds: '肠胃敏感高发品种，推荐单一蛋白来源的无谷配方。可尝试生骨肉或冻干饮食以模拟野生祖先饮食结构，但需严格卫生处理。'
    },
    {
      id: 'russian_blue', name: '俄罗斯蓝猫', size: '中型',
      healthRisks: ['整体健康，遗传病较少', '膀胱结石轻微风险'],
      dietNeeds: '体质强健但对饮食质量要求高。推荐优质蛋白来源（鱼肉/鸡肉），保证充足饮水预防泌尿结晶。避免过度喂食保持优雅体态。'
    },
    {
      id: 'norwegian_forest', name: '挪威森林猫', size: '大型',
      healthRisks: ['肥厚性心肌病（HCM）', '髋关节发育不良', '糖原贮积症IV型'],
      dietNeeds: '大型长毛猫，需高蛋白支持肌肉量。添加纤维素帮助毛球排出，Omega-3维护长毛光泽。幼年期需控制生长速度保护关节。'
    },
    {
      id: 'abyssinian', name: '阿比西尼亚猫', size: '中小型',
      healthRisks: ['牙釉质发育不全', '肾淀粉样变性', '髌骨脱位'],
      dietNeeds: '活泼好动代谢率高，需高蛋白高能配方。特别注意口腔健康，可选择有洁牙功能的颗粒。保证充足饮水维护肾脏。'
    },
    {
      id: 'devon_rex', name: '德文卷毛猫', size: '中小型',
      healthRisks: ['皮肤油脂问题', '髌骨脱位', '肥厚性心肌病（HCM）'],
      dietNeeds: '卷毛猫皮肤油脂分泌旺盛，需高Omega-3/6配方维护皮肤。代谢率偏高，推荐蛋白质≥36%的高能粮。少量多餐避免皮肤过度出油。'
    },
    {
      id: 'british_shorthair_silver', name: '银渐层', size: '中型',
      healthRisks: ['肥厚性心肌病（HCM）', '肥胖倾向', '多囊肾（PKD）低风险'],
      dietNeeds: '英短银渐层系易发胖体质，需控制碳水化合物摄入。推荐中蛋白（32-35%）、低脂配方。被毛浓密需定期梳毛并补充Omega-3维护毛发光泽。'
    },
    {
      id: 'orange_tabby', name: '橘猫', size: '中型',
      healthRisks: ['肥胖（食量大）', '泌尿系统问题（公猫高发）', '口腔牙龈炎'],
      dietNeeds: '⚠️ 橘猫食欲旺盛极易发胖！务必控制每日摄入热量，推荐高蛋白（≥35%）配方增加饱腹感。保证充足饮水预防泌尿问题。公猫需特别关注尿道健康。'
    },
    {
      id: 'british_blue', name: '蓝猫', size: '中型',
      healthRisks: ['肥厚性心肌病（HCM）', '肥胖倾向', '先天性白内障'],
      dietNeeds: '蓝灰色英短体格健壮但易发胖。推荐中高蛋白（32-36%）、中脂配方。短毛易打理但掉毛量不小，定期梳理有助于减少毛球。'
    },
    {
      id: 'chinchilla_persian', name: '金吉拉', size: '中小型',
      healthRisks: ['多囊肾病（PKD）', '短头颅呼吸道综合征', '泪痕问题', '毛球症'],
      dietNeeds: '人工培育品种，长毛浓密需极高Omega-3/6摄入维持被毛。扁平脸需特殊颗粒形状方便进食。添加纤维素/化毛膏定期排毛。眼睛日常需清洁护理。'
    },
    {
      id: 'munchkin', name: '曼基康', size: '小型',
      healthRisks: ['脊柱前凸（遗传）', '漏斗胸', '关节问题（短腿承重）'],
      dietNeeds: '短腿品种活动量较大但需严格控重——超重会严重增加短腿关节负担！推荐高蛋白小颗粒粮，添加葡萄糖胺/软骨素支持关节健康。'
    },
    {
      id: 'singapura', name: '新加坡猫', size: '小型',
      healthRisks: ['整体健康，遗传病较少', '丙酮酸激酶缺乏症（PK Deficiency）'],
      dietNeeds: '体型最小的家猫品种之一，代谢率高。推荐高蛋白（≥38%）高能小颗粒粮。少量多餐维持能量，注意保暖。'
    },
    {
      id: 'other_cat', name: '其他猫咪品种', size: '中型',
      healthRisks: ['因品种而异，建议定期体检'],
      dietNeeds: '根据猫咪体型、活动量和健康状况选择优质全价猫粮。核心原则：高动物蛋白、低碳水、充足水分。建议咨询兽医获取个性化方案。'
    }
  ],
  dog: [
    {
      id: 'domestic_dog', name: '中华田园犬', size: '中型',
      healthRisks: ['体质强健，遗传病较少', '户外活动多需防寄生虫'],
      dietNeeds: '适应性强，对饮食不挑剔。推荐均衡配方的国产/进口粮，蛋白质22-26%即可。注意户外活动后的能量补充和关节保护。'
    },
    {
      id: 'golden_retriever', name: '金毛寻回犬', size: '大型',
      healthRisks: ['髋关节发育不良高风险', '肘关节发育不良', '癌症（血管肉瘤/淋巴瘤）', '肥胖', '皮肤过敏'],
      dietNeeds: '易发胖且关节负担大，必须严格控制体重。推荐含葡萄糖胺/软骨素的低脂配方（脂肪10-14%），添加Omega-3抗炎。幼犬期控制生长速度保护骨骼。'
    },
    {
      id: 'labrador', name: '拉布拉多', size: '大型',
      healthRisks: ['髋/肘关节发育不良', '肥胖（贪吃基因）', '进行性视网膜萎缩（PRA）', '运动诱导性虚脱（EIC）'],
      dietNeeds: '极度易发胖！必须精确控制每日摄入热量。推荐高纤维低脂配方增加饱腹感，严格限制零食。添加葡萄糖胺保护关节。'
    },
    {
      id: 'corgi', name: '柯基', size: '中小型',
      healthRisks: ['椎间盘疾病（IVDD）高风险', '髋关节发育不良', '肥胖', '进行性视网膜萎缩'],
      dietNeeds: '长身短腿结构对体重极度敏感，超重会严重压迫脊椎。必须严格控重！推荐小颗粒低脂配方，添加软骨素/葡萄糖胺。避免跳高跳下保护脊椎。'
    },
    {
      id: 'shiba_inu', name: '柴犬', size: '中型',
      healthRisks: ['过敏性皮肤病', '髌骨脱位', '青光眼', '甲状腺功能减退'],
      dietNeeds: '过敏体质高发，推荐单一蛋白来源的无谷配方（鱼肉/鸭肉）。添加Omega-3/6维护皮肤屏障。换季时特别注意皮肤状况，可添加益生菌。'
    },
    {
      id: 'poodle', name: '泰迪/贵宾', size: '中小型',
      healthRisks: ['髌骨脱位', '进行性视网膜萎缩（PRA）', '牙齿问题', '皮脂腺炎'],
      dietNeeds: '根据体型（标准/迷你/玩具）选择对应颗粒大小。推荐含DHA支持大脑健康，注意口腔护理。皮肤敏感可选低敏配方。'
    },
    {
      id: 'bichon_frise', name: '比熊', size: '小型',
      healthRisks: ['过敏性皮肤病', '髌骨脱位', '牙齿问题', '膀胱结石'],
      dietNeeds: '皮肤敏感需低敏配方，添加Omega-3/6维护白毛光泽。小型犬颗粒要小，保证充足饮水防结石。定期洁牙预防口腔疾病。'
    },
    {
      id: 'pomeranian', name: '博美', size: '小型',
      healthRisks: ['气管塌陷', '髌骨脱位', '牙齿问题', '甲状腺功能减退'],
      dietNeeds: '超小型犬代谢率高，需高能高蛋白的小颗粒粮。注意保暖维持体温。老年期控制磷摄入保护肾脏。避免过度激动保护气管。'
    },
    {
      id: 'husky', name: '哈士奇', size: '大型',
      healthRisks: ['髋关节发育不良', '进行性视网膜萎缩', '自身免疫性皮肤病', '锌缺乏症'],
      dietNeeds: '工作犬后代代谢效率极高，食量相对同体型犬较少。推荐优质蛋白（≥25%）配方，注意补充锌元素。高运动量期间增加能量摄入。'
    },
    {
      id: 'samoyed', name: '萨摩耶', size: '大型',
      healthRisks: ['髋关节发育不良', '糖尿病', '皮肤过敏', '甲状腺功能减退'],
      dietNeeds: '雪白被毛需Omega-3/6维护光泽，推荐含鱼油的配方。控制血糖选低GI食材。幼犬期注意钙磷平衡保护骨骼发育。'
    },
    {
      id: 'border_collie', name: '边境牧羊犬', size: '中型',
      healthRisks: ['髋关节发育不良', '癫痫', '柯利犬眼异常（CEA）', '运动不耐受'],
      dietNeeds: '智商第一运动量大，需高能量高质量饮食。推荐蛋白质≥28%的高能配方，高强度工作/运动日需额外补充能量和电解质。'
    },
    {
      id: 'french_bulldog', name: '法国斗牛犬', size: '中小型',
      healthRisks: ['短头颅呼吸道综合征', '椎间盘疾病（IVDD）', '皮肤褶皱感染', '过敏性皮肤病'],
      dietNeeds: '极易发胖且呼吸困难，必须严格控制体重！推荐超低脂（8-12%）高纤维配方。小颗粒易吞咽，添加益生菌减少肠胃胀气。避免过度喂食！'
    },
    {
      id: 'german_shepherd', name: '德国牧羊犬', size: '大型',
      healthRisks: ['髋/肘关节发育不良高风险', '胃扩张扭转（GDV/胃胀气）', '退行性脊髓病（DM）', '胰腺外分泌功能不全'],
      dietNeeds: '大型工作犬需高蛋白（≥26%）支持肌肉。⚠️ 每日分2-3餐喂食，餐后1小时禁剧烈运动防胃扭转。添加葡萄糖胺/软骨素保护关节。'
    },
    {
      id: 'yorkshire_terrier', name: '约克夏', size: '小型',
      healthRisks: ['气管塌陷', '髌骨脱位', '牙齿问题高发', '肝脏分流'],
      dietNeeds: '超小型犬需高能高蛋白的微型颗粒。牙齿脆弱需定期洁牙或选洁牙粮。幼犬期注意防低血糖，少量多餐。'
    },
    {
      id: 'chihuahua', name: '吉娃娃', size: '小型',
      healthRisks: ['髌骨脱位', '牙齿问题', '心脏二尖瓣疾病', '低血糖'],
      dietNeeds: '体型最小的犬种，代谢极快需高能量密度饮食。幼犬期尤其需防低血糖（每日4-5餐）。老年期关注心脏健康成分（牛磺酸、辅酶Q10）。'
    },
    {
      id: 'schnauzer', name: '雪纳瑞', size: '小型',
      healthRisks: ['胰腺炎高风险', '皮肤过敏', '膀胱结石', '进行性视网膜萎缩'],
      dietNeeds: '易发胰腺炎，必须严格控制脂肪摄入（≤12%）。推荐低脂高纤维配方，定时定量喂食。小型雪纳瑞颗粒需小，注意口腔护理和定期洁牙。'
    },
    {
      id: 'alaskan_malamute', name: '阿拉斯加', size: '大型',
      healthRisks: ['髋关节发育不良', '白内障', '胃扭转', '甲状腺功能减退'],
      dietNeeds: '极地工作犬后代，需高蛋白（≥28%）高能配方。⚠️ 每日分2-3餐喂食，餐后1小时禁剧烈运动防胃扭转。换毛季需额外补充Omega-3。'
    },
    {
      id: 'rottweiler', name: '罗威纳', size: '大型',
      healthRisks: ['髋/肘关节发育不良', '骨肉瘤', '胃扭转', '主动脉瓣狭窄'],
      dietNeeds: '大型护卫犬需高蛋白优质配方支持肌肉。幼犬期严格控制生长速度保护骨骼。添加葡萄糖胺/软骨素护关节。每日分餐防胃扭转。'
    },
    {
      id: 'doberman', name: '杜宾', size: '大型',
      healthRisks: ['扩张型心肌病（DCM）高风险', '髋关节发育不良', '冯·维勒布兰德病（vWD）', '甲状腺功能减退'],
      dietNeeds: 'DCM高风险品种，需额外补充牛磺酸、左旋肉碱。推荐无谷高蛋白配方，避免含豆类比例过高的粮（可能与DCM相关）。定期心脏超声筛查。'
    },
    {
      id: 'chow_chow', name: '松狮', size: '中型',
      healthRisks: ['髋/肘关节发育不良', '眼睑内翻', '皮肤褶皱感染', '甲状腺功能减退'],
      dietNeeds: '被毛极其浓密，需高Omega-3/6配方维护皮肤和被毛。易发胖需控制热量。夏季需格外防中暑，保持凉爽通风环境。'
    },
    {
      id: 'pug', name: '巴哥', size: '小型',
      healthRisks: ['短头颅呼吸道综合征（严重）', '角膜溃疡/眼病', '皮肤褶皱感染', '肥胖', '脑炎'],
      dietNeeds: '极易发胖+呼吸困难双重风险，必须极其严格控重！推荐超小颗粒低脂配方。少食多餐减肠胃负担。夏季必须开空调防中暑。'
    },
    {
      id: 'maltese', name: '马尔济斯', size: '小型',
      healthRisks: ['髌骨脱位', '牙齿问题高发', '气管塌陷', '白色犬颤抖综合征'],
      dietNeeds: '超小型犬代谢率高，需高能高蛋白微型颗粒。长毛需每日梳理+Omega-3维护。牙齿脆弱需定期洁牙。注意保暖维持体温。'
    },
    {
      id: 'other_dog', name: '其他狗狗品种', size: '中型',
      healthRisks: ['因品种而异，建议定期体检'],
      dietNeeds: '根据狗狗的体型、年龄、活动量和健康状况选择对应的优质犬粮。核心原则：均衡蛋白脂肪比、适量碳水、充足水分。咨询兽医获取个性化方案。'
    }
  ]
};

/**
 * 便捷查询函数：根据品种名称获取品种特征数据
 * @param {string} type - 'cat' | 'dog'
 * @param {string} breedName - 品种中文名
 * @returns {object|null} 品种特征对象
 */
function getBreedInfo(type, breedName) {
  const breeds = BREED_DATABASE[type] || [];
  return breeds.find(b => b.name === breedName) || null;
}

/**
 * 获取指定类型的所有品种名称列表（兼容旧接口）
 * @param {string} type - 'cat' | 'dog'
 * @returns {string[]}
 */
function getBreedNames(type) {
  const breeds = BREED_DATABASE[type] || [];
  return breeds.map(b => b.name);
}

// 保留旧引用以兼容现有代码
const BREED_DATA = {
  get cat() { return getBreedNames('cat'); },
  get dog() { return getBreedNames('dog'); }
};

// =====================================================================
// 品种名称常量（独立暴露，供选择器与下拉菜单直接引用）
// =====================================================================
const CAT_BREEDS = [
  { name: '中华田园猫', size: '中型' },
  { name: '英国短毛猫', size: '中型' },
  { name: '美国短毛猫', size: '中型' },
  { name: '布偶猫', size: '大型' },
  { name: '暹罗猫', size: '中小型' },
  { name: '波斯猫', size: '中型' },
  { name: '缅因猫', size: '大型' },
  { name: '苏格兰折耳猫', size: '中型' },
  { name: '异国短毛猫', size: '中型' },
  { name: '斯芬克斯猫', size: '中小型' },
  { name: '孟加拉豹猫', size: '中型' },
  { name: '俄罗斯蓝猫', size: '中型' },
  { name: '挪威森林猫', size: '大型' },
  { name: '阿比西尼亚猫', size: '中小型' },
  { name: '德文卷毛猫', size: '中小型' },
  { name: '银渐层', size: '中型' },
  { name: '橘猫', size: '中型' },
  { name: '蓝猫', size: '中型' },
  { name: '金吉拉', size: '中小型' },
  { name: '曼基康', size: '小型' },
  { name: '新加坡猫', size: '小型' },
  { name: '其他猫咪品种', size: '中型' }
];

const DOG_BREEDS = [
  { name: '中华田园犬', size: '中型' },
  { name: '金毛寻回犬', size: '大型' },
  { name: '拉布拉多', size: '大型' },
  { name: '柯基', size: '中小型' },
  { name: '柴犬', size: '中型' },
  { name: '泰迪/贵宾', size: '中小型' },
  { name: '比熊', size: '小型' },
  { name: '博美', size: '小型' },
  { name: '哈士奇', size: '大型' },
  { name: '萨摩耶', size: '大型' },
  { name: '边境牧羊犬', size: '中型' },
  { name: '法国斗牛犬', size: '中小型' },
  { name: '德国牧羊犬', size: '大型' },
  { name: '约克夏', size: '小型' },
  { name: '吉娃娃', size: '小型' },
  { name: '雪纳瑞', size: '小型' },
  { name: '阿拉斯加', size: '大型' },
  { name: '罗威纳', size: '大型' },
  { name: '杜宾', size: '大型' },
  { name: '松狮', size: '中型' },
  { name: '巴哥', size: '小型' },
  { name: '马尔济斯', size: '小型' },
  { name: '其他狗狗品种', size: '中型' }
];

// =====================================================================
// 二、增强 DataService（支持医疗记录、日常打卡、异步 API 封装）
// =====================================================================

/**
 * DataService — 统一数据持久化层
 *
 * 设计意图：
 * - 所有数据操作统一通过 DataService 进行，调用方无需关心底层存储
 * - 全异步 Promise 封装，后续替换为 RESTful API 时只需修改本类
 * - 支持嵌套数据结构（宠物档案 + 医疗记录 + 日常打卡日志）
 *
 * 数据模型：
 * Pet {
 *   id: string,
 *   name: string,
 *   type: 'cat' | 'dog',
 *   breed: string,
 *   avatar: string | null,       // Base64 data URL
 *   birthday: string | null,      // ISO date
 *   meetingDay: string | null,    // ISO date
 *   age: number,                   // 月龄（创建时的月龄，后续通过生日计算）
 *   sensitiveStomach: boolean,
 *   medical: {
 *     vaccinations: Array<{ id, name, date, nextDate, notes, completed }>,
 *     deworming: Array<{ id, type: 'internal'|'external', date, nextDate, notes, completed }>
 *   },
 *   dailyLogs: {
 *     [date: string]: {
 *       weight: number | null,   // kg
 *       poop: { type: string, color: string, notes: string } | null,
 *       water: number,            // ml
 *       food: { type: string, amount: number, unit: string } | null
 *     }
 *   }
 * }
 */
class DataService {
  static #STORAGE_KEY = 'petHealthPets_v2';
  static #CURRENT_PET_KEY = 'petHealthCurrentPetId';

  /**
   * 获取所有宠物档案
   * @returns {Promise<Array<object>>}
   */
  static async getAll() {
    try {
      const raw = localStorage.getItem(this.#STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        localStorage.removeItem(this.#STORAGE_KEY);
        return [];
      }
      // 确保所有宠物都有新版数据结构
      return parsed.map(p => this.#normalize(p));
    } catch (err) {
      console.warn('[DataService] 数据读取异常，已自动重置。', err);
      localStorage.removeItem(this.#STORAGE_KEY);
      return [];
    }
  }

  /**
   * 数据规范化：补全缺失字段
   */
  static #normalize(pet) {
    return {
      id: pet.id || generateId(),
      name: pet.name || '',
      type: pet.type || 'cat',
      breed: pet.breed || '',
      avatar: pet.avatar || null,
      birthday: pet.birthday || null,
      meetingDay: pet.meetingDay || null,
      age: pet.age || 1,
      sensitiveStomach: pet.sensitiveStomach || false,
      medical: {
        vaccinations: pet.medical?.vaccinations || [],
        deworming: pet.medical?.deworming || []
      },
      dailyLogs: pet.dailyLogs || {}
    };
  }

  /**
   * 覆盖写入全部宠物档案
   * @param {Array<object>} pets
   * @returns {Promise<boolean>}
   */
  static async saveAll(pets) {
    try {
      localStorage.setItem(this.#STORAGE_KEY, JSON.stringify(pets));
      return true;
    } catch (err) {
      console.error('[DataService] 写入失败：', err);
      throw new Error('浏览器存储空间不足，请清理部分数据后重试。');
    }
  }

  /**
   * 新增宠物
   * @param {object} petData
   * @returns {Promise<Array<object>>} 更新后的 pets 数组
   */
  static async create(petData) {
    const pets = await this.getAll();
    const pet = this.#normalize({
      ...petData,
      id: generateId(),
      medical: { vaccinations: [], deworming: [] },
      dailyLogs: {}
    });
    pets.push(pet);
    await this.saveAll(pets);
    return pets;
  }

  /**
   * 更新指定宠物
   * @param {string} petId
   * @param {object} updates - 部分更新字段
   * @returns {Promise<Array<object>>}
   */
  static async update(petId, updates) {
    const pets = await this.getAll();
    const index = pets.findIndex(p => p.id === petId);
    if (index === -1) throw new Error('宠物不存在');
    pets[index] = { ...pets[index], ...updates };
    await this.saveAll(pets);
    return pets;
  }

  /**
   * 删除指定宠物
   * @param {string} petId
   * @returns {Promise<{ pets: Array, deletedName: string }>}
   */
  static async delete(petId) {
    const pets = await this.getAll();
    const index = pets.findIndex(p => p.id === petId);
    if (index === -1) throw new Error('宠物不存在');
    const deletedName = pets[index].name;
    pets.splice(index, 1);
    await this.saveAll(pets);
    return { pets, deletedName };
  }

  /** 获取宠物总数 */
  static async count() {
    const pets = await this.getAll();
    return pets.length;
  }

  // ---------- 当前宠物选择 ----------

  /** 获取当前选中的宠物 ID */
  static getCurrentPetId() {
    return localStorage.getItem(this.#CURRENT_PET_KEY) || null;
  }

  /** 设置当前选中的宠物 ID */
  static setCurrentPetId(id) {
    localStorage.setItem(this.#CURRENT_PET_KEY, id);
  }

  /** 获取当前选中的宠物对象 */
  static async getCurrentPet() {
    const pets = await this.getAll();
    const currentId = this.getCurrentPetId();
    if (!currentId && pets.length > 0) {
      this.setCurrentPetId(pets[0].id);
      return pets[0];
    }
    return pets.find(p => p.id === currentId) || (pets.length > 0 ? pets[0] : null);
  }

  // ---------- 医疗记录操作 ----------

  /**
   * 添加疫苗接种记录
   * @param {string} petId
   * @param {object} vax - { name, date, nextDate, notes }
   */
  static async addVaccination(petId, vax) {
    const pets = await this.getAll();
    const pet = pets.find(p => p.id === petId);
    if (!pet) throw new Error('宠物不存在');
    pet.medical.vaccinations.push({
      id: generateId(),
      name: vax.name,
      date: vax.date || formatDate(new Date()),
      nextDate: vax.nextDate || '',
      notes: vax.notes || '',
      completed: true
    });
    await this.saveAll(pets);
    return pet;
  }

  /**
   * 添加驱虫记录
   * @param {string} petId
   * @param {object} dew - { type, date, nextDate, notes }
   */
  static async addDeworming(petId, dew) {
    const pets = await this.getAll();
    const pet = pets.find(p => p.id === petId);
    if (!pet) throw new Error('宠物不存在');
    pet.medical.deworming.push({
      id: generateId(),
      type: dew.type || 'internal',
      date: dew.date || formatDate(new Date()),
      nextDate: dew.nextDate || '',
      notes: dew.notes || '',
      completed: true
    });
    await this.saveAll(pets);
    return pet;
  }

  /**
   * 删除医疗记录
   * @param {string} petId
   * @param {string} recordId
   * @param {'vaccinations'|'deworming'} category
   */
  static async deleteMedicalRecord(petId, recordId, category) {
    const pets = await this.getAll();
    const pet = pets.find(p => p.id === petId);
    if (!pet) throw new Error('宠物不存在');
    pet.medical[category] = pet.medical[category].filter(r => r.id !== recordId);
    await this.saveAll(pets);
    return pet;
  }

  // ---------- 日常打卡操作 ----------

  /**
   * 保存/更新某一天的日常日志
   * @param {string} petId
   * @param {string} date - 'YYYY-MM-DD'
   * @param {object} logData
   */
  static async saveDailyLog(petId, date, logData) {
    const pets = await this.getAll();
    const pet = pets.find(p => p.id === petId);
    if (!pet) throw new Error('宠物不存在');
    if (!pet.dailyLogs) pet.dailyLogs = {};
    pet.dailyLogs[date] = {
      ...(pet.dailyLogs[date] || {}),
      ...logData
    };
    await this.saveAll(pets);
    return pet;
  }

  /**
   * 获取某只宠物的所有日常日志（按日期排序）
   * @param {string} petId
   * @returns {Promise<Array<{ date: string, data: object }>>}
   */
  static async getDailyLogs(petId) {
    const pets = await this.getAll();
    const pet = pets.find(p => p.id === petId);
    if (!pet || !pet.dailyLogs) return [];
    return Object.entries(pet.dailyLogs)
      .map(([date, data]) => ({ date, data }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}

// =====================================================================
// 三、Toast 通知工具
// =====================================================================

class Toast {
  static #DURATION = 2500;

  static show(message, type = 'info', duration = this.#DURATION) {
    const container = this.#getContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const iconMap = {
      success: 'fa-circle-check',
      error: 'fa-circle-exclamation',
      info: 'fa-circle-info'
    };

    toast.innerHTML = `<i class="fa-solid ${iconMap[type] || iconMap.info}"></i>${escapeHTML(message)}`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  static #getContainer() {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }
}

// =====================================================================
// 四、轻量级 Hash Router
// =====================================================================

/**
 * Router — 基于 Hash 的 SPA 路由控制器
 *
 * 核心设计：
 * - Hash 模式：URL 形如 index.html#/dashboard
 * - 路由注册：Router.register(path, ViewClass)
 * - 页面过渡：借鉴 iOS 导航动画，右滑推入 / 左滑返回
 * - 返回按钮：根据路由栈自动显示/隐藏
 */
class Router {
  constructor(containerId) {
    /** @type {HTMLElement} 主视图容器 */
    this.container = document.getElementById(containerId);
    if (!this.container) throw new Error(`Router: 容器 #${containerId} 不存在`);

    /** @type {Map<string, typeof BaseView>} 路由表 */
    this.routes = new Map();

    /** @type {BaseView|null} 当前活跃的视图实例 */
    this.currentView = null;

    /** @type {string} 当前路径 */
    this.currentPath = '';

    /** @type {Array<string>} 导航历史栈（用于返回按钮） */
    this.historyStack = [];

    /** @type {boolean} 是否正在导航中（防抖） */
    this.isNavigating = false;

    // 监听 hash 变化
    window.addEventListener('hashchange', () => this.#handleRoute());

    // 监听返回按钮
    const backBtn = document.getElementById('headerBackBtn');
    if (backBtn) {
      backBtn.addEventListener('click', () => this.back());
    }
  }

  /**
   * 注册路由
   * @param {string} path - 如 '/dashboard'
   * @param {typeof BaseView} ViewClass - 视图类
   */
  register(path, ViewClass) {
    this.routes.set(path, ViewClass);
  }

  /**
   * 导航到指定路径
   * @param {string} path - 如 '/dashboard'
   * @param {object} [params] - 传递给视图的参数
   * @param {boolean} [addToHistory=true] - 是否加入返回栈
   */
  navigate(path, params = {}, addToHistory = true) {
    if (this.isNavigating) return;
    if (this.currentPath === path) return; // 已在目标页面

    this.isNavigating = true;

    // 记录历史（用于返回按钮）
    if (addToHistory && this.currentPath) {
      this.historyStack.push(this.currentPath);
    }

    // 更新 hash（触发 hashchange 事件）
    window.location.hash = '#' + path;

    // hashchange 是异步的，这里主动调用以立即响应
    this.#renderView(path, params);

    setTimeout(() => { this.isNavigating = false; }, 420);
  }

  /**
   * 返回上一页
   */
  back() {
    if (this.historyStack.length === 0) {
      // 无历史，回到首页
      this.navigate('/dashboard', {}, false);
      return;
    }
    const prevPath = this.historyStack.pop();
    this.isNavigating = true;
    window.location.hash = '#' + prevPath;
    this.#renderView(prevPath, {}, false); // 不加回历史
    setTimeout(() => { this.isNavigating = false; }, 420);
  }

  /**
   * 处理 hash 变化
   */
  #handleRoute() {
    const hash = window.location.hash.slice(1); // 去掉 '#'
    const path = hash || '/dashboard';
    if (path !== this.currentPath) {
      this.#renderView(path, {}, true);
    }
  }

  /**
   * 渲染视图
   */
  #renderView(path, params = {}, addToHistory = true) {
    // 解析路径与查询参数
    const [basePath] = path.split('?');

    // 查找路由
    let ViewClass = this.routes.get(basePath);
    if (!ViewClass) {
      // 默认重定向到首页
      ViewClass = this.routes.get('/dashboard');
      if (!ViewClass) return;
      window.location.hash = '#/dashboard';
    }

    // 卸载当前视图
    if (this.currentView) {
      this.currentView.unmount();
      if (this.container.firstChild) {
        this.container.firstChild.classList.add('view-exit');
      }
    }

    // 实例化并挂载新视图
    const view = new ViewClass(this.container);
    this.currentView = view;
    this.currentPath = basePath;

    this.container.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'page-view';
    this.container.appendChild(wrapper);

    view.mount(wrapper, params);

    // 更新 UI 状态
    this.#updateUI(basePath);
  }

  /**
   * 更新顶部导航栏与底部 Tab
   */
  #updateUI(path) {
    // 更新底部 Tab 高亮
    document.querySelectorAll('.tab-bar-item').forEach(item => {
      const route = item.dataset.route;
      if (route === path) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // 更新返回按钮
    const backBtn = document.getElementById('headerBackBtn');
    if (backBtn) {
      if (this.historyStack.length > 0 || path !== '/dashboard') {
        backBtn.classList.add('visible');
      } else {
        backBtn.classList.remove('visible');
      }
    }

    // 更新标题
    const titleMap = {
      '/dashboard': '毛孩健康守护',
      '/profile': '毛孩档案',
      '/daily-log': '日常打卡'
    };
    const subtitleMap = {
      '/dashboard': '🐾 陪伴每一只毛孩健康成长 🐾',
      '/profile': '医疗档案 · 疫苗驱虫 · 成长记录',
      '/daily-log': '体重追踪 · 便便图鉴 · 饮水打卡'
    };

    const titleEl = document.getElementById('headerTitle');
    const subtitleEl = document.getElementById('headerSubtitle');
    if (titleEl) titleEl.textContent = titleMap[path] || '毛孩健康守护';
    if (subtitleEl) subtitleEl.textContent = subtitleMap[path] || '';
  }

  /**
   * 应用启动：加载初始路由
   */
  async init() {
    const hash = window.location.hash.slice(1);
    const path = hash || '/dashboard';

    // 注册默认路由
    this.register('/dashboard', DashboardView);
    this.register('/profile', ProfileView);
    this.register('/daily-log', DailyLogView);

    // 首次渲染
    this.#renderView(path, {}, false);
  }
}

// =====================================================================
// 五、视图基类
// =====================================================================

class BaseView {
  /**
   * @param {HTMLElement} container - 外层容器
   */
  constructor(container) {
    this.container = container;
    this.wrapper = null;
  }

  /**
   * 挂载视图
   * @param {HTMLElement} wrapper - 页面 wrapper 元素
   * @param {object} params - 路由参数
   */
  async mount(wrapper, params = {}) {
    this.wrapper = wrapper;
    // 显示加载状态
    wrapper.innerHTML = `<div class="view-loading"><i class="fa-solid fa-spinner"></i>加载中…</div>`;
    try {
      await this.render(params);
    } catch (err) {
      console.error(`[${this.constructor.name}] 渲染失败：`, err);
      wrapper.innerHTML = `<div class="view-loading">加载失败，请刷新重试。</div>`;
    }
  }

  /**
   * 卸载视图（子类可重写以清理事件监听等）
   */
  unmount() {
    // 子类可覆盖以清理资源
  }

  /**
   * 渲染视图内容（子类必须实现）
   * 调用 this.wrapper.innerHTML = ... 来更新 DOM
   * @param {object} params
   */
  async render(params) {
    throw new Error('子类必须实现 render() 方法');
  }

  /**
   * 刷新视图（不触发过渡动画）
   */
  async refresh(params = {}) {
    if (this.wrapper) {
      await this.render(params);
    }
  }
}

// =====================================================================
// 六、DashboardView — 首页总览
// =====================================================================

class DashboardView extends BaseView {
  // 单次会话已关闭的提醒/贴士 id 集合
  #dismissedIds = new Set();

  async render() {
    const pets = await DataService.getAll();
    const currentPet = await DataService.getCurrentPet();

    if (pets.length === 0) {
      this.wrapper.innerHTML = this.#renderEmptyState();
      return;
    }

    // 获取日志用于智能分析
    let dailyLogs = [];
    if (currentPet) {
      dailyLogs = await DataService.getDailyLogs(currentPet.id);
    }

    this.wrapper.innerHTML = `
      ${this.#renderHeroCard(currentPet, dailyLogs)}
      ${this.#renderCarousel(pets, currentPet)}
      ${this.#renderHealthSummary(currentPet, dailyLogs)}
      ${this.#renderIntelligence(currentPet, dailyLogs)}
      ${this.#renderContextualTips(currentPet, dailyLogs)}
      ${this.#renderQuickActions()}
    `;

    // 绑定事件（含智能模块卡片关闭按钮）
    this.#bindCarouselEvents();
    this.#bindQuickActions();
    this.#bindDismissEvents();
  }

  #renderEmptyState() {
    return `
      <div class="card empty-state-card">
        <div class="empty-state-icon">🐾</div>
        <h2 class="empty-state-title">还没有毛孩档案哦</h2>
        <p class="empty-state-desc">点击右上角 <strong>+</strong> 按钮，为你的毛孩开启专属健康守护之旅吧！</p>
        <button class="btn btn-primary" id="createFirstPetBtn" style="max-width:240px;margin:0 auto;">
          <i class="fa-solid fa-heart-circle-plus"></i> 创建第一个档案
        </button>
      </div>
    `;
  }

  #renderHeroCard(pet, dailyLogs) {
    if (!pet) return '';
    const isCat = pet.type === 'cat';
    const typeClass = isCat ? 'cat' : 'dog';
    const avatarIcon = isCat ? 'fa-cat' : 'fa-dog';
    const petEmoji = isCat ? '🐱' : '🐶';
    const typeLabel = isCat ? '猫咪' : '狗狗';

    // 关键指标
    const latestWeight = this.#getLatestWeight(pet);
    const riskScore = HealthIntelligence.calculateRiskScore(pet);
    let riskColor, riskLabel;
    if (riskScore.level === 'high') {
      riskColor = 'var(--color-danger)';
      riskLabel = '高风险';
    } else if (riskScore.level === 'medium') {
      riskColor = 'var(--color-warning)';
      riskLabel = '中风险';
    } else {
      riskColor = 'var(--color-success)';
      riskLabel = '低风险';
    }
    const todayLog = pet.dailyLogs?.[todayStr()];
    const todayWater = todayLog?.water || 0;

    return `
      <div class="hero-card ${typeClass}">
        <div class="hero-avatar ${typeClass}">
          ${pet.avatar
            ? `<img src="${escapeHTML(pet.avatar)}" alt="${escapeHTML(pet.name)}">`
            : `<i class="fa-solid ${avatarIcon} hero-avatar-icon"></i>`
          }
        </div>
        <div class="hero-name">${petEmoji} ${escapeHTML(pet.name)}</div>
        <div class="hero-meta">
          <span class="pet-badge ${isCat ? 'type-cat' : 'type-dog'}"><i class="fa-solid ${avatarIcon}"></i> ${typeLabel}</span>
          ${pet.breed ? `<span class="pet-badge breed-badge">${escapeHTML(pet.breed)}</span>` : ''}
          ${pet.birthday ? `<span class="pet-badge age-badge"><i class="fa-solid fa-cake-candles"></i> ${this.#calcAge(pet.birthday)}</span>` : `<span class="pet-badge age-badge"><i class="fa-solid fa-cake-candles"></i> ${pet.age} 月龄</span>`}
          ${pet.sensitiveStomach ? '<span class="pet-badge sensitive-badge"><i class="fa-solid fa-heart-circle-exclamation"></i> 肠胃敏感</span>' : ''}
        </div>
        <div class="hero-stats">
          <div class="hero-stat-item">
            <div class="hero-stat-value" style="color:var(--color-info);">${latestWeight ? latestWeight + 'kg' : '--'}</div>
            <div class="hero-stat-label">最新体重</div>
          </div>
          <div class="hero-stat-item">
            <div class="hero-stat-value" style="color:var(--color-warning);">${todayWater}ml</div>
            <div class="hero-stat-label">今日饮水</div>
          </div>
          <div class="hero-stat-item">
            <div class="hero-stat-value" style="color:${riskColor};">${riskScore.score}</div>
            <div class="hero-stat-label">${riskLabel}</div>
          </div>
          <div class="hero-stat-item">
            <div class="hero-stat-value" style="color:var(--color-primary);">${this.#countUpcomingMedical(pet)}</div>
            <div class="hero-stat-label">待办医疗</div>
          </div>
        </div>
      </div>
    `;
  }

  #renderCarousel(pets, currentPet) {
    const cards = pets.map((pet, idx) => {
      const isCat = pet.type === 'cat';
      const avatarClass = isCat ? 'cat' : 'dog';
      const avatarIcon = isCat ? 'fa-cat' : 'fa-dog';
      const typeLabel = isCat ? '猫咪' : '狗狗';
      const badgeClass = isCat ? 'type-cat' : 'type-dog';
      const isActive = currentPet && pet.id === currentPet.id;
      const sensitiveHTML = pet.sensitiveStomach
        ? '<span class="pet-badge sensitive-badge"><i class="fa-solid fa-heart-circle-exclamation"></i> 肠胃敏感</span>'
        : '';

      return `
        <div class="pet-card ${isCat ? 'cat-card' : 'dog-card'} ${isActive ? 'active-pet' : ''}"
             data-pet-id="${escapeHTML(pet.id)}" data-index="${idx}">
          <div class="pet-card-avatar ${avatarClass}">
            ${pet.avatar
              ? `<img src="${escapeHTML(pet.avatar)}" alt="${escapeHTML(pet.name)}">`
              : `<i class="fa-solid ${avatarIcon} pet-card-avatar-icon"></i>`
            }
          </div>
          <div class="pet-card-info">
            <div class="pet-card-name">${escapeHTML(pet.name)}</div>
            <div class="pet-card-meta">
              <span class="pet-badge ${badgeClass}"><i class="fa-solid ${avatarIcon}"></i> ${typeLabel}</span>
              ${pet.breed ? `<span class="pet-badge breed-badge">${escapeHTML(pet.breed)}</span>` : ''}
              ${pet.birthday ? `<span class="pet-badge age-badge"><i class="fa-solid fa-cake-candles"></i> ${this.#calcAge(pet.birthday)}</span>` : `<span class="pet-badge age-badge"><i class="fa-solid fa-cake-candles"></i> ${pet.age} 月龄</span>`}
              ${sensitiveHTML}
            </div>
          </div>
        </div>
      `;
    }).join('');

    // 添加"新增"卡片
    const addCard = `
      <div class="pet-card" id="addPetCard" style="justify-content:center;min-width:120px;flex:0 0 auto;border-style:dashed;">
        <div style="text-align:center;">
          <i class="fa-solid fa-plus" style="font-size:1.8rem;color:var(--color-text-placeholder);"></i>
          <div style="font-size:var(--font-size-sm);color:var(--color-text-tertiary);margin-top:6px;">添加毛孩</div>
        </div>
      </div>
    `;

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-paw card-title-icon"></i>我的毛孩</h2>
          <p class="card-desc">左右滑动切换守护对象</p>
        </div>
        <div class="pet-carousel" id="petCarousel">
          ${cards}${addCard}
        </div>
      </div>
    `;
  }

  #renderHealthSummary(pet, dailyLogs) {
    if (!pet) return '';
    const todayLog = pet.dailyLogs?.[todayStr()];
    const latestWeight = this.#getLatestWeight(pet);

    // 计算风险评分
    const riskScore = HealthIntelligence.calculateRiskScore(pet);
    let riskColor, riskLabel;
    if (riskScore.level === 'high') {
      riskColor = 'var(--color-danger)';
      riskLabel = '高风险';
    } else if (riskScore.level === 'medium') {
      riskColor = 'var(--color-warning)';
      riskLabel = '中风险';
    } else {
      riskColor = 'var(--color-success)';
      riskLabel = '低风险';
    }

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-heart-pulse card-title-icon"></i>健康概览</h2>
        </div>
        <div class="health-summary">
          <div class="health-stat">
            <div class="health-stat-value weight-stat">${latestWeight ? latestWeight + 'kg' : '--'}</div>
            <div class="health-stat-label">最新体重</div>
          </div>
          <div class="health-stat">
            <div class="health-stat-value days-stat">${pet.birthday ? this.#calcAge(pet.birthday) : '--'}</div>
            <div class="health-stat-label">当前年龄</div>
          </div>
          <div class="health-stat">
            <div class="health-stat-value vax-stat">${this.#countUpcomingMedical(pet)}</div>
            <div class="health-stat-label">待办医疗</div>
          </div>
          <div class="health-stat">
            <div class="health-stat-value" style="color:var(--color-warning);">${todayLog?.water || 0}ml</div>
            <div class="health-stat-label">今日饮水</div>
          </div>
          <div class="health-stat">
            <div class="health-stat-value" style="color:${riskColor};">${riskScore.score}</div>
            <div class="health-stat-label" style="color:${riskColor};">${riskLabel}</div>
          </div>
        </div>
      </div>
    `;
  }

  #renderIntelligence(pet, dailyLogs) {
    if (!pet) return '';

    // 1. 体重趋势
    const weightTrend = HealthIntelligence.analyzeWeightTrend(dailyLogs);

    // 2. 健康缺口
    const gaps = HealthIntelligence.detectHealthGaps(pet);

    // 构建提醒卡片列表（含确定性 id）
    const cards = [];

    // 体重趋势提醒
    if (weightTrend && weightTrend.direction !== 'stable') {
      const sev = weightTrend.severity === 'danger' ? 'danger' : 'warning';
      cards.push({
        id: pet.id + '_alert_weight_trend',
        severity: sev,
        icon: 'fa-chart-line',
        title: '体重' + (weightTrend.direction === 'rising' ? '上升' : '下降') + '趋势',
        desc: weightTrend.message
      });
    }

    // 健康缺口提醒
    for (const g of gaps) {
      let icon;
      if (g.severity === 'danger') icon = 'fa-circle-exclamation';
      else if (g.severity === 'warning') icon = 'fa-clock';
      else icon = 'fa-circle-info';
      cards.push({
        id: g.id,
        type: g.type,
        severity: g.severity,
        icon: icon,
        title: g.title,
        desc: g.description
      });
    }

    // 过滤已关闭项
    const visible = cards.filter(c => !this.#dismissedIds.has(c.id));

    if (visible.length === 0) {
      return `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title"><i class="fa-solid fa-bell card-title-icon"></i>智能提醒</h2>
          </div>
          <div class="alert-card alert-info" style="background:rgba(76,217,100,0.06);border-color:rgba(76,217,100,0.2);">
            <i class="fa-solid fa-circle-check alert-icon" style="color:var(--color-success);"></i>
            <div class="alert-content">
              <div class="alert-title" style="color:var(--color-success-text);">一切正常 🎉</div>
              <div class="alert-desc">目前没有需要关注的健康提醒，继续保持！</div>
            </div>
          </div>
        </div>
      `;
    }

    const alertHTML = visible.map(c => `
      <div class="alert-card alert-${c.severity} intelligence-alert" data-alert-id="${escapeHTML(c.id)}">
        <i class="fa-solid ${c.icon} alert-icon"></i>
        <div class="alert-content">
          <div class="alert-title">${escapeHTML(c.title)}</div>
          <div class="alert-desc">${escapeHTML(c.desc)}</div>
          ${c.type === 'breed_risk' ? `
          <a class="alert-action-link" data-nav="profile">查看完整档案 <i class="fa-solid fa-arrow-right"></i></a>` : ''}
        </div>
        <button class="alert-dismiss-btn" data-dismiss-id="${escapeHTML(c.id)}" title="关闭此提醒">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    `).join('');

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-bell card-title-icon"></i>智能提醒</h2>
          <p class="card-desc">${visible.length} 项待关注</p>
        </div>
        ${alertHTML}
      </div>
    `;
  }

  #renderContextualTips(pet, dailyLogs) {
    if (!pet) return '';
    const todayLog = pet.dailyLogs?.[todayStr()] || null;

    // 便便模式检测
    const poopPattern = HealthIntelligence.analyzePoopPattern(dailyLogs, 7);

    // 上下文贴士
    const tips = HealthIntelligence.generateContextualTips(pet, todayLog);

    // 过滤已关闭项
    const visibleTips = tips.filter(t => !this.#dismissedIds.has(t.id));

    if (visibleTips.length === 0 && !poopPattern) return '';

    // 构建贴士卡片
    const tipCards = [];

    // 便便模式告警（优先级最高）
    if (poopPattern && poopPattern.pattern.indexOf('recurring_') === 0) {
      tipCards.push({
        id: pet.id + '_tip_poop_pattern',
        severity: 'warning',
        icon: 'fa-triangle-exclamation',
        title: '便便模式异常',
        message: poopPattern.description
      });
    }

    // 上下文贴士
    for (const t of visibleTips) {
      tipCards.push({
        id: t.id,
        severity: t.severity,
        icon: t.icon,
        title: t.title,
        message: t.message
      });
    }

    if (tipCards.length === 0) return '';

    const cardsHTML = tipCards.map(t => `
      <div class="health-tip-card tip-${t.severity} intelligence-tip" data-tip-id="${escapeHTML(t.id)}">
        <div class="health-tip-icon-wrap">
          <i class="fa-solid ${t.icon}"></i>
        </div>
        <div class="health-tip-content">
          <div class="health-tip-title">${escapeHTML(t.title)}</div>
          <div class="health-tip-message">${escapeHTML(t.message)}</div>
        </div>
        <button class="alert-dismiss-btn" data-dismiss-id="${escapeHTML(t.id)}" title="关闭">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    `).join('');

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-lightbulb card-title-icon"></i>智能健康小贴士</h2>
          <p class="card-desc">基于今日打卡数据的个性化建议</p>
        </div>
        <div class="health-tips-section">
          ${cardsHTML}
        </div>
      </div>
    `;
  }

  #bindDismissEvents() {
    const self = this;
    this.wrapper.querySelectorAll('.alert-dismiss-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.dismissId;
        if (id) {
          self.#dismissedIds.add(id);
          await self.refresh();
        }
      });
    });

    // 品种风险 → 跳转档案页
    this.wrapper.querySelectorAll('.alert-action-link[data-nav="profile"]').forEach(link => {
      link.addEventListener('click', () => {
        window.app.router.navigate('/profile');
      });
    });
  }

  #renderQuickActions() {
    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-bolt card-title-icon"></i>快捷入口</h2>
        </div>
        <div class="quick-actions-grid" id="quickActionsGrid">
          <div class="quick-action-item" data-action="vax">
            <div class="quick-action-icon vax"><i class="fa-solid fa-syringe"></i></div>
            <span class="quick-action-text">疫苗记录</span>
          </div>
          <div class="quick-action-item" data-action="dew">
            <div class="quick-action-icon dew"><i class="fa-solid fa-shield-virus"></i></div>
            <span class="quick-action-text">驱虫记录</span>
          </div>
          <div class="quick-action-item" data-action="weight">
            <div class="quick-action-icon weight"><i class="fa-solid fa-weight-scale"></i></div>
            <span class="quick-action-text">体重打卡</span>
          </div>
          <div class="quick-action-item" data-action="daily">
            <div class="quick-action-icon log"><i class="fa-solid fa-clipboard-list"></i></div>
            <span class="quick-action-text">日常记录</span>
          </div>
        </div>
      </div>
    `;
  }

  // ---------- 辅助计算 ----------

  #calcAge(birthday) {
    const days = daysBetween(birthday, new Date());
    if (days < 30) return `${days}天`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}个月`;
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    return remMonths > 0 ? `${years}岁${remMonths}个月` : `${years}岁`;
  }

  #getLatestWeight(pet) {
    if (!pet.dailyLogs) return null;
    const entries = Object.entries(pet.dailyLogs)
      .filter(([_, d]) => d.weight != null)
      .sort((a, b) => b[0].localeCompare(a[0]));
    return entries.length > 0 ? entries[0][1].weight : null;
  }

  #countUpcomingMedical(pet) {
    let count = 0;
    const allRecords = [
      ...(pet.medical?.vaccinations || []),
      ...(pet.medical?.deworming || [])
    ];
    for (const r of allRecords) {
      if (r.nextDate && getDateStatus(r.nextDate) !== 'completed') count++;
    }
    return count;
  }

  // ---------- 事件绑定 ----------

  #bindCarouselEvents() {
    // 点击宠物卡片切换到该宠物
    this.wrapper.querySelectorAll('.pet-card[data-pet-id]').forEach(card => {
      card.addEventListener('click', async () => {
        const petId = card.dataset.petId;
        await DataService.setCurrentPetId(petId);
        await this.refresh();
        Toast.show('已切换守护对象', 'info');
      });
    });

    // 新增宠物按钮
    const addCard = this.wrapper.querySelector('#addPetCard');
    if (addCard) {
      addCard.addEventListener('click', () => {
        this.#showCreatePetModal();
      });
    }

    // CSS Scroll Snap 吸附检测：高亮当前吸附到的卡片
    const carousel = this.wrapper.querySelector('#petCarousel');
    if (carousel) {
      const cards = carousel.querySelectorAll('.pet-card[data-pet-id]');
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const card = entry.target;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.75) {
            cards.forEach(c => c.classList.remove('snap-active'));
            card.classList.add('snap-active');
          }
        });
      }, {
        root: carousel,
        threshold: 0.75
      });
      cards.forEach(card => observer.observe(card));
    }
  }

  #bindQuickActions() {
    const grid = this.wrapper.querySelector('#quickActionsGrid');
    if (!grid) return;

    grid.querySelectorAll('.quick-action-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        switch (action) {
          case 'vax':
            window.app.router.navigate('/profile', { tab: 'vaccinations' });
            break;
          case 'dew':
            window.app.router.navigate('/profile', { tab: 'deworming' });
            break;
          case 'weight':
          case 'daily':
            window.app.router.navigate('/daily-log');
            break;
        }
      });
    });

    // 创建第一个宠物按钮
    const createBtn = this.wrapper.querySelector('#createFirstPetBtn');
    if (createBtn) {
      createBtn.addEventListener('click', () => this.#showCreatePetModal());
    }
  }

  #showCreatePetModal() {
    window.app.showCreatePetModal();
  }
}

// =====================================================================
// 七、ProfileView — 档案与医疗
// =====================================================================

class ProfileView extends BaseView {
  async render(params = {}) {
    const pets = await DataService.getAll();
    const currentPet = await DataService.getCurrentPet();

    if (pets.length === 0) {
      this.wrapper.innerHTML = `
        <div class="card empty-state-card">
          <div class="empty-state-icon">📋</div>
          <h2 class="empty-state-title">还没有毛孩档案</h2>
          <p class="empty-state-desc">请先在首页创建毛孩档案</p>
          <button class="btn btn-primary" id="gotoDashboardBtn" style="max-width:200px;margin:0 auto;">
            <i class="fa-solid fa-house"></i> 返回首页
          </button>
        </div>
      `;
      const btn = this.wrapper.querySelector('#gotoDashboardBtn');
      if (btn) btn.addEventListener('click', () => window.app.router.navigate('/dashboard'));
      return;
    }

    if (!currentPet) {
      this.wrapper.innerHTML = `<div class="view-loading">请先在首页选择一只毛孩</div>`;
      return;
    }

    const activeTab = params.tab || 'profile';

    this.wrapper.innerHTML = `
      ${this.#renderHeroCard(currentPet)}
      ${this.#renderPetSwitcher(pets, currentPet)}
      ${this.#renderProfileSection(currentPet)}
      ${this.#renderMedicalSection(currentPet, activeTab)}
      ${this.#renderDietRecommendations(currentPet)}
      ${this.#renderProfileTips(currentPet)}
    `;

    this.#bindEvents(currentPet, activeTab);
  }

  #renderHeroCard(pet) {
    if (!pet) return '';
    const isCat = pet.type === 'cat';
    const typeClass = isCat ? 'cat' : 'dog';
    const avatarIcon = isCat ? 'fa-cat' : 'fa-dog';
    const petEmoji = isCat ? '🐱' : '🐶';

    return `
      <div class="hero-card ${typeClass}">
        <div class="hero-avatar ${typeClass}">
          ${pet.avatar
            ? `<img src="${escapeHTML(pet.avatar)}" alt="${escapeHTML(pet.name)}">`
            : `<i class="fa-solid ${avatarIcon} hero-avatar-icon"></i>`
          }
        </div>
        <div class="hero-name">${petEmoji} ${escapeHTML(pet.name)}</div>
        <div class="hero-meta">
          <span class="pet-badge ${isCat ? 'type-cat' : 'type-dog'}"><i class="fa-solid ${avatarIcon}"></i> ${isCat ? '猫咪' : '狗狗'}</span>
          ${pet.breed ? `<span class="pet-badge breed-badge">${escapeHTML(pet.breed)}</span>` : ''}
          ${pet.birthday ? `<span class="pet-badge age-badge"><i class="fa-solid fa-cake-candles"></i> ${this.#calcAge(pet.birthday)}</span>` : `<span class="pet-badge age-badge"><i class="fa-solid fa-cake-candles"></i> ${pet.age} 月龄</span>`}
          ${pet.sensitiveStomach ? '<span class="pet-badge sensitive-badge"><i class="fa-solid fa-heart-circle-exclamation"></i> 肠胃敏感</span>' : ''}
        </div>
        <div class="hero-stats">
          <div class="hero-stat-item">
            <div class="hero-stat-value" style="color:var(--color-primary);">${pet.birthday ? daysBetween(pet.birthday, new Date()) : '--'}</div>
            <div class="hero-stat-label">🐣 出生天数</div>
          </div>
          <div class="hero-stat-item">
            <div class="hero-stat-value" style="color:var(--color-info);">${pet.meetingDay ? daysBetween(pet.meetingDay, new Date()) : '--'}</div>
            <div class="hero-stat-label">💕 相遇天数</div>
          </div>
          <div class="hero-stat-item">
            <div class="hero-stat-value" style="color:var(--color-warning);">${pet.birthday ? this.#calcAge(pet.birthday) : pet.age + '个月'}</div>
            <div class="hero-stat-label">当前年龄</div>
          </div>
        </div>
      </div>
    `;
  }

  /** ProfileView 的年龄计算辅助 */
  #calcAge(birthday) {
    const days = daysBetween(birthday, new Date());
    if (days < 30) return `${days}天`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}个月`;
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    return remMonths > 0 ? `${years}岁${remMonths}个月` : `${years}岁`;
  }

  #renderPetSwitcher(pets, currentPet) {
    return `
      <div class="card">
        <div class="select-wrapper">
          <i class="fa-solid fa-chevron-down select-arrow"></i>
          <select class="form-select" id="profilePetSwitcher">
            ${pets.map(p => {
              const icon = p.type === 'cat' ? '🐱' : '🐶';
              const selected = p.id === currentPet.id ? 'selected' : '';
              return `<option value="${escapeHTML(p.id)}" ${selected}>${icon} ${escapeHTML(p.name)}</option>`;
            }).join('')}
          </select>
        </div>
      </div>
    `;
  }

  #renderProfileSection(pet) {
    const isCat = pet.type === 'cat';
    const avatarClass = isCat ? 'cat' : 'dog';
    const avatarIcon = isCat ? 'fa-cat' : 'fa-dog';

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-id-card card-title-icon"></i>宠物档案</h2>
        </div>

        <!-- 头像上传 -->
        <div class="avatar-upload" style="margin-bottom:16px;">
          <div class="avatar-preview ${avatarClass}" id="avatarPreview" title="点击更换头像">
            ${pet.avatar
              ? `<img src="${escapeHTML(pet.avatar)}" alt="${escapeHTML(pet.name)}">`
              : `<i class="fa-solid ${avatarIcon} avatar-placeholder"></i>`
            }
            <div class="avatar-change-overlay"><i class="fa-solid fa-camera"></i></div>
          </div>
          <input type="file" accept="image/*" id="avatarInput" style="display:none;">
          <span class="avatar-upload-hint">点击头像上传照片</span>
        </div>

        <!-- 基本信息 -->
        <div class="pet-form" style="gap:14px;">
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-tag label-icon"></i> 名字</label>
            <input type="text" class="form-input form-input-no-icon" id="profilePetName"
                   value="${escapeHTML(pet.name)}" maxlength="20" placeholder="毛孩的名字">
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-paw label-icon"></i> 类型</label>
            <div class="radio-group">
              <label class="radio-card">
                <input type="radio" name="profilePetType" value="cat" ${pet.type === 'cat' ? 'checked' : ''}>
                <span class="radio-visual">
                  <i class="fa-solid fa-cat radio-icon"></i>
                  <span class="radio-text">猫咪</span>
                </span>
              </label>
              <label class="radio-card">
                <input type="radio" name="profilePetType" value="dog" ${pet.type === 'dog' ? 'checked' : ''}>
                <span class="radio-visual">
                  <i class="fa-solid fa-dog radio-icon"></i>
                  <span class="radio-text">狗狗</span>
                </span>
              </label>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-dna label-icon"></i> 品种</label>
            <button type="button" class="breed-trigger-btn" id="profileBreedBtn">
              <span id="profileBreedLabel" class="${pet.breed ? '' : 'breed-trigger-placeholder'}">
                ${pet.breed ? '<i class="fa-solid fa-paw" style="color:var(--color-primary);margin-right:6px;"></i>' + escapeHTML(pet.breed) : '点击搜索并选择品种…'}
              </span>
              <i class="fa-solid fa-chevron-down breed-trigger-arrow"></i>
            </button>
            <input type="hidden" id="profileBreed" value="${escapeHTML(pet.breed || '')}">
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-cake-candles label-icon"></i> 生日</label>
            <input type="date" class="form-input form-input-no-icon" id="profileBirthday"
                   value="${pet.birthday || ''}">
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-hand-holding-heart label-icon"></i> 相遇日</label>
            <input type="date" class="form-input form-input-no-icon" id="profileMeetingDay"
                   value="${pet.meetingDay || ''}">
          </div>

          <!-- 天数统计 -->
          ${pet.birthday || pet.meetingDay ? `
          <div class="days-counter">
            ${pet.birthday ? `
            <div class="days-item">
              <div class="days-number">${daysBetween(pet.birthday, new Date())}</div>
              <div class="days-label">🐣 出生天数</div>
            </div>` : ''}
            ${pet.meetingDay ? `
            <div class="days-item">
              <div class="days-number">${daysBetween(pet.meetingDay, new Date())}</div>
              <div class="days-label">💕 相遇天数</div>
            </div>` : ''}
          </div>` : ''}

          <div class="form-group form-group-checkbox">
            <label class="checkbox-label" for="profileSensitive">
              <input type="checkbox" id="profileSensitive" ${pet.sensitiveStomach ? 'checked' : ''}>
              <span class="checkbox-visual"><i class="fa-solid fa-check checkbox-icon"></i></span>
              <span class="checkbox-text">
                <i class="fa-solid fa-heart-circle-exclamation"></i>
                肠胃敏感<small>（需特殊饮食关怀）</small>
              </span>
            </label>
          </div>

          <button class="btn btn-primary" id="saveProfileBtn">
            <i class="fa-solid fa-check-circle"></i> 保存档案
          </button>
          <button class="btn btn-danger btn-small" id="deleteProfilePetBtn" style="align-self:flex-end;">
            <i class="fa-solid fa-trash-can"></i> 删除此档案
          </button>
        </div>
      </div>
    `;
  }

  #renderMedicalSection(pet, activeTab) {
    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-file-medical card-title-icon"></i>医疗与预防</h2>
        </div>

        <!-- 医疗 Tab 切换 -->
        <nav class="tab-nav" id="medicalTabNav" style="margin-bottom:16px;">
          <button class="tab-btn ${activeTab === 'vaccinations' || activeTab === 'profile' ? 'active' : ''}" data-tab="vaccinations">
            <i class="fa-solid fa-syringe tab-icon"></i><span>疫苗</span>
          </button>
          <button class="tab-btn ${activeTab === 'deworming' ? 'active' : ''}" data-tab="deworming">
            <i class="fa-solid fa-shield-virus tab-icon"></i><span>驱虫</span>
          </button>
        </nav>

        <!-- 疫苗列表 -->
        <div class="tab-panel ${activeTab === 'vaccinations' || activeTab === 'profile' ? 'active' : ''}" data-panel="vaccinations" style="display:${activeTab === 'vaccinations' || activeTab === 'profile' ? 'block' : 'none'};">
          ${this.#renderVaccinationList(pet)}
        </div>

        <!-- 驱虫列表 -->
        <div class="tab-panel ${activeTab === 'deworming' ? 'active' : ''}" data-panel="deworming" style="display:${activeTab === 'deworming' ? 'block' : 'none'};">
          ${this.#renderDewormingList(pet)}
        </div>
      </div>
    `;
  }

  #renderVaccinationList(pet) {
    const vaxes = pet.medical?.vaccinations || [];
    if (vaxes.length === 0) {
      return `
        <p class="empty-state-desc" style="text-align:center;padding:16px;">暂无疫苗记录</p>
        <button class="medical-add-btn" id="addVaxBtn" style="width:100%;">
          <i class="fa-solid fa-plus-circle"></i> 添加疫苗记录
        </button>
      `;
    }

    const items = vaxes.map(v => {
      const status = getDateStatus(v.nextDate);
      const statusLabel = status === 'overdue' ? '已过期' : status === 'due' ? '即将到期' : '已完成';
      const statusClass = status === 'overdue' ? 'overdue' : status === 'due' ? 'due' : 'completed';
      const dotClass = status === 'overdue' ? 'overdue' : status === 'due' ? 'due' : 'completed';

      return `
        <div class="medical-item">
          <div class="medical-status-dot ${dotClass}"></div>
          <div class="medical-info">
            <div class="medical-name">${escapeHTML(v.name)}</div>
            <div class="medical-date">接种: ${formatDateCN(v.date)} | 下次: ${v.nextDate ? formatDateCN(v.nextDate) : '--'}</div>
          </div>
          <span class="medical-status-tag ${statusClass}">${statusLabel}</span>
          <button class="btn btn-icon-only delete-medical-btn" data-id="${v.id}" data-category="vaccinations" title="删除">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      `;
    }).join('');

    return `
      <div class="medical-calendar">${items}</div>
      <button class="medical-add-btn" id="addVaxBtn" style="width:100%;margin-top:12px;">
        <i class="fa-solid fa-plus-circle"></i> 添加疫苗记录
      </button>
    `;
  }

  #renderDewormingList(pet) {
    const dews = pet.medical?.deworming || [];
    if (dews.length === 0) {
      return `
        <p class="empty-state-desc" style="text-align:center;padding:16px;">暂无驱虫记录</p>
        <button class="medical-add-btn" id="addDewBtn" style="width:100%;">
          <i class="fa-solid fa-plus-circle"></i> 添加驱虫记录
        </button>
      `;
    }

    const items = dews.map(d => {
      const status = getDateStatus(d.nextDate, 60);
      const statusLabel = status === 'overdue' ? '已过期' : status === 'due' ? '即将到期' : '已完成';
      const statusClass = status === 'overdue' ? 'overdue' : status === 'due' ? 'due' : 'completed';
      const dotClass = status === 'overdue' ? 'overdue' : status === 'due' ? 'due' : 'completed';

      return `
        <div class="medical-item">
          <div class="medical-status-dot ${dotClass}"></div>
          <div class="medical-info">
            <div class="medical-name">${d.type === 'internal' ? '💊 体内' : '💧 体外'}驱虫</div>
            <div class="medical-date">驱虫: ${formatDateCN(d.date)} | 下次: ${d.nextDate ? formatDateCN(d.nextDate) : '--'}</div>
          </div>
          <span class="medical-status-tag ${statusClass}">${statusLabel}</span>
          <button class="btn btn-icon-only delete-medical-btn" data-id="${d.id}" data-category="deworming" title="删除">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      `;
    }).join('');

    return `
      <div class="medical-calendar">${items}</div>
      <button class="medical-add-btn" id="addDewBtn" style="width:100%;margin-top:12px;">
        <i class="fa-solid fa-plus-circle"></i> 添加驱虫记录
      </button>
    `;
  }

  // ---------- 事件绑定 ----------

  #renderDietRecommendations(pet) {
    const recs = getDietRecommendations(pet);

    // 使用 HealthIntelligence 统一计算年龄阶段
    const ageStage = HealthIntelligence.getAgeStage(pet.birthday, pet.age);
    const ageRangeLabels = {
      kitten: '幼年期 (<1岁)',
      young: '青年期 (1-2岁)',
      adult: '成年期 (2-7岁)',
      senior: '老年期 (7岁+)'
    };
    const stageLabel = ageRangeLabels[ageStage.stage] || ageStage.label;
    const stageClass = ageStage.stage === 'kitten' ? 'kitten' : 'adult';

    const stageTag = `<span class="diet-rec-tag ${stageClass}"><i class="fa-solid ${ageStage.stage === 'kitten' ? 'fa-baby' : 'fa-paw'}"></i> ${stageLabel}</span>`;
    const sensitiveTag = pet.sensitiveStomach
      ? '<span class="diet-rec-tag sensitive"><i class="fa-solid fa-heart-circle-exclamation"></i> 肠胃敏感</span>'
      : '';
    const breedTag = pet.breed
      ? `<span class="diet-rec-tag" style="background:rgba(255,123,92,0.08);color:var(--color-primary-dark);border-color:rgba(255,123,92,0.2);"><i class="fa-solid fa-dna"></i> ${escapeHTML(pet.breed)}</span>`
      : '';

    const renderCard = (data) => {
      const tagsHTML = (data.tags || []).map(t => `<span class="diet-rec-tag">${t}</span>`).join('');
      return `
        <div class="diet-rec-card">
          <div class="diet-rec-icon-wrap">
            <i class="fa-solid ${data.icon}"></i>
          </div>
          <div class="diet-rec-content">
            <div class="diet-rec-title">${data.title}</div>
            <div class="diet-rec-desc">${data.desc}</div>
            <div class="diet-rec-tags">${tagsHTML}</div>
          </div>
        </div>
      `;
    };

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-brain card-title-icon"></i>专属饮食与健康推荐</h2>
          <p class="card-desc">
            ${stageTag} ${sensitiveTag} ${breedTag}
          </p>
        </div>
        <div class="diet-recs-section">
          <!-- 一、饮食建议 -->
          <div style="margin-bottom:6px;">
            <span style="font-size:var(--font-size-xs);font-weight:var(--font-weight-semibold);color:var(--color-primary);text-transform:uppercase;letter-spacing:1px;">
              🍽️ 饮食建议
            </span>
          </div>
          ${renderCard(recs.diet)}

          <!-- 二、易发疾病 -->
          <div style="margin:10px 0 6px;">
            <span style="font-size:var(--font-size-xs);font-weight:var(--font-weight-semibold);color:var(--color-warning);text-transform:uppercase;letter-spacing:1px;">
              🏥 易发疾病排雷
            </span>
          </div>
          ${renderCard(recs.healthRisks)}

          <!-- 三、日常护理 -->
          <div style="margin:10px 0 6px;">
            <span style="font-size:var(--font-size-xs);font-weight:var(--font-weight-semibold);color:var(--color-info);text-transform:uppercase;letter-spacing:1px;">
              💡 日常护理重点
            </span>
          </div>
          ${renderCard(recs.dailyCare)}
        </div>
      </div>
    `;
  }

  #renderProfileTips(pet) {
    // 生成全维度贴士，但只展示品种/年龄/敏感肠胃相关
    const allTips = HealthIntelligence.generateContextualTips(pet, null);
    const profileTips = allTips.filter(t =>
      t.category === 'breed' || t.category === 'age' || t.category === 'sensitive'
    );

    if (profileTips.length === 0) return '';

    const tipCards = profileTips.map(t => `
      <div class="health-tip-card tip-${t.severity}">
        <div class="health-tip-icon-wrap">
          <i class="fa-solid ${t.icon}"></i>
        </div>
        <div class="health-tip-content">
          <div class="health-tip-title">${escapeHTML(t.title)}</div>
          <div class="health-tip-message">${escapeHTML(t.message)}</div>
        </div>
      </div>
    `).join('');

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-lightbulb card-title-icon"></i>专属照护提醒</h2>
          <p class="card-desc">基于品种 · 年龄 · 体质的个性化建议</p>
        </div>
        <div class="health-tips-section">
          ${tipCards}
        </div>
      </div>
    `;
  }

  #bindEvents(pet, activeTab) {
    // 切换宠物
    const switcher = this.wrapper.querySelector('#profilePetSwitcher');
    if (switcher) {
      switcher.addEventListener('change', async () => {
        await DataService.setCurrentPetId(switcher.value);
        await this.refresh({ tab: activeTab });
        Toast.show('已切换守护对象', 'info');
      });
    }

    // 头像上传
    const avatarPreview = this.wrapper.querySelector('#avatarPreview');
    const avatarInput = this.wrapper.querySelector('#avatarInput');
    if (avatarPreview && avatarInput) {
      avatarPreview.addEventListener('click', () => avatarInput.click());
      avatarInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (ev) => {
          const base64 = ev.target.result;
          avatarPreview.querySelector('img')?.remove();
          const placeholder = avatarPreview.querySelector('.avatar-placeholder');
          if (placeholder) placeholder.remove();
          const img = document.createElement('img');
          img.src = base64;
          img.alt = pet.name;
          avatarPreview.insertBefore(img, avatarPreview.firstChild);
          // 直接保存头像
          await DataService.update(pet.id, { avatar: base64 });
          Toast.show('头像已更新', 'success');
        };
        reader.readAsDataURL(file);
      });
    }

    // 品种选择器：点击触发按钮 → 打开搜索式 Bottom Sheet
    const breedBtn = this.wrapper.querySelector('#profileBreedBtn');
    const breedInput = this.wrapper.querySelector('#profileBreed');
    const breedLabel = this.wrapper.querySelector('#profileBreedLabel');
    let currentBreedForSelector = pet.breed || '';

    if (breedBtn && breedInput && breedLabel) {
      breedBtn.addEventListener('click', () => {
        const typeRadio = this.wrapper.querySelector('input[name="profilePetType"]:checked');
        const currentType = typeRadio ? typeRadio.value : pet.type;
        openBreedSelector(currentType, currentBreedForSelector, (selectedBreed) => {
          currentBreedForSelector = selectedBreed;
          breedInput.value = selectedBreed;
          breedLabel.innerHTML = '<i class="fa-solid fa-paw" style="color:var(--color-primary);margin-right:6px;"></i>' + escapeHTML(selectedBreed);
          breedLabel.classList.remove('breed-trigger-placeholder');
        });
      });
    }

    // 品种选择器随类型变化：清空已选品种 + 头像颜色跟随
    const typeRadios = this.wrapper.querySelectorAll('input[name="profilePetType"]');
    const avatarPreviewEl = this.wrapper.querySelector('#avatarPreview');
    if (typeRadios.length && breedInput && breedLabel) {
      typeRadios.forEach(radio => {
        radio.addEventListener('change', () => {
          currentBreedForSelector = '';
          breedInput.value = '';
          breedLabel.textContent = '点击搜索并选择品种…';
          breedLabel.classList.add('breed-trigger-placeholder');

          // 头像颜色跟随类型切换（仅当无照片时）
          if (avatarPreviewEl && !pet.avatar) {
            avatarPreviewEl.classList.add('pet-type-transitioning');
            const newType = radio.value;
            avatarPreviewEl.classList.remove('cat', 'dog');
            avatarPreviewEl.classList.add(newType);
            // 更新占位图标
            const placeholder = avatarPreviewEl.querySelector('.avatar-placeholder');
            if (placeholder) {
              placeholder.className = 'fa-solid avatar-placeholder ' + (newType === 'cat' ? 'fa-cat' : 'fa-dog');
            }
            setTimeout(() => avatarPreviewEl.classList.remove('pet-type-transitioning'), 320);
          }
        });
      });
    }

    // 保存档案
    const saveBtn = this.wrapper.querySelector('#saveProfileBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        const name = this.wrapper.querySelector('#profilePetName').value.trim();
        if (!name) { Toast.show('请输入宠物名字', 'error'); return; }

        const typeRadio = this.wrapper.querySelector('input[name="profilePetType"]:checked');
        const type = typeRadio ? typeRadio.value : 'cat';
        const breedHidden = this.wrapper.querySelector('#profileBreed');
        const breed = breedHidden ? breedHidden.value : '';
        const birthday = this.wrapper.querySelector('#profileBirthday').value;
        const meetingDay = this.wrapper.querySelector('#profileMeetingDay').value;
        const sensitive = this.wrapper.querySelector('#profileSensitive').checked;

        await DataService.update(pet.id, {
          name, type, breed, birthday: birthday || null, meetingDay: meetingDay || null,
          sensitiveStomach: sensitive
        });

        Toast.show('档案已保存 ✨', 'success');
        await this.refresh({ tab: activeTab });
      });
    }

    // 删除宠物
    const deleteBtn = this.wrapper.querySelector('#deleteProfilePetBtn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        if (!confirm(`确定要删除「${pet.name}」的所有档案吗？此操作不可恢复。`)) return;
        const { deletedName } = await DataService.delete(pet.id);
        const pets = await DataService.getAll();
        if (pets.length > 0) {
          await DataService.setCurrentPetId(pets[0].id);
        }
        Toast.show(`已删除「${deletedName}」的档案`, 'info');
        await this.refresh();
        // 同时刷新首页
        window.app.router.navigate('/dashboard');
      });
    }

    // 医疗 Tab 切换
    const tabNav = this.wrapper.querySelector('#medicalTabNav');
    if (tabNav) {
      tabNav.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          tabNav.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const tab = btn.dataset.tab;
          this.wrapper.querySelectorAll('.tab-panel').forEach(panel => {
            panel.style.display = panel.dataset.panel === tab ? 'block' : 'none';
          });
        });
      });
    }

    // 添加疫苗
    const addVaxBtn = this.wrapper.querySelector('#addVaxBtn');
    if (addVaxBtn) {
      addVaxBtn.addEventListener('click', () => this.#showAddMedicalModal(pet, 'vaccination'));
    }

    // 添加驱虫
    const addDewBtn = this.wrapper.querySelector('#addDewBtn');
    if (addDewBtn) {
      addDewBtn.addEventListener('click', () => this.#showAddMedicalModal(pet, 'deworming'));
    }

    // 删除医疗记录
    this.wrapper.querySelectorAll('.delete-medical-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const recordId = btn.dataset.id;
        const category = btn.dataset.category;
        await DataService.deleteMedicalRecord(pet.id, recordId, category);
        Toast.show('已删除记录', 'info');
        await this.refresh({ tab: category });
      });
    });
  }

  #showAddMedicalModal(pet, type) {
    window.app.showMedicalModal(pet, type, async () => {
      await this.refresh({ tab: type === 'vaccination' ? 'vaccinations' : 'deworming' });
    });
  }
}

// =====================================================================
// 八、DailyLogView — 日常打卡
// =====================================================================

class DailyLogView extends BaseView {
  async render() {
    const pets = await DataService.getAll();
    const currentPet = await DataService.getCurrentPet();

    if (pets.length === 0) {
      this.wrapper.innerHTML = `
        <div class="card empty-state-card">
          <div class="empty-state-icon">📊</div>
          <h2 class="empty-state-title">还没有毛孩档案</h2>
          <p class="empty-state-desc">请先在首页创建毛孩档案</p>
          <button class="btn btn-primary" id="gotoDashboardBtn2" style="max-width:200px;margin:0 auto;">
            <i class="fa-solid fa-house"></i> 返回首页
          </button>
        </div>
      `;
      const btn = this.wrapper.querySelector('#gotoDashboardBtn2');
      if (btn) btn.addEventListener('click', () => window.app.router.navigate('/dashboard'));
      return;
    }

    if (!currentPet) {
      DataService.setCurrentPetId(pets[0].id);
      await this.render();
      return;
    }

    const today = todayStr();
    const todayLog = currentPet.dailyLogs?.[today] || {};
    const logs = await DataService.getDailyLogs(currentPet.id);

    // 条件渲染：仅狗狗显示遛狗追踪模块
    const isDog = currentPet && currentPet.type === 'dog';

    this.wrapper.innerHTML = `
      ${this.#renderPetSwitcher(pets, currentPet)}
      ${this.#renderWeightChart(logs)}
      ${this.#renderWeightInput(todayLog)}
      ${this.#renderPoopSelector(todayLog)}
      ${this.#renderPoopPatternAlert(logs)}
      ${isDog ? this.#renderWalkTracker(todayLog) : ''}
      ${this.#renderWaterTracker(todayLog, currentPet)}
      ${this.#renderDietTracker(todayLog)}
      ${this.#renderHealthTips(currentPet, todayLog)}
      ${this.#renderSaveButton()}
    `;

    this.#bindEvents(currentPet, todayLog);
  }

  #renderPetSwitcher(pets, currentPet) {
    return `
      <div class="card">
        <div class="select-wrapper">
          <i class="fa-solid fa-chevron-down select-arrow"></i>
          <select class="form-select" id="dailyPetSwitcher">
            ${pets.map(p => {
              const icon = p.type === 'cat' ? '🐱' : '🐶';
              const selected = p.id === currentPet.id ? 'selected' : '';
              return `<option value="${escapeHTML(p.id)}" ${selected}>${icon} ${escapeHTML(p.name)}</option>`;
            }).join('')}
          </select>
        </div>
      </div>
    `;
  }

  #renderWeightChart(logs) {
    const weightLogs = logs.filter(l => l.data.weight != null);

    if (weightLogs.length === 0) {
      return `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title"><i class="fa-solid fa-chart-line card-title-icon"></i>体重趋势</h2>
          </div>
          <div class="chart-empty">
            <i class="fa-solid fa-weight-scale" style="font-size:2rem;color:var(--color-text-placeholder);display:block;margin-bottom:10px;"></i>
            暂无体重数据，请在下方记录今日体重
          </div>
        </div>
      `;
    }

    // 取最近 14 条数据
    const recent = weightLogs.slice(-14);
    const weights = recent.map(l => l.data.weight);
    const minWeight = Math.min(...weights) - 0.5;
    const maxWeight = Math.max(...weights) + 0.5;
    const range = maxWeight - minWeight || 1;

    const chartHeight = 200;

    // 生成折线图路径
    const points = recent.map((l, i) => {
      const x = (i / Math.max(recent.length - 1, 1)) * 90 + 5; // 5%-95%
      const y = chartHeight - ((l.data.weight - minWeight) / range) * (chartHeight - 40) - 20;
      return `${x},${y}`;
    });

    const linePath = points.map((p, i) => (i === 0 ? 'M' : 'L') + p).join(' ');
    const dotElements = points.map((p, i) =>
      `<circle cx="${p.split(',')[0]}%" cy="${p.split(',')[1]}" r="4" fill="#FF7B5C" class="chart-dot">
         <title>${recent[i].date}: ${recent[i].data.weight}kg</title>
       </circle>`
    ).join('');

    // 体重趋势智能分析
    const trend = HealthIntelligence.analyzeWeightTrend(logs);
    let trendBadge = '';
    if (trend && trend.direction !== 'stable') {
      const trendLabel = trend.direction === 'rising' ? '📈 上升' : '📉 下降';
      const trendColor = trend.severity === 'danger' ? 'var(--color-danger)' : 'var(--color-warning)';
      trendBadge = `<span style="font-size:var(--font-size-xs);font-weight:var(--font-weight-semibold);color:${trendColor};background:${trend.severity === 'danger' ? 'var(--color-danger-bg)' : 'var(--color-warning-bg)'};padding:3px 10px;border-radius:20px;">${trendLabel} ${Math.abs(trend.changePercent).toFixed(1)}%</span>`;
    }

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-chart-line card-title-icon"></i>体重趋势</h2>
          ${trendBadge}
          <p class="card-desc">最近 ${recent.length} 次记录</p>
        </div>
        <div class="chart-container">
          <svg class="weight-chart-svg" viewBox="0 0 100 ${chartHeight}" preserveAspectRatio="xMidYMid meet"
               style="width:100%;max-height:${chartHeight}px;">
            <!-- 网格线 -->
            <line x1="5%" y1="${chartHeight - 20}" x2="95%" y2="${chartHeight - 20}" stroke="rgba(0,0,0,0.06)" stroke-width="0.5"/>
            <line x1="5%" y1="${chartHeight / 2}" x2="95%" y2="${chartHeight / 2}" stroke="rgba(0,0,0,0.04)" stroke-width="0.3" stroke-dasharray="2,2"/>
            <line x1="5%" y1="20" x2="95%" y2="20" stroke="rgba(0,0,0,0.06)" stroke-width="0.5"/>

            <!-- 折线 -->
            <path d="${linePath}" fill="none" stroke="#FF7B5C" stroke-width="2.5"
                  stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>

            <!-- 填充渐变 -->
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FF7B5C" stop-opacity="0.15"/>
                <stop offset="100%" stop-color="#FF7B5C" stop-opacity="0"/>
              </linearGradient>
            </defs>
            <path d="${linePath} L${points[points.length - 1].split(',')[0]},${chartHeight - 20} L${points[0].split(',')[0]},${chartHeight - 20} Z"
                  fill="url(#areaGrad)"/>

            <!-- 数据点 -->
            ${dotElements}

            <!-- 日期标签 -->
            ${recent.map((l, i) => {
              const x = (i / Math.max(recent.length - 1, 1)) * 90 + 5;
              const dateLabel = l.date.slice(5); // MM-DD
              return `<text x="${x}%" y="${chartHeight - 4}" text-anchor="middle"
                             fill="var(--color-text-placeholder)" font-size="3">${dateLabel}</text>`;
            }).join('')}
          </svg>
        </div>
      </div>
    `;
  }

  #renderWeightInput(todayLog) {
    const currentWeight = todayLog.weight || '';
    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-weight-scale card-title-icon"></i>今日体重</h2>
        </div>
        <div class="input-wrapper">
          <i class="fa-solid fa-weight-scale input-prefix"></i>
          <input type="number" class="form-input" id="weightInput"
                 value="${currentWeight}" placeholder="输入体重" min="0.1" max="100" step="0.1">
          <span style="position:absolute;right:14px;color:var(--color-text-tertiary);">kg</span>
        </div>
      </div>
    `;
  }

  #renderPoopSelector(todayLog) {
    const currentPoop = todayLog.poop?.type || '';

    const options = [
      { type: 'normal', emoji: '💩', label: '正常', desc: '成形良好' },
      { type: 'soft', emoji: '💧', label: '软便', desc: '不成形' },
      { type: 'diarrhea', emoji: '🌊', label: '腹泻', desc: '水样便' },
      { type: 'hard', emoji: '🪨', label: '干硬', desc: '颗粒状' },
      { type: 'bloody', emoji: '🚨', label: '带血', desc: '需注意' }
    ];

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-toilet-paper card-title-icon"></i>便便图鉴</h2>
          <p class="card-desc">记录今日便便状态</p>
        </div>
        <div class="visual-radio-group" id="poopSelector">
          ${options.map(opt => `
            <div class="visual-radio ${currentPoop === opt.type ? 'active' : ''}" data-poop="${opt.type}">
              <span class="visual-radio-emoji">${opt.emoji}</span>
              <span class="visual-radio-label">${opt.label}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  #renderPoopPatternAlert(logs) {
    const pattern = HealthIntelligence.analyzePoopPattern(logs, 7);
    if (!pattern || pattern.pattern === 'all_normal') return '';

    let severity, icon;
    if (pattern.pattern.indexOf('recurring_') === 0) {
      severity = 'warning';
      icon = 'fa-triangle-exclamation';
    } else {
      severity = 'info';
      icon = 'fa-circle-info';
    }

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-chart-simple card-title-icon"></i>便便趋势分析</h2>
        </div>
        <div class="alert-card alert-${severity}">
          <i class="fa-solid ${icon} alert-icon"></i>
          <div class="alert-content">
            <div class="alert-desc">${escapeHTML(pattern.description)}</div>
          </div>
        </div>
      </div>
    `;
  }

  #renderWalkTracker(todayLog) {
    const walked = todayLog.walkCompleted || false;
    const duration = todayLog.walkDuration || 0;

    const durationOptions = [
      { min: 15, label: '15', desc: '快速遛弯' },
      { min: 30, label: '30', desc: '标准散步' },
      { min: 45, label: '45', desc: '充分运动' },
      { min: 60, label: '60', desc: '畅快奔跑' },
      { min: 90, label: '90', desc: '尽情撒欢' }
    ];

    const durationHTML = durationOptions.map(opt => `
      <button class="walk-duration-btn ${duration === opt.min ? 'selected' : ''}"
              data-duration="${opt.min}" type="button">
        <span class="walk-duration-minutes">${opt.label}</span>
        <span class="walk-duration-desc">${opt.desc}</span>
      </button>
    `).join('');

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-person-walking card-title-icon"></i>遛狗追踪</h2>
          <p class="card-desc">记录每日户外活动</p>
        </div>
        <div class="walk-tracker">
          <!-- Toggle 开关 -->
          <div class="walk-toggle-row">
            <span class="walk-toggle-label">
              <span class="walk-toggle-emoji" id="walkEmoji">${walked ? '🦮' : '🦴'}</span>
              今天遛狗了吗？
            </span>
            <label class="walk-toggle-switch" id="walkToggle">
              <input type="checkbox" id="walkCheckbox" ${walked ? 'checked' : ''}>
              <span class="walk-toggle-track"></span>
              <span class="walk-toggle-thumb"></span>
            </label>
          </div>

          <!-- 时长选择（开启后显示） -->
          <div class="walk-duration-section ${walked ? '' : 'is-hidden'}" id="walkDurationSection">
            <div class="walk-duration-label">⏱️ 遛了多久？</div>
            <div class="walk-duration-options" id="walkDurationOptions">
              ${durationHTML}
            </div>
          </div>

          <!-- 已确认的状态卡片 -->
          ${walked && duration > 0 ? `
          <div class="walk-stats" id="walkStatsCard">
            <span class="walk-stats-icon">🐕</span>
            <span class="walk-stats-text">今日已遛 ${duration} 分钟 — 狗狗身心舒畅，晚上睡得更香！</span>
          </div>` : ''}
        </div>
      </div>
    `;
  }

  #renderWaterTracker(todayLog, currentPet) {
    const currentWater = todayLog.water || 0;
    const targetWater = currentPet && currentPet.type === 'dog' ? 600 : 500;
    const percentage = Math.min((currentWater / targetWater) * 100, 100);
    const isCat = currentPet && currentPet.type === 'cat';
    const petEmoji = isCat ? '🐱' : '🐶';
    const sliderTheme = isCat ? 'cat-theme' : 'dog-theme';

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-droplet card-title-icon"></i>饮水打卡</h2>
        </div>
        <div class="water-tracker">
          <div class="water-progress">
            <div class="water-progress-bar">
              <div class="water-progress-fill" style="width:${percentage}%;"></div>
            </div>
            <div class="water-progress-text">
              <span id="waterAmountLabel">${currentWater}ml</span>
              <span>目标 ${targetWater}ml</span>
            </div>
          </div>
          <div class="water-buttons" id="waterButtons">
            <button class="water-btn" data-amount="50">
              <span class="water-btn-amount">50</span>
              <span class="water-btn-unit">ml</span>
            </button>
            <button class="water-btn" data-amount="100">
              <span class="water-btn-amount">100</span>
              <span class="water-btn-unit">ml</span>
            </button>
            <button class="water-btn" data-amount="150">
              <span class="water-btn-amount">150</span>
              <span class="water-btn-unit">ml</span>
            </button>
          </div>
        </div>

        <!-- 趣味拖拽滑动条 -->
        <div class="water-slider-wrap">
          <div class="water-slider-header">
            <span class="water-slider-label">
              <span class="water-slider-pet-emoji" id="waterSliderEmoji">${petEmoji}</span>
              拖拽滑动加水
            </span>
            <span style="font-size:var(--font-size-xs);color:var(--color-text-placeholder);">0 - ${targetWater}ml</span>
          </div>
          <div class="water-slider-value-display" id="waterSliderValue">0 ml</div>
          <input type="range" min="0" max="${targetWater}" step="10" value="0"
                 class="water-range-slider ${sliderTheme}" id="waterRangeSlider"
                 style="--fill-percent:0%;">
          <div class="water-slider-presets">
            <button class="water-slider-preset" data-preset="50">+50ml</button>
            <button class="water-slider-preset" data-preset="100">+100ml</button>
            <button class="water-slider-preset" data-preset="200">+200ml</button>
            <button class="water-slider-preset" data-preset="${targetWater}">满杯</button>
          </div>
        </div>

        <button class="water-reset" id="waterResetBtn" style="margin-top:10px;${currentWater > 0 ? '' : 'display:none;'}">
          <i class="fa-solid fa-rotate-left"></i> 重置今日饮水
        </button>
      </div>
    `;
  }

  #renderDietTracker(todayLog) {
    const foodTypes = [
      { type: 'dry', emoji: '🏷️', label: '干粮', desc: '膨化粮/烘焙粮' },
      { type: 'wet', emoji: '🥫', label: '湿粮/罐头', desc: '主食罐/零食罐' },
      { type: 'freeze_dried', emoji: '❄️', label: '冻干', desc: '生食冻干/主食冻干' },
      { type: 'homemade', emoji: '🍳', label: '自制饭', desc: '猫饭/狗饭/生骨肉' }
    ];
    const currentFoodType = todayLog.foodType || '';
    const hadSnack = todayLog.hadSnack || false;

    const foodOptionsHTML = foodTypes.map(ft => `
      <div class="diet-option ${currentFoodType === ft.type ? 'selected' : ''}" data-food="${ft.type}">
        <span class="diet-option-emoji">${ft.emoji}</span>
        <span class="diet-option-label">${ft.label}</span>
        <span class="diet-option-desc">${ft.desc}</span>
      </div>
    `).join('');

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-bowl-food card-title-icon"></i>饮食打卡</h2>
          <p class="card-desc">记录今日主粮与零食投喂</p>
        </div>
        <div class="diet-selector" id="dietSelector">
          ${foodOptionsHTML}
        </div>
        <div class="diet-snack-row">
          <label class="diet-snack-toggle" id="snackToggle">
            <input type="checkbox" id="snackCheckbox" ${hadSnack ? 'checked' : ''}>
            <span class="diet-snack-emoji">🍪</span>
            <span class="diet-snack-text">今天喂了零食</span>
          </label>
        </div>
      </div>
    `;
  }

  #renderHealthTips(currentPet, todayLog) {
    const tips = HealthIntelligence.generateContextualTips(currentPet, todayLog);

    const tipsHTML = tips.map(tip => `
      <div class="health-tip-card tip-${tip.severity}">
        <div class="health-tip-icon-wrap">
          <i class="fa-solid ${tip.icon}"></i>
        </div>
        <div class="health-tip-content">
          <div class="health-tip-title">${tip.title}</div>
          <div class="health-tip-message">${tip.message}</div>
        </div>
      </div>
    `).join('');

    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title"><i class="fa-solid fa-lightbulb card-title-icon"></i>今日毛孩状态报告</h2>
          <p class="card-desc">智能交叉分析 · 饮水 × 便便</p>
        </div>
        <div class="health-tips-section" id="healthTipsSection">
          ${tipsHTML}
        </div>
      </div>
    `;
  }

  #renderSaveButton() {
    return `
      <div class="card" style="padding:clamp(14px, 2.5vw, 20px);">
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button class="btn btn-primary" id="saveDailyLogBtn">
            <i class="fa-solid fa-floppy-disk"></i> 保存今日记录
          </button>
          <button class="btn btn-outline" id="exportPdfBtn" style="width:100%;">
            <i class="fa-solid fa-file-pdf"></i> 生成精美日记 (Export PDF)
          </button>
        </div>
      </div>
    `;
  }

  // ---------- 事件绑定 ----------

  #bindEvents(pet, todayLog) {
    // 切换宠物
    const switcher = this.wrapper.querySelector('#dailyPetSwitcher');
    if (switcher) {
      switcher.addEventListener('change', async () => {
        await DataService.setCurrentPetId(switcher.value);
        await this.refresh();
      });
    }

    // 便便选择器
    const poopSelector = this.wrapper.querySelector('#poopSelector');
    if (poopSelector) {
      poopSelector.querySelectorAll('.visual-radio').forEach(opt => {
        opt.addEventListener('click', () => {
          poopSelector.querySelectorAll('.visual-radio').forEach(o => o.classList.remove('active'));
          opt.classList.add('active');
        });
      });
    }

    // 饮水按钮（快捷 +50/+100/+150）
    const waterButtons = this.wrapper.querySelector('#waterButtons');
    let waterAccum = todayLog.water || 0;
    if (waterButtons) {
      waterButtons.querySelectorAll('.water-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const amount = parseInt(btn.dataset.amount);
          waterAccum += amount;
          this.#updateWaterUI(waterAccum, pet);
        });
      });
    }

    // ---- 饮水拖拽滑动条 ----
    const waterSlider = this.wrapper.querySelector('#waterRangeSlider');
    const waterSliderValue = this.wrapper.querySelector('#waterSliderValue');
    const waterSliderEmoji = this.wrapper.querySelector('#waterSliderEmoji');

    if (waterSlider && waterSliderValue) {
      // 实时更新显示值 + 进度填充
      waterSlider.addEventListener('input', () => {
        const val = parseInt(waterSlider.value);
        waterSliderValue.textContent = val + ' ml';
        // 动态更新进度条填充百分比
        const max = parseInt(waterSlider.max) || 500;
        const percent = (val / max) * 100;
        waterSlider.style.setProperty('--fill-percent', percent + '%');
        // 高数值变色
        if (percent >= 80) {
          waterSliderValue.classList.add('high');
        } else {
          waterSliderValue.classList.remove('high');
        }
      });

      // 滑动释放 → 计入今日饮水量
      waterSlider.addEventListener('change', () => {
        const val = parseInt(waterSlider.value);
        if (val > 0) {
          waterAccum += val;
          this.#updateWaterUI(waterAccum, pet);
          // 滑块归零
          waterSlider.value = 0;
          waterSliderValue.textContent = '0 ml';
          waterSlider.style.setProperty('--fill-percent', '0%');
          waterSliderValue.classList.remove('high');
          // 宠物 emoji 弹跳动画
          if (waterSliderEmoji) {
            waterSliderEmoji.classList.add('bounce');
            setTimeout(() => waterSliderEmoji.classList.remove('bounce'), 400);
          }
          Toast.show(`已添加 ${val}ml 饮水 💧`, 'info', 1500);
        }
      });

      // 快捷预设按钮
      this.wrapper.querySelectorAll('.water-slider-preset').forEach(presetBtn => {
        presetBtn.addEventListener('click', () => {
          const preset = parseInt(presetBtn.dataset.preset);
          waterAccum += preset;
          this.#updateWaterUI(waterAccum, pet);
          waterSlider.value = 0;
          waterSliderValue.textContent = '0 ml';
          waterSlider.style.setProperty('--fill-percent', '0%');
          waterSliderValue.classList.remove('high');
          if (waterSliderEmoji) {
            waterSliderEmoji.classList.add('bounce');
            setTimeout(() => waterSliderEmoji.classList.remove('bounce'), 400);
          }
          Toast.show(`已添加 ${preset}ml 饮水 💧`, 'info', 1500);
        });
      });
    }

    // 重置饮水
    const resetBtn = this.wrapper.querySelector('#waterResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        waterAccum = 0;
        this.#updateWaterUI(0, pet);
        if (waterSlider) {
          waterSlider.value = 0;
          waterSliderValue.textContent = '0 ml';
          waterSlider.style.setProperty('--fill-percent', '0%');
          waterSliderValue.classList.remove('high');
        }
      });
    }

    // 饮食选择器
    const dietSelector = this.wrapper.querySelector('#dietSelector');
    if (dietSelector) {
      dietSelector.querySelectorAll('.diet-option').forEach(opt => {
        opt.addEventListener('click', () => {
          dietSelector.querySelectorAll('.diet-option').forEach(o => o.classList.remove('selected'));
          opt.classList.add('selected');
        });
      });
    }

    // ---- 遛狗 Toggle 开关 + 实时状态卡片 ----
    const walkToggle = this.wrapper.querySelector('#walkToggle');
    const walkCheckboxEl = this.wrapper.querySelector('#walkCheckbox');
    const walkDurationSection = this.wrapper.querySelector('#walkDurationSection');
    const walkEmoji = this.wrapper.querySelector('#walkEmoji');
    const walkTracker = this.wrapper.querySelector('.walk-tracker');

    // 实时更新遛狗状态卡片
    const updateWalkStats = () => {
      if (!walkTracker) return;
      const oldCard = walkTracker.querySelector('.walk-stats');
      if (oldCard) oldCard.remove();

      const checked = walkCheckboxEl && walkCheckboxEl.checked;
      if (!checked) return;

      const selectedBtn = walkTracker.querySelector('.walk-duration-btn.selected');
      const duration = selectedBtn ? parseInt(selectedBtn.dataset.duration) : 0;
      if (duration === 0) return;

      const card = document.createElement('div');
      card.className = 'walk-stats';
      card.innerHTML = '<span class="walk-stats-icon">🐕</span><span class="walk-stats-text">今日已遛 ' + duration + ' 分钟 — 狗狗身心舒畅，晚上睡得更香！</span>';
      walkTracker.appendChild(card);
    };

    if (walkToggle && walkCheckboxEl && walkDurationSection) {
      walkToggle.addEventListener('click', () => {
        const checked = !walkCheckboxEl.checked;
        walkCheckboxEl.checked = checked;

        if (checked) {
          walkDurationSection.classList.remove('is-hidden');
        } else {
          walkDurationSection.classList.add('is-hidden');
        }

        if (walkEmoji) {
          walkEmoji.textContent = checked ? '🦮' : '🦴';
        }

        updateWalkStats();
      });
    }

    // 遛狗时长选择按钮（点击即更新状态卡片）
    const walkDurationOptions = this.wrapper.querySelector('#walkDurationOptions');
    if (walkDurationOptions) {
      walkDurationOptions.querySelectorAll('.walk-duration-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          walkDurationOptions.querySelectorAll('.walk-duration-btn').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          updateWalkStats();
        });
      });
    }

    // 保存按钮
    const saveBtn = this.wrapper.querySelector('#saveDailyLogBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        const weightVal = this.wrapper.querySelector('#weightInput')?.value;
        const weight = weightVal ? parseFloat(weightVal) : null;

        const selectedPoop = this.wrapper.querySelector('.visual-radio.active');
        const poopType = selectedPoop ? selectedPoop.dataset.poop : null;

        const waterLabel = this.wrapper.querySelector('#waterAmountLabel');
        const water = waterLabel ? parseInt(waterLabel.textContent) : 0;

        const selectedFood = this.wrapper.querySelector('.diet-option.selected');
        const foodType = selectedFood ? selectedFood.dataset.food : null;

        const snackCheckbox = this.wrapper.querySelector('#snackCheckbox');
        const hadSnack = snackCheckbox ? snackCheckbox.checked : false;

        // 遛狗数据（仅狗狗类型存在此 DOM 元素）
        const walkCheckbox = this.wrapper.querySelector('#walkCheckbox');
        const walkCompleted = walkCheckbox ? walkCheckbox.checked : (todayLog.walkCompleted || false);
        let walkDuration = todayLog.walkDuration || 0;
        if (walkCompleted) {
          const selectedDur = this.wrapper.querySelector('.walk-duration-btn.selected');
          walkDuration = selectedDur ? parseInt(selectedDur.dataset.duration) : walkDuration;
        } else {
          walkDuration = 0;
        }

        await DataService.saveDailyLog(pet.id, todayStr(), {
          weight: weight,
          poop: poopType ? { type: poopType, color: 'brown', notes: '' } : todayLog.poop || null,
          water: water,
          foodType: foodType || todayLog.foodType || null,
          hadSnack: hadSnack,
          walkCompleted: walkCompleted,
          walkDuration: walkDuration
        });

        Toast.show('今日记录已保存 🎉', 'success');
        // 刷新以加载最新健康贴士
        await this.refresh();
      });
    }

    // 导出 PDF 按钮
    const exportBtn = this.wrapper.querySelector('#exportPdfBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        exportDailyReport(pet);
      });
    }
  }

  #updateWaterUI(amount, pet) {
    const targetWater = pet && pet.type === 'dog' ? 600 : 500;
    const percentage = Math.min((amount / targetWater) * 100, 100);
    const fillEl = this.wrapper.querySelector('.water-progress-fill');
    const labelEl = this.wrapper.querySelector('#waterAmountLabel');
    const resetBtn = this.wrapper.querySelector('#waterResetBtn');

    if (fillEl) fillEl.style.width = percentage + '%';
    if (labelEl) labelEl.textContent = amount + 'ml';
    if (resetBtn) resetBtn.style.display = amount > 0 ? '' : 'none';
  }
}

// =====================================================================
// 九、智能健康分析引擎 & 饮食推荐系统
// =====================================================================

/**
 * 多维交叉推荐系统（Targeted Recommendation Engine）
 * 综合物种 × 品种基因 × 生命阶段 × 肠胃状态 四个维度
 * @param {object} pet - 当前宠物对象
 * @returns {{ diet: object, healthRisks: object, dailyCare: object }}
 */
function getDietRecommendations(pet) {
  const isCat = pet.type === 'cat';
  const breedInfo = getBreedInfo(pet.type, pet.breed);
  const isSensitive = pet.sensitiveStomach;

  // 使用 HealthIntelligence 统一计算生命阶段
  const ageInfo = HealthIntelligence.getAgeStage(pet.birthday, pet.age);
  const ageMonths = ageInfo.months;
  const lifeStage = ageInfo.stage;  // 'kitten' | 'young' | 'adult' | 'senior'

  const speciesName = isCat ? '猫咪' : '狗狗';
  const breedName = breedInfo ? breedInfo.name : (isCat ? '猫咪' : '狗狗');
  const sizeLabel = breedInfo ? breedInfo.size : '中型';

  // ========== 1. 饮食建议 (Dietary Recommendations) ==========
  let diet = {};

  // 敏感肠胃覆盖
  if (isSensitive) {
    if (lifeStage === 'kitten') {
      diet = {
        icon: 'fa-shield-heart',
        title: `低敏水解蛋白${isCat ? '奶糕' : '幼犬粮'}`,
        desc: `${breedName}属于肠胃敏感体质（${lifeStage === 'kitten' ? '幼年期' : ''}），强烈推荐含水解蛋白的专用低敏配方。建议每日${isCat ? '4-5' : '4-5'}餐，用温水泡软后喂食，少食多餐以减轻消化负担。${isCat ? '首选兔肉、鹿肉等新奇蛋白来源。' : '首选鸭肉、鹿肉等新奇蛋白来源。'}`,
        tags: ['水解蛋白', '低敏配方', '少量多餐', '新奇蛋白']
      };
    } else if (lifeStage === 'senior') {
      diet = {
        icon: 'fa-shield-heart',
        title: `低敏老年${isCat ? '猫' : '犬'}配方`,
        desc: `肠胃敏感的${breedName}已步入老年期，需选择低敏+老年双效配方。降低磷含量保护肾脏，添加益生菌和消化酶促进吸收。${isCat ? '推荐软质慕斯/肉酱质地方便进食。' : '推荐软颗粒或湿粮为主的饮食结构。'}`,
        tags: ['低敏', '老年配方', '益生菌', '低磷']
      };
    } else {
      diet = {
        icon: 'fa-shield-heart',
        title: `低敏单一蛋白${isCat ? '成猫' : '成犬'}粮`,
        desc: `针对${breedName}的肠胃敏感体质，推荐新奇蛋白（${isCat ? '兔肉、鹿肉' : '鸭肉、鹿肉、鱼肉'}）配方的无谷低敏粮。避开常见过敏原（鸡肉、谷物、大豆），减少肠胃刺激。搭配益生菌（如布拉迪酵母）调理肠道菌群。${isCat ? '避免频繁更换猫粮品牌。' : '换粮时采用7-10天渐进过渡法。'}`,
        tags: ['单一蛋白源', '无谷配方', '新奇蛋白', '益生菌']
      };
    }
  } else {
    // 非敏感 — 基于品种特征 + 生命阶段
    if (breedInfo && breedInfo.dietNeeds) {
      // 使用品种专属饮食建议
      const lifeStagePrefix = lifeStage === 'kitten'
        ? `幼年${speciesName}处于快速生长期，`
        : lifeStage === 'senior'
          ? `老年${speciesName}代谢减慢，`
          : '';
      diet = {
        icon: isCat ? 'fa-cat' : 'fa-dog',
        title: `${breedName}专属饮食方案`,
        desc: `${lifeStagePrefix}${breedInfo.dietNeeds}`,
        tags: ['品种专属', sizeLabel + '体型', lifeStage === 'kitten' ? '幼年配方' : lifeStage === 'senior' ? '老年配方' : '成年均衡']
      };
    } else {
      // 兜底通用建议
      diet = {
        icon: isCat ? 'fa-cat' : 'fa-dog',
        title: `${speciesName}均衡饮食方案`,
        desc: isCat
          ? '选择动物蛋白含量≥30%的优质猫粮。干湿搭配（湿粮占30-50%）有助于泌尿健康。保证新鲜饮水，每日更换。避免过量碳水化合物。'
          : '根据体型和运动量选择合适配方。保证优质蛋白来源，控制脂肪摄入。定时定量喂食，避免过量零食。',
        tags: ['均衡营养', '优质蛋白', '充足饮水']
      };
    }
  }

  // 生命阶段微调
  if (lifeStage === 'kitten' && !isSensitive) {
    diet.desc = '幼年期快速生长发育，需要高蛋白（≥35%）高能量配方支持。' + diet.desc;
    if (!diet.tags.includes('幼年配方')) diet.tags.unshift('幼年高蛋白');
  } else if (lifeStage === 'senior') {
    diet.desc += ` 步入老年后需降低磷含量（≤0.8%）减轻肾脏负担，适当减少热量摄入防肥胖，增加Omega-3脂肪酸抗炎护关节。`;
    if (!diet.tags.includes('老年配方')) diet.tags.push('老年低磷');
  }

  // ========== 2. 易发疾病排雷 (Health Risk Prevention) ==========
  let healthRisks = {};

  const breedRisks = (breedInfo && breedInfo.healthRisks && breedInfo.healthRisks.length > 0)
    ? breedInfo.healthRisks
    : ['建议每年至少进行一次全面体检，及早发现潜在问题'];

  // 敏感肠胃追加风险
  const allRisks = [...breedRisks];
  if (isSensitive) {
    allRisks.push('肠胃敏感体质 → 易出现食物不耐受、软便、呕吐');
  }
  // 生命周期追加风险
  if (lifeStage === 'kitten') {
    allRisks.push('幼年期免疫力未完全建立，需按时完成疫苗接种和驱虫');
  } else if (lifeStage === 'senior') {
    allRisks.push('老年期慢性病风险上升：肾脏疾病、关节炎、心脏病、牙周病');
  }

  // 生成预防建议
  const riskBullets = allRisks.map(r => `• ${r}`).join('<br>');

  healthRisks = {
    icon: 'fa-magnifying-glass-heart',
    title: `${breedName} — 易发疾病排雷`,
    desc: `${speciesName}家长请特别关注以下健康风险：<br><br>${riskBullets}<br><br>💡 <strong>预防胜于治疗</strong>：每年至少一次全面体检（含血常规、生化、B超），高危品种建议增加心脏超声（HCM筛查）或髋关节X光检查频率。`,
    tags: ['健康筛查', '品种遗传风险', '定期体检']
  };

  // ========== 3. 日常护理重点 (Daily Care Focus) ==========
  let dailyCare = {};

  const carePoints = [];

  if (isCat) {
    carePoints.push('每日更换新鲜饮水，使用流动饮水机可增加饮水量30%以上');
    carePoints.push('每日铲屎观察便便状态，及时清理猫砂盆保持卫生');
    if (breedInfo && breedInfo.size === '大型') {
      carePoints.push('大型猫需提供足够空间的猫爬架和猫抓板，满足攀爬本能');
    }
    if (breedInfo && (breedInfo.name.includes('长毛') || breedInfo.name.includes('波斯') || breedInfo.name === '布偶猫' || breedInfo.name === '挪威森林猫' || breedInfo.name === '缅因猫')) {
      carePoints.push('🔔 长毛品种需每日梳理被毛，每周喂食化毛膏/猫草预防毛球症');
    } else if (breedInfo && breedInfo.name === '斯芬克斯猫') {
      carePoints.push('🔔 无毛猫需每周沐浴清洁皮肤油脂，冬季注意保暖防感冒');
    }
  } else {
    carePoints.push('每日保证充足户外活动（小型犬30分钟+，大型犬60分钟+）');
    carePoints.push('出门必牵绳，定期检查并清洁耳朵、剪指甲、挤肛门腺');
    if (breedInfo && breedInfo.size === '大型') {
      carePoints.push('大型犬需注意关节保护，避免在硬地面（水泥/瓷砖）上进行剧烈跳跃运动');
    }
    if (breedInfo && (breedInfo.name === '法国斗牛犬' || breedInfo.name === '哈士奇' || breedInfo.name === '萨摩耶')) {
      carePoints.push('🔔 夏季高温谨防中暑！短鼻犬/厚毛犬需保持凉爽通风，避免正午外出');
    }
  }

  if (lifeStage === 'senior') {
    carePoints.push('老年期每6个月体检一次，重点监测肾功能（肌酐/BUN）、心脏、关节');
    carePoints.push('适当降低运动强度，以散步、温和游戏为主，避免剧烈运动损伤关节');
  } else if (lifeStage === 'kitten') {
    carePoints.push('幼年期的社会化训练至关重要：多接触不同的人、环境、声音，培养良好性格');
  }

  if (isSensitive) {
    carePoints.push('🔔 肠胃敏感护理：换粮务必7-10天渐进过渡，忌人食/零食桌边喂食。记录饮食日记追踪过敏原。');
  }

  const careBullets = carePoints.map(p => `• ${p}`).join('<br>');

  dailyCare = {
    icon: 'fa-hand-holding-heart',
    title: `${breedName} — 日常护理重点`,
    desc: `根据${speciesName}的品种特质与生命阶段，为铲屎官整理了以下照护清单：<br><br>${careBullets}`,
    tags: ['日常护理', '品种特需', lifeStage === 'senior' ? '老年关怀' : lifeStage === 'kitten' ? '幼年培养' : '健康维护']
  };

  return { diet, healthRisks, dailyCare };
}

/**
 * 品种选择器组件 — 可搜索过滤的 Apple 风格 Bottom Sheet
 * 用于替代原生 <select>，提供沉浸式的品种搜索与选择体验
 *
 * @param {string} petType - 'cat' | 'dog'
 * @param {string} currentBreed - 当前已选品种名称（可选）
 * @param {Function} onSelect - 选中回调，接收 (breedName: string)
 */
function openBreedSelector(petType, currentBreed, onSelect) {
  // 移除已有选择器（防止重复）
  const existing = document.querySelector('.breed-selector-overlay');
  if (existing) existing.remove();

  const breeds = BREED_DATABASE[petType] || [];
  const petLabel = petType === 'cat' ? '🐱 猫咪' : '🐶 狗狗';

  // 创建遮罩 + 面板
  const overlay = document.createElement('div');
  overlay.className = 'breed-selector-overlay';

  const sheet = document.createElement('div');
  sheet.className = 'breed-selector-sheet';

  // 按名称长度或特征分组
  const grouped = {};
  breeds.forEach(b => {
    const firstChar = b.name.charAt(0);
    // 简单分组：中文按首字，英文/数字按 '#'
    const group = /^[一-龥]/.test(firstChar) ? firstChar : '#';
    if (!grouped[group]) grouped[group] = [];
    grouped[group].push(b);
  });

  function renderList(filterText) {
    const filter = (filterText || '').trim().toLowerCase();
    const filteredBreeds = filter
      ? breeds.filter(b => b.name.toLowerCase().includes(filter) || b.size.includes(filter))
      : breeds;

    if (filteredBreeds.length === 0) {
      return `
        <div class="breed-selector-empty">
          <span class="breed-no-match-icon">🔍</span>
          没有找到匹配的品种<br>
          <span style="font-size:var(--font-size-xs);">试试输入"田园"、"金毛"等关键词</span>
        </div>
      `;
    }

    // 渲染单个品种项（统一模板，44px+ 触控热区）
    const renderBreedItem = (b) => {
      const isSelected = b.name === currentBreed;
      const breedIcon = petType === 'cat'
        ? (b.name === '橘猫' ? '🐈' : '🐱')
        : '🐶';
      return `
        <div class="breed-selector-item ${isSelected ? 'selected' : ''}"
             data-breed="${escapeHTML(b.name)}" role="option" aria-selected="${isSelected}">
          <span class="breed-selector-item-emoji">${breedIcon}</span>
          <div class="breed-selector-item-content">
            <span class="breed-selector-item-name">${escapeHTML(b.name)}</span>
            <span class="breed-selector-item-size">${b.size}</span>
          </div>
          <div class="breed-selector-check">
            <i class="fa-solid fa-check"></i>
          </div>
        </div>
      `;
    };

    // 有搜索词时直接列表，无搜索词时按分组展示
    if (filter) {
      return filteredBreeds.map(renderBreedItem).join('');
    }

    // 分组展示
    return Object.keys(grouped).sort().map(g => `
      <div class="breed-selector-group">
        <div class="breed-selector-group-label">${g}</div>
        ${grouped[g].map(renderBreedItem).join('')}
      </div>
    `).join('');
  }

  sheet.innerHTML = `
    <div class="breed-selector-handle"></div>
    <div class="breed-selector-header">
      <div class="breed-selector-title">选择${petLabel}品种</div>
      <div class="breed-search-wrap">
        <i class="fa-solid fa-magnifying-glass breed-search-icon"></i>
        <input type="text" class="breed-search-input" id="breedSearchInput"
               placeholder="搜索品种名称…" autocomplete="off">
      </div>
    </div>
    <div class="breed-selector-list" id="breedSelectorList">
      ${renderList('')}
    </div>
  `;

  overlay.appendChild(sheet);
  document.body.appendChild(overlay);

  const close = () => {
    overlay.classList.add('closing');
    sheet.classList.add('closing');
    setTimeout(() => overlay.remove(), 260);
  };

  // 点击遮罩关闭
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  // 搜索过滤
  const searchInput = sheet.querySelector('#breedSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const list = sheet.querySelector('#breedSelectorList');
      if (list) list.innerHTML = renderList(searchInput.value);
    });
    // 自动聚焦（延迟以等待动画完成）
    setTimeout(() => searchInput.focus(), 400);
  }

  // 品种选择（事件委托）
  const listEl = sheet.querySelector('#breedSelectorList');
  if (listEl) {
    listEl.addEventListener('click', (e) => {
      const item = e.target.closest('.breed-selector-item');
      if (!item) return;
      const breedName = item.dataset.breed;
      if (breedName) {
        onSelect(breedName);
        close();
      }
    });
  }
}

// =====================================================================
// 十、PDF 导出引擎 — 精美每日健康报告
// =====================================================================

/**
 * 导出每日健康报告为高清晰 PDF
 * 使用 html2pdf.js（html2canvas + jsPDF 封装），前端无后端导出。
 * 动态生成专供导出的隐藏模板，带渐变背景、宠物信息、打卡数据、健康贴士。
 *
 * @param {object} pet - 当前宠物对象
 */
async function exportDailyReport(pet) {
  // 检查 html2pdf 库是否已加载
  if (typeof html2pdf === 'undefined') {
    Toast.show('PDF 导出库正在加载中，请稍后再试 📄', 'error', 3000);
    return;
  }

  const today = todayStr();
  const todayLog = pet.dailyLogs?.[today] || {};
  const waterTarget = pet.type === 'dog' ? 600 : 500;
  const water = todayLog.water || 0;
  const waterPct = Math.min(Math.round((water / waterTarget) * 100), 100);
  const poopType = todayLog.poop?.type || null;
  const foodType = todayLog.foodType || null;
  const hadSnack = todayLog.hadSnack || false;
  const tips = HealthIntelligence.generateContextualTips(pet, todayLog);
  const petEmoji = pet.type === 'cat' ? '🐱' : '🐶';
  const petTypeLabel = pet.type === 'cat' ? '猫咪' : '狗狗';
  const breedInfo = getBreedInfo(pet.type, pet.breed);
  const breedDisplay = pet.breed || (pet.type === 'cat' ? '猫咪' : '狗狗');

  // 年龄计算
  let ageDisplay = '';
  if (pet.birthday) {
    ageDisplay = (Math.floor(daysBetween(pet.birthday, new Date()) / 30)) + ' 个月';
  } else if (pet.age) {
    ageDisplay = pet.age + ' 个月';
  }

  // 日期格式化
  const now = new Date();
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 星期${weekDays[now.getDay()]}`;

  // 便便状态映射
  const poopMap = {
    normal: { emoji: '💩', label: '正常', color: '#4CD964' },
    soft: { emoji: '💧', label: '软便', color: '#FFA033' },
    diarrhea: { emoji: '🌊', label: '腹泻', color: '#FF5252' },
    hard: { emoji: '🪨', label: '干硬', color: '#FFA033' },
    bloody: { emoji: '🚨', label: '带血（需就医）', color: '#FF5252' }
  };
  const poopInfo = poopType ? poopMap[poopType] : null;

  // 饮食映射
  const foodMap = {
    dry: { emoji: '🏷️', label: '干粮' },
    wet: { emoji: '🥫', label: '湿粮/罐头' },
    freeze_dried: { emoji: '❄️', label: '冻干' },
    homemade: { emoji: '🍳', label: '自制饭' }
  };
  const foodInfo = foodType ? foodMap[foodType] : null;

  // 健康贴士摘要
  const tipsHTML = tips.map(t => {
    const sev = t.severity || 'info';
    const bg = sev === 'success' ? '#EBFFED' : sev === 'warning' ? '#FFF3E6' : sev === 'danger' ? '#FFEDED' : '#EDF6FF';
    const borderColor = sev === 'success' ? 'rgba(76,217,100,0.3)' : sev === 'warning' ? 'rgba(255,160,51,0.3)' : sev === 'danger' ? 'rgba(255,82,82,0.3)' : 'rgba(100,181,246,0.3)';
    return `<div style="background:${bg};border:1px solid ${borderColor};border-radius:12px;padding:12px 14px;margin-bottom:8px;font-size:13px;color:#333;">${t.title}<br><span style="color:#666;font-size:12px;">${t.message}</span></div>`;
  }).join('');

  // ========== 构建导出专用模板 ==========
  const templateHTML = `
  <div id="__pdf_export_root" style="
    width:420px;
    padding:0;
    font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;
    background:linear-gradient(180deg,#FFF5F0 0%,#FFF8F5 30%,#FFFFFF 100%);
    color:#1D1D1F;
    line-height:1.6;
  ">
    <!-- 头部：渐变背景 + 爪印装饰 -->
    <div style="
      background:linear-gradient(135deg,#FF9E87,#FF7B5C);
      color:#fff;
      padding:28px 24px 24px;
      border-radius:0 0 28px 28px;
      text-align:center;
      position:relative;
      overflow:hidden;
    ">
      <!-- 装饰爪印 -->
      <div style="position:absolute;top:-20px;left:-10px;font-size:60px;opacity:0.1;">🐾</div>
      <div style="position:absolute;top:10px;right:20px;font-size:40px;opacity:0.08;">🐾</div>
      <div style="position:absolute;bottom:-30px;left:60px;font-size:80px;opacity:0.06;">🐾</div>
      <div style="position:absolute;bottom:5px;right:-15px;font-size:50px;opacity:0.1;">🐾</div>

      <div style="font-size:14px;opacity:0.9;margin-bottom:4px;">🐾 毛孩健康守护 · 每日健康报告</div>
      <div style="font-size:24px;font-weight:700;letter-spacing:1px;">${petEmoji} ${escapeHTML(pet.name)}</div>
      <div style="font-size:13px;opacity:0.85;margin-top:4px;">${breedDisplay} · ${petTypeLabel} · ${ageDisplay}</div>
      <div style="font-size:12px;opacity:0.7;margin-top:8px;">📅 ${dateStr}</div>
    </div>

    <!-- 主体 -->
    <div style="padding:20px 20px 8px;">

      <!-- 饮水打卡 -->
      <div style="
        background:#fff;
        border-radius:16px;
        padding:16px 18px;
        margin-bottom:12px;
        box-shadow:0 2px 8px rgba(0,0,0,0.04);
        border:1px solid rgba(0,0,0,0.06);
      ">
        <div style="font-size:15px;font-weight:600;color:#1D1D1F;margin-bottom:10px;">
          💧 饮水打卡
          <span style="float:right;font-size:12px;color:#8E8E93;font-weight:400;">目标 ${waterTarget}ml</span>
        </div>
        <div style="display:flex;align-items:center;gap:14px;">
          <div style="flex:1;height:10px;background:#F5F1EE;border-radius:10px;overflow:hidden;">
            <div style="height:100%;width:${waterPct}%;background:linear-gradient(90deg,#64B5F6,#42A5F5);border-radius:10px;"></div>
          </div>
          <span style="font-size:22px;font-weight:700;color:#42A5F5;white-space:nowrap;">${water} ml</span>
        </div>
        <div style="font-size:11px;color:#8E8E93;margin-top:4px;text-align:right;">完成 ${waterPct}%</div>
      </div>

      <!-- 便便状态 -->
      <div style="
        background:#fff;
        border-radius:16px;
        padding:16px 18px;
        margin-bottom:12px;
        box-shadow:0 2px 8px rgba(0,0,0,0.04);
        border:1px solid rgba(0,0,0,0.06);
      ">
        <div style="font-size:15px;font-weight:600;color:#1D1D1F;margin-bottom:8px;">💩 便便图鉴</div>
        ${poopInfo ? `
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:36px;">${poopInfo.emoji}</span>
          <div>
            <div style="font-size:17px;font-weight:600;color:${poopInfo.color};">${poopInfo.label}</div>
            <div style="font-size:12px;color:#8E8E93;">今日便便状态记录</div>
          </div>
        </div>` : `
        <div style="font-size:13px;color:#B0B0B8;text-align:center;padding:8px;">📝 今日尚未记录便便状态</div>`}
      </div>

      <!-- 饮食打卡 -->
      <div style="
        background:#fff;
        border-radius:16px;
        padding:16px 18px;
        margin-bottom:12px;
        box-shadow:0 2px 8px rgba(0,0,0,0.04);
        border:1px solid rgba(0,0,0,0.06);
      ">
        <div style="font-size:15px;font-weight:600;color:#1D1D1F;margin-bottom:8px;">🍽️ 今日饮食</div>
        ${foodInfo ? `
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:32px;">${foodInfo.emoji}</span>
          <span style="font-size:16px;font-weight:600;color:#1D1D1F;">${foodInfo.label}</span>
          ${hadSnack ? '<span style="background:#FFF3E6;color:#D08030;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;">🍪 已投喂零食</span>' : ''}
        </div>` : `
        <div style="font-size:13px;color:#B0B0B8;text-align:center;padding:8px;">📝 今日尚未记录饮食</div>`}
      </div>

      <!-- 遛狗追踪（仅狗狗 + 已遛时显示） -->
      ${pet.type === 'dog' && (todayLog.walkCompleted || todayLog.walkDuration) ? `
      <div style="
        background:#fff;
        border-radius:16px;
        padding:16px 18px;
        margin-bottom:12px;
        box-shadow:0 2px 8px rgba(0,0,0,0.04);
        border:1px solid rgba(0,0,0,0.06);
      ">
        <div style="font-size:15px;font-weight:600;color:#1D1D1F;margin-bottom:8px;">🦮 今日遛狗</div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:32px;">${todayLog.walkCompleted ? '✅' : '🐕'}</span>
          <div>
            <div style="font-size:17px;font-weight:600;color:${todayLog.walkCompleted ? '#4CD964' : '#B0B0B8'};">${todayLog.walkCompleted ? '已完成' : '未完成'}</div>
            <div style="font-size:12px;color:#8E8E93;">${todayLog.walkDuration > 0 ? '遛狗时长 ' + todayLog.walkDuration + ' 分钟' : '今日尚未记录遛狗时长'}</div>
          </div>
        </div>
      </div>` : ''}

      <!-- 健康小贴士 -->
      ${tips.length > 0 ? `
      <div style="margin-top:16px;margin-bottom:8px;">
        <div style="font-size:15px;font-weight:600;color:#1D1D1F;margin-bottom:8px;">💡 智能健康小贴士</div>
        ${tipsHTML}
      </div>` : ''}
    </div>

    <!-- 底部 -->
    <div style="
      text-align:center;
      padding:16px 20px 24px;
      font-size:11px;
      color:#B0B0B8;
    ">
      🐾 毛孩健康守护 2.0 · 用心陪伴每一只毛孩 🐾<br>
      ${dateStr} · Generated with ❤️
    </div>
  </div>`;

  // 创建隐藏容器并插入模板
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;left:-9999px;top:0;width:420px;z-index:-1;';
  container.innerHTML = templateHTML;
  document.body.appendChild(container);
  const exportRoot = container.querySelector('#__pdf_export_root');

  // html2pdf 配置
  const opt = {
    margin: [0, 0, 0, 0],
    filename: `毛孩健康报告_${pet.name}_${today}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,              // 2x 高清渲染
      useCORS: true,
      letterRendering: true,
      logging: false,
      width: 420,
      windowWidth: 420
    },
    jsPDF: {
      unit: 'mm',
      format: [210, 297],    // 竖版 A4（等比例适配手机屏幕）
      orientation: 'portrait'
    },
    pagebreak: { mode: ['css', 'legacy'] }
  };

  try {
    Toast.show('正在生成精美报告… 📄', 'info', 2000);
    await html2pdf().set(opt).from(exportRoot).save();
    Toast.show('PDF 报告已生成！✨', 'success');
  } catch (err) {
    console.error('[PDF Export] 导出失败：', err);
    Toast.show('PDF 生成失败，请重试', 'error');
  } finally {
    // 清理：移除隐藏容器
    setTimeout(() => container.remove(), 500);
  }
}

// =====================================================================
// 十一、应用主类（协调 Router、全局状态、弹窗管理）
// =====================================================================

class App {
  constructor() {
    /** @type {Router} */
    this.router = null;
  }

  async init() {
    // 初始化 Router
    this.router = new Router('viewContainer');

    // 注册路由
    this.router.register('/dashboard', DashboardView);
    this.router.register('/profile', ProfileView);
    this.router.register('/daily-log', DailyLogView);

    // 绑定全局 UI 事件
    this.#bindGlobalEvents();

    // 启动路由
    await this.router.init();

    // 检测首次使用 → 弹出建档引导弹窗
    const totalPets = await DataService.count();
    if (totalPets === 0) {
      // 延迟弹出，等待路由动画完成
      setTimeout(() => this.showOnboardingModal(), 450);
    }

    console.log('[App] ✅ 2.0 版本初始化完成');
  }

  /**
   * 首次建档引导弹窗（居中卡片式）
   * 与底部 Sheet 弹窗使用不同的 UI 样式：深色模糊遮罩 + 居中大白圆角卡片
   */
  showOnboardingModal() {
    const overlay = document.getElementById('modalOverlay');
    if (!overlay) return;

    // 添加 onboarding 样式类
    overlay.classList.add('onboarding');
    overlay.innerHTML = `
      <div class="modal-onboarding-card" id="onboardingCard">
        <button class="onboarding-close-btn" id="onboardingCloseBtn">
          <i class="fa-solid fa-xmark"></i>
        </button>
        <div class="onboarding-header">
          <span class="onboarding-icon">🐾</span>
          <h2 class="onboarding-title">欢迎来到毛孩健康守护</h2>
          <p class="onboarding-desc">为你的毛孩创建第一个健康档案吧！</p>
        </div>
        <form class="pet-form" id="onboardingForm" novalidate>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-tag label-icon"></i> 宠物名字</label>
            <div class="input-wrapper">
              <i class="fa-solid fa-pen input-prefix"></i>
              <input type="text" class="form-input" id="onboardingPetName" placeholder="给毛孩取个名字吧" maxlength="20" required autocomplete="off">
            </div>
          </div>
          <div class="form-group">
            <span class="form-label"><i class="fa-solid fa-paw label-icon"></i> 宠物类型</span>
            <div class="radio-group">
              <label class="radio-card">
                <input type="radio" name="onboardingPetType" value="cat" checked>
                <span class="radio-visual">
                  <i class="fa-solid fa-cat radio-icon"></i>
                  <span class="radio-text">猫咪 🐱</span>
                </span>
              </label>
              <label class="radio-card">
                <input type="radio" name="onboardingPetType" value="dog">
                <span class="radio-visual">
                  <i class="fa-solid fa-dog radio-icon"></i>
                  <span class="radio-text">狗狗 🐶</span>
                </span>
              </label>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-dna label-icon"></i> 品种</label>
            <button type="button" class="breed-trigger-btn" id="onboardingBreedBtn">
              <span id="onboardingBreedLabel" class="breed-trigger-placeholder">点击搜索并选择品种…</span>
              <i class="fa-solid fa-chevron-down breed-trigger-arrow"></i>
            </button>
            <input type="hidden" id="onboardingBreed" value="">
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-cake-candles label-icon"></i> 当前月龄</label>
            <div class="input-wrapper">
              <i class="fa-solid fa-calendar-days input-prefix"></i>
              <input type="number" class="form-input" id="onboardingPetAge" min="1" max="240" placeholder="1 - 240 个月" required>
            </div>
            <span class="form-hint">请输入 1 至 240 之间的月龄（对应 0-20 岁）</span>
          </div>
          <div class="form-group form-group-checkbox">
            <label class="checkbox-label" for="onboardingSensitive">
              <input type="checkbox" id="onboardingSensitive">
              <span class="checkbox-visual"><i class="fa-solid fa-check checkbox-icon"></i></span>
              <span class="checkbox-text">
                <i class="fa-solid fa-heart-circle-exclamation"></i>
                肠胃敏感<small>（需特殊饮食关怀）</small>
              </span>
            </label>
          </div>
          <button type="submit" class="btn btn-primary">
            <i class="fa-solid fa-heart-circle-plus"></i> 开始守护之旅
          </button>
        </form>
      </div>
    `;

    overlay.style.display = 'flex';

    const closeModal = () => {
      const card = overlay.querySelector('#onboardingCard');
      if (card) card.classList.add('closing');
      overlay.classList.add('closing');
      setTimeout(() => {
        overlay.style.display = 'none';
        overlay.classList.remove('closing', 'onboarding');
        overlay.innerHTML = '<div class="modal-sheet" id="modalSheet"><!-- 动态填充 --></div>';
      }, 300);
    };

    // 关闭按钮
    const closeBtn = overlay.querySelector('#onboardingCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    // 点击遮罩关闭
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    // 品种选择器
    let onboardingBreedVal = '';
    const obBreedBtn = overlay.querySelector('#onboardingBreedBtn');
    const obBreedInput = overlay.querySelector('#onboardingBreed');
    const obBreedLabel = overlay.querySelector('#onboardingBreedLabel');
    if (obBreedBtn && obBreedInput && obBreedLabel) {
      obBreedBtn.addEventListener('click', () => {
        const typeRadio = overlay.querySelector('input[name="onboardingPetType"]:checked');
        const currentType = typeRadio ? typeRadio.value : 'cat';
        openBreedSelector(currentType, onboardingBreedVal, (selectedBreed) => {
          onboardingBreedVal = selectedBreed;
          obBreedInput.value = selectedBreed;
          obBreedLabel.innerHTML = '<i class="fa-solid fa-paw" style="color:var(--color-primary);margin-right:6px;"></i>' + escapeHTML(selectedBreed);
          obBreedLabel.classList.remove('breed-trigger-placeholder');
        });
      });
      overlay.querySelectorAll('input[name="onboardingPetType"]').forEach(radio => {
        radio.addEventListener('change', () => {
          onboardingBreedVal = '';
          obBreedInput.value = '';
          obBreedLabel.textContent = '点击搜索并选择品种…';
          obBreedLabel.classList.add('breed-trigger-placeholder');
        });
      });
    }

    // 提交表单
    const form = overlay.querySelector('#onboardingForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = overlay.querySelector('#onboardingPetName').value.trim();
        if (!name) { Toast.show('请输入宠物名字', 'error'); return; }

        const typeRadio = overlay.querySelector('input[name="onboardingPetType"]:checked');
        const type = typeRadio ? typeRadio.value : 'cat';
        const breed = overlay.querySelector('#onboardingBreed')?.value || '';
        const age = parseInt(overlay.querySelector('#onboardingPetAge').value) || 1;
        if (age < 1 || age > 240) { Toast.show('月龄须在 1-240 之间', 'error'); return; }
        const sensitive = overlay.querySelector('#onboardingSensitive').checked;

        const pets = await DataService.create({ name, type, breed, age, sensitiveStomach: sensitive });
        const newPet = pets[pets.length - 1];
        await DataService.setCurrentPetId(newPet.id);

        closeModal();
        Toast.show(`「${name}」加入守护成功！🐾`, 'success');

        // 刷新当前页面
        if (this.router.currentView && this.router.currentView.refresh) {
          await this.router.currentView.refresh();
        }
      });
    }
  }

  #bindGlobalEvents() {
    // 底部 Tab Bar 导航
    document.querySelectorAll('.tab-bar-item').forEach(item => {
      item.addEventListener('click', () => {
        const route = item.dataset.route;
        if (route) this.router.navigate(route);
      });
    });

    // 顶部右侧 "+" 按钮 → 创建宠物
    const actionBtn = document.getElementById('headerActionBtn');
    if (actionBtn) {
      actionBtn.addEventListener('click', () => this.showCreatePetModal());
    }
  }

  /**
   * 显示创建宠物弹窗
   */
  showCreatePetModal() {
    const overlay = document.getElementById('modalOverlay');
    const sheet = document.getElementById('modalSheet');
    if (!overlay || !sheet) return;

    sheet.innerHTML = `
      <div class="modal-handle"></div>
      <div class="modal-header">
        <h2 class="modal-title"><i class="fa-solid fa-heart-circle-plus" style="color:var(--color-primary);"></i> 添加新毛孩</h2>
        <button class="modal-close-btn" id="modalCloseBtn"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <form class="pet-form" id="createPetForm" novalidate>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-tag label-icon"></i> 宠物名字</label>
            <div class="input-wrapper">
              <i class="fa-solid fa-pen input-prefix"></i>
              <input type="text" class="form-input" id="newPetName" placeholder="给毛孩取个名字吧" maxlength="20" required autocomplete="off">
            </div>
          </div>
          <div class="form-group">
            <span class="form-label"><i class="fa-solid fa-paw label-icon"></i> 宠物类型</span>
            <div class="radio-group">
              <label class="radio-card">
                <input type="radio" name="newPetType" value="cat" checked>
                <span class="radio-visual">
                  <i class="fa-solid fa-cat radio-icon"></i>
                  <span class="radio-text">猫咪</span>
                </span>
              </label>
              <label class="radio-card">
                <input type="radio" name="newPetType" value="dog">
                <span class="radio-visual">
                  <i class="fa-solid fa-dog radio-icon"></i>
                  <span class="radio-text">狗狗</span>
                </span>
              </label>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-dna label-icon"></i> 品种</label>
            <button type="button" class="breed-trigger-btn" id="newPetBreedBtn">
              <span id="newPetBreedLabel" class="breed-trigger-placeholder">点击搜索并选择品种…</span>
              <i class="fa-solid fa-chevron-down breed-trigger-arrow"></i>
            </button>
            <input type="hidden" id="newPetBreed" value="">
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-cake-candles label-icon"></i> 当前月龄</label>
            <div class="input-wrapper">
              <i class="fa-solid fa-calendar-days input-prefix"></i>
              <input type="number" class="form-input" id="newPetAge" min="1" max="240" placeholder="1 - 240 个月" required>
            </div>
            <span class="form-hint">请输入 1 至 240 之间的月龄（对应 0-20 岁）</span>
          </div>
          <div class="form-group form-group-checkbox">
            <label class="checkbox-label" for="newPetSensitive">
              <input type="checkbox" id="newPetSensitive">
              <span class="checkbox-visual"><i class="fa-solid fa-check checkbox-icon"></i></span>
              <span class="checkbox-text">
                <i class="fa-solid fa-heart-circle-exclamation"></i>
                肠胃敏感<small>（需特殊饮食关怀）</small>
              </span>
            </label>
          </div>
          <button type="submit" class="btn btn-primary">
            <i class="fa-solid fa-heart-circle-plus"></i> 加入守护档案
          </button>
        </form>
      </div>
    `;

    overlay.style.display = 'flex';

    // 绑定关闭事件
    const closeModal = () => {
      overlay.classList.add('closing');
      sheet.classList.add('closing');
      setTimeout(() => {
        overlay.style.display = 'none';
        overlay.classList.remove('closing');
        sheet.classList.remove('closing');
      }, 300);
    };

    sheet.querySelector('#modalCloseBtn').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    // 品种选择器
    let newPetBreedVal = '';
    const breedBtn = sheet.querySelector('#newPetBreedBtn');
    const breedInput = sheet.querySelector('#newPetBreed');
    const breedLabel = sheet.querySelector('#newPetBreedLabel');
    if (breedBtn && breedInput && breedLabel) {
      breedBtn.addEventListener('click', () => {
        const typeRadio = sheet.querySelector('input[name="newPetType"]:checked');
        const currentType = typeRadio ? typeRadio.value : 'cat';
        openBreedSelector(currentType, newPetBreedVal, (selectedBreed) => {
          newPetBreedVal = selectedBreed;
          breedInput.value = selectedBreed;
          breedLabel.innerHTML = '<i class="fa-solid fa-paw" style="color:var(--color-primary);margin-right:6px;"></i>' + escapeHTML(selectedBreed);
          breedLabel.classList.remove('breed-trigger-placeholder');
        });
      });
      // 切换类型时清空品种
      sheet.querySelectorAll('input[name="newPetType"]').forEach(radio => {
        radio.addEventListener('change', () => {
          newPetBreedVal = '';
          breedInput.value = '';
          breedLabel.textContent = '点击搜索并选择品种…';
          breedLabel.classList.add('breed-trigger-placeholder');
        });
      });
    }

    // 绑定提交事件
    const form = sheet.querySelector('#createPetForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = sheet.querySelector('#newPetName').value.trim();
      if (!name) {
        Toast.show('请输入宠物名字', 'error');
        return;
      }

      const typeRadio = sheet.querySelector('input[name="newPetType"]:checked');
      const type = typeRadio ? typeRadio.value : 'cat';
      const breed = sheet.querySelector('#newPetBreed')?.value || '';
      const age = parseInt(sheet.querySelector('#newPetAge').value) || 1;
      if (age < 1 || age > 240) {
        Toast.show('月龄须在 1-240 之间', 'error');
        return;
      }

      const sensitive = sheet.querySelector('#newPetSensitive').checked;

      const pets = await DataService.create({ name, type, breed, age, sensitiveStomach: sensitive });
      const newPet = pets[pets.length - 1];
      await DataService.setCurrentPetId(newPet.id);

      closeModal();
      Toast.show(`「${name}」加入守护成功！🐾`, 'success');

      // 刷新当前页面
      if (this.router.currentView && this.router.currentView.refresh) {
        await this.router.currentView.refresh();
      }
    });
  }

  /**
   * 显示添加医疗记录弹窗
   * @param {object} pet
   * @param {'vaccination'|'deworming'} type
   * @param {Function} onSaved - 保存后的回调
   */
  showMedicalModal(pet, type, onSaved) {
    const overlay = document.getElementById('modalOverlay');
    const sheet = document.getElementById('modalSheet');
    if (!overlay || !sheet) return;

    const isVax = type === 'vaccination';
    const title = isVax ? '添加疫苗记录' : '添加驱虫记录';
    const icon = isVax ? 'fa-syringe' : 'fa-shield-virus';

    sheet.innerHTML = `
      <div class="modal-handle"></div>
      <div class="modal-header">
        <h2 class="modal-title"><i class="fa-solid ${icon}" style="color:var(--color-primary);"></i> ${title}</h2>
        <button class="modal-close-btn" id="modalCloseBtn"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <form class="pet-form" id="medicalForm">
          ${isVax ? `
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-syringe label-icon"></i> 疫苗名称</label>
            <input type="text" class="form-input form-input-no-icon" id="medicalName"
                   placeholder="例如：猫三联、狂犬疫苗" required>
          </div>` : `
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-shield-virus label-icon"></i> 驱虫类型</label>
            <div class="radio-group">
              <label class="radio-card">
                <input type="radio" name="dewType" value="internal" checked>
                <span class="radio-visual">
                  <span class="radio-text">💊 体内驱虫</span>
                </span>
              </label>
              <label class="radio-card">
                <input type="radio" name="dewType" value="external">
                <span class="radio-visual">
                  <span class="radio-text">💧 体外驱虫</span>
                </span>
              </label>
            </div>
          </div>`}
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-calendar-check label-icon"></i> 本次日期</label>
            <input type="date" class="form-input form-input-no-icon" id="medicalDate" value="${todayStr()}" required>
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-calendar-plus label-icon"></i> 下次日期</label>
            <input type="date" class="form-input form-input-no-icon" id="medicalNextDate" placeholder="下次疫苗/驱虫时间">
          </div>
          <div class="form-group">
            <label class="form-label"><i class="fa-solid fa-note-sticky label-icon"></i> 备注</label>
            <input type="text" class="form-input form-input-no-icon" id="medicalNotes" placeholder="可选备注">
          </div>
          <button type="submit" class="btn btn-primary">
            <i class="fa-solid fa-check-circle"></i> 保存记录
          </button>
        </form>
      </div>
    `;

    overlay.style.display = 'flex';

    const closeModal = () => {
      overlay.classList.add('closing');
      sheet.classList.add('closing');
      setTimeout(() => {
        overlay.style.display = 'none';
        overlay.classList.remove('closing');
        sheet.classList.remove('closing');
      }, 300);
    };

    sheet.querySelector('#modalCloseBtn').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    sheet.querySelector('#medicalForm').addEventListener('submit', async (e) => {
      e.preventDefault();

      if (isVax) {
        const name = sheet.querySelector('#medicalName').value.trim();
        if (!name) { Toast.show('请输入疫苗名称', 'error'); return; }
        await DataService.addVaccination(pet.id, {
          name,
          date: sheet.querySelector('#medicalDate').value,
          nextDate: sheet.querySelector('#medicalNextDate').value,
          notes: sheet.querySelector('#medicalNotes').value
        });
      } else {
        const dewTypeRadio = sheet.querySelector('input[name="dewType"]:checked');
        await DataService.addDeworming(pet.id, {
          type: dewTypeRadio ? dewTypeRadio.value : 'internal',
          date: sheet.querySelector('#medicalDate').value,
          nextDate: sheet.querySelector('#medicalNextDate').value,
          notes: sheet.querySelector('#medicalNotes').value
        });
      }

      closeModal();
      Toast.show(`${title}已保存 ✨`, 'success');

      if (onSaved) await onSaved();
    });
  }
}

// =====================================================================
// 十二、应用启动入口
// =====================================================================

document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  window.app = app; // 挂载到全局以便视图访问
  app.init();
});
