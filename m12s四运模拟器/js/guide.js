/* 四运机制图鉴：内容依据 MMW 攻略视频（本体四运 · 盗火改）及简介所附攻略文档整理。 */
(function () {
  "use strict";
  const TABS = [
    ["flow", "九步流程"],
    ["skills", "技能与效果"],
    ["positions", "站位速查"],
    ["macros", "口诀 · 宏 · 来源"],
  ];
  const FLOW = [
    { n: "01", world: "green", title: "模仿细胞 · 观察红灵 → 两道选择题", tag: "记忆①", body: `<p>绿世界开场。Boss 在<b>正点 A/B/C/D（上右下左）</b>或<b>斜点 1/2/3/4（四个角）</b>召唤八只玩家「伪人」，四个一批，只有两种顺序：<b>正点先出</b>或<b>斜点先出</b>。模拟器不再弹出开场对照图；场地直接以<b>高饱和红色灵体、红色光晕与警示环</b>高亮第一批四只，隐去后再高亮第二批。</p><ul><li><b>第一题·记忆顺序</b>：两批都消失后，凭记忆选出本局哪一组先出；答错会回看本关。</li><li><b>第二题·找到自己</b>：八只红灵与连线重新显现，顺着连向你的金色虚线，选出自己的伪人在哪个点。答对后角色会自动预站位。</li><li>刷新先后决定最后两轮<b>时空重现</b>谁先判定：先出现的那组先复读，第二轮必相反。</li><li><b>A/B/3/4 → 接分摊线；C/D/1/2 → 接大圈线</b>。红色伪人的位置决定它存储的技能类型。</li><li>模拟器全程为选择题：先看高亮提示，再选正确安全区 / 正确站位；不再用键盘或鼠标移动角色。</li></ul>` },
    { n: "02", world: "blue", title: "心象投影 → 力量喷涌 + 蛇踢", tag: "记忆②", body: `<p>切到蓝世界，场上先出现三个分身：A 点与 C 点各一只<b>力量喷涌</b>，C 点靠场中一只固定放<b>蛇踢</b>。此时只有橙色预兆，不判定。</p><ul><li><b>力量喷涌的真正范围</b>：每只分身朝相反方向各喷一个 90° 扇形。若该分身是<b>上下刀</b>，橙色扇形在它的<b>正上方与正下方</b>；若是<b>左右刀</b>，橙色扇形在它的<b>正左方与正右方</b>。A、C 中必有一只上下、一只左右，所以场上有四片对顶扇形互相叠合。</li><li><b>蛇踢</b>：中央一整块橙色圆形钢铁，必须避开。</li><li><b>A 放上下刀</b>：A 竖喷、C 横喷；未被橙色覆盖的暗色安全口袋在 <b>1、4 点方向上方</b>（“14点上安全”）。</li><li><b>C 放上下刀</b>：C 竖喷、A 横喷；暗色安全口袋在 <b>2、3 点方向下方外侧</b>（“23外躲钢铁”）。</li><li>同时记住是谁在放上下刀——它决定第 ⑥ 步之后的安全法则。模拟器的橙色画面与命中判定使用同一套扇形几何。</li></ul>` },
    { n: "03", world: "green", title: "自我复制 · 八分身接线", tag: "记忆③", body: `<p>回绿世界，8 个 Boss 分身各带一根线，外圈交替显示<b>分摊（金色四瓣）</b>与<b>大圈（黑紫圆球）</b>。靠近正确分身截线；锁定后只记「我接了几点线」，可以忘掉自己的伪人点位。</p><ul><li><b>伪人在 A/B/3/4</b>：在与自己同色的那对点位里，接放<b>分摊</b>的那只。</li><li><b>伪人在 C/D/1/2</b>：在同色对里，接放<b>大圈</b>的那只。</li><li>同色对：<b>A–1、B–2、C–3、D–4</b>。连线只有两种图景：<b>正点分摊</b>（A/B/C/D 分摊，1/2/3/4 大圈）或<b>斜点分摊</b>（反过来）。记住是哪一种。</li></ul>` },
    { n: "04", world: "blue", title: "剑击组合落地 · 林德布鲁姆陨石 · 境中奇奥", tag: "记忆④", body: `<p>蓝世界重现：先按记忆②躲开力量喷涌与蛇踢。随后全屏陨石把场地分成东西两座圆台：<b>MT 组（MT/H1/D1/D3）去 D 方向西侧，ST 组（ST/H2/D2/D4）去 B 方向东侧</b>。每座平台四座塔，相对位置相同。</p><ul><li>塔布局：<b>上左风塔（光风雷，三属性）／上右土塔（单属性）／下左火塔（单属性）／下右暗塔（光暗雷，三属性）</b>。</li><li><b>境中奇奥</b>随机点 4TN 或 4DPS，给小范围伤害并附<b>光属性易伤</b>：被点光者只能踩单属性火/土塔，未被点光者去三属性风/暗塔。</li><li>按固定预站位分散。若被点光且预站位在三属性塔，就与同列搭档<b>横向换位</b>：MT↔D1、H1↔D3、ST↔D2、H2↔D4。其余人不换。此时只记最终塔位，塔不会立刻判定。</li></ul>` },
    { n: "05", world: "green", title: "自我复制 · 四轮分摊与大圈", tag: "记忆③", body: `<p>回绿世界，八个被接线的分身按固定顺序判定：<b>A·C → 1·3 → B·D → 2·4</b>。每轮两只同类型：正点分摊时就是「分摊 → 1·3 大圈 → 分摊 → 2·4 大圈」；斜点分摊时「A·C 大圈 → 分摊 → B·D 大圈 → 分摊」。</p><ul><li>用接到的线给自己命名。接 <b>A/1/B/2</b> 点线的人属右半场 A1B2，在 <b>1 点附近</b>集合；接 <b>C/3/D/4</b> 点线的人属左半场 C3D4，在 <b>4 点附近</b>集合。</li><li><b>分摊轮</b>：八人全部去各自半场的 1 / 4 点附近，四人一组分摊。</li><li><b>大圈轮</b>：只有接到本轮两个点线的大圈持有者离开人群，右半场去 <b>2 点外</b>、左半场去 <b>3 点外</b>贴边放圈；其余人留在 1 / 4 点。</li><li>只有大圈持有者需要记轮次；分摊持有者始终在分摊点等待。大圈玩家放完回来时分摊者可以前迎一步，确保四人吃到分摊。</li></ul>` },
    { n: "06", world: "blue", title: "落塔 · 八塔效果 · 远近震雷引导", tag: "记忆④⑤", body: `<p>立刻切回蓝世界，所有人冲回最终塔位踩塔。塔立刻结算各自效果，随后处理两种雷属性扇形，同时观察黑洞。</p><ul><li><b>火塔</b>：踩后获【热病】，数秒内不能移动（仍可输出），动即反噬。</li><li><b>土塔</b>：踩后立刻离开原地，延迟石笋会砸在塔位。</li><li><b>风塔</b>：获得【远】雷并被击飞到<b>对面平台靠 BOSS 目标圈</b>处，在那里引导最远玩家的扇形。</li><li><b>暗塔</b>：获得【近】雷与可驱散的死亡宣告，激光要朝场外诱导；治疗从前往后/从后往前驱散，自己也可能被风塔吹走。随后靠近 BOSS 站到己方平台内侧。</li><li><b>火/土塔的人不看塔，看站位</b>：远程（H1/H2/D3/D4）去己方平台<b>外侧</b>；近战（MT/ST/D1/D2）去己方平台<b>靠 BOSS 内侧</b>。风塔远雷、暗塔近雷分别朝最远/最近的玩家放 30° <b>林德布鲁姆震雷</b>，自己还会单独受伤、不能吃扇形。</li><li>塔结算后<b>空间裂断</b>：黑洞吞走 A/C 中一只扇形分身。记下被吸收的是上下刀还是左右刀，以及剩下的扇形分身飞去 D 还是 B 平台。</li></ul>` },
    { n: "07", world: "green", title: "时空重现 · 第一轮", tag: "记忆①", body: `<p>回绿世界，<b>先刷新</b>的四只伪人先复读存储的技能：其中 AB34 位置的两只放分摊，CD12 位置的两只放需要躲避的大圈。去对应正/斜点外侧集合。</p><ul><li><b>先正点</b>：第一轮 MT 组去 <b>A 点外侧</b>、ST 组去 <b>B 点外侧</b>；C、D 的大圈同时炸开。</li><li><b>先斜点</b>：第一轮 MT 组去 <b>4 点外侧</b>、ST 组去 <b>3 点外侧</b>；1、2 的大圈炸开。</li></ul>` },
    { n: "08", world: "blue", title: "蓝世界 · 平台扇形", tag: "记忆④⑤", body: `<p>第一次影子结束后切回蓝世界。剩余两只分身再次施放技能：<b>扇形分身所在平台才是可利用安全区的平台</b>；钢铁分身的平台会被整个覆盖，不能待。</p><ul><li>先到扇形分身飞去的那座平台（<b>D 方向西侧</b>或 <b>B 方向东侧</b>）。</li><li>若<b>上下刀分身被吸收</b>：剩下的扇形是左右刀，面向 BOSS 时站<b>分身的左侧或右侧</b>（左右安全）。</li><li>若<b>上下刀分身没被吸收</b>：剩下的扇形是上下刀，进入中央 <b>BOSS 目标圈内</b>躲避（目标圈安全）。</li></ul>` },
    { n: "09", world: "green", title: "第二轮影子 · 北侧黑洞分身的最终扇形", tag: "记忆①④", body: `<p>最后一次切回绿世界。第二批伪人复读，正斜必定与第一轮相反：</p><ul><li>先正点 → 第二轮 MT 组 <b>4 点外侧</b>、ST 组 <b>3 点外侧</b>；1、2 的大圈炸开。</li><li>先斜点 → 第二轮 MT 组 <b>A 点外侧</b>、ST 组 <b>B 点外侧</b>；C、D 的大圈炸开。</li></ul><p>第二轮结束后，先前被吸入黑洞的分身出现在<b>北侧、固定面向正南</b>，释放最后一次扇形。判断法则与第 ⑧ 步共用记忆④：</p><ul><li><b>上下刀被吸入</b> → <b>两侧安全</b>：站到北侧分身的左、右两翼。</li><li><b>上下刀没被吸入</b> → <b>目标圈安全</b>：进入中央 BOSS 目标圈。</li></ul><p>随后 Boss 本体读条全屏 <b>境中奇梦</b>，四运结束。</p>` },
  ];
  const SKILLS = [
    { color: "#5ff0cf", cat: "四运主轴", name: "境中奇梦", kind: "全屏魔法伤害", body: "四运开场与结束各施放一次的超高伤 AOE。开场进入梦境，结尾金色破梦；结束前注意减伤与团血。" },
    { color: "#5ff0cf", cat: "四运主轴", name: "心象投影", kind: "切换世界 · 共 8 次", body: "把场地在绿世界和蓝世界间切换。前一场地的机制、Buff、预警范围会暂停并隐藏；玩家在两个世界都有未完成机制，记忆负担由此产生。蓝世界的光易伤等状态只是在绿世界隐藏，不会消失。" },
    { color: "#6ee7b7", cat: "绿世界", name: "模仿细胞", kind: "召唤玩家伪人 · 连线 · 先后两批", body: "正点 A/B/C/D 或斜点 1/2/3/4 分两批各刷四只玩家伪人：四个一批先同时出现并连线，隐去后再换另一组四个点。伪人的点位决定它存储的技能类型与接线规则；先刷新的那批在时空重现第一轮先判定。" },
    { color: "#6ee7b7", cat: "绿世界", name: "自我复制（八分身接线）", kind: "四组连线 · 分摊/大圈各四", body: "外圈出现八个带线分身，符号交替为分摊与大圈；全为正点/斜点同色成对。按伪人点位截线后，每名玩家存储一根线，并在四轮判定中承受该线对应的分摊或大圈。" },
    { color: "#6ee7b7", cat: "绿世界", name: "时空重现", kind: "玩家伪人存储技能回放", body: "先刷新的一批先判定，后一批第二轮。AB34 的伪人释放分摊，CD12 的伪人释放大圈。分摊在 A/B/4/3 外侧，对应大圈在另一组点位自行爆炸。" },
    { color: "#6ee7b7", cat: "绿世界", name: "空间裂断", kind: "黑洞吸收 · 转移分身", body: "蓝世界黑洞吸走 A/C 中一个扇形分身，剩下的一只扇形分身与靠场中的钢铁分身分别飞向两座小平台、固定朝南。被吸走的分身最后从北侧被放出再放一次扇形。安全平台以扇形分身落点为准。" },
    { color: "#7cc8ff", cat: "蓝世界", name: "力量喷涌", kind: "每只分身向相反方向各喷一个 90° 扇形", body: "A、C 两点的分身一只放上下刀（正上、正下两片 90° 扇形），另一只放左右刀（正左、正右两片）。橙色为实际伤害范围，四片叠合后留下两块暗色安全口袋：A 上下→上方 1、4 点方向；C 上下→下方 2、3 点方向外侧。" },
    { color: "#7cc8ff", cat: "蓝世界", name: "蛇踢", kind: "圆形钢铁", body: "固定在 C 点靠场中的分身施放，覆盖中央大圆。与力量喷涌组合时，要找的是扇形与中央圆的共同空隙。" },
    { color: "#7cc8ff", cat: "蓝世界", name: "林德布鲁姆陨石", kind: "全屏 AOE + 分断场地", body: "全屏高伤后把场地重置成两座圆形小平台（D 方向西侧、B 方向东侧）。站得太靠外或在平台外会掉落。" },
    { color: "#7cc8ff", cat: "蓝世界", name: "境中奇奥", kind: "点名 4TN 或 4DPS 小范围", body: "对全体坦克治疗或全体输出各降小范围伤害并附光属性易伤。带光易伤者不能踩含光的三属性塔（风塔、暗塔），要换到单属性火/土塔；两组预站位上三属性塔与单属性塔同列，方便与搭档横向换位。" },
    { color: "#ffad66", cat: "八塔效果", name: "火塔 · 热病", kind: "单属性", body: "数秒内不能移动，但可以施放技能。移动会对自己造成高额伤害、伤害降低并被击飞（坦克可能不死，但会乱节奏）。" },
    { color: "#ffad66", cat: "八塔效果", name: "土塔 · 石笋", kind: "单属性", body: "短暂延迟后对塔位造成高额圆形伤害并附伤害降低。踩完必须立刻离开原地。" },
    { color: "#c7a6ff", cat: "八塔效果", name: "暗塔 · 林德布鲁姆昏暗 / 死宣激光", kind: "光 + 暗 + 雷 · 三属性", body: "从塔中心向踩塔者方向射出直线激光，附带可驱散的死亡宣告，9 秒内不驱散即死。踩塔时把激光朝场外引导；治疗注意驱散顺序，自己踩风塔被吹走也要继续处理。" },
    { color: "#c7a6ff", cat: "八塔效果", name: "风塔 · 击退 / 远雷", kind: "光 + 风 + 雷 · 三属性", body: "以塔为中心将玩家向外击退一段长距离，只能落到对面平台；同时赋予【大蛇的魔力：远】，是两处远雷扇形之一。落点靠 BOSS 目标圈更安全，避免距离不够扫到对面风塔。" },
    { color: "#ffd166", cat: "远近雷", name: "林德布鲁姆震雷", kind: "30° 扇形 · 近/远引导", body: "9 秒后【近】标记朝最近玩家、【远】标记朝最远玩家放出 30° 扇形并附魔法易伤；带标记者自身还会单独受到伤害，不能吃扇形。暗塔为近、风塔为远；火土塔选手按近战/远程占位充当吸收目标。站位见图与速查表。" },
  ];
  const MACROS = [
    ["记忆① · 伪人顺序", "先正点：<code>第一次分摊 MT组→A，ST组→B；第二次 MT组→4，ST组→3</code><br>先斜点：两轮正斜对调 —— <code>第一次 MT组→4，ST组→3；第二次 MT组→A，ST组→B</code>"],
    ["记忆② · 蓝刀安全区", "<code>/p 【A】上下刀，14点上安全</code><br><code>/p 【C】上下刀，23外躲钢铁</code><br>同时记住：谁放上下刀。它是否被黑洞吸收决定最终「两侧安全 / 目标圈安全」。"],
    ["记忆③ · 分摊在正点还是斜点", "<code>正点分摊：/p 分摊-13出-分摊-24出</code><br><code>斜点分摊：/p AC出-分摊-BD出-分摊</code><br>“出”= 本轮接该点线的大圈持有者出人群贴边；右半场去2点外、左半场去3点外。"],
    ["记忆④ · 上下刀分身是否进黑洞", "被吸收了：<code>/p 两侧安全</code>　（平台站分身左右；北侧最终分身站左右两翼）<br>没有被吸收：<code>/p 目标圈安全</code>　（平台与北侧最终分身都进中央 BOSS 目标圈）"],
    ["记忆⑤ · 剩下扇形分身去哪", "<code>/p 【D】点安全</code>　或　<code>/p 【B】点安全</code><br>即扇形分身飞往的平台；另一座是钢铁分身的平台，整块会被覆盖。"],
    ["换位搭档", "<code>MT ↔ D1　H1 ↔ D3　ST ↔ D2　H2 ↔ D4</code><br>同色配对：<code>A–1　B–2　C–3　D–4</code>；预站位在三属性塔且被点光才与搭档横移。"],
  ];
  const TOWER_ROWS = [
    ["西 · D方向（MT组）", "H1", "MT", "D3", "D1"],
    ["东 · B方向（ST组）", "D2", "D4", "ST", "H2"],
  ];
  function flowHTML() {
    return `<div class="g-intro"><span>盗火改 · 九步速览</span><p>四运持续约三分钟，本质是<b>两个世界的机制被八次「心象投影」切成碎片交错出现</b>。视频把它拆成九步，其中只有六条需要跨回合记忆的线索。下面按副本真实时间顺序整理。</p></div>
      <div class="g-disclaimer"><b>先确认攻略流派：</b>本模拟器与下列口诀均按 MMW 视频讲解的<b>盗火改</b>整理。野队还有 NO CCHH、灰九式等其他打法，接线、分组与最终分摊位置不同，请勿混用。</div>
      <div class="g-timeline">${FLOW.map((s) => `<article class="g-step"><div class="g-step-rail"><span class="g-no">${s.n}</span></div><div class="g-step-card world-${s.world}"><div class="g-step-head"><h3>${s.title}</h3><em>${s.tag}</em></div>${s.body}</div></article>`).join("")}</div>`;
  }
  function skillsHTML() {
    const cats = [...new Set(SKILLS.map((s) => s.cat))];
    return `<div class="g-intro"><span>技能图鉴 · 名字与效果</span><p>攻略中常把玩家伪人与分身存储的攻击直接叫「分摊线 / 大圈线」。下面同时列出视频与文档里出现的正式技能名、debuff 与玩家俗称，便于对照实战读条。</p></div>
      ${cats.map((c) => `<h3 class="g-cat">${c}</h3><div class="g-skill-grid">${SKILLS.filter((s) => s.cat === c).map((s) => `<article class="g-skill" style="--sc:${s.color}"><h4>${s.name}</h4><em>${s.kind}</em><p>${s.body}</p></article>`).join("")}</div>`).join("")}
      <div class="g-disclaimer"><b>提示：</b>绿色世界的分摊/大圈与蓝色力量喷涌均为攻略常用称呼；不同本地化版本的具体技能译名可能有细微差异，以国服游戏内文本为准。</div>`;
  }
  function positionsHTML() {
    return `<div class="g-intro"><span>站位速查 · 盗火改</span><p>标点约定：<b>4A1</b>，画面上方为北。A 北、B 东、C 南、D 西；1 东北、2 东南、3 西南、4 西北。颜色配对 A–1、B–2、C–3、D–4。</p></div>
      <h3 class="g-cat">八人分组</h3>
      <div class="g-two"><div class="g-box"><h4>开局平台 / 外侧影子集合 <span>固定职能组</span></h4><p><b>MT组</b>：MT · H1 · D1 · D3 → D 方向西侧平台；先正点影子集合 A 外、第二轮 4 外；先斜点第一轮 4 外、第二轮 A 外。</p><p><b>ST组</b>：ST · H2 · D2 · D4 → B 方向东侧平台；先正点第一轮 B 外、第二轮 3 外；先斜点第一轮 3 外、第二轮 B 外。</p></div><div class="g-box"><h4>第⑤步真实分身四连 <span>由接到的线决定，不是职能组</span></h4><p><b>右半场 A1B2</b>：接 A、1、B、2 点线的人 → 分摊在 <b>1 点附近</b>；大圈出人群到 <b>2 点外</b>。</p><p><b>左半场 C3D4</b>：接 C、3、D、4 点线的人 → 分摊在 <b>4 点附近</b>；大圈出人群到 <b>3 点外</b>。</p></div></div>
      <h3 class="g-cat">蓝世界 · 八塔最终站位（境中奇奥后）</h3>
      <p class="g-p">预站位固定，每座平台四塔相对位置相同。<b>上左风塔、上右土塔、下左火塔、下右暗塔</b>。浅金底为三属性塔（被光点的人不能踩），其余为单属性塔。</p>
      <div class="g-table-wrap"><table class="g-table tower-table"><thead><tr><th>平台</th><th>上左 · 风塔<small>光风雷 · 三属性 · 远雷</small></th><th>上右 · 土塔<small>单土 · 石笋</small></th><th>下左 · 火塔<small>单火 · 热病</small></th><th>下右 · 暗塔<small>光暗雷 · 三属性 · 近雷</small></th></tr></thead><tbody>${TOWER_ROWS.map((r) => `<tr><th>${r[0]}</th><td class="triple">${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td class="triple">${r[4]}</td></tr>`).join("")}</tbody></table></div>
      <div class="g-box"><h4>如何换位</h4><p>光属性易伤只会落在 <b>4TN</b> 或 <b>4DPS</b>：若被点光的人预站位在三属性塔，就与同列搭档左右交换；预站位在单属性塔的被点光者不动；没被点光但搭档要换位的人，也跟着换到三属性塔补位。搭档：<code>MT↔D1　H1↔D3　ST↔D2　H2↔D4</code>。</p></div>
      <h3 class="g-cat">塔结算后的远近震雷引导位</h3>
      <div class="g-table-wrap"><table class="g-table"><thead><tr><th>你最终踩的塔</th><th>你的定位</th><th>引导站位（朝向 BOSS）</th></tr></thead><tbody>
      <tr><th>风塔（远雷）</th><td>任意职能</td><td>被击飞到<b>对面平台</b>，站<b>靠 BOSS 目标圈</b>的绿色引导位。</td></tr>
      <tr><th>暗塔（近雷）</th><td>任意职能</td><td>留在己方平台，站到<b>靠近 BOSS 的内侧</b>；踩塔时先把激光朝场外引。</td></tr>
      <tr><th>火塔 / 土塔</th><td>远程（H1/H2/D3/D4）</td><td>站己方平台<b>外侧</b>：西平台外上方、东平台外下方（橙色「火土远程」）。</td></tr>
      <tr><th>火塔 / 土塔</th><td>近战（MT/ST/D1/D2）</td><td>站己方平台<b>靠 BOSS 的内侧</b>（橙色「火土近战」）。</td></tr></tbody></table></div>
      <h3 class="g-cat">第⑤步 · 四轮分摊与大圈</h3>
      <div class="g-table-wrap"><table class="g-table"><thead><tr><th>轮次</th><th>判定点位</th><th>正点分摊时</th><th>斜点分摊时</th></tr></thead><tbody>
      <tr><th>第一轮</th><td>A · C</td><td>分摊：全员到 1 / 4 点</td><td><b>大圈</b>：A→2点外，C→3点外</td></tr>
      <tr><th>第二轮</th><td>1 · 3</td><td><b>大圈</b>：1→2点外，3→3点外</td><td>分摊：全员到 1 / 4 点</td></tr>
      <tr><th>第三轮</th><td>B · D</td><td>分摊：全员到 1 / 4 点</td><td><b>大圈</b>：B→2点外，D→3点外</td></tr>
      <tr><th>第四轮</th><td>2 · 4</td><td><b>大圈</b>：2→2点外，4→3点外</td><td>分摊：全员到 1 / 4 点</td></tr></tbody></table></div>
      <p class="g-p">口诀：<code>分摊-13出-分摊-24出</code>（正点分摊）或 <code>AC出-分摊-BD出-分摊</code>（斜点分摊）。出人群的人总是右半场去右下的2点外，左半场去左下的3点外。</p>
      <h3 class="g-cat">接线目标速查（伪人位置 → 应接点位）</h3>
      <div class="g-table-wrap"><table class="g-table"><thead><tr><th>你的伪人</th><th>同色对</th><th>要接的类型</th><th>正点分摊时去</th><th>斜点分摊时去</th></tr></thead><tbody>
      <tr><td>A（红）</td><td>A / 1</td><td>分摊</td><td>A</td><td>1</td></tr><tr><td>B（黄）</td><td>B / 2</td><td>分摊</td><td>B</td><td>2</td></tr>
      <tr><td>3（蓝）</td><td>C / 3</td><td>分摊</td><td>C</td><td>3</td></tr><tr><td>4（紫）</td><td>D / 4</td><td>分摊</td><td>D</td><td>4</td></tr>
      <tr><td>C（蓝）</td><td>C / 3</td><td>大圈</td><td>3</td><td>C</td></tr><tr><td>D（紫）</td><td>D / 4</td><td>大圈</td><td>4</td><td>D</td></tr>
      <tr><td>1（红）</td><td>A / 1</td><td>大圈</td><td>1</td><td>A</td></tr><tr><td>2（黄）</td><td>B / 2</td><td>大圈</td><td>2</td><td>B</td></tr></tbody></table></div>`;
  }
  function macrosHTML() {
    return `<div class="g-intro"><span>六条记忆 · 宏 · 原始来源</span><p>视频强调：四运的核心难点不是反应，而是<b>需要跨回合保存的信息</b>。野队通常由一人发提示宏记录三组公共信息，个人用默语标记宏记自己的接线与塔位。</p></div>
      <div class="g-macro-grid">${MACROS.map(([h, b]) => `<div class="g-macro"><h4>${h}</h4><p>${b}</p></div>`).join("")}</div>
      <h3 class="g-cat">团队提示宏（示例，可自行改字）</h3>
      <pre class="g-pre">/p 伪人先刷正点，第一次分摊：MT组去A，ST组去B
/p 伪人先刷正点，第二次分摊：MT组去4，ST组去3
/p 【A】上下刀，14点上安全
/p 【C】上下刀，23外躲钢铁
/p 正点分摊：分摊-13出-分摊-24出
/p 斜点分摊：AC出-分摊-BD出-分摊
/p 上下刀分身被吸：两侧安全
/p 上下刀分身没被吸：目标圈安全
/p 【D】点安全　/p 【B】点安全</pre>
      <div class="g-box"><h4>模拟器做了哪些取舍</h4><p>为了让玩家专注「先看特效 → 选对安全区」，本工具把三分钟压缩成九步、十六道选择题：每个环节先播放高亮提示，再让你选出自己的正确安全区、塔位、接线点或处理方法。答对后角色由系统自动跑位，其余七名人机队友同步就位；答错立即解释并允许重做本关。没有血条、仇恨、减伤与读条循环，塔的激光方向、治疗驱散与风塔击飞均按盗火改结论自动化。</p></div>
      <h3 class="g-cat">资料出处</h3>
      <div class="g-sources">
        <a href="https://www.bilibili.com/video/BV18TGE6eExd/?p=2" target="_blank" rel="noopener noreferrer"><b>MMW攻略组 · M12S 攻略详解 P2 本体</b><span>Bilibili · 四运章节 28:34–45:10，本模拟器的主要依据。游戏画面、动画与口诀均出自该视频讲解。</span></a>
        <a href="https://docs.qq.com/doc/DUEVnSkFnU0hqdHRt" target="_blank" rel="noopener noreferrer"><b>M12S 整合文档攻略 · 本体（盗火 & NO CCHH & MDY & 灰九）</b><span>视频简介所附协作攻略。核对九步流程、盗火改接线与站位文字、光易伤换位、塔效果与评论补充。</span></a>
        <a href="https://docs.qq.com/doc/DS0VmaWdZSVpNb3hh" target="_blank" rel="noopener noreferrer"><b>MMW攻略组 M12S 图文攻略 · 后半</b><span>视频简介所附图文版，核对伪人、蓝世界分身、八塔及四运实际时间轴。</span></a>
        <a href="https://docs.qq.com/doc/DS1N0eW9YbXppaUR6" target="_blank" rel="noopener noreferrer"><b>MMW攻略 · M12S 本体四运宏</b><span>视频简介所附四运提示宏，核对六条团队口诀与个人标记。</span></a>
      </div>
      <p class="g-fine">本模拟器是非官方学习工具，与 Square Enix、盛趣游戏及 MMW 攻略组均无隶属关系；最终副本表现以游戏实际为准。</p>`;
  }
  function render(tab) {
    const active = TABS.some((t) => t[0] === tab) ? tab : "flow";
    const body = active === "flow" ? flowHTML() : active === "skills" ? skillsHTML() : active === "positions" ? positionsHTML() : macrosHTML();
    return `<div class="guide-head"><div><div class="modal-kicker">M12S · IDYLLIC DREAM · FIELD MANUAL</div><h2>四运机制图鉴 <small>盗火改</small></h2></div><button class="guide-close" data-action="close-guide" aria-label="关闭图鉴">×</button></div>
      <nav class="guide-tabs" aria-label="图鉴分类">${TABS.map(([id, label]) => `<button class="guide-tab${id === active ? " active" : ""}" data-guide-tab="${id}">${label}</button>`).join("")}<span class="guide-pause-note">图鉴打开时演武自动暂停</span></nav>
      <div class="guide-body">${body}</div>`;
  }
  window.SimGuide = { render };
})();
