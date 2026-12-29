// Keep rustc's message alongside each hint so learners can look up the exact error.
const hints: Record<string, string> = {
  E0004: '有输入没有匹配的分支。检查遗漏的枚举变体和边界值。',
  E0061: '参数数量不对。对照函数签名检查每个实参。',
  E0106: '缺少生命周期。检查返回引用借自哪个输入，或结构体借用了谁的数据。',
  E0277: '类型未满足 Trait 约束。先找出哪条操作要求这个 Trait。',
  E0282: '编译器无法推断类型。给变量或泛型参数标明具体类型。',
  E0308: '类型不匹配。对照 expected 和 found，检查引用、返回值和末尾的分号。',
  E0382: '值已移动。回看上一次赋值或传参，确认当前所有者，或改用借用。',
  E0384: '不可变绑定被再次赋值。需要原地修改时用 let mut，需要新绑定时用 let。',
  E0425: '找不到这个名字。检查拼写、作用域和导入路径。',
  E0499: '两个可变借用重叠了。先结束第一个借用，再开始第二个。',
  E0502: '共享借用和可变借用发生冲突。检查旧引用最后一次使用的位置。',
  E0505: '借用仍在使用时移走了原值。试着把移动放到最后一次使用引用之后。',
  E0515: '返回值引用了即将释放的局部数据。考虑直接返回拥有数据的值。',
  E0596: '无法取得可变借用。检查绑定能否修改，以及参数是否只有共享访问权。',
  E0597: '数据释放时还有引用需要它。延长所有者的作用域或提前用完引用。',
  E0599: '找不到匹配的方法。检查接收者的类型、Trait 导入和约束。',
  E0608: '该类型不支持这种下标访问。处理字符串时先区分字节、字符和切片。',
  E0716: '临时值在引用用完之前就被释放了。试着用 let 绑定临时值。',
}

export function compilerDiagnostic(text: string) {
  const pos = text.match(/^main\.(?:rs|c|cpp):(\d+):(\d+): (.*)/)
  const code = pos?.[3]?.match(/^error\[(E\d+)\]/)?.[1]
  const detail = pos?.[3] ?? ''
  const hint = code ? hints[code]
    : detail.includes("expected ';'") ? '检查这一行或前一条语句末尾的分号。'
    : detail.includes('undeclared identifier') ? '检查名称拼写和变量的作用域。'
    : detail.includes('no matching function') ? '核对参数数量、类型和可用的重载。' : ''
  return {
    text, line: Number(pos?.[1]), column: Number(pos?.[2]),
    hint, warning: detail.startsWith('warning'),
  }
}
