// Extra events cannot be inferred from a current rustdoc snapshot. Keep each
// exception tied to a release note, source file or removal PR.
export type History = {
  deprecated?: string
  restored?: string
  removed?: string
  experiment?: string
  note: string
  evidence: string
  replacement?: string
  archived?: { stable: string, sig: string, flags: string }
}

const pr = (id: number) => 'https://github.com/rust-lang/rust/pull/' + id
export const history = new Map<string, History>([
  ['std/env/fn.home_dir', {
    deprecated: '1.29.0', restored: '1.87.0', evidence: pr(137327),
    note: '获取用户主目录。Windows 上解析 HOME 的行为在 1.85.0 修正，1.87.0 撤销弃用。无法确定目录时返回 None。',
  }],
  ['std/vec/fn.from_elem', {
    deprecated: '1.101.0', evidence: 'https://github.com/rust-lang/rust/blob/1.101.0/RELEASES.md',
    note: '这是 vec! 隐藏的实现细节，早期误标为稳定。官方计划移除，尚未公布移除版本。将 from_elem(x, n) 改为 vec![x; n]。',
    replacement: 'std/macro.vec', archived: { stable:'1.0.0', sig:'', flags:'' },
  }],
])
for (const crate of ['std','core']) {
  history.set(crate + '/intrinsics/fn.drop_in_place', {
    archived: { stable:'1.8.0', sig:'pub unsafe fn drop_in_place<T: ?Sized>(to_drop: *mut T)', flags:'s' },
    deprecated:'1.52.0', removed:'1.89.0', replacement:crate + '/ptr/fn.drop_in_place', evidence:pr(140151),
    note:'旧入口原地执行析构。迁移到 ptr::drop_in_place，调用者仍需确保指针对齐、有效，且不会再次析构。',
  })
  for (const sign of ['positive','negative']) {
    history.set(crate + '/primitive.f64#method.is_' + sign, {
      archived:{ stable:'1.0.0', sig:'pub fn is_' + sign + '(self) -> bool', flags:'' },
      deprecated:'1.0.0', removed:'1.97.0', replacement:crate + '/primitive.f64#method.is_sign_' + sign,
      evidence:pr(153975), note:'旧的隐藏方法用于判断浮点数的符号位。新名称明确了 +0.0 与 -0.0 的区别，与直接和零比较的结果不同。',
    })
  }
}
for (const name of ['freeze_last_access_time','freeze_last_write_time']) {
  history.set('std/os/windows/fs/trait.OpenOptionsExt#tymethod.' + name, {
    archived:{stable:'',sig:'fn ' + name + '(&mut self, freeze: bool) -> &mut Self;',flags:'up'},
    experiment:'1.94.0', removed:'1.94.1', evidence:pr(153491),
    replacement:'std/os/windows/fs/trait.OpenOptionsExt2#tymethod.' + name,
    note:'Windows 文件时间戳选项，曾作为实验方法加入 OpenOptionsExt。补丁版从旧 trait 移除并迁至 OpenOptionsExt2。实验期间没有稳定可用版本。',
  })
}
