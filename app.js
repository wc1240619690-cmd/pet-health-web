/* ===================================================================
   app.js — 毛孩健康守护
   数据字典 · LocalStorage 管理 · 动态渲染引擎
   =================================================================== */

// =====================================================================
// 一、Mock Data Tree（模拟数据字典）
// 结构：{ cat: { 月龄: { timeline, recipes, troubleshooting } }, dog: {...} }
// 真实详细内容：猫-3个月 / 狗-6个月
// 其余月龄使用占位符函数动态生成，确保代码可运行且不截断
// =====================================================================

/**
 * 生成占位数据 — 用于尚未填充内容的月龄/类型组合
 * @param {string} type - 'cat' | 'dog'
 * @param {number} month - 月龄 0-12
 * @returns {object} 占位数据对象
 */
function generatePlaceholder(type, month) {
  const typeLabel = type === 'cat' ? '猫咪' : '狗狗';
  return {
    timeline: [
      {
        title: '[待填充的 ' + typeLabel + ' ' + month + ' 月龄成长关卡]',
        description: '该月龄的详细成长关卡内容正在整理中，请稍后关注更新。',
        icon: 'fa-paw'
      }
    ],
    recipes: {
      normal: [
        {
          name: '[待填充的 ' + typeLabel + ' 食谱]',
          description: '该月龄的详细食谱推荐正在整理中，请稍后关注更新。',
          icon: 'fa-bowl-food',
          meta: ''
        }
      ],
      sensitive: [
        {
          name: '[待填充的 ' + typeLabel + ' 低敏食谱]',
          description: '该月龄的肠胃敏感专属食谱正在整理中，请稍后关注更新。',
          icon: 'fa-shield',
          meta: ''
        }
      ]
    },
    troubleshooting: [
      {
        issue: '[待填充的 ' + typeLabel + ' 异常排雷]',
        solution: '该月龄的常见异常与解决方案正在整理中，请稍后关注更新。',
        icon: 'fa-triangle-exclamation'
      }
    ]
  };
}

