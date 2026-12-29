import { chapter, type Lesson, type ScriptTask } from './course'

function lesson(lang: ScriptTask['lang']) {
  return (
    title: string, minutes: number, explanation: string, detail: string, pitfall: string, explore: string,
    code: string, task: string, edit: [string, string], cases: ScriptTask['cases'], types: ScriptTask['types'],
    question: string, options: [string, string, string], answer: number, reason: string,
  ): Omit<Lesson, 'id' | 'chapter' | 'number'> => {
    const solution = code.replace(edit[0], () => edit[1])
    return { title, minutes, explanation, task, code, question, options, answer, reason,
      script: { lang, detail, pitfall, explore, solution, cases, types } }
  }
}
const js = lesson('js')
const ts = lesson('ts')

// Later project lessons reuse the completed stages as editable starter code.
const ticketModel = `type Ticket = { id: string; count: number }`

const countSeats = `type Ledger = readonly Ticket[]
function used(rows: Ledger): number {
  return rows.reduce((sum, row) => sum + row.count, 0)
}`

const parseTicket = `function parse(value: unknown): Ticket | null {
  if (typeof value !== "object" || value === null) return null
  if (!("id" in value) || typeof value.id !== "string") return null
  if (!("count" in value) || typeof value.count !== "number") return null
  const id = value.id.trim()
  const count = value.count
  if (!id || !Number.isSafeInteger(count) || count <= 0) return null
  return { id, count }
}`

const reserveTicket = `type Result =
  | { ok: true; rows: Ledger }
  | { ok: false; reason: "重复" | "满员" }

function reserve(rows: Ledger, t: Ticket, capacity: number): Result {
  if (rows.some(row => row.id === t.id)) {
    return { ok: false, reason: "重复" }
  }
  if (used(rows) + t.count > capacity) {
    return { ok: false, reason: "满员" }
  }
  return { ok: true, rows: [...rows, t] }
}`

