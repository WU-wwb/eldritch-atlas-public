// T-66: Regional/situational variants for repeated enemy encounters (same rules, stats & images).
// T-80: Concise continuation copy for retried mainline task checks (same rules, bonuses & rewards).

const enemyPools = {
  fight: {
    0: [
      {
        body: '潮湿的货棚尽头传来撕纸的脆响。两名穿雨衣的教徒背靠缆桩堵住过道，身后那人正把一页名单搓碎了往排水格栅里塞。',
        next: '货棚过道里那几名教徒仍守在排水格栅前，正试图把剩下的纸页塞进缝里。',
        ok: '堵路的教徒四散逃进雨幕，格栅边还留着几条未冲走的纸屑，仓棚里的动静随之停了下来。',
        fail: '木箱后又闪出一名教徒，迫使你退回棚口。过道里的人仍守在格栅前，没有散开。'
      }
    ],
    1: [
      {
        body: '报馆后巷的印刷机刚停，几名教徒抱着未裁开的清样退进死胡同。领头的借着路灯急着撕毁名册，其余人立刻横向排开堵住巷口。',
        next: '报馆死胡同里的几名教徒仍背靠砖墙堵着巷口，脚边散着未撕完的清样。',
        ok: '教徒丢下残页钻进岔巷，清样散落了一地，总算没叫他们把这批名册全毁掉。',
        fail: '狭巷里闪避不开，你被逼回台阶下。巷内那几人仍背靠砖墙堵着去路。'
      }
    ],
    2: [
      {
        body: '教学楼回廊尽头的煤气灯忽然暗下。几名戴帽的教徒将你拦在石柱之间，靠墙那人蹲在雨水沟旁，正把一叠抄录的名单逐条撕碎。',
        next: '回廊石柱间的教徒尚未退走，靠墙那人仍在雨水沟旁撕扯剩下的名单。',
        ok: '教徒越过矮栏遁入夜色，砖缝里还卡着几截未撕尽的纸条，走廊重新安静下来。',
        fail: '湿滑的石板让人脚下一错，你只得退回廊檐下。石柱后的人影仍旧守在原处。'
      }
    ]
  },
  seafoe: {
    0: [
      {
        body: '码头系缆桩旁响起一阵沉闷的水声。提灯照过去，一个驼背的身影正顺着防波堤往上爬，衣袖贴在泛青的鳞皮上，指缝间连着暗色的蹼。',
        next: '防波堤下的水声还没停，那披着湿衣的驼背身影仍扒着石阶边缘往上攀。',
        ok: '那东西翻下防波堤没入黑水，石阶上只留下一滩腥咸的水渍和几片硬鳞。',
        fail: '你刚退开半步，湿冷的蹼手便从堤沿伸上来扣住衣襟，那东西仍趴在石阶上。'
      }
    ],
    1: [
      {
        body: '雨夜的排水渠盖子被从底下顶开。值夜工人的手电扫过去，一双直勾勾的圆眼正迎着光抬起，湿漉漉的鳃盖在颈侧一开一合。',
        next: '顶开的排水渠盖旁腥气未散，那东西半截湿滑的身子仍探在渠口外。',
        ok: '逼它缩回渠口以后，铁盖边缘粘着几片泛白的鱼鳞，腥味直到天明才散。',
        fail: '渠口溅起浑水，一只滑腻的蹼手顺势攀上小臂。那东西半截身子仍探在渠外。'
      }
    ],
    2: [
      {
        body: '雨夜的石阶下传来拖沓的脚步声。雾气里站着一个披着湿重旧大衣的身影，脚下积着腥臭的水渍，颈侧两排鳃随呼吸急促张合，正逼近亮灯的门廊。',
        next: '门廊外的雾气里仍响着粗重的鳃音，披旧大衣的身影还堵在亮灯的台阶前。',
        ok: '你举灯将它逼退至石墙外，墙头上很快只剩下几道湿滑的抓痕和零星鳞片。',
        fail: '门扇还没来得及合拢，一只湿冷带蹼的手已挤进门缝，那身影仍堵在门廊外。'
      }
    ]
  },
  cultfoe: {
    0: [
      {
        body: '栈桥尽头的汽笛刚响，巡演社的信使便低着头踏上通往客轮的跳板。两名扛行李的脚夫故意错开身位，横堵在栈桥与跳板的衔接处。',
        next: '两名脚夫仍横堵在栈桥与跳板的衔接处，那名信使还停在栏杆旁伺机登船。',
        ok: '船员赶来查票时，信使早已退下跳板混入人群，栈桥栏杆边落着半张盖过戳的票根。',
        fail: '脚夫肩上的木箱猛地一偏，等你稳住身形，两人仍堵在跳板口，信使正停在栏杆旁观望。'
      }
    ],
    1: [
      {
        body: '电车在转角缓缓减速，那名信使攥着半张硬纸票根便要下车。座旁的两名西装客一齐起身，偏偏严丝合缝地堵住了狭长的过道。',
        next: '电车还在慢行，那两名西装客仍卡在狭长的车厢过道里，替信使挡着去路。',
        ok: '售票员吹响哨子时，信使已跳下踏板消失在街口，车厢地板上留着半张盖戳的票根。',
        fail: '车门在眼前砰然撞回，等你抽回胳膊，那两名乘客仍死死卡在过道里挡住视线。'
      }
    ],
    2: [
      {
        body: '礼堂散场的石阶上人头攒动，巡演社的信使把票根塞进袖口，转身便往侧门快步走去。迎面两名披斗篷的听众停在门框里，恰巧挡住去路。',
        next: '礼堂石阶旁的人群尚未散尽，两名披斗篷的听众仍挡在侧门前掩护信使。',
        ok: '门卫拉开铁门时，信使已仓皇脱身，石阶角上落着半张盖了章的票根。',
        fail: '门扇被人群推得向回一弹，等你绕过门槛，那两人仍挡在石阶侧门前，信使正贴着墙根张望。'
      }
    ]
  },
  gatefoe: {
    0: [
      {
        body: '货栈二楼的档案室门刚推开，地板上便多出一排沉重的凹印。靠窗那只木箱无声地往后挪了半尺，紧接着是第二只，仿佛有庞然大物正贴着墙根挤过来。',
        next: '档案室地板上的沉重凹印仍在往里推进，倾斜的木架后压迫感还未散去。',
        ok: '地板上的凹印一路退到窗边便没了踪影，工人试着扶起木箱，才发现底座已被压裂。',
        fail: '一叠货单在半空骤然掀翻，靠墙的木架斜倾下来，逼得你退回门边，屋里的重压仍未散去。'
      }
    ],
    1: [
      {
        body: '夜间资料室的玻璃门外，里头忽传来木椅刮过地板的刺耳声响。借着走廊灯光望进去，长桌旁的椅子正一张接一张向后退开，像是有什么看不见的东西在穿行。',
        next: '资料室里的木椅还在接连向后刮退，无形的重物仍堵在玻璃门内侧。',
        ok: '刺耳的刮擦声一路退向走廊尽头，值班员推门扶起椅子，才发觉铁腿已经弯成了弧形。',
        fail: '散落的报页骤然贴成一片，在门玻璃后勾勒出弓背的轮廓，迎面撞向门框，迫使你后退一步。'
      }
    ],
    2: [
      {
        body: '书库深处那排书架微微震颤起来。管理员刚举起提灯，灰尘便顺着地砖接连塌出一行深陷的足印，正笔直朝存放孤本的长桌逼近。',
        next: '书库地砖上的深陷足印还没停下，无形的重压正贴着倒下的木梯继续逼近。',
        ok: '足印越过门槛便骤然消失，地砖旁留下几册被无形重物挤弯了封皮的旧书。',
        fail: '侧旁的木梯无风自倒，散开的书页在灯影里聚作一团暗影，逼得你退回书架外侧。'
      }
    ]
  }
}

