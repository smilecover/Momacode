# Momacode

使用 Tauri、Vue 和 TypeScript 开发的编程语言学习软件。可以在顶部切换 HTML、CSS、TS / JS、Rust 和 Vue 3。五门课的收藏、进度、课时草稿分开保存，主题和视图设置共用。

## 开始学习

点击「开始学习」打开第一课。每节包含讲解、代码练习和一道自测题。答对自测题后，该节会标记为已完成。按 `Ctrl+K` 搜索课时，点击小墨的头像查看进度。

### HTML · 6 章 36 节

从文档、语义标签和媒体开始，学习表格、无障碍、表单与校验，最后完成海风读书会活动报名页。编辑 `index.html` 可预览整页或 HTML 片段。每节的「参考答案」可以用来对照代码，打开答案不会覆盖草稿。「结构已匹配」表示指定的练习条件已满足，不代表整份文档通过了语法检查。

HTML 练习区提供 `moma.png`、`sun.svg`、`moon.svg`、`tone.wav` 四个示例资源。只支持页内跳转，示例表单在本地回显数据，不会提交给真实服务。HTML 模式不执行用户脚本。预览区带有基础排版样式，独立使用时可自行添加 CSS。

### CSS · 6 章 36 节

从选择器与层叠开始，学习排版与配色、盒模型与定位、Flexbox、Grid、响应式布局和动效，最后为海风读书会制作一张响应式报名卡。每一节都有独立的示例与参考答案。

点「查看 HTML」查看本节提供的只读结构，在 `style.css` 中编辑样式。示例已载入基础字体、页边距和标题样式。停下输入半秒或按 `Ctrl+Enter` 更新预览，点「窄屏」可将预览限制在 300px 以内。点击预览区右上角的「等待练习」或「样式已匹配」，可逐项对照浏览器算出的值和题目目标。涉及多个宽度的题目会同时在 300px 和 600px 下检查。预览只使用本地内容。

### TypeScript 与 JavaScript · 6 章 48 节

在「TS / JS」中，前 24 节使用 `main.js`，从值与表达式、闭包、原型链深入到事件循环、并发和错误处理。后 24 节使用 `main.ts`，从类型收窄、穷尽检查深入到泛型、映射类型、条件类型与推断。最后通过本地模拟数据完成海风读书会的报名逻辑。已有 JS 基础可从第 4 章开始。

- 在「控制台」观察输出。点击中文诊断可跳到对应的代码位置。存在类型错误时仍会尝试执行可生成的 JS，语法错误会暂停执行。
- 切换到「用例」查看各组输入的预期与实际结果。部分 TS 题还会检查推断出的类型。练习状态与自测记录分开，答对自测即记录该课时完成。
- 对比「编译后 JS」和原始 TS，查看哪些标注会在运行前消失。展开「深入实验」尝试变更约束或构造反例。
- 练习使用本地编译器、ES2022 标准库和隔离的 Worker。TS 启用 `strict`、`noUncheckedIndexedAccess` 和 `exactOptionalPropertyTypes`。单文件练习支持顶层 await、控制台、计时器和微任务。每次运行最多 3 秒，最多显示 100 条日志。请使用本地模拟数据，运行区不提供 DOM、网络请求、Node.js 或外部模块。

