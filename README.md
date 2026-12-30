# Momacode

使用 Tauri、Vue 和 TypeScript 开发的编程语言学习软件。可以在顶部切换 HTML、CSS、TS / JS、C、C++、Qt、Rust、Tauri、Dart、Flutter 和 Vue 3。十一门课的收藏、进度、课时草稿分开保存，主题和视图设置共用。

[下载最新版本](https://github.com/smilecover/Momacode/releases/latest) · [选择平台与安装包](#平台与安装包) · [构建记录](https://github.com/smilecover/Momacode/actions/workflows/installers.yml)

![桌面端学习首页](./docs/previews/desktop.png)

<p align="center">
  <img src="./docs/previews/mobile.png" alt="手机版学习首页" width="29%">
  <img src="./docs/previews/mobile-dark.png" alt="深色模式下的 Flutter 课程" width="29%">
  <img src="./docs/previews/lesson.png" alt="手机端课堂与练习" width="29%">
</p>

## 开始学习

点击「开始学习」打开第一课。每节包含讲解、代码练习和一道自测题。答对自测题后，该节会标记为已完成。按 `Ctrl+K` 搜索课时，点击小墨的头像查看进度。

### HTML 与 Vue 3 标签手册

从两门课的首页、目录或练习页打开「标签手册」，或点课堂里的「本课标签」直接跳到对应说明。手册支持分类浏览、标签名和中文用途搜索。按 `Ctrl+K` 也可以跨这两门课查找，如 `<input>`、`@click` 或「具名插槽」。

- HTML 有 145 项，覆盖 [HTML 标准的元素索引](https://html.spec.whatwg.org/multipage/indices.html#elements-3) 中的元素名称及 SVG、MathML 入口。另列出 22 种输入类型、全局属性、键盘焦点、旧写法迁移和自定义元素等。
- Vue 3 有 47 项，涵盖[单文件组件](https://cn.vuejs.org/api/sfc-spec.html)、[特殊元素](https://cn.vuejs.org/api/built-in-special-elements.html)、[内置组件](https://cn.vuejs.org/api/built-in-components.html)、[内置指令](https://cn.vuejs.org/api/built-in-directives.html)、特殊属性、组件通信和表单绑定。RouterLink 和 RouterView 单独标明为 [Vue Router 扩展](https://router.vuejs.org/zh/guide/)。
- 174 个示例可以直接编辑、运行和重置。草稿按条目独立保存，手册不占课时进度。其余 18 项提供可复制的代码和运行条件，涉及外部文件、独立脚本、构建工具或额外依赖。

运行 `pnpm run test:handbook` 可检查条目覆盖范围、搜索、课时标签关联和 Vue 示例编译。工作流在打包 Web 版前也会执行。

### HTML · 6 章 36 节

从文档、语义标签和媒体开始，学习表格、无障碍、表单与校验，最后完成海风读书会活动报名页。编辑 `index.html` 可预览整页或 HTML 片段。每节的「参考答案」可以用来对照代码，打开答案不会覆盖草稿。「结构已匹配」表示指定的练习条件已满足，不代表整份文档通过了语法检查。

HTML 练习区提供 `moma.png`、`sun.svg`、`moon.svg`、`tone.wav` 四个示例资源。只支持页内跳转，示例表单在本地回显数据，不会提交给真实服务。HTML 模式不执行用户脚本。预览区带有基础排版样式，独立使用时可自行添加 CSS。

### CSS · 6 章 36 节

从选择器与层叠开始，学习排版与配色、盒模型与定位、Flexbox、Grid、响应式布局和动效，最后为海风读书会制作一张响应式报名卡。每一节都有独立的示例与参考答案。

#### CSS 属性手册

在 CSS 首页、课程目录或练习页打开「属性手册」。课堂中的「本课属性」可直接定位到示例所用的声明。按 `Ctrl+K` 也能搜索属性名、中文用途或 `<img>` 等标签。HTML 手册中的元素可反查相关样式，遇到 `source` 这类只提供资源的节点会说明应该把样式写在哪个元素上。

手册有 35 类、1,026 项，标签筛选提供 124 个 HTML、SVG 和 MathML 节点入口。标签列表列举常用场景。先检查元素生成的盒子、父子关系和布局条件，再判断声明是否生效。可在 `object-fit` 中切换 `contain` 与 `cover`，或在 `grid-template-columns` 中试用 `80px 1fr`。编辑器单独保存每项草稿，预览下方展示示例选择器首个匹配元素的计算结果（内核能返回值时）。

离线数据快照取自 [W3C Webref CSS 8.8.4](https://github.com/w3c/webref/tree/main/packages/css)（[MIT 许可](public/webref-LICENSE.txt)）、[MDN Data 2.39.0](https://github.com/mdn/data) 和 [MDN BCD 8.1.14](https://github.com/mdn/browser-compat-data)（CC0）。三份数据去重后有 997 个名称，另按 [W3C 属性索引](https://www.w3.org/Style/CSS/all-properties.en.html) 补充 29 个草案或历史条目。自定义属性按 `--*` 计一次，排除索引占位符、选择器和仅限特定 at 规则的描述符。手册标出实验性、旧提案、前缀与弃用状态。浏览器版本按属性级记录，`CSS.supports` 只检查示例声明的语法。打印、语音媒体和空间布局等需要相应环境才能验证效果。

维护时用 `node scripts/update-css-reference.mjs` 重建固定版本的数据，正常构建无需联网更新。升级数据需同时更新脚本内的版本和归档摘要，复核 [补充定义](src/css-handbook/supplement.ts) 及中文示例，再运行 `pnpm run test:handbook` 检查属性、标签、课程关联与示例覆盖。

点「查看 HTML」查看本节提供的只读结构，在 `style.css` 中编辑样式。示例已载入基础字体、页边距和标题样式。停下输入半秒或按 `Ctrl+Enter` 更新预览，点「窄屏」可将预览限制在 300px 以内。点击预览区右上角的「等待练习」或「样式已匹配」，可逐项对照浏览器算出的值和题目目标。涉及多个宽度的题目会同时在 300px 和 600px 下检查。预览只使用本地内容。

### TypeScript 与 JavaScript · 6 章 48 节

在「TS / JS」中，前 24 节使用 `main.js`，从值与表达式、闭包、原型链深入到事件循环、并发和错误处理。后 24 节使用 `main.ts`，从类型收窄、穷尽检查深入到泛型、映射类型、条件类型与推断。最后通过本地模拟数据完成海风读书会的报名逻辑。已有 JS 基础可从第 4 章开始。

- 在「控制台」观察输出。点击中文诊断可跳到对应的代码位置。存在类型错误时仍会尝试执行可生成的 JS，语法错误会暂停执行。
- 切换到「用例」查看各组输入的预期与实际结果。部分 TS 题还会检查推断出的类型。练习状态与自测记录分开，答对自测即记录该课时完成。
- 对比「编译后 JS」和原始 TS，查看哪些标注会在运行前消失。展开「深入实验」尝试变更约束或构造反例。
- 练习使用本地编译器、ES2022 标准库和隔离的 Worker。TS 启用 `strict`、`noUncheckedIndexedAccess` 和 `exactOptionalPropertyTypes`。单文件练习支持顶层 await、控制台、计时器和微任务。每次运行最多 3 秒，最多显示 100 条日志。请使用本地模拟数据，运行区不提供 DOM、网络请求、Node.js 或外部模块。

延伸阅读可从 MDN 的[闭包](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Closures)和[使用 Promise](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Using_promises)开始，再结合 TypeScript 手册的[类型收窄](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)、[条件类型](https://www.typescriptlang.org/docs/handbook/2/conditional-types.html)与[映射类型](https://www.typescriptlang.org/docs/handbook/2/mapped-types.html)复习。

### C17 · 12 章 48 节

从 `#c/home` 开始。前四章从编译、链接和标准输入输出讲到函数、数组和二分查找。第 5 至 8 章用交换整数、移动读取位置、校验文本、扩容数组等练习学习指针、对象生存期和动态内存。可对照 [strtol](https://en.cppreference.com/w/c/string/byte/strtol.html) 和 [realloc](https://en.cppreference.com/w/c/memory/realloc.html) 的失败条件复习。

后四章处理二进制数据、文件流、链表、队列、回调、模块与测试。第 12 章交付成绩统计工具。在最后一节的参考程序中逐行输入 60 和 91，输出应为 `2 2 91 75.5`，分别表示人数、及格人数、最高分和平均分。将第二行改成 101，可验证输出 `error 2`。

### C++20 · 12 章 48 节

从 `#cpp/home` 开始，可以独立学习。前五章用构造、复制、移动、析构、对象切片和多态说明资源归属。第 6 至 9 章练习 [vector 与迭代器失效](https://en.cppreference.com/w/cpp/container/vector.html)、标准算法、范围视图、模板、[Concepts](https://en.cppreference.com/w/cpp/language/constraints.html) 与智能指针。最后学习异常处理、流、CMake、[jthread](https://en.cppreference.com/w/cpp/thread/jthread.html)、互斥锁、原子操作和异步任务。

结课项目在 60 分钟内按优先级安排任务。同分保留输入顺序，时间不够就跳过。把下面三行粘贴到参考程序的「标准输入」，应先后输出 high、mid 和 left 0。

```text
low 1 40
high 5 35
mid 3 25
```

### C 与 C++ 练习说明

- 桌面端调用本机 `clang` 和 `clang++`，请确保它们在 PATH 中。Windows 还需要可用的 C/C++ 标准库、Windows SDK 和链接器，本项目在 LLVM 与 Visual Studio C++ 工具链下验证。
- 「本机运行」默认使用第一组输入。切换到「控制台」可更改输入。非空输入末尾自动补一个缺失的换行，然后关闭标准输入。空输入直接读到 EOF。
- 「本机测试」只编译一次，每个用例启动新进程。成功退出且标准输出符合预期才通过。比较时统一 CRLF 和 LF，忽略末尾一个换行，保留其他空白。编译限时 30 秒，单次程序限时 5 秒，源码上限 128 KiB，单组输入上限 16 KiB，标准输出和错误输出各显示约 32 KiB。
- **程序以当前用户权限在本机执行，可以访问文件和网络，请只运行可信代码。** 只有明确确认后才会执行。安卓和浏览器使用编辑器做基础语法预习，完整的类型、链接和运行结果以桌面端为准。

### Qt 6.8 · 12 章 60 节

从 `#qt/home` 进入。建议先熟悉 C++ 的类、指针与 Lambda。每节都配有完整的 CMake 工程、预期效果、易错点、深入实验和随堂自测。答对自测记录进度，草稿与收藏在 Qt 课程中独立保存。

| 章节 | 学习内容 | 对照阅读 |
| --- | --- | --- |
| 1–2 | Qt Creator、Kit、Designer、事件循环、对象树、信号槽和属性 | [CMake 工程](https://doc.qt.io/qt-6/cmake-get-started.html)、[信号与槽](https://doc.qt.io/qt-6/signalsandslots.html) |
| 3–5 | Widgets 表单、布局、事件过滤、自绘、资源、列表与委托 | [模型与视图](https://doc.qt.io/qt-6/model-view-programming.html) |
| 6–8 | JSON 存档、SQLite 事务、网络协议、线程和任务取消 | [QSaveFile](https://doc.qt.io/qt-6/qsavefile.html)、[线程和 QObject](https://doc.qt.io/qt-6/threads-qobject.html) |
| 9–10 | QML 绑定、动画、列表、导航、动态加载、C++ 类型注册 | [属性绑定](https://doc.qt.io/qt-6/qtqml-syntax-propertybinding.html)、[定义 QML 类型](https://doc.qt.io/qt-6/qtqml-cppintegration-definetypes.html) |
| 11–12 | Qt Test、性能分析、发布和学习清单实战 | [Windows 部署](https://doc.qt.io/qt-6/windows-deployment.html)、[Android 部署工具](https://doc.qt.io/qt-6/android-deploy-qt-tool.html) |

点击「定位练习」跳到高亮的原始行号。应用仅将这一行的词法单元与参考写法比对，其他可行写法可能无法匹配。浏览器、Android 和 Windows 版均不内置 Qt 编译器。点「工程文件」逐个复制当前草稿和配套文件到同一目录，或从源码包中选择对应课时的 `starter` 和 `solution`。用 Qt Creator 打开其中一个目录的 CMakeLists.txt，选择 Qt 6.8 桌面 Kit 并单独构建。第 11 章的 Android 构建另需配置相应 Kit。

最后一节的参考实现位于导出目录的 `12-5/solution`。用两条任务测试勾选、删除和重新启动，再用备份过的练习文件测试损坏恢复。存档位于应用数据目录的 `study-board.json`。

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

#### Rust 标准库手册

从 Rust 首页、目录或练习进入「标准库手册」（`#rust/tags`）。课堂会列出示例涉及的常用类型。按 `Ctrl+K` 可搜 `Vec::push`、`Arc::clone`、`std::io::Error::other` 或「文件」。从类型页展开成员或特征实现，查看签名和示例。先阅读安全条件，部分官方示例故意触发编译错误或 panic。

离线正文基于 [Rust 1.101.0](https://doc.rust-lang.org/1.101.0/std/)（2026-12-24）的 x86_64 Linux rustdoc 分发包。包括 std、core、alloc 的 53,170 个公开文档条目，按路径计数，重导出和解引用转发可能指向同一 API。另有 75,794 条特征实现声明。库、模块和常用 API 提供中文导读，官方正文和发行说明保留英文。条目按需解压，可从手册跳转官方文档和源码。原文遵循 [Rust MIT 许可](public/rust-std/LICENSE-MIT.txt)。

切换对照版本可查看 0.1 至 1.101.0 的 159 份[发行记录](https://github.com/rust-lang/rust/blob/1.101.0/RELEASES.md)。稳定引入和 const 时间来自 rustdoc，按当前路径的上级版本估算可用性。弃用、移除、撤销弃用分别记录。当前文档没有完整的历史删除清单，旧路径和隐藏 API 的补充记录见 [history.ts](src/rust-std/history.ts)。未标注的时间保留未知。筛选不会重建历史签名、每个目标平台或每个 nightly 的快照。

构建应用直接使用 `public/rust-std`。重新生成快照时，在 `src-tauri/target/rust-reference` 放入官方 [rust-docs.tar.xz](https://static.rust-lang.org/dist/2026-12-24/rust-docs-1.101.0-x86_64-unknown-linux-gnu.tar.xz)（下载后改名）、[RELEASES.md](https://raw.githubusercontent.com/rust-lang/rust/1.101.0/RELEASES.md) 和 [LICENSE-MIT](https://raw.githubusercontent.com/rust-lang/rust/1.101.0/LICENSE-MIT)。使用 Windows 自带 tar.exe 或 bsdtar 执行 `pnpm run docs:rust` 后运行 `pnpm run test:handbook`。升级快照时同步修改 [生成脚本](scripts/rust-std) 的版本、日期和文件校验值，并核实历史记录及覆盖测试。

#### 桌面端工具链更新

点击头像或「软件更新」中的「本机工具链」，Rust 手册顶部也有入口。检测后先核对路径、版本和影响范围。点击「确认并更新」才会执行更新。运行中可关闭面板继续阅读，请保持应用运行。结束后会重新读取工具版本，文档快照随应用发布更新。

- Rust 通过 [rustup](https://rust-lang.github.io/rustup/basics.html) 运行 `rustup update stable --no-self-update`。仅支持已安装的 stable。保留默认工具链、其他通道与项目锁定文件。启动目录及其父目录中的最近一份工具链文件可用于提示指定版本。练习在临时目录运行，实际使用的版本还取决于 PATH 和 rustup 覆盖设置。
- [Tauri CLI](https://v2.tauri.app/reference/cli/) 可选择 npm 全局包 `@tauri-apps/cli`（`tauri` 命令）或 Cargo 的 `tauri-cli`（`cargo tauri` 命令）。两种渠道单独检测，未安装时先显示安装确认，仅处理 2.x 正式版。Cargo 会在本机编译，需要可用的 Rust 工具链。使用 `pnpm tauri` 等项目命令时请按[项目依赖更新指南](https://v2.tauri.app/develop/updating-dependencies/)维护项目自身的 CLI、API、插件和锁文件。
- [Flutter](https://docs.flutter.dev/install/upgrade) 使用 `flutter upgrade` 更新直接安装的 stable 或 beta 渠道 SDK 及其内置 Dart。需已初始化版本缓存。独立 Dart、固定提交和 FVM 项目请通过原管理工具维护。
- TypeScript 仅处理当前 Node 配套 npm 的全局正式版。向已配置的 registry 查询 latest，较新时按确切版本安装，关闭包脚本。不会改写课程项目的依赖或锁文件。

移动端和网页端不执行工具链命令。桌面端使用当前用户权限，无自动提权，用户需信任本机 PATH 和原工具管理器的下载源。

### Tauri 2 · 12 章 60 节

从 `#tauri/home` 进入。建议先掌握 Vue 3 的响应式状态、TypeScript 的异步调用和 Rust 的所有权、Result 与枚举。前 11 章是独立实验，第 12 章用五个独立阶段完成“小墨记忆卡”。所有示例默认使用 Vue、TypeScript、Vite 和 Rust。

| 章节 | 主要实验 | 延伸阅读 |
| --- | --- | --- |
| 1–2 | WebView 与宿主、启动流程、命令注册、Serde、结构化错误和二进制响应 | [环境准备](https://v2.tauri.app/start/prerequisites/)、[调用 Rust](https://v2.tauri.app/develop/calling-rust/) |
| 3–5 | 表单、异步竞态、锁、版本冲突、事件、Channel 与协作取消 | [状态管理](https://v2.tauri.app/develop/state-management/)、[向前端发送消息](https://v2.tauri.app/develop/calling-frontend/) |
| 6–7 | 多窗口、原生菜单、命令授权、资源范围与内容安全策略 | [Capabilities](https://v2.tauri.app/security/capabilities/)、[Scope](https://v2.tauri.app/security/scope/)、[CSP](https://v2.tauri.app/security/csp/) |
| 8–9 | 对话框、插件初始化、资源表、路径解析、原子替换和数据迁移 | [插件开发](https://v2.tauri.app/develop/plugins/)、[资源目录](https://v2.tauri.app/develop/resources/) |
| 10–11 | Rust 单元测试、mockIPC、模拟运行时、批处理、Windows 与 Android 打包 | [Windows 安装包](https://v2.tauri.app/distribute/windows-installer/)、[Android 签名](https://v2.tauri.app/distribute/sign/android/)、[桌面更新器](https://v2.tauri.app/plugin/updater/) |
| 12 | 记忆卡片、表单校验、复习记录、可靠保存和乐观并发控制 | [项目生成代码](./src/tauri-course/deck.ts) |

在「工程文件」中切换前后端文件查看调用链。点行号可定位到对应练习，当前课时共用一份草稿。应用内检查仅比对高亮行的写法，等价写法可能不匹配。应用不会编译或执行整套 Tauri 工程。源码包的 `starter` 和 `solution` 分别是初始工程和参考实现，每节有独立的说明。相同课时的两个版本共享练习数据，请只使用测试内容。

在所选工程的 package.json 所在目录执行 `pnpm install` 和 `pnpm tauri dev`。10-2 的模拟调用用 `pnpm dev` 在浏览器验证。最终项目位于 `12-5/solution`，可以执行 `cargo test --manifest-path src-tauri/Cargo.toml` 验证冲突处理、复习删除和存档恢复。应用数据目录内的 `deck-v1.json` 仅记录实验卡片。Android 开发需另外配置目标平台环境，11-5 只模拟离线更新元数据选择。

### Dart · 12 章 60 节

从 `#dart/home` 进入。前 6 章学习参数和类型推断、空安全、集合与惰性求值、对象设计、泛型、[模式匹配](https://dart.dev/language/patterns)和数据边界。第 7 至 11 章用逆序搜索、跨块 UTF-8 解码、回环 HTTP 服务等例子学习 [Future、Stream 与 Isolate](https://dart.dev/language/concurrency)、缓存、测试和性能。每节提供可独立运行的控制台程序和预期标准输出。

安装 Dart 3.6 或以上的 3.x SDK，Flutter SDK 已包含 Dart。解压课程源码包，进入相应的 `starter` 或 `solution`，执行 `dart pub get` 和 `dart run bin/main.dart`。在 `dart/12-5/solution` 中运行 `dart run bin/main.dart books.json --json`，复制输出的书单。去掉 `--json` 可以直接查看总进度和下一页。

### Flutter · 12 章 60 节

从 `#flutter/home` 进入。建议先掌握 Dart 的类、空安全、集合与异步。示例使用 Flutter 3.50.4、Dart 3.14.4 和 [独立的 material_ui 包](https://docs.flutter.dev/release/breaking-changes/material-ui-and-cupertino-ui)。从[约束与布局](https://docs.flutter.dev/ui/layout/constraints)到列表身份、表单、状态生命周期与导航，再学习[应用架构](https://docs.flutter.dev/app-architecture/guide)、异步竞态、动画、读屏语义、[平台通道](https://docs.flutter.dev/platform-integration/platform-channels)、偏好存储、[组件测试](https://docs.flutter.dev/cookbook/testing/widget/introduction)与打包。

先按[官方安装指引](https://docs.flutter.dev/install)准备开发环境。用 `flutter create --empty moma_lab` 创建目标平台工程，将课时目录内的文件按路径复制到工程根目录，使用示例的 pubspec.yaml。执行 `flutter pub get`、`flutter analyze`、`flutter run`。有 test 目录时可以执行 `flutter test`。第 10 章第 3 节故意省略原生处理器来练习回退逻辑。

在 `flutter/12-5/solution` 的小墨书房里打开右上角导入导出面板。使用练习数据，先复制当前内容留作备份，再粘贴 Dart 导出的 JSON 替换原书单。给海风加一页，总进度应从 5/7 变成 6/7。重新打开应用验证进度，再复制 JSON 交回命令行工具。项目用 [shared_preferences](https://pub.dev/packages/shared_preferences) 保存小型练习书单，重要数据请另作备份。

两门课在应用内只比对高亮行，等价写法可能不匹配。Flutter 的「参考界面」显示参考实现的测试截图。运行自己的修改需要本机 SDK。初始工程有意保留逻辑或编译错误，参考代码位于对应的 solution 目录。

### Vue 3 · 6 章 24 节

在「代码练习」中编辑 `App.vue`，停下输入半秒后会自动编译，也可按 `Ctrl+Enter` 重新运行。练习支持 JavaScript、`<script setup>`、`<template>` 和普通 CSS。Vue 编译器与运行时随应用提供，练习区没有第三方依赖安装功能。

收藏、学习进度、主题和每节课的草稿都保存在本机。浏览器和桌面应用的存储相互独立。HTML、CSS 和 Vue 预览在独立的 iframe 中运行。

## 本地开发

- `pnpm install` 安装前端依赖
- `pnpm test:mobile` 核对两门课的 120 节与练习行。`pnpm export:mobile` 导出到 `src-tauri/target/mobile-lessons`，重新导出会更新同名文件。`pnpm verify:mobile` 用本机 Dart 和 Flutter SDK 运行参考程序、比对输出、分析并挂载组件，测试中使用内存存储。
- `pnpm test:tauri` 核对 Tauri 课程、工程文件与 75 个练习行。`pnpm export:tauri` 把课程导出到 `src-tauri/target/tauri-lessons`。用 `pnpm verify:tauri` 可再对参考工程运行 vue-tsc、Vite、Cargo 检查和配套 Rust 单测，需要桌面开发环境。重新导出会更新同名文件，先复制到其他目录再练习。
- `pnpm test:qt` 检查 Qt 课程结构、参考修改与关键行对照。用 `pnpm export:qt` 将每节的题面、初始工程和参考工程导出到 `src-tauri/target/qt-lessons`，再次导出会更新同名文件。请复制到其他目录后练习。
- `pnpm test:native` 使用 Node.js 24.4+ 和 Clang 验证 C 与 C++ 的初始代码及参考解。运行 `pnpm test:native cpp 6 9` 单独验证 C++ 第 6 到 9 章
- `pnpm test:rust` 使用 Node.js 24.4+ 和本机 rustc 编译并执行仓库内的 Rust 课程，检查参考答案、断言、初始代码和最终命令行项目。可用 `pnpm test:rust 2 6` 单独验证第 2 和第 6 章
- `pnpm tauri dev` 启动桌面开发环境
- `pnpm tauri build` 构建桌面应用

## 软件更新

从 0.6.1 开始，点击头像下的「软件更新」即可手动检查、下载更新或关闭自动检查。Windows 宽窗口还可点击顶部的云下载按钮。0.6.0 和更早版本需先从 [GitHub Releases](https://github.com/smilecover/Momacode/releases/latest) 手动升级一次。

- 默认在界面加载后延迟检查 GitHub 最新正式版，成功后缓存 12 小时。失败后自动检查暂停 1 小时，仍可手动重试。检查只读取版本和文件信息，无需上传代码或学习记录。安装包在确认后才下载。
- Windows 安装版、macOS 和 Linux AppImage 在安装前校验更新签名及签名绑定的版本号。请先保存练习，安装时应用会退出或重启。Windows 便携版如需保持便携使用方式，请从发布页下载对应 ZIP。
- Android 按设备架构选择 APK，必要时回退到通用包。Android、DEB、RPM 通过系统浏览器下载后使用系统安装流程。iOS 与网页端提供发布页入口。
- 正式版发布任务会使用独立的更新签名密钥生成 `latest.json`。签名私钥和密码分别保存在仓库 Secrets 的 `MOMACODE_UPDATER_PRIVATE_KEY`、`MOMACODE_UPDATER_PASSWORD`，只有公钥写入应用配置。请保留签名备份，替换密钥会影响已安装版本的升级。

## 平台与安装包

从 [GitHub Releases](https://github.com/smilecover/Momacode/releases/latest) 下载。每个正式版和预发布版都附有 `SHA256SUMS.txt`。安装前可用 PowerShell 的 `Get-FileHash`、Linux 的 `sha256sum` 或 macOS 的 `shasum -a 256` 核对文件。

| 平台 | 处理器与文件格式 | 使用说明 |
| --- | --- | --- |
| Windows | x64、x86、ARM64，提供 Setup.exe 和便携 ZIP。x64、x86 另有 MSI | 普通电脑选 x64 Setup.exe。便携版需要 WebView2 运行时。安装包未进行代码签名。 |
| Android | 四架构通用 APK，另有 arm64-v8a、armeabi-v7a、x86、x86_64 独立 APK 和通用 AAB | 不确定架构时选 universal.apk。AAB 用于分发。 |
| macOS | 同时含 Apple 芯片、Intel 代码的通用 DMG 和 APP 压缩包 | 采用临时签名，未经过 Apple 公证。 |
| Linux | x64、ARM64 各提供 DEB、RPM、AppImage | 选择适合当前发行版的格式。AppImage 需赋予执行权限。 |
| iOS | ARM64 真机 IPA、ARM64 和 x86_64 模拟器 APP 压缩包 | 供开发测试。真机包需要开发者签名和描述文件才能安装。 |
| Web | 静态站点 ZIP | 将内容部署到网站根目录后用浏览器打开。 |

Windows 版采用无边框窗口。拖动顶部的课程名称或标题栏空白处可以移动窗口，双击切换最大化与还原，拖动边缘调整大小。圆角和阴影随 Windows 版本与系统设置变化。手机上点击顶部课程名可切换课程并查看各门课的进度，底部导航可切换首页、目录、练习和收藏。界面动画遵循系统的减少动态效果设置。

**安卓升级提醒**　从 0.6.0 起，GitHub 构建使用 Momacode 专用签名，无法覆盖使用本机调试证书的旧测试版。卸载会清除本机学习记录、收藏和草稿。请先保存需要的内容。后续版本沿用同一专用签名。

各平台共用十一门课程，进度、草稿和收藏保存在各自设备。移动端和浏览器可编辑 C、C++ 和 Rust、检查语法、查看用例和完成自测。这三门课的本机编译与测试仅在桌面端启用。

### GitHub 自动构建

[安装包工作流](./.github/workflows/installers.yml) 会为每个平台分别构建并验证产物。任务互相独立，一个平台失败时其余任务继续运行。

| 触发方式 | 结果 |
| --- | --- |
| 推送到 `main` | 版本不变时只构建，产物在 [Actions](https://github.com/smilecover/Momacode/actions/workflows/installers.yml) 保留 14 天。提高 `package.json` 版本时自动同步版本、打标签并在各平台验证通过后公开发布 |
| 手动运行 Run workflow | 可选择全部或任一平台。默认仅构建。Apple 队列繁忙时可用 `apple_runner` 切换构建主机，输出架构保持不变 |
| 推送 `vX.Y.Z` 标签 | 核对版本，所有安装包通过后发布 GitHub Release。Intel iOS 模拟器压缩包在发布后单独构建，并附独立的 SHA-256 校验文件 |
| 推送 `vX.Y.Z-alpha.1`、`vX.Y.Z-beta.1`、`vX.Y.Z-rc.1` 等标签 | 发布为预发布版，版本主体须与项目一致。安装文件沿用数值版本，后缀只用于区分 GitHub 发布渠道 |
| 修复流水线后手动勾选 `publish` | 在 `main` 上选择 `all`，仅当应用与对应正式版标签一致时才补发。已有 Release 不会被覆盖 |
| 单独填写 `release_only` | 在 `main` 上选择 `all`，输入已有的安装包工作流运行编号。核对来源、标签源码、各平台验证结果和产物有效期后，仅执行发布和 Intel 模拟器补充步骤 |
| 单独填写 `simulator_tag` | 在 `main` 上填写已发布的版本标签，只补充缺失的 Intel iOS 模拟器包及校验文件 |

Apple 主机选择 `auto` 时，macOS 通用包和 iOS 真机包默认用 Intel 主机，ARM64 模拟器用 Apple 芯片主机。第 2 次尝试切换到备用主机，第 3 次回到默认主机。手动指定的主机只对兼容的目标生效，模拟器始终保持对应的 CPU 架构，发布后的 Intel 模拟器补充任务独立选机。

若运行失败且唯一异常是 Apple 任务未分配主机、没有执行步骤，[恢复工作流](./.github/workflows/retry-apple.yml)会请求 GitHub 重跑失败任务及其下游任务，单次运行最多自动重试两次。已完成的任务继续沿用原产物。主动取消、编译或签名失败不会触发这种重试。达到上限后可在 Actions 中查看任务记录，选择手动补发。

如果只修复了构建脚本，可在补发时填写 `reuse_run`，值为此前 `main` 构建页面地址末尾的运行编号。工作流检查仓库、分支、应用源码和各任务状态，仅复用成功且未过期的产物。Web 包始终重新构建。修改已通过平台的打包逻辑后，请留空该字段以重新构建全部平台。

### 发布正式版

只需修改 [package.json 的 version](./package.json#L4) 并推送到 `main`。例如从 `0.6.2` 改为 `0.6.3` 或 `0.7.0`。填写三段数字，无需加 `v`。如果一次推送包含多个提交，工作流会对比推送前后的版本号。版本未变时只构建，版本回退或复用已有正式版标签时停止发布。

版本提高后，GitHub Actions 自动同步 `src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml` 和 `src-tauri/Cargo.lock` 中的应用版本，将同步提交和标签一起推送。所有构建使用同一提交，签名和更新清单沿用手动填写的版本号。自动提交不会再次触发构建。

远端会多出一个版本提交。每次开始新工作前，先用 `git pull --ff-only origin main` 同步。如果已经在本地提交了改动，可以用 `git pull --rebase origin main` 同步后再推送。只改文档且不想发布时，可在提交信息中加入 `[skip ci]`。

如遇构建失败，在原工作流选择 **Re-run failed jobs**，继续使用已生成的标签。正式版附件会逐项核对 SHA-256 后再对外公开。如果较旧版本的构建晚于新版完成，更新入口仍指向较新的正式版。

### 手动推送预发布标签

只有手动打标签时才需要先保证仓库内四处版本一致。将分支与匹配的标签一同推送，避免重复构建。

```powershell
$version = (Get-Content -Raw package.json | ConvertFrom-Json).version
git tag "v$version-rc.1"
git push --atomic origin main "v$version-rc.1"
```

安卓签名使用仓库 Actions Secrets 中的 `MOMACODE_ANDROID_KEYSTORE_BASE64` 和 `MOMACODE_ANDROID_PASSWORD`。前者是别名为 `momacode` 的 PKCS12 文件的 Base64 内容，后者是密钥库与私钥共用的密码。工作流核对签名证书指纹、应用 ID、版本及四种架构。源码不包含密钥库或密码。Windows 安装包会校验架构与 NSIS 完整性。

### 手动构建

- Windows x64 可运行 `pnpm tauri build --bundles nsis`。安装向导支持简体中文和英语，默认安装到当前用户目录。通常可在 `src-tauri/target/release/bundle/nsis/` 找到安装程序。
- Android 项目位于 `src-tauri/gen/android/`，无需重复初始化。本次使用 JDK 17、Android SDK 36 和 NDK 29，设置 `JAVA_HOME`、`ANDROID_HOME`、`NDK_HOME` 后运行下列命令。默认构建包含四种架构的通用 APK。

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
pnpm tauri android build --apk --ci
```

Android 构建产物位于 `src-tauri/gen/android/app/build/outputs/apk/universal/release/`。本地构建默认输出未签名 APK。需要单独配置签名时参阅 [Tauri 安卓签名指南](https://v2.tauri.app/distribute/sign/android/)。

课程内容在 [html-course.ts](./src/html-course.ts)、[css-course.ts](./src/css-course.ts)、[ts-course.ts](./src/ts-course.ts)、[C 和 C++ 课程](./src/native-course/index.ts)、[Qt 课程](./src/qt-course/index.ts)、[Rust 课程](./src/rust-course/index.ts)、[Tauri 课程](./src/tauri-course/index.ts)、[Dart 课程](./src/mobile-course/dart.ts)、[Flutter 课程](./src/mobile-course/flutter.ts) 和 [course.ts](./src/course.ts)。[编辑器](./src/components/Playground.vue) 根据课程选择 [HTML 预览](./src/html-preview.ts)、[CSS 预览](./src/css-preview.ts)、[TS / JS 练习](./src/script-engine.ts)、[C、C++ 和 Rust 练习](./src/components/NativeOutput.vue)、[Qt、Tauri、Dart 和 Flutter 工程练习](./src/components/ProjectOutput.vue) 或 [Vue 预览](./src/preview.ts)。

[应用图标与小墨立绘](./src/assets/brand/README.md) · [课程插画](./src/assets/course/README.md)