export const taskContinuations = {
  sea1: '煤栈的装船工人换了新的一班。账房柜台上仍压着那份赊煤收据，以及印着悉尼回信地址的账单。',
  sea2: '书桌上仍摊着那包按邮戳排好的信件。几封只写着「上星期」的来信被单独挑了出来，旁边叠着教授的回信底稿。',
  sea3: '入夜以后，西街三楼的旧房间仍空着。房东在楼下递来钥匙，说那水手退房后每晚都会回来敲门。',
  sea4: '浓雾里，先前画在齐胸处的粉笔白圈如今高悬在石墙上方。船员们重新系好绳索，准备再次拐过墙角探路。',
  cult1: '印刷所后门的钥匙仍留在房东手里。夜里十一点一过，机器的震动又透过楼板传上来，账册还锁在铺内。',
  cult2: '修复室的放映机仍替调查队留着，那两块嵌在眼孔里的玻璃片收在灯箱旁，其中一块边缘已崩了一角。',
  cult3: '第一只木箱已经离港，上海海关柜上仍压着这批器材的货票与两张提货凭据，验货员正等调查队再核去向。',
  cult4: '礼堂后台那块撬起的石板仍卡在两根横梁之间。木匠备好撬棍守在一旁，台板底下不时漏出台下听众的说话声。',
  gate1: '案灯前仍摊着那两部字序颠倒的刻本。前任馆长留下的便笺半截粘在书脊里，旁注尚待继续比对。',
  gate2: '值夜员已按约定的时限重新支起望远镜，准备补拍新底片。先前那张漏记曝光时间的底片仍压在星图旁。',
  gate3: '那根缝着号码的测绳仍垂在墙洞口，先前提进洞里的绳头却反绕在众人身后。领队握着粉笔，正等重新核对十号结。',
  gate4: '两片毛玻璃仍架在灯座上，街角旧书铺的招牌尚能辨认，隔壁门牌的数字却仍被雨影搅得模糊。',
  gateLondon: '门底仍往台阶上渗着雨水，新换的长橡木撑条已斜抵在门楣下。木匠扶稳木料，正等照着图纸重定下钉的位置。'
}