// =====================================================================
// MOCK_DATA：完整数据字典
// =====================================================================
var MOCK_DATA = {
  // ======================== 猫 (Cat) ========================
  cat: {
    // ---------- 0 月龄 ----------
    0: {
      timeline: [
        { title: '[待填充]', description: '[待填充的猫咪 0 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的猫咪 0 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的猫咪 0 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的猫咪 0 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },
    // ---------- 1 月龄 ----------
    1: {
      timeline: [
        { title: '[待填充]', description: '[待填充的猫咪 1 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的猫咪 1 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的猫咪 1 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的猫咪 1 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },
    // ---------- 2 月龄 ----------
    2: {
      timeline: [
        { title: '[待填充]', description: '[待填充的猫咪 2 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的猫咪 2 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的猫咪 2 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的猫咪 2 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },

    // ★★★ 猫 — 3 月龄（真实详细内容 / 测试用例） ★★★
    3: {
      timeline: [
        {
          title: '第一针猫三联疫苗（FVRCP）',
          description: '3 月龄是接种猫三联疫苗的核心窗口期。疫苗可预防猫瘟、猫杯状病毒和猫疱疹病毒。接种后需观察 24 小时，注意是否有发热或嗜睡等轻微反应，一般 1-2 天自行消退。首免后间隔 3-4 周需补强第二针。',
          icon: 'fa-syringe'
        },
        {
          title: '完成断奶过渡，建立独立进食',
          description: '此时猫咪应已完全断奶，具备自主采食能力。每日喂食 3-4 次幼猫专用粮或奶糕罐头，保证充足的蛋白质与脂肪供给。注意观察排便情况，从湿粮过渡到干粮时要循序渐进，避免肠胃刺激。',
          icon: 'fa-bottle-water'
        },
        {
          title: '社会化黄金期 — 性格塑造关键',
          description: '3-8 周延续至 3 月龄是猫咪社会化的重要阶段。多与猫咪互动抚摸，引入不同声音、气味和安全的陌生人来访体验。此阶段建立的正面体验将极大降低成年后对陌生环境的恐惧与攻击性。',
          icon: 'fa-hands'
        },
        {
          title: '首次体外驱虫',
          description: '3 月龄需进行首次体外驱虫，预防跳蚤、蜱虫等寄生虫。选择幼猫专用驱虫滴剂（如福来恩幼猫款），按体重严格计算剂量。驱虫后 48 小时内避免洗澡，确保药效正常发挥。',
          icon: 'fa-shield-virus'
        }
      ],
      recipes: {
        normal: [
          {
            name: '幼猫奶糕主食罐头',
            description: '选用慕斯/奶糕质地的幼猫专用主食罐，粗蛋白 ≥ 10%，粗脂肪 ≥ 5%，富含牛磺酸和 DHA。每日 2-3 餐，每餐约 40-60g（视体重调整），开封后冷藏并在 24 小时内用完。',
            icon: 'fa-fish',
            meta: '推荐品牌：皇家奶糕罐 / 希尔斯 Science Diet 幼猫'
          },
          {
            name: '羊奶粉泡软幼猫粮',
            description: '使用宠物专用羊奶粉（非牛奶，猫咪乳糖不耐受）以 1:3 比例冲泡，将幼猫干粮完全泡软至指压可碎的程度。此搭配模拟母乳口感，适口性极佳，同时能补充水分预防泌尿问题。',
            icon: 'fa-jar',
            meta: '水温控制在 40-50°C，避免高温破坏营养'
          },
          {
            name: '白肉鸡肉泥辅食',
            description: '将鸡胸肉去皮去骨，清水煮熟后用料理机打成细腻泥状，不加任何调味料。每周可喂 2-3 次作为蛋白质补充，单次喂量不超过主食的 1/3。可作为训练奖励与增进感情的互动喂食。',
            icon: 'fa-drumstick-bite',
            meta: '需确保完全无盐、无油、无骨渣'
          }
        ],
        sensitive: [
          {
            name: '低敏水解蛋白幼猫处方粮',
            description: '将蛋白质预先水解为小分子肽段，极大降低过敏原性。适用于反复软便、皮肤瘙痒等疑似食物过敏的幼猫。需兽医指导选用，喂食期间不得额外给予其他零食，持续 8-12 周进行食物排除试验。',
            icon: 'fa-shield',
            meta: '处方粮需遵医嘱，不建议自行长期使用'
          },
          {
            name: '单一肉源鸡肉南瓜泥',
            description: '仅使用鸡胸肉 + 南瓜两种食材，鸡肉提供低敏动物蛋白，南瓜富含可溶性膳食纤维帮助固便。蒸熟后混合打成泥，不添加任何谷物、乳制品及添加剂。适合肠胃敏感期过渡喂养。',
            icon: 'fa-carrot',
            meta: '南瓜选择老南瓜（非贝贝南瓜），淀粉含量更高'
          }
        ]
      },
      troubleshooting: [
        {
          issue: '反复软便或腹泻',
          solution: '首先排查饮食：是否近期更换过猫粮品牌/口味？是否喂食了牛奶或含乳糖食物？建议暂停新食物，回归之前稳定的饮食。若持续超过 48 小时或伴有精神萎靡/呕吐，需立即就医排查猫瘟、寄生虫或细菌性肠炎。家中可常备宠物专用益生菌（如布拉迪酵母菌）辅助调理。',
          icon: 'fa-toilet'
        },
        {
          issue: '眼睛分泌物增多、泪痕加重',
          solution: '幼猫泪腺管尚未发育完全，少量透明分泌物属正常。若分泌物转为黄绿色粘稠状，需警惕猫疱疹病毒或衣原体感染。日常可用宠物专用眼部湿巾或温生理盐水棉球由内向外轻柔擦拭。保持环境通风，避免猫砂粉尘过大刺激眼部。',
          icon: 'fa-eye'
        },
        {
          issue: '突然食欲不振',
          solution: '3 月龄幼猫处于快速生长期，连续两餐拒绝进食即需关注。常见原因：疫苗后反应（1-2 天内正常）、环境温度过高、更换食物过快、或口腔溃疡/牙龈炎。可将食物稍微加热至体温（约 38°C）释放香气刺激食欲。若超过 24 小时拒食，立即就医。',
          icon: 'fa-utensils'
        }
      ]
    },

    // ---------- 4~12 月龄（占位符） ----------
    4: null, 5: null, 6: null, 7: null, 8: null, 9: null, 10: null, 11: null, 12: null
  },

  // ======================== 狗 (Dog) ========================
  dog: {
    // ---------- 0 月龄 ----------
    0: {
      timeline: [
        { title: '[待填充]', description: '[待填充的狗狗 0 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的狗狗 0 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的狗狗 0 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的狗狗 0 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },
    // ---------- 1 月龄 ----------
    1: {
      timeline: [
        { title: '[待填充]', description: '[待填充的狗狗 1 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的狗狗 1 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的狗狗 1 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的狗狗 1 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },
    // ---------- 2 月龄 ----------
    2: {
      timeline: [
        { title: '[待填充]', description: '[待填充的狗狗 2 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的狗狗 2 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的狗狗 2 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的狗狗 2 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },
    // ---------- 3 月龄 ----------
    3: {
      timeline: [
        { title: '[待填充]', description: '[待填充的狗狗 3 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的狗狗 3 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的狗狗 3 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的狗狗 3 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },
    // ---------- 4 月龄 ----------
    4: {
      timeline: [
        { title: '[待填充]', description: '[待填充的狗狗 4 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的狗狗 4 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的狗狗 4 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的狗狗 4 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },
    // ---------- 5 月龄 ----------
    5: {
      timeline: [
        { title: '[待填充]', description: '[待填充的狗狗 5 月龄内容]', icon: 'fa-paw' }
      ],
      recipes: {
        normal: [{ name: '[待填充]', description: '[待填充的狗狗 5 月龄内容]', icon: 'fa-bowl-food', meta: '' }],
        sensitive: [{ name: '[待填充]', description: '[待填充的狗狗 5 月龄内容]', icon: 'fa-shield', meta: '' }]
      },
      troubleshooting: [
        { issue: '[待填充]', solution: '[待填充的狗狗 5 月龄内容]', icon: 'fa-triangle-exclamation' }
      ]
    },

    // ★★★ 狗 — 6 月龄（真实详细内容 / 测试用例） ★★★
    6: {
      timeline: [
        {
          title: '换牙期基本结束，恒齿检查',
          description: '绝大多数幼犬在 6 月龄时乳牙已全部脱落、恒齿长齐（共 42 颗）。家长需检查是否有乳牙滞留（双排牙）现象，若恒牙已长出但乳牙未脱落需兽医拔除以免影响咬合。提供安全的磨牙玩具帮助缓解出牙期不适，但需避免过硬物体损伤牙釉质。',
          icon: 'fa-tooth'
        },
        {
          title: '狂犬病疫苗首免接种',
          description: '根据国内法规，犬只满 3 月龄即可接种狂犬疫苗，6 月龄是理想的补强/首免窗口。接种后颁发免疫证，是办理犬证的必要条件。接种当天确保狗狗健康状态良好（无发热、腹泻等），接种后 30 分钟留院观察过敏反应。',
          icon: 'fa-syringe'
        },
        {
          title: '基础服从训练黄金期',
          description: '6 月龄幼犬的学习能力和注意力持续时间显著提升，是进行「坐下」「趴下」「等待」「召回」等基础服从训练的最佳时期。每次训练控制在 5-10 分钟，以正向强化（零食奖励+口头表扬）为主，避免打骂式纠正。此阶段形成的良好习惯将受益终身。',
          icon: 'fa-graduation-cap'
        },
        {
          title: '进入首个换毛期',
          description: '6 月龄左右幼犬开始褪去胎毛、长出成犬被毛，进入生命周期中的第一个大规模换毛期。每日梳毛 1-2 次（短毛犬用橡胶刷/鬃毛刷，长毛犬用针梳+排梳），可有效去除浮毛、促进皮肤血液循环并减少家中毛发飘散。同时也是培养梳毛接受度的关键期。',
          icon: 'fa-broom'
        }
      ],
      recipes: {
        normal: [
          {
            name: '幼犬粮逐步过渡为成犬粮',
            description: '6 月龄中小型犬可开始从幼犬粮向成犬粮过渡（大型/巨型犬建议延至 12-18 月龄）。采用"7 日换粮法"：第 1-2 天 75% 旧粮 + 25% 新粮，第 3-4 天各 50%，第 5-6 天 25% 旧粮 + 75% 新粮，第 7 天完全切换。每日喂食 2-3 餐，总热量参考狗粮包装上的体重对照表。',
            icon: 'fa-bone',
            meta: '小型犬 ≦10kg：6 月龄可过渡；大型犬 ≧25kg：待 12 月龄后'
          },
          {
            name: '天然磨牙洁齿骨',
            description: '选择天然原料（牛皮卷、牛筋圈、 Himalayan 芝士骨）的磨牙零食，每日 1 根，咀嚼时间控制在 15-30 分钟。可有效清除牙菌斑、锻炼咬肌并消耗精力减少拆家行为。务必在家长监督下使用，避免整根吞入造成窒息或肠梗阻风险。',
            icon: 'fa-candy-cane',
            meta: '避开含人工色素、防腐剂（BHA/BHT）的低质咬胶'
          },
          {
            name: '均衡自制鲜食（辅食）',
            description: '推荐配比：50% 瘦肉类（鸡胸/牛肉/鸭肉）+ 25% 碳水（红薯/南瓜/糙米）+ 25% 蔬菜（西兰花/胡萝卜/菠菜）。所有食材清水煮熟、不加任何调味料及油脂。自制鲜食作为辅食占每日总摄入量的 30-40%，不可完全替代全价犬粮以免微量元素缺乏。',
            icon: 'fa-carrot',
            meta: '禁止添加：洋葱、大蒜、葡萄、木糖醇、巧克力'
          }
        ],
        sensitive: [
          {
            name: '低敏鸭肉配方犬粮',
            description: '鸭肉为新型动物蛋白源，过敏发生率低于常见鸡肉/牛肉。选择无谷配方（以红薯/豌豆替代小麦玉米），添加 omega-3 脂肪酸（鱼油/亚麻籽）协同抗炎。换粮期间配合益生菌调理，并严格杜绝任何含鸡肉/牛肉的零食，进行 8 周食物排查。',
            icon: 'fa-shield',
            meta: '腹泻严重时可用鸭肉+南瓜煮粥替代主食 2-3 天'
          },
          {
            name: '宠物益生菌 + 南瓜纤维调理',
            description: '每天在食物中添加宠物专用复合益生菌（含布拉迪酵母菌 + 凝结芽孢杆菌），搭配一勺熟南瓜泥作为益生元（可溶性纤维为益生菌提供养分）。持续使用 2-4 周重建肠道菌群平衡，期间所有零食暂停，仅喂主食与白水。',
            icon: 'fa-capsules',
            meta: '益生菌水温不超过 40°C，高温会杀死活菌'
          }
        ]
      },
      troubleshooting: [
        {
          issue: '破坏性咀嚼 / "拆家"行为',
          solution: '6 月龄换牙末期 + 精力旺盛叠加，咀嚼是正常生理与心理需求。解决策略：① 提供充足的合法咀嚼物（磨牙棒、KONG 漏食玩具填充花生酱后冷冻）；② 每天至少 30 分钟中等强度运动（散步+嗅闻游戏）；③ 离开时将狗狗限制在安全围栏内，移除可及范围内的鞋子/电线/遥控器等危险物；④ 被抓现行时以低沉"NO"打断，立即引导至合法咀嚼物并大力表扬。',
          icon: 'fa-couch'
        },
        {
          issue: '分离焦虑初见端倪',
          solution: '6 月龄是分离焦虑的高发起点，表现为：独处时持续吠叫/嚎叫、破坏门窗、大小便失禁、过度流涎。干预方案：① 从极短时间（30 秒）开始"假装出门"训练，逐渐延长至 5/15/30 分钟，每次回来保持冷静不夸张欢迎；② 建立离开的正面联想——出门前给一个只有独处时才能得到的超棒零食（如 KONG 冰冻花生酱）；③ 避免离家时的冗长告别仪式和回家时的过度兴奋迎接。严重案例需咨询兽医行为专科。',
          icon: 'fa-heart-crack'
        },
        {
          issue: '换毛期皮肤问题 — 皮屑/红疹/过度搔抓',
          solution: '换毛期代谢旺盛，皮脂腺分泌变化可能引发：① 轻微干燥皮屑——增加 omega-3 摄入（鱼油），使用燕麦成分宠物沐浴露，洗澡水温不超过 38°C，每 2-4 周洗一次即可；② 局部红疹/瘙痒——排查跳蚤、螨虫或真菌（犬小孢子菌）感染，需兽医刮片确诊。家庭环境每周用吸尘器彻底清理，宠物床品 60°C 以上热水清洗杀灭虫卵及过敏原。',
          icon: 'fa-hand-dots'
        }
      ]
    },

    // ---------- 7~12 月龄（占位符） ----------
    7: null, 8: null, 9: null, 10: null, 11: null, 12: null
  }
};

// =====================================================================
// 二、数据访问工具函数
// =====================================================================

/**
 * 根据宠物类型、月龄与肠胃状态获取对应的展示数据
 * 若 MOCK_DATA 中该月龄为 null 或无数据，自动回退到占位符数据
 *
 * @param {string} type  - 'cat' | 'dog'
 * @param {number} month - 月龄 (0-12)
 * @param {boolean} hasSensitiveStomach - 是否有肠胃敏感
 * @returns {object} { timeline, recipes, troubleshooting }
 */
function getPetContent(type, month, hasSensitiveStomach) {
  // 确保月龄在合法范围内
  var safeMonth = Math.min(Math.max(parseInt(month, 10) || 1, 1), 12);

  // 尝试从数据字典中获取该月龄的详细数据
  var monthData = (MOCK_DATA[type] && MOCK_DATA[type][safeMonth]) || null;

  // 若该月龄无数据（null 或不存在），使用占位符生成器
  if (!monthData) {
    return generatePlaceholder(type, safeMonth);
  }

  // 克隆数据对象，避免修改原始字典
  var data = {
    timeline: monthData.timeline.slice(),
    recipes: {
      normal: monthData.recipes.normal.slice(),
      sensitive: monthData.recipes.sensitive.slice()
    },
    troubleshooting: monthData.troubleshooting.slice()
  };

  return data;
}


// =====================================================================
// 三、DOM 元素引用（集中管理，避免全局散落）
// =====================================================================
var els = {
  // 表单相关
  petForm:          document.getElementById('petForm'),
  petName:          document.getElementById('petName'),
  petTypeRadios:    document.getElementsByName('petType'),
  petAge:           document.getElementById('petAge'),
  sensitiveStomach: document.getElementById('sensitiveStomach'),

  // 切换器相关
  petSwitcher: document.getElementById('petSwitcher'),
  deletePetBtn: document.getElementById('deletePetBtn'),

  // 内容展示相关
  contentCard:     document.getElementById('contentCard'),
  emptyState:      document.getElementById('emptyState'),
  petInfoHeader:   document.getElementById('petInfoHeader'),
  tabNav:          document.getElementById('tabNav'),
  tabContent:      document.getElementById('tabContent'),
  tabBtns:         document.querySelectorAll('.tab-btn')
};


// =====================================================================
// 四、LocalStorage 管理（数组对象的持久化存储）
// =====================================================================

/** LocalStorage 键名 */
var STORAGE_KEY = 'petHealthPets';

/**
 * 从 LocalStorage 加载所有宠物档案
 * 若数据不存在或解析失败，返回空数组并清除异常数据
 * @returns {Array<object>} 宠物对象数组
 */
function loadPets() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    var parsed = JSON.parse(raw);
    // 验证数据结构是否为数组
    if (!Array.isArray(parsed)) {
      localStorage.removeItem(STORAGE_KEY);
      return [];
    }
    return parsed;
  } catch (err) {
    // 数据损坏时静默清除
    console.warn('LocalStorage 数据解析失败，已重置。', err);
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

/**
 * 将宠物数组保存至 LocalStorage
 * @param {Array<object>} pets - 宠物对象数组
 */
function savePets(pets) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pets));
  } catch (err) {
    // 存储空间已满或写入失败
    alert('保存失败：浏览器存储空间不足，请清理部分数据后重试。');
    console.error('LocalStorage 写入失败:', err);
  }
}

/**
 * 新增一只宠物到档案列表
 * 追加完成后自动保存并刷新 UI
 * @param {object} pet - { name, type, age, sensitiveStomach }
 */
function addPet(pet) {
  var pets = loadPets();
  pets.push(pet);
  savePets(pets);

  // 刷新下拉菜单
  renderSwitcher();

  // 自动切换到新添加的宠物（最后一个）
  var newIndex = pets.length - 1;
  els.petSwitcher.selectedIndex = newIndex + 1; // +1 因为 option[0] 是提示语
  switchToPet(newIndex);
}

/**
 * 根据索引删除宠物档案
 * @param {number} index - 在 pets 数组中的索引
 */
function deletePetByIndex(index) {
  var pets = loadPets();
  if (index < 0 || index >= pets.length) {
    return;
  }

  // 二次确认（防止误删）
  var petName = pets[index].name;
  var confirmed = confirm('确定要删除「' + petName + '」的守护档案吗？\n\n此操作不可恢复。');
  if (!confirmed) {
    return;
  }

  // 从数组中移除
  pets.splice(index, 1);
  savePets(pets);

  // 刷新下拉菜单
  renderSwitcher();

  // 重置到第一只宠物或空状态
  if (pets.length > 0) {
    els.petSwitcher.selectedIndex = 1; // 选中第一个
    switchToPet(0);
  } else {
    els.petSwitcher.selectedIndex = 0;
    toggleEmptyState(true);
  }
}


// =====================================================================
// 五、渲染引擎
// =====================================================================

/**
 * 渲染下拉切换菜单
 * 根据 LocalStorage 中的宠物数组动态生成 <option> 元素
 */
function renderSwitcher() {
  var pets = loadPets();
  var switcher = els.petSwitcher;

  // 清空现有选项，保留第一条提示语
  switcher.innerHTML = '';

  if (pets.length === 0) {
    // 无宠物时显示提示语占位
    var emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '-- 请先创建你的毛孩档案 --';
    switcher.appendChild(emptyOpt);
  } else {
    // 为每只宠物生成一个选项
    pets.forEach(function (pet, index) {
      var opt = document.createElement('option');
      opt.value = index; // 使用数组索引作为 value
      var typeIcon = pet.type === 'cat' ? '🐱' : '🐶';
      var sensitiveMark = pet.sensitiveStomach ? ' 🔸' : '';
      opt.textContent = typeIcon + ' ' + pet.name + ' (' + pet.age + '月龄)' + sensitiveMark;
      switcher.appendChild(opt);
    });
  }
}

/**
 * 切换到指定索引的宠物并渲染其全部展示内容
 *
 * 【核心流程】
 * 1. 从 LocalStorage 读取宠物数据
 * 2. 根据宠物类型+月龄调用 getPetContent 获取内容
 * 3. 渲染宠物信息头部
 * 4. 渲染 Tab 面板（默认激活第一个 Tab："成长关卡"）
 * 5. 控制空状态/内容区的显隐切换
 *
 * @param {number} index - 宠物在数组中的索引
 */
function switchToPet(index) {
  var pets = loadPets();

  // 索引越界保护
  if (index < 0 || index >= pets.length) {
    toggleEmptyState(true);
    return;
  }

  var pet = pets[index];
  var content = getPetContent(pet.type, pet.age, pet.sensitiveStomach);

  // 渲染宠物信息头部
  renderPetInfoHeader(pet);

  // 渲染三个 Tab 面板的内容（一次性构建并注入 DOM）
  renderAllTabs(content.timeline, content.recipes, pet.sensitiveStomach, content.troubleshooting);

  // 重置 Tab 为第一个（成长关卡）
  resetTabs();

  // 显示内容卡片，隐藏空状态
  toggleEmptyState(false);

  // 更新删除按钮状态
  els.deletePetBtn.disabled = false;
}

/**
 * 渲染宠物信息头部（头像、名字、类型标签、月龄标签、肠胃标签）
 * @param {object} pet - { name, type, age, sensitiveStomach }
 */
function renderPetInfoHeader(pet) {
  var isCat = pet.type === 'cat';
  var avatarClass = isCat ? 'cat' : 'dog';
  var avatarIcon = isCat ? 'fa-cat' : 'fa-dog';
  var typeLabel = isCat ? '猫咪' : '狗狗';
  var typeBadgeClass = isCat ? 'type-cat' : 'type-dog';

  var sensitiveBadgeHTML = '';
  if (pet.sensitiveStomach) {
    sensitiveBadgeHTML = '<span class="pet-badge sensitive-badge">'
      + '<i class="fa-solid fa-heart-circle-exclamation"></i> 肠胃敏感</span>';
  }

  els.petInfoHeader.innerHTML =
    '<div class="pet-avatar ' + avatarClass + '">'
    + '<i class="fa-solid ' + avatarIcon + ' pet-avatar-icon"></i>'
    + '</div>'
    + '<div class="pet-info-details">'
    + '<div class="pet-info-name">'
    + '<span>' + escapeHTML(pet.name) + '</span>'
    + '</div>'
    + '<div class="pet-info-meta">'
    + '<span class="pet-badge ' + typeBadgeClass + '">'
    + '<i class="fa-solid ' + avatarIcon + '"></i> ' + typeLabel
    + '</span>'
    + '<span class="pet-badge age-badge">'
    + '<i class="fa-solid fa-cake-candles"></i> ' + pet.age + ' 月龄'
    + '</span>'
    + sensitiveBadgeHTML
    + '</div>'
    + '</div>';
}

/**
 * 渲染"成长关卡"Tab 面板
 * @param {Array} timelineItems - [{ title, description, icon }]
 */
function renderTimelineTab(timelineItems) {
  var html = '<div class="tab-panel active" data-panel="timeline">';

  if (timelineItems.length === 0) {
    html += '<p class="empty-desc">暂无该月龄的成长关卡数据</p>';
  } else {
    html += '<div class="entry-list">';
    timelineItems.forEach(function (item) {
      html +=
        '<div class="entry-item">'
        + '<div class="entry-icon-wrap timeline">'
        + '<i class="fa-solid ' + escapeHTML(item.icon) + ' entry-icon"></i>'
        + '</div>'
        + '<div class="entry-body">'
        + '<div class="entry-title">' + escapeHTML(item.title) + '</div>'
        + '<div class="entry-desc">' + escapeHTML(item.description) + '</div>'
        + '</div>'
        + '</div>';
    });
    html += '</div>';
  }

  html += '</div>';

  // 同时渲染其他面板以保持结构
  // （后续由 renderRecipesTab / renderTroubleshootingTab 补充）
}

/**
 * 渲染"食谱推荐"Tab 面板
 * @param {object} recipes - { normal: Array, sensitive: Array }
 * @param {boolean} hasSensitive - 是否有肠胃敏感
 */
function renderRecipesTab(recipes, hasSensitive) {
  var html = '<div class="tab-panel" data-panel="recipes">';

  if (hasSensitive) {
    // 肠胃敏感宠物：显示敏感提示 + 低敏食谱
    html +=
      '<div class="sensitive-notice">'
      + '<i class="fa-solid fa-heart-circle-exclamation"></i>'
      + '<span>此毛孩标记为<strong>肠胃敏感</strong>，以下推荐为专属低敏食谱，请谨慎添加新食材。</span>'
      + '</div>';

    html += '<div class="recipe-section-label">'
      + '<i class="fa-solid fa-shield"></i> 低敏专属食谱</div>';

    html += '<div class="entry-list">';
    recipes.sensitive.forEach(function (item) {
      html += buildRecipeEntry(item);
    });
    html += '</div>';
  } else {
    // 正常宠物：显示常规食谱
    html += '<div class="entry-list">';
    recipes.normal.forEach(function (item) {
      html += buildRecipeEntry(item);
    });
    html += '</div>';
  }

  html += '</div>';
}

/**
 * 构建单个食谱条目 HTML
 * @param {object} item - { name, description, icon, meta }
 * @returns {string} HTML 字符串
 */
function buildRecipeEntry(item) {
  var metaHTML = '';
  if (item.meta) {
    metaHTML = '<div class="entry-meta">'
      + '<i class="fa-solid fa-circle-info"></i> ' + escapeHTML(item.meta)
      + '</div>';
  }

  return '<div class="entry-item">'
    + '<div class="entry-icon-wrap recipe">'
    + '<i class="fa-solid ' + escapeHTML(item.icon) + ' entry-icon"></i>'
    + '</div>'
    + '<div class="entry-body">'
    + '<div class="entry-title">' + escapeHTML(item.name) + '</div>'
    + '<div class="entry-desc">' + escapeHTML(item.description) + '</div>'
    + metaHTML
    + '</div>'
    + '</div>';
}

/**
 * 渲染"异常排雷"Tab 面板
 * @param {Array} troubleshootingItems - [{ issue, solution, icon }]
 */
function renderTroubleshootingTab(troubleshootingItems) {
  var html = '<div class="tab-panel" data-panel="troubleshooting">';

  if (troubleshootingItems.length === 0) {
    html += '<p class="empty-desc">暂无该月龄的异常排雷数据</p>';
  } else {
    html += '<div class="entry-list">';
    troubleshootingItems.forEach(function (item) {
      html +=
        '<div class="entry-item">'
        + '<div class="entry-icon-wrap troubleshoot">'
        + '<i class="fa-solid ' + escapeHTML(item.icon) + ' entry-icon"></i>'
        + '</div>'
        + '<div class="entry-body">'
        + '<div class="entry-title">⚠️ ' + escapeHTML(item.issue) + '</div>'
        + '<div class="entry-desc"><strong>解决方案：</strong>' + escapeHTML(item.solution) + '</div>'
        + '</div>'
        + '</div>';
    });
    html += '</div>';
  }

  html += '</div>';
}

/**
 * 将 timeline、recipes、troubleshooting 全部渲染到 tabContent 中
 * 这是一个批量渲染函数，在一次调用中构建所有三个面板的 HTML
 * @param {Array}  timelineItems
 * @param {object} recipes
 * @param {boolean} hasSensitive
 * @param {Array}  troubleshootingItems
 */
function renderAllTabs(timelineItems, recipes, hasSensitive, troubleshootingItems) {
  var html = '';

  // --- 面板 1：成长关卡 ---
  html += '<div class="tab-panel active" data-panel="timeline">';
  if (timelineItems.length === 0) {
    html += '<p class="empty-desc">暂无该月龄的成长关卡数据</p>';
  } else {
    html += '<div class="entry-list">';
    timelineItems.forEach(function (item) {
      html += buildTimelineEntry(item);
    });
    html += '</div>';
  }
  html += '</div>';

  // --- 面板 2：食谱推荐 ---
  html += '<div class="tab-panel" data-panel="recipes">';
  if (hasSensitive) {
    html +=
      '<div class="sensitive-notice">'
      + '<i class="fa-solid fa-heart-circle-exclamation"></i>'
      + '<span>此毛孩标记为<strong>肠胃敏感</strong>，以下推荐为专属低敏食谱，请谨慎添加新食材。</span>'
      + '</div>';
    html += '<div class="recipe-section-label">'
      + '<i class="fa-solid fa-shield"></i> 低敏专属食谱</div>';
    html += '<div class="entry-list">';
    recipes.sensitive.forEach(function (item) {
      html += buildRecipeEntry(item);
    });
    html += '</div>';
  } else {
    html += '<div class="entry-list">';
    recipes.normal.forEach(function (item) {
      html += buildRecipeEntry(item);
    });
    html += '</div>';
  }
  html += '</div>';

  // --- 面板 3：异常排雷 ---
  html += '<div class="tab-panel" data-panel="troubleshooting">';
  if (troubleshootingItems.length === 0) {
    html += '<p class="empty-desc">暂无该月龄的异常排雷数据</p>';
  } else {
    html += '<div class="entry-list">';
    troubleshootingItems.forEach(function (item) {
      html += buildTroubleshootingEntry(item);
    });
    html += '</div>';
  }
  html += '</div>';

  els.tabContent.innerHTML = html;
}

/**
 * 构建单个时间线条目
 */
function buildTimelineEntry(item) {
  return '<div class="entry-item">'
    + '<div class="entry-icon-wrap timeline">'
    + '<i class="fa-solid ' + escapeHTML(item.icon) + ' entry-icon"></i>'
    + '</div>'
    + '<div class="entry-body">'
    + '<div class="entry-title">' + escapeHTML(item.title) + '</div>'
    + '<div class="entry-desc">' + escapeHTML(item.description) + '</div>'
    + '</div>'
    + '</div>';
}

/**
 * 构建单个异常排雷条目
 */
function buildTroubleshootingEntry(item) {
  return '<div class="entry-item">'
    + '<div class="entry-icon-wrap troubleshoot">'
    + '<i class="fa-solid ' + escapeHTML(item.icon) + ' entry-icon"></i>'
    + '</div>'
    + '<div class="entry-body">'
    + '<div class="entry-title">⚠️ ' + escapeHTML(item.issue) + '</div>'
    + '<div class="entry-desc"><strong>解决方案：</strong>' + escapeHTML(item.solution) + '</div>'
    + '</div>'
    + '</div>';
}

/**
 * 重置所有 Tab 为第一个 Tab 激活状态
 */
function resetTabs() {
  // 重置 Tab 按钮
  var allBtns = document.querySelectorAll('.tab-btn');
  allBtns.forEach(function (btn, i) {
    if (i === 0) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // 重置 Tab 面板
  var allPanels = els.tabContent.querySelectorAll('.tab-panel');
  allPanels.forEach(function (panel, i) {
    if (i === 0) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });
}

/**
 * 切换空状态与内容卡片的显示/隐藏
 * @param {boolean} isEmpty - true 显示空状态；false 显示内容
 */
function toggleEmptyState(isEmpty) {
  if (isEmpty) {
    els.contentCard.style.display = 'none';
    els.emptyState.style.display = '';
    els.deletePetBtn.disabled = true;
  } else {
    els.contentCard.style.display = '';
    els.emptyState.style.display = 'none';
    els.deletePetBtn.disabled = false;
  }
}


// =====================================================================
// 六、安全工具函数
// =====================================================================

/**
 * 转义 HTML 特殊字符，防止 XSS
 * @param {string} str - 原始字符串
 * @returns {string} 转义后的安全字符串
 */
function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


// =====================================================================
// 七、事件处理
// =====================================================================

/**
 * 处理表单提交 — 创建新宠物档案
 *
 * 【数据流】
 * 1. 阻止默认表单提交行为
 * 2. 读取并验证各字段值
 * 3. 构造 pet 对象
 * 4. 调用 addPet() → 追加到数组 → 写入 LocalStorage → 刷新 UI
 * 5. 重置表单以便继续添加
 *
 * @param {Event} e - submit 事件对象
 */
function handleFormSubmit(e) {
  e.preventDefault();

  // --- 读取表单字段 ---
  var name = els.petName.value.trim();

  // 获取选中的宠物类型（radio 组）
  var type = 'cat'; // 默认猫
  for (var i = 0; i < els.petTypeRadios.length; i++) {
    if (els.petTypeRadios[i].checked) {
      type = els.petTypeRadios[i].value;
      break;
    }
  }

  var age = parseInt(els.petAge.value, 10);
  var sensitiveStomach = els.sensitiveStomach.checked;

  // --- 表单验证 ---
  if (!name) {
    alert('请给你的毛孩取一个名字吧！');
    els.petName.focus();
    return;
  }

  if (isNaN(age) || age < 1 || age > 12) {
    alert('请输入 1~12 之间的月龄哦！');
    els.petAge.focus();
    return;
  }

  // --- 构造宠物对象并添加到数组 ---
  var pet = {
    name: name,
    type: type,
    age: age,
    sensitiveStomach: sensitiveStomach
  };

  // addPet 内部负责：读取数组 → push → 保存 → 刷新下拉 → 切换视图
  addPet(pet);

  // --- 重置表单 ---
  els.petForm.reset();
  // 重置后重新选中猫咪（默认值）
  if (els.petTypeRadios.length > 0) {
    els.petTypeRadios[0].checked = true;
  }
  els.petName.focus();
}

/**
 * 处理下拉菜单切换 — 同步渲染对应宠物的内容
 *
 * 【核心交互逻辑】
 * 下拉菜单的 value 是宠物在 localStorage 数组中的索引。
 * 切换时调用 switchToPet(index) 完成全量内容同步更新。
 *
 * @param {Event} e - change 事件对象
 */
function handleSwitcherChange(e) {
  var index = parseInt(e.target.value, 10);

  // 若选择了占位提示语（value=""），不切换
  if (isNaN(index) || e.target.value === '') {
    toggleEmptyState(true);
    return;
  }

  switchToPet(index);
}

/**
 * 处理 Tab 按钮点击 — 切换 Tab 面板
 * 使用事件委托，在 tabNav 上监听
 *
 * @param {Event} e - click 事件对象
 */
function handleTabClick(e) {
  // 找到最近的 .tab-btn（事件委托）
  var btn = e.target.closest('.tab-btn');
  if (!btn) return;

  var targetTab = btn.getAttribute('data-tab');
  if (!targetTab) return;

  // 更新按钮激活状态
  var allBtns = els.tabNav.querySelectorAll('.tab-btn');
  allBtns.forEach(function (b) {
    b.classList.remove('active');
  });
  btn.classList.add('active');

  // 更新面板激活状态
  var allPanels = els.tabContent.querySelectorAll('.tab-panel');
  allPanels.forEach(function (panel) {
    if (panel.getAttribute('data-panel') === targetTab) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });
}

/**
 * 处理删除当前宠物
 */
function handleDeletePet() {
  var pets = loadPets();
  if (pets.length === 0) {
    alert('当前没有可删除的档案。');
    return;
  }

  // 获取当前下拉菜单中选中的索引
  var selectedIndex = parseInt(els.petSwitcher.value, 10);
  if (isNaN(selectedIndex) || selectedIndex < 0 || selectedIndex >= pets.length) {
    // 如果当前没有有效选择，默认删除最后一个
    selectedIndex = pets.length - 1;
  }

  deletePetByIndex(selectedIndex);
}


// =====================================================================
// 八、应用初始化
// =====================================================================

/**
 * 页面初始化入口
 *
 * 【初始化流程】
 * 1. 从 LocalStorage 加载宠物数据
 * 2. 渲染下拉切换菜单
 * 3. 若有数据 → 默认选中第一只宠物并渲染
 * 4. 若无数据 → 显示空状态提示
 */
function init() {
  var pets = loadPets();

  // 渲染下拉菜单（无论是否有宠物）
  renderSwitcher();

  if (pets.length > 0) {
    // 默认选中第一只宠物
    els.petSwitcher.selectedIndex = 1; // option[0] 是提示语
    switchToPet(0);
  } else {
    // 无数据：显示空状态
    toggleEmptyState(true);
    els.petSwitcher.selectedIndex = 0;
  }
}

// =====================================================================
// 九、绑定全局事件监听器
// =====================================================================

// 表单提交 → 创建新宠物
els.petForm.addEventListener('submit', handleFormSubmit);

// 下拉切换 → 同步渲染内容
els.petSwitcher.addEventListener('change', handleSwitcherChange);

// Tab 导航 → 事件委托处理点击
els.tabNav.addEventListener('click', handleTabClick);

// 删除按钮 → 删除当前选中宠物
els.deletePetBtn.addEventListener('click', handleDeletePet);

// DOM 加载完成后执行初始化
document.addEventListener('DOMContentLoaded', init);