export const tsChapters = [
  chapter(1, 'JS 值与数据处理', '从表达式到可靠的数据转换', [
    js(
      '从第一笔报名费开始', 10,
      '打开 main.js。const price = 12 给数字起了名字，function 声明一段可以反复调用的逻辑。执行 fee(3) 时，参数 count 得到数值 3，函数体里的 return 把结果交还给调用处。',
      '从最里面的括号开始读 console.log(fee(3))。先计算 fee(3)，再把返回值交给控制台。点「用例」看 0 和 5 两次调用，想想同一份计算规则为什么能同时处理它们。',
      'console.log 负责显示结果。如果只在函数里打印而忘了 return，调用方拿到的是 undefined。',
      '把票价调到 15，逐一预测三次调用的结果。再把 return 换成 console.log，观察为什么控制台出现数字，用例却没有通过。',
      `const price = 12

function fee(count) {
  return count + price
}

console.log(fee(3))`,
      '每张票 12 元。让 fee 返回张数乘以票价的总金额，0 张应返回 0。',
      ['count + price', 'count * price'],
      [['fee(3)', 36], ['fee(0)', 0], ['fee(5)', 60]],
      [],
      '函数只执行 console.log(8) 就结束，调用方收到什么？',
      ['数字 8', 'undefined', '字符串 "8"'], 1,
      '没有显式返回值的普通函数会返回 undefined。控制台显示的内容来自打印动作。',
    ),
    js(
      '字符串与隐式转换', 11,
      '表单里输入的张数常常是字符串。两个操作数都是数字时，+ 执行加法。有一侧是字符串、另一侧是数字时，+ 会把数字转成文本并拼接。先用 typeof 检查输入，再决定在哪里转换。',
      '表达式从左向右结合。1 + 2 + "3" 先算出 3 再拼成 "33"，而 "1" + 2 + 3 得到 "123"。在函数入口用 Number 统一输入，后面的计算就只处理数字。',
      'Number("") 是 0，Number("2人") 是 NaN。完成类型转换后，还要单独判断这个值是否符合业务要求。',
      '打印 typeof raw 和 typeof Number(raw)。再试空格、"02" 与 "2.5"，区分能够转换和可以作为票数这两个条件。',
      `function total(raw, extra) {
  return raw + extra
}
console.log(total("2", 1))`,
      'raw 是合法数字文本，extra 是数字。先转换 raw，再把两项相加。',
      ['raw + extra', 'Number(raw) + extra'],
      [['total("2", 1)', 3], ['total("10", 2)', 12], ['total("0", 0)', 0]],
      [],
      '1 + "2" + 3 会得到什么？',
      ['"123"', '6', '"33"'], 0,
      '先拼成字符串 "12"，再继续拼接 3。',
    ),
    js(
      '空值与短路求值', 12,
      '条件表达式会把值临时转成布尔值。0、空字符串和 false 都是假值，却可能代表有效数据。剩余名额等于 0 表示满员，和暂时没有数据意义不同。',
      '逻辑或 || 在左侧是假值时才计算右侧。空值合并 ?? 只对 null 和 undefined 启用后备值。这两个运算符都返回选中的操作数，所以可以直接得到数字或文字。',
      '混用 ?? 与 || 或 && 时需要用括号明确分组。否则会出现语法错误。',
      '把右侧换成一个会打印“读取默认值”的函数。分别传 0、null、undefined，找出哪些输入真的会触发这次调用。',
      `function seats(left) {
  return left || "待公布"
}
console.log(seats(0))`,
      '保留 0 和正常数字，只对 null 或 undefined 显示“待公布”。',
      ['left ||', 'left ??'],
      [['seats(0)', 0], ['seats(null)', '待公布'], ['seats()', '待公布'], ['seats(8)', 8]],
      [],
      'false ?? true 的结果是什么？',
      ['true', 'null', 'false'], 2,
      'false 已经是一个确定的值，?? 会直接返回左侧。',
    ),
    js(
      '分支、相等与数字校验', 12,
      '判断输入时先列出允许的集合。本节只接受数字类型的正整数。Number.isInteger 可拒绝小数、字符串、NaN 和无穷大，再用大于号筛掉 0 与负数。',
      '严格相等 === 不先做类型转换。NaN 连自己也不严格相等，所以用 x === NaN 永远检测不到它。专门检测数值 NaN 可以用 Number.isNaN。',
      '单用 value > 0 会触发隐式转换，"2" 和 Infinity 都能通过。校验函数应该用多个反例检验。',
      '给函数增加一条上限为 6 的条件。先写下 0、1、6、7 应得到的结果，再确认边界值是否被误排除。',
      `function valid(n) {
  return n > 0
}
console.log(valid("2"), valid(1.5))`,
      '保留正数判断，并要求 n 本身就是整数。',
      ['n > 0', 'Number.isInteger(n) && n > 0'],
      [['valid(2)', true], ['valid("2")', false], ['valid(1.5)', false], ['valid(0)', false], ['valid(Infinity)', false]],
      [],
      '哪个表达式得到 true？',
      ['NaN === NaN', 'Number.isNaN(NaN)', '"2" === 2'], 1,
      'Number.isNaN 只在参数确实是数值 NaN 时返回 true。',
    ),
    js(
      '循环、累加器与提前退出', 12,
      '遍历之前先说明变量的含义。total 总是表示已经处理过的有效张数之和。用 let 声明它，允许在每一轮重新赋值。for...of 依次取出数组里的值。',
      'continue 跳过当前这一轮余下的语句，break 则退出整个循环。遇到撤销记录时，后面仍可能有有效记录，所以要继续检查下一项。',
      'for...in 遍历的是可枚举属性名。拿它去做数组求和，很容易把下标字符串当成数值相加。',
      '对 [2,-1,3] 逐轮写下 total。把 continue 改成 break 后重新运行，判断哪一项没有被读到。',
      `function count(list) {
  let total = 0
  for (const n of list) {
    if (n < 0) break
    total += n
  }
  return total
}
console.log(count([2, -1, 3]))`,
      '负数标记无效记录，跳过它并继续累加后面的非负数。',
      ['break', 'continue'],
      [['count([2,-1,3])', 5], ['count([])', 0], ['count([-2,1])', 1]],
      [],
      '读到无效行后仍要检查下一行，应该用什么？',
      ['return', 'break', 'continue'], 2,
      'continue 跳到下一轮，return 会结束整个函数。',
    ),
    js(
      '对象、解构与可选链', 12,
      '对象把名字与值关联起来。解构 const { profile } = member 能从对象中取出同名字段。字段不存在时结果为 undefined，直接继续读它的 name 会抛错。',
      '可选链 ?. 会在访问点左侧为 null 或 undefined 时提前返回 undefined。把它和 ?? 连起来，就能把缺少资料与正常名字分开处理。',
      '解构默认值只在字段是 undefined 时触发。显式提供 null 不会启用这个默认值。',
      '分别把 profile 设成 null、空对象和带空名字的对象。再试 (profile?.contact).name，理解括号怎样中断连续可选链。',
      `function nickname(member) {
  const { profile } = member
  return profile.name ?? "访客"
}
console.log(nickname({ profile: {} }))`,
      '允许 profile 缺失或为 null。没有名字时返回“访客”，已有的空字符串保持原样。',
      ['profile.name', 'profile?.name'],
      [['nickname({})', '访客'], ['nickname({profile:null})', '访客'], ['nickname({profile:{name:""}})', ''], ['nickname({profile:{name:"小墨"}})', '小墨']],
      [],
      '哪个字段值会触发解构默认值？',
      ['undefined', '空字符串', 'null'], 0,
      '字段缺失时取到 undefined，和显式传入 undefined 都会启用默认值。',
    ),
    js(
      '数组的筛选、映射与归约', 14,
      'filter 用条件决定保留哪些项，map 把每一项转换成另一个值，reduce 把多项归并成一个结果。箭头左侧是参数，右侧的表达式直接作为返回值。',
      '先用 filter 去掉取消的报名，再用 map 提取张数，最后从 0 开始求和。空数组也有定义明确的结果。逐步打印中间数组，比直接调试一整条调用链容易。',
      '箭头函数加上花括号后，函数体需要显式 return。忘记 return 会让 filter 把所有项目都过滤掉。',
      '把三步改成一次 reduce，累加时判断是否取消。比较两种写法的中间数组数量和可读性。',
      `function booked(rows) {
  return rows
    .map(row => row.count)
    .reduce((sum, n) => sum + n, 0)
}
console.log(booked([
  { count: 2 }, { count: 3, canceled: true }
]))`,
      '在提取张数之前，过滤掉 canceled 为 true 的记录。',
      ['.map(row', `.filter(row => !row.canceled)
    .map(row`],
      [['booked([])', 0], ['booked([{count:2},{count:3,canceled:true}])', 2], ['booked([{count:4},{count:1}])', 5]],
      [],
      '空数组调用 reduce，既无初始值也无元素，会怎样？',
      ['返回 0', '抛出 TypeError', '返回 undefined'], 1,
      '没有任何值能作为第一次累积的起点，显式传入 0 即可定义空集合的和。',
    ),
    js(
      '引用共享与不可变更新', 14,
      '变量保存的对象值可以被多个位置共同引用。用 const 声明变量限制了重新赋值，仍可修改它指向的对象。对象展开会复制一层可枚举自有属性，嵌套对象仍然共享。',
      '更新一条嵌套路径时，从发生变化的那层开始创建新对象，一直复制到根。没有变化的分支继续共享，既保留历史快照，也避免无意义的深复制。',
      '先复制外层，再直接写入 next.profile.name，旧对象的 profile 也会被修改。只核对新名字无法发现这个问题。',
      '加入一个 books 数组。修改名字后分别比较新旧对象、profile 和 books 的引用，预测哪几处 === 成立。',
      `function rename(user, name) {
  const next = { ...user }
  next.profile.name = name
  return next
}
const old = { profile: { name: "小墨" } }
console.log(rename(old, "阿蓝"), old)`,
      '重建 profile 并覆盖 name，保留其他字段及原对象。',
      ['next.profile.name = name', 'next.profile = { ...user.profile, name }'],
      [['rename({profile:{name:"甲",age:18}}, "乙").profile.age', 18], ['(() => { const u={profile:{name:"甲"}}; const v=rename(u,"乙"); return [u.profile.name,v.profile.name,u.profile===v.profile] })()', ['甲', '乙', false]]],
      [],
      '只执行 const b = {...a}，嵌套对象 a.info 与 b.info 通常有何关系？',
      ['一定互不相同', '两者都被冻结', '指向同一对象'], 2,
      '展开只复制一层，info 属性中的对象引用会被保留。',
    ),
  ]),
  chapter(2, '作用域与对象机制', '追踪闭包、调用上下文与原型链', [
    js(
      '词法作用域与暂时性死区', 13,
      '查找变量先看当前词法环境，再向外查找。函数的外层环境由声明位置决定。在另一个函数里调用它，并不会把调用者的局部变量变成它的外层环境。',
      '进入代码块时，let 和 const 声明的名字已经占据这个作用域，直到初始化才可以读取。初始化前的区域称为暂时性死区。内层同名变量会遮住外层变量。',
      '在内层声明之前读取同名变量，可能抛出 ReferenceError。把 let 换成 var 会改变作用域，容易引入新的共享状态。',
      '在内层 const rate 前加 console.log(rate)，再移到声明后。对比结果，解释为什么查找没有退回外层。',
      `const rate = 2
function cost(count) {
  let sum = 0
  {
    const rate = 3
    sum = count * rate
  }
  return sum
}
console.log(cost(4))`,
      '去掉块内的同名费率，让函数始终使用外层的 2。',
      [`    const rate = 3
`, ''],
      [['cost(4)', 8], ['cost(0)', 0], ['cost(7)', 14]],
      [],
      '在同一代码块内，初始化前读取 let 变量会怎样？',
      ['抛出 ReferenceError', '得到外层同名值', '总是 undefined'], 0,
      '名字已由内层声明占用，但绑定尚未初始化。',
    ),
    js(
      '闭包如何保存状态', 14,
      '函数和它创建时能访问的词法环境共同构成闭包。外层函数返回后，只要内部函数还可达，它需要的变量就能继续被访问。',
      '每次执行 makeCounter 都会创建一次独立的调用环境。把 n 放在工厂函数里，两次生成的计数器就各自记住自己的 n。放到最外层时，两者会共享同一份状态。',
      '闭包保存的是对变量绑定的访问能力。之后重新赋值，同一环境里的其他闭包也会看到变化。',
      '再返回一个 reset 函数，把同一份 n 清零。只重置第一个计数器，验证第二个计数器不受影响。',
      `let n = 0
function makeCounter() {
  return () => ++n
}
const a = makeCounter()
const b = makeCounter()
console.log(a(), a(), b())`,
      '让每个计数器从 1 单独起步，连续调用同一个计数器时继续累加。',
      [`let n = 0
function makeCounter() {`, `function makeCounter() {
  let n = 0`],
      [['(() => { const next=makeCounter(); return [next(),next()] })()', [1, 2]], ['[makeCounter()(),makeCounter()()]', [1, 1]]],
      [],
      '为什么两次调用工厂可以拥有独立状态？',
      ['箭头函数复制了变量值', '每次调用创建新的局部环境', 'const 会冻结函数'], 1,
      '独立性来自工厂每次调用产生的新绑定，内部函数继续访问各自的绑定。',
    ),
    js(
      '循环中的闭包', 12,
      '用循环创建一批回调时，要区分创建时刻和执行时刻。本例先把函数放进数组，等循环结束后才依次调用它们。',
      'var 使用函数作用域，所有回调读取同一个 i，而循环退出时它已经等于 n。for 头部的 let 会为各轮循环建立独立绑定，所以每个回调都能读到对应的编号。',
      '只把外面的数组改成 const 不会改变回调捕获的变量。要检查的是回调体内真正读取的名字。',
      '保留 var，改用一个接收 i 并返回回调的工厂。比较每次传参产生的绑定和 let 的每轮绑定。',
      `function tickets(n) {
  const jobs = []
  for (var i = 0; i < n; i++) {
    jobs.push(() => i + 1)
  }
  return jobs.map(job => job())
}
console.log(tickets(3))`,
      '只改循环变量声明，让回调按顺序得到 1 到 n。',
      ['var i', 'let i'],
      [['tickets(3)', [1, 2, 3]], ['tickets(0)', []], ['tickets(1)', [1]]],
      [],
      '初始代码中 tickets(2) 的结果是？',
      ['[1,2]', '[2,2]', '[3,3]'], 2,
      '调用回调时共享的 i 已经是 2，两个回调都返回 2 加 1。',
    ),
    js(
      'this、方法提取与绑定', 14,
      '普通函数的 this 通常取决于调用方式。在 hall.read() 中，点号左边的对象是接收者。把方法交给其他代码时，只把函数值传过去，原来的接收者可能丢失。',
      'bind 创建一个固定接收者的新函数。call 会立刻调用，并把第一个参数作为接收者。箭头函数沿用外层的 this，无法通过 bind 给它换一个 this。',
      '本课以严格模式执行。普通函数独立调用时不会自动把 this 指向原对象。这里的可选链只让错误表现成缺失值。',
      '先创建绑定函数，再修改 room.name。观察读到的是绑定时的名字，还是同一个对象上的最新值。',
      `function reader(name) {
  const room = {
    name,
    read() { return this?.name }
  }
  return room.read
}
console.log(reader("海岸书屋")())`,
      '用 bind 返回一个可以独立调用、仍能读到 room.name 的函数。',
      ['return room.read', 'return room.read.bind(room)'],
      [['reader("海岸")()', '海岸'], ['reader("新馆").call({name:"旧馆"})', '新馆']],
      [],
      '哪一种写法会立刻执行函数？',
      ['fn.call(obj)', 'fn.bind(obj)', 'const g = fn'], 0,
      'call 直接执行，bind 交回一个以后再调用的函数。',
    ),
    js(
      '原型链与自有属性', 14,
      '读取属性时，先查对象自身，找不到再沿原型链向上，直到找到或到达 null。Object.create(defaults) 创建一个以 defaults 为原型的新对象。',
      'in 会把继承来的属性也算进去。Object.hasOwn 专门判断自有属性，适合区分“用户明确设置了某项”和“采用了默认值”。',
      '直接判断对象字段的真假会忽略显式设置的 0 和 false。存在性与值是否为真是两个问题。',
      '给实例写入自己的 limit，再 delete 掉。每一步分别打印 room.limit 和 Object.hasOwn 的结果，观察默认值如何重新出现。',
      `function customized(options) {
  const room = Object.create({ limit: 20 })
  Object.assign(room, options)
  return "limit" in room
}
console.log(customized({}))`,
      '只在 options 提供了自己的 limit 时返回 true，允许值是 0。',
      ['"limit" in room', 'Object.hasOwn(room, "limit")'],
      [['customized({})', false], ['customized({limit:0})', true], ['customized({limit:20})', true]],
      [],
      '只从原型继承 limit 时，哪一个结果为真？',
      ['Object.hasOwn(room,"limit")', '"limit" in room', 'Object.keys(room).includes("limit")'], 1,
      'in 会沿原型链查找，自有属性检查和 Object.keys 都不会枚举继承项。',
    ),
    js(
      '类、私有字段与状态约束', 15,
      'class 把构造和方法放在一起。new 产生实例，每个实例有自己的字段。普通实例方法放在原型上，可以由多个实例共享。#left 是由语言执行访问限制的私有字段。',
      '把名额更新集中在 reserve 方法里。先判断剩余量，再修改一次。这样所有通过这个方法完成的预订都能遵守剩余量不能为负的约束。',
      '只在显示时把负数改成 0，内部状态仍然错误。应该在写入之前拒绝无效变更。',
      '增加 cancel 方法，并设定初始上限。想一想怎样防止重复取消让可用名额超过上限。',
      `class Room {
  #left = 1
  reserve() {
    this.#left--
    return true
  }
  get left() { return this.#left }
}
const room = new Room()
console.log(room.reserve(), room.reserve(), room.left)`,
      '最后一个座位被占用后，再次 reserve 应返回 false，且剩余量保持 0。',
      ['    this.#left--', `    if (this.#left === 0) return false
    this.#left--`],
      [['(() => { const r=new Room(); return [r.reserve(),r.reserve(),r.left] })()', [true, false, 0]], ['new Room().left', 1]],
      [],
      '两个新 Room 实例共享什么？',
      ['同一个 #left', '全部字段值的存储位置', '原型上的 reserve 方法'], 2,
      '实例有各自的私有字段，普通原型方法可由多个实例共用。',
    ),
    js(
      'Map、Set 与对象身份', 13,
      'Set 保存唯一值。两个独立创建的对象即使字段完全相同，引用仍然不同。按用户身份去重时，先挑出稳定的 id 作为键。',
      'Map 可以把 id 映射回完整记录，并按键第一次插入的顺序迭代。再次 set 同一个键会更新值。如果希望保留第一条，就先用 has 判断再写入。',
      '用名字当唯一键会误伤同名用户。先定义业务中的“相同”，再选集合和键。',
      '删掉 has 判断，比较重复报名时哪条记录被保留。再把数字 1 换成字符串 "1"，观察它们是否指向同一个键。',
      `function names(rows) {
  const users = new Map()
  for (const row of rows) {
    users.set(row, row.name)
  }
  return [...users.values()]
}
console.log(names([{id:1,name:"甲"}, {id:1,name:"乙"}]))`,
      '按 id 去重，保持首次报名顺序和第一次填写的名字。',
      ['users.set(row, row.name)', 'if (!users.has(row.id)) users.set(row.id, row.name)'],
      [['names([{id:1,name:"甲"},{id:1,name:"乙"}])', ['甲']], ['names([{id:2,name:"甲"},{id:1,name:"甲"}])', ['甲', '甲']], ['names([])', []]],
      [],
      'new Set([{}, {}]).size 是多少？',
      ['2', '1', '0'], 0,
      '每个对象字面量都会创建一个新对象，两个引用互不相同。',
    ),
    js(
      '高阶函数与结果缓存', 16,
      '高阶函数可以接收函数，或返回另一个函数。memo 在闭包里保存 Map，让包装函数记住同一输入先前计算出的结果。',
      '先判断键是否存在，再读缓存。缓存命中时跳过原函数。只有计算完成后才写入新值，这样一次同步异常不会留下错误条目。',
      '用 cache.get(x) 的真假判断是否命中，会把合法的 0、false 和空字符串误当成缺失。缓存也会长期持有键和值。',
      '让原函数读取一个会变化的外部折扣。改掉折扣再查询同一输入，观察旧值为什么出现，并设计显式清空缓存的时机。',
      `function memo(fn) {
  const cache = new Map()
  return x => {
    if (cache.get(x)) return cache.get(x)
    const result = fn(x)
    cache.set(x, result)
    return result
  }
}
const price = memo(n => n * 12)
console.log(price(0), price(0))`,
      '让返回 0 的函数也能命中缓存，每个不同的输入只计算一次。',
      ['if (cache.get(x))', 'if (cache.has(x))'],
      [['(() => { let n=0; const f=memo(x=>{n++;return x}); return [f(0),f(0),n] })()', [0, 0, 1]], ['(() => { let n=0; const f=memo(()=>++n); return [f(1),f(2),f(1)] })()', [1, 2, 1]]],
      [],
      '什么函数最适合按单个参数长期缓存？',
      ['依赖当前时间的函数', '结果只由该参数决定的纯函数', '每次都需要写日志的函数'], 1,
      '缓存会跳过后续执行。结果稳定且没有必须重复发生的副作用，才容易保证行为一致。',
    ),
  ]),
  chapter(3, '异步与事件循环', '掌握任务顺序、并发与错误恢复', [
    js(
      '调用栈与微任务顺序', 14,
      '当前函数还在执行时，新调用会压入调用栈，结束时再返回上一层。Promise.then 注册的回调要等当前同步代码完成，才有机会作为微任务运行。',
      '在本例里先记录开始，安排回调，再记录结束。await 会暂停当前异步函数，后续部分也通过微任务恢复。把 await 放在复制结果之前，能让先注册的回调完成写入。',
      '直接返回可变数组时，稍后的修改可能掩盖真实顺序。这里返回 join 生成的字符串，固定观察时刻。',
      '在两个 then 中各追加一个字母，再在第一个回调里注册新的回调。记录它们入队的时刻，预测嵌套任务排在哪里。',
      `async function trace() {
  const order = ["A"]
  const job = Promise.resolve().then(() => order.push("B"))
  order.push("C")
  return order.join("")
}
console.log(await trace())`,
      '保留同步记录 C 的位置，在读取结果前等待 job，让快照成为 ACB。',
      ['  return order', `  await job
  return order`],
      [['trace()', 'ACB'], ['Promise.all([trace(),trace()])', ['ACB', 'ACB']]],
      [],
      '已兑现 Promise 的 then 回调什么时候执行？',
      ['调用 then 的那一行立即执行', '一定等到下次计时器之后', '当前同步代码执行完之后的微任务阶段'], 2,
      '即使 Promise 已经兑现，回调也需要排入微任务队列。',
    ),
    js(
      '计时器与微任务检查点', 14,
      'setTimeout 的延迟是计时条件，满足条件后还要等事件循环选择相应任务。queueMicrotask 把回调安排到微任务队列。当前任务结束后，通常会先清空可运行的微任务再开始下一项任务。',
      '示例中两个回调按注册顺序都排成计时器任务。把记录 B 的操作换成微任务，它就会在记录 C 的计时器之前完成。Promise 构造器里的执行函数仍然同步运行。',
      '延迟为 0 不等于立刻执行。持续递归加入微任务还会阻塞后续任务，实验时保持次数有限。',
      '在 B 的回调里再排一个微任务写入 D，预测快照是 ABDC 还是 ABCD，并解释为什么。',
      `function order() {
  return new Promise(resolve => {
    const events = ["A"]
    setTimeout(() => {
      events.push("C")
      resolve(events.join(""))
    }, 0)
    setTimeout(() => events.push("B"), 0)
  })
}
console.log(await order())`,
      '保持 C 的计时器不变，用 queueMicrotask 安排 B，让顺序为 ABC。',
      ['setTimeout(() => events.push("B"), 0)', 'queueMicrotask(() => events.push("B"))'],
      [['order()', 'ABC'], ['order().then(s => s.length)', 3]],
      [],
      'Promise 构造器接收的执行函数何时开始？',
      ['构造时同步开始', '等第一次 then', '等下一个计时器'], 0,
      '构造时立即执行。等待排队的是 随后注册的兑现或拒绝回调。',
    ),
    js(
      'Promise 链的返回值', 14,
      '每次 then 都返回新的 Promise。回调返回普通值时，下一步收到这个值。返回另一个 Promise 时，外层会跟随它的最终状态。回调抛错时，新 Promise 进入拒绝路径。',
      '带花括号的箭头函数需要写 return。创建了第二个异步任务却没有返回它，后续步骤只能收到 undefined，而且无法等待该任务的结果。',
      '外层写了 return 并不意味着里面每个回调也有返回值。沿每个 then 单独追踪输入和输出。',
      '让内层 Promise.reject 一个 Error，分别在返回和不返回内层 Promise 时观察末尾 catch 能否捕获它。',
      `function price(count) {
  return Promise.resolve(count)
    .then(n => { Promise.resolve(n * 12) })
    .then(total => total ?? -1)
}
console.log(await price(2))`,
      '返回内层 Promise，把真实金额交给下一步。',
      ['{ Promise.resolve(n * 12) }', '{ return Promise.resolve(n * 12) }'],
      [['price(2)', 24], ['price(0)', 0]],
      [],
      'then 回调没有显式返回值且没有抛错，下一步收到什么？',
      ['原始输入', 'undefined', '一个 Error'], 1,
      '普通函数隐式返回 undefined，由 then 创建的新 Promise 会以它作为兑现值。',
    ),
    js(
      'async、await 与异常边界', 15,
      'async 函数返回 Promise。await 遇到拒绝时，会在恢复执行的位置抛出拒绝原因，因此能进入包围该位置的 try/catch。',
      '在 try 里直接 return task() 会把任务交给外层调用者。如果 task 返回的是稍后拒绝的 Promise，当前 try 已经退出。return await task() 则先在这个边界等待结果。',
      '同步抛错和返回拒绝的 Promise 是两条路径。只用一个立刻 throw 的函数测试，很容易漏掉异步失败。',
      '把 task 换成普通函数直接 throw，再换成 async 函数 throw，比较修改前的 catch 处理范围。',
      `async function load(task) {
  try {
    return task()
  } catch {
    return "暂不可用"
  }
}
console.log(await load(async () => "开放"))`,
      '在 try 内等待 task 完成，让同步异常与异步拒绝都返回“暂不可用”。',
      ['return task()', 'return await task()'],
      [['load(async () => "开放")', '开放'], ['load(() => Promise.reject("离线"))', '暂不可用'], ['load(() => { throw Error("失败") })', '暂不可用']],
      [],
      '为何本例需要在 try 中 await？',
      ['为了并行运行任务', '为了改变成功值类型', '为了在该 try 内观察拒绝'], 2,
      'await 让拒绝沿当前异步函数的异常控制流传递给 catch。',
    ),
    js(
      '并行启动与 Promise.all', 14,
      'map 会立刻调用每个回调。如果回调是 async 函数，map 得到的是 Promise 数组。await 一个普通数组只会拿回数组本身，里面的任务不会被逐项解包。',
      'Promise.all 把多个任务组合成一个 Promise。全部成功时，结果按输入顺序排列。启动工作的动作来自调用任务函数，组合器负责等待和收集。',
      '任一输入拒绝会使 Promise.all 拒绝。已经启动的其他工作仍可能继续，不会自动取消。',
      '把第一个任务的等待时间设得更长，分别打印完成顺序和最终数组。再与循环内逐项 await 的版本比较。',
      `async function collect(tasks) {
  const pending = tasks.map(fn => fn())
  return pending
}
const jobs = [async () => "甲", async () => "乙"]
console.log(await collect(jobs))`,
      '组合所有任务，按输入顺序返回解析后的值。',
      ['return pending', 'return Promise.all(pending)'],
      [['collect([async()=>1, async()=>2])', [1, 2]], ['collect([])', []], ['collect([()=>new Promise(r=>setTimeout(()=>r("慢"),15)),async()=>"快"])', ['慢', '快']]],
      [],
      '第二个任务先完成，结果数组按什么顺序组织？',
      ['输入顺序', '完成顺序', '按值排序'], 0,
      '每个结果都有对应的输入位置，先完成的任务不一定排在前面。',
    ),
    js(
      '部分失败与 allSettled', 14,
      '批量通知时，一项失败通常不应该丢掉已成功的信息。Promise.allSettled 会等待所有任务结束，给出与输入顺序一致的状态记录。',
      '成功记录包含 status 为 fulfilled 以及 value，失败记录包含 rejected 和 reason。先判断状态，再读取对应字段。返回值 0 同样可能是一次成功。',
      '根据 value 的真假筛选会丢失 0 和空字符串，也会把状态判断和业务内容混在一起。',
      '把输出换成包含成功数、失败数和全部错误原因的对象。测试空任务列表，确保统计值为 0。',
      `async function successes(tasks) {
  const rows = await Promise.allSettled(tasks)
  return rows.filter(r => r.value).map(r => r.value)
}
console.log(await successes([
  Promise.resolve(0), Promise.reject("离线")
]))`,
      '只按 fulfilled 状态过滤，保留成功返回的 0、false 和空字符串。',
      ['filter(r => r.value)', 'filter(r => r.status === "fulfilled")'],
      [['successes([0,Promise.reject("x"),false,""])', [0, false, '']], ['successes([Promise.reject(1)])', []], ['successes([])', []]],
      [],
      '失败记录在哪个字段提供拒绝原因？',
      ['error', 'reason', 'value'], 1,
      'rejected 记录带有 reason，fulfilled 记录带有 value。',
    ),
    js(
      '竞态条件与过期结果', 16,
      '连续搜索两次，旧请求可能最后返回。单线程仍能出现竞态，因为多个异步操作完成的相对顺序会影响共享状态。这里采用“最后一次发起的查询优先”策略。',
      '发起请求时先递增版本号，用局部变量记下当前号码。await 之后重新对照全局最新号码，只有仍然最新的结果才可以提交。两个号码相同是提交条件。',
      '完成后才递增版本号，得到的是完成顺序。版本检查只会丢弃旧结果，实际请求仍会执行。',
      '让第二个任务失败。思考界面应该保留上次成功结果、显示错误，还是允许第一个任务回填，分别写出三种策略的提交条件。',
      `async function latest(first, second) {
  let version = 0
  let value
  async function run(task) {
    const mine = ++version
    const data = await task()
    value = data
  }
  await Promise.all([run(first), run(second)])
  return value
}
const slow = () => new Promise(r => setTimeout(() => r("旧"), 15))
console.log(await latest(slow, async () => "新"))`,
      '只允许发起时版本号仍为最新的请求写入 value。',
      ['    value = data', '    if (mine === version) value = data'],
      [['latest(slow, async()=>"新")', '新'], ['latest(async()=>1, async()=>2)', 2], ['latest(async()=>"早", slow)', '旧']],
      [],
      '检查版本号的关键时机在哪里？',
      ['初始化界面时', '发起请求以前', '等待结束、写入结果之前'], 2,
      '等待期间可能出现更新的请求，提交前必须重新确认结果仍然有效。',
    ),
    js(
      '有限重试与失败传播', 16,
      '重试要接收一个能重新发起操作的函数。已经结束的 Promise 无论 await 几次都只会得到同一个结果。这里的 limit 表示最大尝试总次数，约定至少为 1。',
      '成功立即返回。失败后判断是否已经到达最后一次，若是则重新抛出当前错误，保留调用方处理失败的机会。try 内的 await 负责把异步失败送入 catch。',
      '重试可能让写入操作执行多次。实际提交报名时要先考虑重复提交，读取类请求还可以加入退避等待。',
      '给重试增加 10ms、20ms 递增等待。记录第一次成功和连续失败时调用的次数，确认最后一次失败之后没有额外等待。',
      `async function retry(task, limit) {
  for (let i = 1; i <= limit; i++) {
    try { return await task() }
    catch (error) { throw error }
  }
}
let attempts = 0
const job = async () => {
  if (++attempts < 2) throw Error("繁忙")
  return "完成"
}
console.log(await retry(job, 3).catch(e => e.message))`,
      '只有最后一次失败才向外抛错，其余失败继续下一轮。',
      ['{ throw error }', '{ if (i === limit) throw error }'],
      [['(async()=>{let n=0; return retry(async()=>{if(++n<3)throw n; return n},3)})()', 3], ['(async()=>{let n=0; return retry(async()=>{throw ++n},2).catch(x=>x)})()', 2], ['retry(async()=>0,1)', 0]],
      [],
      '重试参数为什么要传函数？',
      ['每轮都能创建新操作', '函数会自动取消前一个任务', '这样不会失败'], 0,
      '执行工厂函数能产生一次新的尝试，原来的 Promise 只能结算一次。',
    ),
  ]),
  chapter(4, 'TS 类型与收窄', '读懂推断，处理不确定的输入', [
    ts(
      '类型检查与类型擦除', 12,
      '切到 main.ts，代码中的冒号用来标注类型。count: number 对调用方提出要求，括号后的 number 约束返回值。当前实参是字符串，编译器会指出调用位置。',
      '查看「编译后 JS」，你会发现类型标注已经消失。乘法在运行时会尝试转换字符串，因此控制台仍可能输出 36。检查器追问的是调用方有没有遵守契约，本课会同时检查类型和行为。',
      '把形参改成 any 会让许多错误失去提示。外部文本应该在进入计算函数之前完成转换和校验。',
      '把 "3" 换成 "三"。比较诊断是否变化，再比较运行结果。最后改用加法，观察同一个错误的实参怎样改变运算语义。',
      `function fee(count: number): number {
  return count * 12
}

console.log(fee("3"))`,
      '让调用处传入数字 3，保留数字参数和返回值类型。',
      ['fee("3")', 'fee(3)'],
      [['fee(3)', 36], ['fee(0)', 0]],
      [['typeof fee', '(count: number) => number']],
      '为什么收到类型诊断后仍能看到 36？',
      ['标注会帮忙转换', '编译器修复了参数', '标注被擦除，乘法执行了数字转换'], 2,
      '练习区遇到语义诊断仍会尝试运行生成的 JS，乘法按 JavaScript 的规则进行转换。',
    ),
    ts(
      '推断、字面量与 as const', 13,
      '编译器会基于初始值推断类型。const 声明的单个字符串常保留字面量类型，但 const 绑定的对象仍然可以修改属性，因此对象里的 "open" 通常会扩大成 string。',
      '在配置字面量后加 as const，可以保留具体值，并将其中的属性推断为只读。这样 status 才能传给只接受 "open" 或 "closed" 的函数。本题在「用例」里也会检查静态类型。',
      'as const 在生成的 JS 中会消失。运行时需要冻结对象时，还得单独考虑 Object.freeze 及其浅层行为。',
      '给配置再加一个数组，分别尝试修改字段与 push。比较 as const 前后的诊断和编译结果。',
      `const config = { status: "open" }
function badge(s: "open" | "closed") {
  return s === "open" ? "开放" : "已满"
}
console.log(badge(config.status))`,
      '在初始化配置时保留 "open" 的字面量类型，避免扩大为 string。',
      ['{ status: "open" }', '{ status: "open" } as const'],
      [['badge(config.status)', '开放'], ['badge("closed")', '已满']],
      [['typeof config.status', '"open"']],
      'as const 的作用发生在哪里？',
      ['浏览器冻结对象时', '类型推断阶段', '网络返回时'], 1,
      '它会影响静态推断，生成的对象字面量仍是普通 JavaScript 对象。',
    ),
    ts(
      '接口与结构化兼容', 14,
      'interface 描述一个对象需要具备的能力。结构化类型系统比较要求的成员和对应类型。两个对象不必显式声明同一个接口，也可能满足同一份契约。',
      '给渲染函数只声明它会读取的字段。带有更多属性的变量也可以传入。直接把包含额外字段的新对象字面量交给明确的目标类型时，编译器通常还会做额外属性检查，帮助发现拼写错误。',
      '把所有属性都标成可选会让使用方不得不反复处理缺失值。必需字段应当表达真实前提。',
      '把完整成员对象作为变量传入，再把同一个对象字面量内联到调用处。比较额外属性检查，思考在哪里应该保留更完整的模型。',
      `interface Named {
  name: string
  email: string
}
function label(item: Named) {
  return "读者 " + item.name
}
const guest = { name: "小墨", id: 8 }
console.log(label(guest))`,
      '精简 Named，只保留必需的 name。label 应同时接受访客和正式成员。',
      [`  email: string
`, ''],
      [['label({name:"小墨"})', '读者 小墨'], ['label({name:"甲",email:"x"})', '读者 甲']],
      [['keyof Named', '"name"'], ['Named["name"]', 'string']],
      '为什么带有 id 的 guest 变量也可以满足精简后的 Named？',
      ['具备要求的 name 字段及类型', '接口会删掉 id', '变量名叫 guest'], 0,
      '结构化兼容关注目标所要求的成员。类型检查不会重写运行时对象。',
    ),
    ts(
      '可选属性与索引越界', 14,
      '开启 strictNullChecks 后，可能缺失的值要先处理才能直接使用。本课还开启 noUncheckedIndexedAccess，所以普通数组的第一个元素也可能是 undefined。',
      '先对数组做可选元素访问，再对第一个成员做可选属性访问。最后用 ?? 给缺少名称的情况提供默认值。exactOptionalPropertyTypes 还区分了缺失属性与显式写入 undefined。',
      '非空断言 ! 只能压下诊断。它不会给空数组补上元素，也不会在 JS 里生成保护逻辑。',
      '比较 {} 和 {name: undefined} 赋给 Reader 时的诊断，再用 "name" in obj 检查两种对象在运行时的差异。',
      `type Reader = { name?: string }
function first(rows?: Reader[]): string {
  return rows[0].name
}
console.log(first([{ name: "小墨" }]))`,
      '允许缺少数组、空数组和缺少名字的对象，统一回退为“匿名”，保留已有空名字。',
      ['rows[0].name', 'rows?.[0]?.name ?? "匿名"'],
      [['first()', '匿名'], ['first([])', '匿名'], ['first([{}])', '匿名'], ['first([{name:""}])', '']],
      [['ReturnType<typeof first>', 'string']],
      'rows 存在但长度为 0 时，rows[0] 得到什么？',
      ['null', '空对象', 'undefined'], 2,
      '访问不存在的数组项通常得到 undefined，后续读属性需要防护。',
    ),
    ts(
      '联合类型与控制流分析', 14,
      '一个值可以是 string 或 number。进入函数时只能直接使用每种候选类型都支持的操作。检查 typeof 会给编译器提供新的证据，使对应分支内的类型变得更具体。',
      '如果字符串分支已经 return，后面的代码就只能收到数字。TypeScript 会结合可达性和赋值记录追踪变量可能的类型，这种过程叫收窄。',
      '使用 if (value) 会把 0 和空字符串一起排除。按类型区分时请直接检查 typeof。',
      '把判断换成两个独立的 if，并去掉第一个分支的 return。观察第二段代码中哪些成员还能安全访问。',
      `function format(value: string | number): string {
  return value.toFixed(2)
}
console.log(format(3))`,
      '字符串去掉首尾空白，数字保留两位小数。先处理字符串并提前返回。',
      ['  return value.toFixed', `  if (typeof value === "string") return value.trim()
  return value.toFixed`],
      [['format("  A  ")', 'A'], ['format(0)', '0.00'], ['format(3.2)', '3.20']],
      [['Parameters<typeof format>[0]', 'string | number']],
      '字符串分支提前返回后，剩余 value 是什么类型？',
      ['string | number', 'number', 'never'], 1,
      '联合中字符串这一种可能已经退出，只有数字路径还能向下执行。',
    ),
    ts(
      'unknown 与类型守卫', 16,
      '解析外部 JSON 时不能只相信接口声明。先把输入视为 unknown，编译器要求你在访问成员之前提供证据。any 会绕过这层约束，容易让错误传播到业务逻辑。',
      '类型谓词 value is Reader 表示返回 true 时可以把参数当成 Reader。先排除 null 和非对象，再用 in 确认存在 name，最后判断字段值确实是字符串。',
      'TypeScript 会信任手写谓词表达的承诺。即使你只写 return true，也不代表真的检查过输入，所以仍需反例。',
      '为 Reader 加上正整数 id。先只改类型，再试缺失 id 和字符串 id，检查哪些不合法对象能穿过旧守卫。',
      `type Reader = { name: string }
function isReader(value: unknown): value is Reader {
  return typeof value === "object"
    && value !== null && "name" in value
}
console.log(isReader({ name: 42 }))`,
      '补齐最后一层校验，拒绝 name 为数字的对象，也要安全处理 null。',
      ['"name" in value', `"name" in value
    && typeof value.name === "string"`],
      [['isReader({name:42})', false], ['isReader({name:""})', true], ['isReader(null)', false], ['isReader({})', false]],
      [['typeof isReader', '(value: unknown) => value is Reader']],
      '为什么 typeof value === "object" 之后还要检查 null？',
      ['typeof null 也是 "object"', 'null 有 name 字段', 'typeof 会把 null 转为空对象'], 0,
      'null 是单独的空值，对它使用 in 或读取属性会出错。',
    ),
    ts(
      '可辨识联合与 never 穷尽检查', 16,
      '用互斥的联合成员表示不同状态。每个成员提供同名的 kind 字段，但值是不同的字面量。根据 kind 分支后，编译器能确定哪些字段一定存在。',
      '每个分支都返回之后，剩余类型应该是 never。把剩余值传给只接收 never 的函数，相当于要求编译器证明全部情况已经处理。未来新增成员时，遗漏会出现在调用处。',
      '在 default 中一律返回空字符串会掩盖漏掉的状态。还要考虑外部脏数据，保留运行时异常或入口校验。',
      '再加入带有 reason 的 canceled 状态，观察 unreachable 调用的诊断。补齐新分支后，验证该错误消失。',
      `type State =
  | { kind: "loading" }
  | { kind: "ready"; count: number }
  | { kind: "error"; message: string }

function unreachable(x: never): never {
  throw Error("未知状态")
}
function view(s: State): string {
  switch (s.kind) {
    case "loading": return "读取中"
    case "ready": return String(s.count)
  }
  return unreachable(s)
}
console.log(view({kind:"ready", count:0}))`,
      '为 error 状态补充分支，直接返回 message，保留最后的穷尽检查。',
      ['    case "ready":', `    case "error": return s.message
    case "ready":`],
      [['view({kind:"error",message:"离线"})', '离线'], ['view({kind:"ready",count:0})', '0'], ['view({kind:"loading"})', '读取中']],
      [['ReturnType<typeof view>', 'string']],
      '所有可能成员都被排除后，残余类型应是什么？',
      ['unknown', 'never', 'undefined'], 1,
      'never 表示没有值能走到这条路径，适合验证分支是否齐全。',
    ),
    ts(
      '函数兼容性与逆变', 17,
      '如果一个调用方承诺会传入任意 Reader，回调就得能处理每一个 Reader。只会接收 Vip 的函数要求额外的 level 字段，无法满足这项约定。',
      'strictFunctionTypes 会对这里的函数类型参数做逆变方向的检查。能处理更宽输入的函数可以替代接收较窄输入的函数。返回值则要保证产出的结果满足调用方需要。',
      '方法语法在部分参数兼容性检查中有双变例外。这里使用函数类型别名，可以更清楚地观察参数方向。',
      '反转赋值方向，让只要求 Reader 的回调传给只会提供 Vip 的调用方。再把返回类型改成 string | undefined，比较输入与输出的变化。',
      `type Reader = { name: string }
type Vip = Reader & { level: number }
type Render = (r: Reader) => string

const render: Render = (r: Vip) =>
  r.name + r.level

console.log(render({ name: "小墨" }))`,
      '让 render 接受任意 Reader，只返回 name。保留调用方的 Render 契约。',
      [`(r: Vip) =>
  r.name + r.level`, '(r: Reader) => r.name'],
      [['render({name:"小墨"})', '小墨'], ['render({name:"甲",level:2})', '甲']],
      [['Parameters<typeof render>[0]', 'Reader'], ['ReturnType<typeof render>', 'string']],
      '需要接收任意 Reader 时，哪种回调可以安全使用？',
      ['只接受 Vip', '只接受带手机号的 Reader', '能处理所有 Reader 的函数'], 2,
      '调用方没有承诺额外字段，回调就不能要求它们存在。',
    ),
  ]),
  chapter(5, '泛型与类型编程', '表达输入、输出与字段之间的关系', [
    ts(
      '泛型保存输入与输出的关系', 14,
      '如果把参数和返回值都标成 unknown，虽然可以传入各种值，但调用者会丢失结果类型。泛型参数 T 给本次调用的类型起了名字，返回值可以复用它。',
      'first 接收只读数组，元素类型由实参推断。空数组可能找不到第一项，所以返回值必须包含 undefined。打开「用例」中的类型检查，比较数字数组和文字数组的区别。',
      '只写泛型返回值、入参中没有任何与 T 的联系，会让调用者自行指定不可靠的结果类型。优先让类型参数连接实际位置。',
      '传入 as const 标记的只读元组。观察结果类型能否再精确到第一个字面量，尝试把参数限制为非空元组。',
      `function first(xs: readonly unknown[]): unknown {
  return xs[0]
}
const n = first([2, 4])
const s = first(["风", "海"])
console.log(n, s)`,
      '引入 T，令 first 接收 readonly T[]，返回 T | undefined，让调用方保留元素类型。',
      ['first(xs: readonly unknown[]): unknown', 'first<T>(xs: readonly T[]): T | undefined'],
      [['first([]) === undefined', true], ['first([0,1])', 0]],
      [['typeof n', 'number | undefined'], ['typeof s', 'string | undefined']],
      '本题中的 T 表达什么？',
      ['每次调用对应的元素类型', '数组长度', '所有调用共用的一个运行时值'], 0,
      'T 在类型检查时连接参数和返回值。生成的 JavaScript 中不会给 T 分配变量。',
    ),
    ts(
      'keyof 与索引访问类型', 15,
      'keyof T 得到可用于 T 的属性键类型。K extends keyof T 要求键来自这个集合，T[K] 则根据具体键取出对应的属性类型。',
      '传入 "id" 时，K 可以推断成这个字面量，于是 T[K] 化成 number。把返回值写成 T[keyof T] 会得到所有属性值的联合，调用者就失去了键与值的对应关系。',
      '对象在类型系统里可能只暴露一部分字段。运行时 Object.keys 得到的字符串数组不一定能直接当作精确的 keyof T 列表。',
      '把参数改为一个运行时才确定的 "id" | "name" 联合。推断出来的返回值为什么也变成联合？',
      `function get<T, K extends keyof T>(
  obj: T, key: K
): T[keyof T] {
  return obj[key]
}
const user = { id: 7, name: "小墨" }
const id = get(user, "id")
const name = get(user, "name")
console.log(id, name)`,
      '修改 get 的返回值，让 id 精确推断为 number，让 name 推断为 string。',
      ['T[keyof T]', 'T[K]'],
      [['get(user,"id")', 7], ['get(user,"name")', '小墨']],
      [['typeof id', 'number'], ['typeof name', 'string']],
      '想取出 T 中键 K 对应的值类型应该写什么？',
      ['keyof K', 'K[T]', 'T[K]'], 2,
      '索引访问类型用方括号连接对象类型和键类型。',
    ),
    ts(
      '映射类型与属性修饰符', 15,
      '映射类型用 [K in keyof T] 遍历键集合，为每个键构造新字段。T[K] 保留原有值类型。可以用 readonly、? 添加只读和可选修饰，也可以用减号移除。',
      '表单草稿可能来自只读数据，但编辑时每个字段都必填。先看原类型中 name 是否可选，再决定对键和值分别做什么转换。',
      '移除可选标记与清除显式的 null 是两件事。后端允许 null 时，仍要定义它的业务含义。',
      '保留 readonly，仅删除问号，尝试给草稿赋值。再去掉 readonly，对比类型检查结果及生成的 JS。',
      `type Source = { readonly name?: string; readonly id: number }
type Draft<T> = {
  [K in keyof T]: T[K]
}
const draft: Draft<Source> = { id: 1, name: "甲" }
draft.name = "乙"
console.log(draft.name)`,
      '为 Draft 移除只读和可选修饰，让每个键都可编辑且必填。',
      ['[K in keyof T]:', '-readonly [K in keyof T]-?:'],
      [['draft.name', '乙'], ['draft.id', 1]],
      [['Draft<Source>', '{ name: string; id: number }'], ['Draft<{ readonly x?: boolean }>', '{ x: boolean }']],
      '映射类型中的 -? 做什么？',
      ['删除整个字段', '将可选属性变成必填属性', '强制属性为 null'], 1,
      '减号移除对应修饰符，-? 作用在键的可选性上。',
    ),
    ts(
      '条件类型与联合分发', 16,
      '条件类型写成 T extends U ? X : Y，用可赋值关系选择结果。当左边是裸类型参数 T 且传入联合时，会对联合里的每个成员分别判断。',
      '把不需要的成员变成 never 后，它们会从最终联合中消失。把 T 包进单元素元组再比较，则是在对整组类型做一次判断。看这两种输入能否一起赋给目标类型。',
      '检查某个具体联合类型与检查一个裸类型参数的行为不同。分发来自泛型条件类型的写法。',
      '先把输入换成纯字符串联合，再加一个数字成员。预测 [T] extends [string] 的两次结果，并与裸参数版本比较。',
      `type OnlyText<T> = [T] extends [string] ? T : never
type Channel = OnlyText<"站内" | 404 | "邮件">
const channel: Channel = "邮件"
console.log(channel)`,
      '让 OnlyText 对联合成员逐一分发，保留每个字符串字面量。',
      ['[T] extends [string]', 'T extends string'],
      [['channel', '邮件']],
      [['Channel', '"站内" | "邮件"'], ['OnlyText<1 | true>', 'never'], ['OnlyText<"A" | 1>', '"A"']],
      'OnlyText<"A" | 1> 在修复后得到什么？',
      ['"A"', 'never', 'string | number'], 0,
      '字符串成员被保留，数字成员映射成 never，合并后剩下字面量 "A"。',
    ),
    ts(
      'infer 提取嵌套类型', 16,
      'infer 可以在条件类型的匹配模式中引入局部类型变量。T extends Promise<infer U> 会在匹配成功时提取 Promise 包含的 U，供真分支继续使用。',
      '遇到嵌套 Promise 时，可以用 U 递归调用同一个类型。普通值走假分支结束递归。真实项目中内置 Awaited 还会处理符合约定的 thenable，本节只实现 Promise 的子集。',
      '类型递归不会在运行时等待任何任务。若匹配成功后仍原样传入 T，递归无法向终点推进。',
      '传入 Promise<string> | number 看联合如何分发，再与 Awaited 的结果对照。自己写一个带 then 方法的对象类型，比较两者的覆盖范围。',
      `type Unwrap<T> =
  T extends Promise<infer U> ? U : T

type Data = Unwrap<Promise<Promise<number>>>
const total: Data = 12
console.log(total)`,
      '递归解开 Promise 的每一层，普通值原样保留。',
      ['? U : T', '? Unwrap<U> : T'],
      [['total', 12]],
      [['Data', 'number'], ['Unwrap<Promise<string> | false>', 'string | false'], ['Unwrap<42>', '42']],
      '为什么递归分支要传 U？',
      ['U 一定是数字', 'U 是解开一层后更靠近终点的类型', 'U 是 Promise 的运行结果变量'], 1,
      '每轮递归消去一层包装，最终命中普通值的终止分支。',
    ),
    ts(
      '模板字面量与键重映射', 17,
      '模板字面量类型可以把字符串字面量联合拼成新的联合。Capitalize 会把英文键的首字母大写。映射类型里的 as 可以在生成属性时替换原始键。',
      '遍历原模型的字段，把 name 变成 onName，再用 T[K] 约束回调参数。K & string 排除数字及 symbol 键，因为这里的命名规则只处理字符串。',
      '重命名只发生在类型层。普通对象不会自动长出回调，真实处理函数仍要在运行时创建。',
      '给模型增加 active: boolean。先预测应该出现的处理函数名和参数类型，再观察缺少回调时的诊断。',
      `type Handlers<T> = {
  [K in keyof T]: (value: T[K]) => void
}
type Events = Handlers<{ name: string; count: number }>
const events: Events = {
  onName: name => console.log(name),
  onCount: n => console.log(n)
}
events.onCount(3)`,
      '使用 as 和模板字面量把字段转成 onName、onCount，保留各自参数类型。',
      ['[K in keyof T]', '[K in keyof T as `on${Capitalize<K & string>}`]'],
      [['typeof events.onCount', 'function']],
      [['keyof Events', '"onName" | "onCount"'], ['Handlers<{score:number}>', '{onScore:(value:number)=>void}']],
      '重映射后回调参数类型应从哪里获取？',
      ['新的函数名长度', '统一使用 string', '原键的 T[K]'], 2,
      '键改变了名字，字段对应的值类型仍由原模型决定。',
    ),
    ts(
      'satisfies 与精确配置', 15,
      '配置表既要覆盖全部渠道，也希望保留每个值的精确类型。Record<Channel, string> 规定键集合与值的基本约束。直接用它标注变量会把读取结果统一成 string。',
      'satisfies 检查表达式能否赋给指定类型，同时保留表达式推断出的类型。搭配 as const 就能将具体路径保留下来。试着删掉一个渠道，看看诊断怎样指向遗漏。',
      'satisfies 依然会提供上下文类型，单独使用时普通对象属性仍可能扩大。需要保留字面量时要明确表达这个意图。',
      '为 Channel 加上 "sms"，先观察缺失配置，再补一条数字路径。区分缺键和类型不兼容两类诊断。',
      `type Channel = "mail" | "app"
const routes: Record<Channel, string> = {
  mail: "/mail",
  app: "/inbox"
}
const path = routes.mail
console.log(path)`,
      '改成 as const satisfies Record<Channel, string>，检查配置并保留两条具体路径。',
      [`routes: Record<Channel, string> = {
  mail: "/mail",
  app: "/inbox"
}`, `routes = {
  mail: "/mail",
  app: "/inbox"
} as const satisfies Record<Channel, string>`],
      [['path', '/mail'], ['routes.app', '/inbox']],
      [['typeof path', '"/mail"'], ['typeof routes.app', '"/inbox"']],
      '为什么使用 satisfies？',
      ['检查能否满足约束并保留推断信息', '生成运行时校验', '禁止任何对象修改'], 0,
      '它能发现不满足目标类型的配置，又允许表达式保留更具体的类型。',
    ),
    ts(
      '可变元组与高阶函数签名', 18,
      '包装一个函数时，除了转发运行时参数，还要让调用方保留参数数量、顺序和返回类型。用 A extends unknown[] 表示整组参数，用 R 表示结果，两者分别推断。',
      '剩余参数 ...args: A 把位置关系保存在元组里。展开 fn(...args) 时编译器知道这正是原函数接受的那组参数。用 Parameters 和 ReturnType 能分别检查生成的签名。',
      '把签名统一写成 any[] 和 any 会吞掉参数错误，也会污染后续推断。本例只包装不依赖 this 的函数。',
      '让被包装函数再接收一个可选的布尔参数，查看 Parameters 是否保留可选性。再换成 async 函数，判断 R 应该是什么。',
      `function trace(fn: (...args: any[]) => any) {
  return (...args: any[]) => fn(...args)
}
const label = trace((name: string, n: number) => name + n)
console.log(label("座位", 3))`,
      '给 trace 引入 A extends unknown[] 和 R，让包装前后的调用签名一致。',
      [`trace(fn: (...args: any[]) => any) {
  return (...args: any[])`, `trace<A extends unknown[], R>(fn: (...args: A) => R) {
  return (...args: A)`],
      [['label("甲",2)', '甲2'], ['label("座位",0)', '座位0']],
      [['Parameters<typeof label>', '[string, number]'], ['ReturnType<typeof label>', 'string']],
      'A 在这里应该捕获什么？',
      ['只捕获首个参数', '整个参数列表的元组', '函数名'], 1,
      '整组参数作为一个元组被推断和复用，因此位置与类型能够逐一保留。',
    ),
  ]),
  chapter(6, '实战 · 读书会报名', '从输入校验到并发与回归测试', [
    ts(
      '建模与输入边界', 16,
      '读书会接收报名编号和人数。第一步只负责解析外部数据，后续逻辑只接受 Ticket。入口使用 unknown，检查成功后构造一个只包含可信字段的新对象。',
      '先检查对象形状，再检查字段类型，最后处理业务约束。编号要去除两端空白，人数要求正的安全整数。每一步失败都提前返回 null，后面的代码就能依赖已成立的条件。',
      '类型断言不会验证外部数据。直接把 JSON.parse 的结果当作 Ticket 会跳过所有边界检查。',
      '试传缺少字段、空白编号、带多余字段的对象和超出安全整数范围的数字。再想想哪些错误值得向表单用户分别说明。',
      `${ticketModel}
function parse(value: unknown): Ticket | null {
  if (typeof value !== "object" || value === null) return null
  if (!("id" in value) || typeof value.id !== "string") return null
  if (!("count" in value) || typeof value.count !== "number") return null
  const id = value.id.trim()
  const count = value.count
  // 校验编号和人数
  return { id, count }
}
console.log(parse({id:" A ", count:1.5}))`,
      '拒绝空白编号、非安全整数及非正人数，失败返回 null，保留前面的类型检查。',
      ['// 校验编号和人数', 'if (!id || !Number.isSafeInteger(count) || count <= 0) return null'],
      [['parse({id:" A ",count:2})', {"id":"A","count":2}], ['parse({id:" ",count:1})', null], ['parse({id:"A",count:0})', null], ['parse({id:"A",count:1.5})', null], ['parse({id:"A",count:"2"})', null], ['parse({id:"B",count:2**54})', null]],
      [['ReturnType<typeof parse>', 'Ticket | null']],
      '为什么入口参数选择 unknown？',
      ['让错误自动消失', '让编译器自动解析 JSON', '要求使用前先提供类型证据'], 2,
      'unknown 允许接收各种值，同时要求访问字段前先完成收窄。',
    ),
    ts(
      '只读快照与容量计算', 14,
      '一条报名记录可以占多个座位，所以记录条数和已占座位数是两个指标。把 used 定义为一个只读取快照的纯函数，后续所有容量判断都复用这一处计算。',
      'readonly Ticket[] 禁止通过参数给数组 push 或排序。元素本身的字段仍然可写。这里仅用 reduce 计算总数，并用 0 定义空快照的结果。',
      '把剩余名额和报名列表分开修改会产生两套可能不一致的数据。先从快照派生剩余值，只有确实需要时再考虑缓存。',
      '把 rows 类型换成 readonly Readonly<Ticket>[]，尝试改写第一项的 count。区分只读数组和只读元素两层约束。',
      `${ticketModel}
type Ledger = readonly Ticket[]
function used(rows: Ledger): number {
  return rows.length
}
console.log(used([{id:"A",count:3}]))`,
      '用 reduce 汇总所有 count，不修改输入，空列表返回 0。',
      ['rows.length', 'rows.reduce((sum, row) => sum + row.count, 0)'],
      [['used([])', 0], ['used([{id:"A",count:2},{id:"B",count:3}])', 5], ['used(Object.freeze([{id:"A",count:4}]))', 4]],
      [['Parameters<typeof used>[0]', 'readonly Ticket[]']],
      '一条 3 人记录加一条 2 人记录，占多少座位？',
      ['5', '2', '3'], 0,
      '名额按每一条的 count 累加，数组长度只代表记录数。',
    ),
    ts(
      '用结果联合表达业务冲突', 17,
      '重复报名和容量不足都是正常业务分支。用 Result 联合表示成功的新快照或失败原因。调用方判断 ok 后，才能安全读取对应成员。',
      '先检查编号，确定重复请求不会再次占位。再判断已用数量加本次人数是否超过上限。最后构造新数组。约定输入已由 parse 校验，容量是非负安全整数。',
      '把条件写成大于等于，会误拒绝刚刚填满最后一个名额的情况。重复且超额时还要明确哪条错误优先。',
      '让同一编号分别提交相同和不同人数。比较直接拒绝重复与返回旧记录两种策略，讨论用户重试时应看到什么。',
      `${ticketModel}
type Result =
  | { ok: true; rows: Ledger }
  | { ok: false; reason: "重复" | "满员" }

function reserve(rows: Ledger, t: Ticket, capacity: number): Result {
  if (rows.some(row => row.id === t.id)) {
    return { ok: false, reason: "重复" }
  }
  if (used(rows) + t.count >= capacity) {
    return { ok: false, reason: "满员" }
  }
  return { ok: true, rows: [...rows, t] }
}
${countSeats}
console.log(reserve([], {id:"A",count:2}, 2))`,
      '修正容量边界，刚好坐满允许成功。保留重复编号优先和原快照。',
      ['t.count >= capacity', 't.count > capacity'],
      [['reserve([],{id:"A",count:2},2).ok', true], ['reserve([],{id:"A",count:3},2).reason', '满员'], ['reserve([{id:"A",count:2}],{id:"A",count:1},2).reason', '重复'], ['(() => { const rows=[]; reserve(rows,{id:"A",count:1},2); return rows.length })()', 0]],
      [['ReturnType<typeof reserve>', 'Result']],
      '失败时读 reason 前需要先做哪一步？',
      ['先做类型断言', '确认 result.ok 为 false', '访问 rows.length'], 1,
      'ok 是联合成员的判别字段，失败分支才具有 reason。',
    ),
    ts(
      '取消报名与幂等性', 15,
      '重复点击取消、消息重放都可能让同一请求执行两次。取消操作的目标状态是指定编号已经不存在。第一次执行后再重复执行，业务结果保持不变，这种性质称为幂等。',
      '用 filter 创建剩余记录数组，再通过 used 派生人数。即使编号已经不存在，也不会再次扣减计数。这里关心记录内容，返回数组的引用可以不同。',
      '对累计数字直接做减法需要额外确认记录确实存在。否则重复取消会把已用名额扣成负数。',
      '比较两次取消后的内容和数组引用。再为找不到编号的路径直接返回 rows，观察它对引用相等的影响。',
      `${ticketModel}
function cancel(rows: Ledger, id: string): Ledger {
  return rows.filter(row => row.id === id)
}
${countSeats}
const rows = [{id:"A",count:2},{id:"B",count:1}]
console.log(cancel(rows,"A"))`,
      '只移除指定编号。第二次取消相同编号不应影响其他人，原数组保持不变。',
      ['row.id === id', 'row.id !== id'],
      [['used(cancel(rows,"A"))', 1], ['used(cancel(cancel(rows,"A"),"A"))', 1], ['used(cancel(rows,"C"))', 3], ['rows.length', 2]],
      [],
      '重复调用后内容相同、数组引用不同，是否满足这里定义的幂等性？',
      ['只有原数组被冻结才满足', '不满足', '满足'], 2,
      '业务关注已登记的报名项。多次取消后的业务状态一致即可。',
    ),
    ts(
      '批量导入与错误隔离', 18,
      '现在串联解析、校验和提交。每行输入必须产生一条状态消息，而且一条失败不能中断整批。当前快照只在成功分支更新。可以先阅读主流程，再下拉查看前几节已经完成的辅助函数。',
      '把循环看成从一份快照走向下一份快照。解析失败时记录“无效”并跳过本行。重复或满员时保留快照，成功时才接纳 result.rows。循环结束后统一计算剩余名额。',
      '如果先把原始记录写入 rows 再校验，失败项也会占用容量。错误恢复时还容易把历史记录一并移除。',
      '给每条消息增加输入下标，返回一个可以定位到源数据的错误列表。试着让第一行和最后一行都失败。',
      `function book(raw: unknown[], capacity: number) {
  let rows: Ledger = []
  const messages: string[] = []
  for (const item of raw) {
    const t = parse(item)
    if (!t) {
      messages.push("无效")
      break
    }
    const result = reserve(rows, t, capacity)
    if (result.ok) {
      rows = result.rows
      messages.push("成功")
    } else {
      messages.push(result.reason)
    }
  }
  return { left: capacity - used(rows), messages }
}
${ticketModel}
${countSeats}
${parseTicket}
${reserveTicket}
console.log(book([null,{id:"A",count:1}],2))`,
      '修复无效记录中断全批的问题。每个输入都应得到一条消息，后续有效记录仍可报名。',
      ['break', 'continue'],
      [['book([null,{id:"A",count:1}],2)', {"left":1,"messages":["无效","成功"]}], ['book([{id:"A",count:2},{id:"A",count:1},{id:"B",count:1}],2)', {"left":0,"messages":["成功","重复","满员"]}], ['book([],0)', {"left":0,"messages":[]}]],
      [],
      '某行解析失败后，应该怎样处理已成功的报名？',
      ['保留快照，继续下一行', '清空并返回', '减去一张票'], 0,
      '本题约定逐行独立提交，无法解析的行没有修改上一份快照的权限。',
    ),
    ts(
      '异步加载与异常分层', 17,
      '把数据来源作为函数参数注入，课程就可以用本地 Promise 模拟服务返回、断网和格式错误。调用方只依赖函数签名，无需依赖某个真实地址。',
      '请求拒绝、顶层数据不符合数组约定、单条报名无效是三层不同错误。只在等待请求的范围内捕获异常，拿到值后再判断数组，逐行错误留给导入逻辑。',
      '空数组是合法批次。把所有异常都回退成空数组，会让使用者误以为没有报名记录。',
      '将失败结果改成带 kind 字段的联合，让调用方必须分别处理网络错误、格式错误和成功三种状态。',
      `type Source = () => Promise<unknown>
async function fetchBatch(load: Source) {
  let value: unknown
  try {
    value = await load()
  } catch {
    return "请求失败"
  }
  return "格式错误"
}
console.log(await fetchBatch(async () => []))`,
      '对数组返回长度，包括空数组。其他顶层数据返回“格式错误”，保留原有拒绝处理。',
      ['return "格式错误"', 'return Array.isArray(value) ? value.length : "格式错误"'],
      [['fetchBatch(async()=>[])', 0], ['fetchBatch(async()=>[null,1])', 2], ['fetchBatch(async()=>({length:3}))', '格式错误'], ['fetchBatch(async()=>{throw Error("离线")})', '请求失败']],
      [['Parameters<typeof fetchBatch>[0]', 'Source']],
      '为何不能仅判断返回值有 length 属性？',
      ['数组没有 length', '字符串和普通对象也可能具备 length', '长度一定大于零'], 1,
      'Array.isArray 可以区分真正的数组与碰巧有相同字段的对象。',
    ),
    ts(
      '并发提交与串行队列', 19,
      '剩余一个座位时，如果两项任务都在等待前读取相同快照，恢复后都可能宣布成功。这里用一条 Promise 链让同一实例中的提交一个接一个开始。',
      '每次从 tail 派生本次任务，并立即把队尾更新成该任务结束后的 Promise。把成功和失败都归一为完成，避免一次拒绝阻塞后续任务。调用者仍然收到本次原始结果。',
      '队列只协调共享同一个闭包的调用。多个客户端同时报名时，容量约束还要由服务端通过事务或原子条件更新执行。',
      '让第一个任务直接拒绝，第二个任务返回 2。再去掉 tail 的拒绝处理，观察失败怎样沿链向后传播。',
      `function makeQueue() {
  let tail = Promise.resolve()
  return function enqueue<T>(job: () => Promise<T>) {
    const current = job()
    tail = current.then(() => {}, () => {})
    return current
  }
}
async function race() {
  const enqueue = makeQueue()
  let left = 1
  const claim = async () => {
    const ok = left > 0
    await Promise.resolve()
    if (ok) left--
    return ok
  }
  return Promise.all([enqueue(claim), enqueue(claim)])
}
console.log(await race())`,
      '让 job 在前一项完成后才开始执行，确保只有一人能拿到最后的座位。',
      ['const current = job()', 'const current = tail.then(job)'],
      [['race()', [true, false]], ['(async()=>{ const q=makeQueue(); const a=q(async()=>{throw 1}).catch(()=>"失败"); const b=q(async()=>2); return Promise.all([a,b]) })()', ['失败', 2]]],
      [],
      '为什么 tail.then(job) 要传函数本身？',
      ['这样会自动开启事务', '这样任务能并行', '这样调用时机交给上一个 Promise 的后续步骤'], 2,
      '写成 job() 会立刻执行，等到队尾时提交可能已经开始。',
    ),
    ts(
      '最终联调与回归测试', 22,
      '最后把异步加载和批量报名组装成一个入口。先阅读 run，确认它接收什么、会返回什么。再沿 book、parse、reserve 和 used 向下看，找出无效输入、重复编号、容量判断和最终快照各自的责任。',
      '容量为 3 时依次导入 A 两人、无效行、重复 A、B 两人、C 一人。预计五条消息分别是成功、无效、重复、满员、成功，剩余 0。容量不足的 B 不应阻塞后面的 C。',
      '不能直接把外部数据断言为 Ticket[]。顶层要检查数组，每行仍要解析。请求失败和格式错误也要保留自己的结果。',
      '为成功结果增加候补名单。只有名额不足的有效报名可以进入，重复编号不得再次排队。设计至少一条“取消后按顺序补位”的回归用例。',
      `type Source = () => Promise<unknown>
async function run(load: Source, capacity: number) {
  let raw: unknown
  try {
    raw = await load()
  } catch {
    return "请求失败"
  }
  if (!Array.isArray(raw)) return "格式错误"
  return book([], capacity)
}

const batch = [
  { id: "A", count: 2 }, null,
  { id: "A", count: 1 }, { id: "B", count: 2 },
  { id: "C", count: 1 }
]
console.log(await run(async () => batch, 3))

${ticketModel}
${countSeats}
${parseTicket}
${reserveTicket}
function book(raw: unknown[], capacity: number) {
  let rows: Ledger = []
  const messages: string[] = []
  for (const item of raw) {
    const t = parse(item)
    if (!t) {
      messages.push("无效")
      continue
    }
    const result = reserve(rows, t, capacity)
    if (result.ok) {
      rows = result.rows
      messages.push("成功")
    } else {
      messages.push(result.reason)
    }
  }
  return { left: capacity - used(rows), messages }
}`,
      '把已确认的数组交给 book，传入真实容量。用五条混合记录、空批次、格式错误和请求拒绝验证完整流程。',
      ['book([], capacity)', 'book(raw, capacity)'],
      [['run(async()=>batch,3)', {"left":0,"messages":["成功","无效","重复","满员","成功"]}], ['run(async()=>[],5)', {"left":5,"messages":[]}], ['run(async()=>null,5)', '格式错误'], ['run(async()=>{throw Error("离线")},5)', '请求失败'], ['run(async()=>[{id:" A ",count:1},{id:"A",count:1}],2)', {"left":1,"messages":["成功","重复"]}]],
      [['Parameters<typeof run>', '[Source, number]'], ['ReturnType<typeof book>', '{left:number;messages:string[]}']],
      'B 需要两个座位但只剩一个，后面的 C 需要一个。按本题的逐行提交规则，结果如何？',
      ['B 失败，C 成功', 'B 和 C 都成功', 'B 失败，停止导入'], 0,
      '失败不写入新快照，也不中止批次。剩下的一个座位仍可分配给 C。',
    ),
  ]),
]