延伸阅读可从 MDN 的[闭包](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Closures)和[使用 Promise](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Using_promises)开始，再结合 TypeScript 手册的[类型收窄](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)、[条件类型](https://www.typescriptlang.org/docs/handbook/2/conditional-types.html)与[映射类型](https://www.typescriptlang.org/docs/handbook/2/mapped-types.html)复习。

### Rust 2024 · 12 章 72 节

点击顶部「Rust」进入课程（`#rust/home`）。每节都可以先读示例和用例，尝试修复代码，再用参考答案、深入实验和自测检查理解。

- 第 1 至 4 章从第一个 Cargo 项目开始，练习[所有权与借用](https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html)、模式匹配、集合、UTF-8 和错误处理。第 2 章第 1 节可以亲手复现移动后读取的错误，点击编译诊断跳回对应行。
- 第 5 至 7 章用泛型、Trait、生命周期、闭包和迭代器组织接口，再观察智能指针、内部可变性与析构时机。
- 第 8 至 11 章涵盖线程、通道、锁、[原子操作](https://doc.rust-lang.org/std/sync/atomic/enum.Ordering.html)、[Future](https://doc.rust-lang.org/std/future/trait.Future.html) 与执行器、[Cargo 工作空间](https://doc.rust-lang.org/cargo/reference/workspaces.html)、测试、文件读写、内存布局、unsafe 和 [C 字符串](https://doc.rust-lang.org/std/ffi/struct.CStr.html)。
- 第 12 章完成命令行阅读统计工具。按原始行号报告坏数据，按书名累计阅读时间，按阈值筛选并排序输出。

桌面版需要支持 Rust 2024 的 `rustc` 和可用的链接器。「本机运行」编译并运行 `main.rs`，「本机测试」附加用例，使用 [rustc --test](https://doc.rust-lang.org/rustc/tests/index.html) 逐项检查。**确认后代码以当前用户权限执行，可以访问文件和网络。请只运行你信任的代码。** 打开或编辑课时不会自动执行 Rust。浏览器版提供用例和基础语法检查，类型、借用与运行结果以桌面版为准。

每次运行在独立临时目录内进行，关闭标准输入，使用单文件和标准库。源码含测试最多 128 KiB，编译限时 30 秒，程序主进程限时 5 秒，标准输出和错误输出分别截取约 32 KiB。应用不安装第三方 crate。阅读统计工具在空输入时使用三条演示记录。

要验证完整的命令行流程，在 PowerShell 中执行 `cargo new reading` 和 `cd reading`，把第 12 章第 6 节的参考答案复制到 `src/main.rs`。运行下面的命令，预期只显示 `Rust: 20 min`。

```powershell
"Rust,12", "Vue,5", "Rust,8" | cargo run --quiet -- --min 20
```

### Vue 3 · 6 章 24 节

在「代码练习」中编辑 `App.vue`，停下输入半秒后会自动编译，也可按 `Ctrl+Enter` 重新运行。练习支持 JavaScript、`<script setup>`、`<template>` 和普通 CSS。Vue 编译器与运行时随应用提供，练习区没有第三方依赖安装功能。

收藏、学习进度、主题和每节课的草稿都保存在本机。浏览器和桌面应用的存储相互独立。HTML、CSS 和 Vue 预览在独立的 iframe 中运行。

## 本地开发

- `pnpm install` 安装前端依赖
- `pnpm test:rust` 使用 Node.js 24.4+ 和本机 rustc 编译并执行仓库内的 Rust 课程，检查参考答案、断言、初始代码和最终命令行项目。可用 `pnpm test:rust 2 6` 单独验证第 2 和第 6 章
- `pnpm tauri dev` 启动桌面开发环境
- `pnpm tauri build` 构建桌面应用

## Windows 和 Android 打包

两端共用五门课程，进度、草稿和收藏保存在各自设备。安卓端可以编辑 Rust、检查语法、查看用例和完成自测。Rust 本机编译与单元测试仅在桌面端启用。

- Windows x64 可运行 `pnpm tauri build --bundles nsis`。安装向导支持简体中文和英语，默认安装到当前用户目录。通常可在 `src-tauri/target/release/bundle/nsis/` 找到安装程序。
- Android 项目位于 `src-tauri/gen/android/`，无需重复初始化。本次使用 JDK 17、Android SDK 36 和 NDK 29，设置 `JAVA_HOME`、`ANDROID_HOME`、`NDK_HOME` 后运行下列命令。默认构建包含四种架构的通用 APK。

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
pnpm tauri android build --apk --ci
```

Android 构建产物位于 `src-tauri/gen/android/app/build/outputs/apk/universal/release/`。项目没有内置签名密钥。使用自己的密钥发布时，按照 [Tauri 安卓签名指南](https://v2.tauri.app/distribute/sign/android/) 配置签名，并保管好密钥。测试 APK 使用本机 Android 调试证书，正式发布前请更换。更换签名后，原测试版可能需要卸载重装，卸载会移除本机学习记录。

课程内容在 [html-course.ts](./src/html-course.ts)、[css-course.ts](./src/css-course.ts)、[ts-course.ts](./src/ts-course.ts)、[Rust 课程](./src/rust-course/index.ts) 和 [course.ts](./src/course.ts)。[编辑器](./src/components/Playground.vue) 根据课程选择 [HTML 预览](./src/html-preview.ts)、[CSS 预览](./src/css-preview.ts)、[TS / JS 练习](./src/script-engine.ts)、[Rust 练习](./src/components/RustOutput.vue) 或 [Vue 预览](./src/preview.ts)。

[应用图标与小墨立绘](./src/assets/brand/README.md) · [课程插画](./src/assets/course/README.md)