export function pickEnemyVariant(cardId, cityId, s, cities, beforeLogId = null) {
  const pool = enemyPools[cardId]
  if (!pool || !s?.logs) return null
  const prior = s.logs.filter(l =>
    l.type === 'fight' &&
    l.card === cardId &&
    !l.cancelled && !l.wave &&
    (beforeLogId == null || l.id < beforeLogId)
  )
  if (!prior.length) return null
  const local = prior.filter(l => l.city === cityId)
  const first = local[local.findLastIndex(l => l.kind === 'success') + 1]
  // Keep the original setting on follow-up attacks, including after a teammate takes over.
  if (first && prior[0].id >= (first.storyBefore ?? first.id)) {
    return {continuing: true}
  }
  const type = cities[cityId]?.type ?? 0
  const variant = (pool[type] || pool[0])[0]
  return first ? {...variant, continuing: true} : variant
}

export function encounterProse(variant, body, continuation, repeat = false) {
  if (variant?.continuing) return variant.next ?? continuation
  return repeat ? continuation : variant?.body ?? body
}

export function taskRetryState(cardId, s, me, stamp, roles, cities, before = Infinity) {
  if (!taskContinuations[cardId] || !s?.logs) return null
  const fails = s.logs.filter(l => l.id < before && l.type === 'task' && l.card === cardId && l.kind === 'danger' && !l.cancelled)
  if (!fails.length) return null
  const last = fails.at(-1)
  const sameActor = last.actor === me
  const who = sameActor ? '你' : (roles[s.players[last.actor]?.role]?.name || '队友')
  const where = cities[last.city]?.name || ''
  const loss = last.sanLoss ?? (last.text?.includes('理智 −1') ? 1 : 0)
  const detail = [loss && '理智 −'+loss, last.dose].filter(Boolean).join('，')
  const summary = stamp(last.at)+' · '+who+'在'+where+'的调查未果'+(detail?'，'+detail:'')+'。'
  return {
    count: fails.length,
    last,
    sameActor,
    summary,
    text: taskContinuations[cardId]
  }
}
