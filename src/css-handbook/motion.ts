import { box, boxTags, paint, scene, scroll, target, teach, topics } from './model'
const transform = '变换与路径'
const tile = scene(boxTags,'适用于可变换的盒子。普通非替换行内元素先改成 inline-block。SVG 图形还要留意参考框。','变换通常只改变绘制位置，不为邻居重新留空。非 none 的 transform 还会建立层叠上下文。','<section><article>海风</article></section>',
  'article { width: 72px; margin: 36px; text-align: center; ' + paint + ' @demo}')
teach(transform,tile,`
transform 组合变换 translateX(36px) rotate(18deg)|多个函数按顺序组成矩阵，互换平移与旋转再观察中心位置。none 取消变换。
rotate 独立旋转 -15deg|正负角度控制旋转方向。可加 x 或 y 轴。独立属性与 transform 同时存在时会叠加。
scale 独立缩放 1.3 0.85|双值分别控制水平与垂直比例。单值等比缩放，负数可镜像。
translate 独立位移 35% 12px|第一个值沿 x 轴，第二个沿 y 轴。百分比一般参照被移动盒自身尺寸。
transform-origin 变换原点 left top|先设置旋转，再比较左上角与 center 的旋转中心。
transform-box 变换参考框 content-box|决定原点与百分比位移的参考边界。SVG 常用 fill-box 或 view-box。
backface-visibility 背面可见性 hidden|元素绕 Y 轴翻到背面后隐藏。改成 visible 可以看到镜像文字。
will-change 预告即将变化的属性 transform|在频繁变化前给引擎优化提示，结束后还原 auto。大量长期使用可能占用额外内存。`,
  tile.style.replace('@demo','transform: rotate(10deg); @demo'))
// Geometry demonstrations need different starting transforms.
for (const name of ['translate','rotate','scale','transform','will-change','transform-box','backface-visibility']) {
  const item = topics.get(name)!
  item.demo = { ...tile, style: name === 'backface-visibility' ? tile.style.replace('@demo','transform: rotateY(180deg); @demo') :
    name === 'transform-box' ? tile.style.replace('@demo','transform: translateX(50%); @demo') : tile.style }
}
teach(transform,tile,`
perspective 透视距离 240px|设在父级，距离越短近大远小的效果越明显。不要与元素自身的 perspective() 函数混淆。
perspective-origin 透视观察点 left top|改变父级的消失点。需先设置 perspective 并让子项产生三维变化。
transform-style 子项三维空间 preserve-3d|保留后代在三维空间中的深度。部分裁切、滤镜或透明度会强制扁平化。`,
  'section { perspective: 450px; @demo}\narticle { ' + paint + ' width: 110px; margin: 30px; transform: rotateY(48deg); }')
teach(transform,tile,`
offset 运动路径简写 path("M 50 55 L 200 98") 60% auto|按路径、进度和朝向设置。也可在斜杠后指定锚点。
offset-path 路径几何 path("M 40 45 Q 125 180 210 45")|用 SVG 路径描述运动轨迹，搭配 offset-distance: 50% 查看中点。
offset-distance 路径进度 80%|从路径起点量取距离。把 80% 依次改为 0% 和 100%。
offset-rotate 路径朝向 auto 45deg|先沿路径切线旋转，再追加指定角度。固定 0deg 可一直保持水平。
offset-anchor 路径锚点 left top|指定元素上哪个点压在路径上。改为 center 比较。
offset-position 路径参考起点 40% 50%|定义部分路径使用的起始参考位置。显式 path() 可能忽略它，试用 ray()。`,
  'section { position: relative; height: 180px; }\narticle { width: 44px; background: skyblue; offset-path: path("M 36 35 L 200 132"); offset-distance: 50%; @demo}')
const transitions = '过渡与动画'
const hover = scene('button a input div span li article img details','写在发生变化的元素上。悬停或点按让按钮获得焦点，移开或移焦查看反向变化。','需要两个不同状态、可过渡的属性和非零持续时间。把 transition 写在基础选择器里能让离开时也有过渡。','<button>试试悬停或聚焦</button>',
  'button { padding: 12px; background: skyblue; transition: transform 650ms ease; @demo}\nbutton:is(:hover,:focus) { transform: translateX(45px); background: gold; }')
teach(transitions,hover,`
transition 过渡简写 transform 600ms ease, background-color 1s|每组第一个时间是时长，第二个是延迟。逗号并列多组，避免给无关属性添加过渡。
transition-property 过渡属性列表 transform, background-color|指定哪些变化会插值，试只保留背景色观察位移是否瞬间完成。
transition-duration 过渡时长 1.5s|从起点到终点用时，0s 无补间。多值与属性列表依次对应。
transition-delay 过渡延迟 350ms|正值等待再开始，负值表示从中途开始。
transition-timing-function 过渡速度曲线 steps(4, end)|分四步完成。对照 linear 匀速和 ease-in 加速。
transition-behavior 离散过渡策略 allow-discrete|允许 display 等离散属性参与过渡，需把它们加入属性列表。入场常配合 @starting-style。
interpolate-size 固有尺寸插值 allow-keywords|允许数字长度与 auto 等关键字之间插值。把过渡属性改为 width，再让宽度从固定值变为 max-content。`)
const keyframes = '@keyframes drift {\n  from { transform: translateX(0); }\n  to { transform: translateX(88px); }\n}\n'
const motion = scene(boxTags,'把动画属性写在运动元素上，用 @keyframes 定义同名关键帧。演示使用一段可反复查看的短位移。','默认时长为 0s。简写会重置多项设置，时间线建议在简写之后声明。正式页面请为减少动态效果的偏好提供静态方案。','<article>出发</article>', keyframes + 'article { width: fit-content; ' + paint + ' animation: drift 1.6s ease-in-out 3 alternate; @demo}')
teach(transitions,motion,`
animation 关键帧动画简写 drift 1.2s ease-in-out 3 alternate|从左往右再往返，一共三轮。首个时间表示时长，第二个时间表示延迟。
animation-name 关键帧名称 drift|关联 @keyframes drift，把名称改为 none 或未定义的名字会停止动画。
animation-duration 单轮时长 3s|每轮需要三秒。把数值减半，速度将变快。时间线驱动时可考虑 auto。
animation-timing-function 关键帧缓动 linear|指定相邻关键帧间的速度变化。试用 steps(5) 查看分帧移动。
animation-delay 起播延迟 -800ms|负值让动画立即从已播放 800ms 的位置开始。正值则等待再播。
animation-delay-start 开头延迟 600ms|控制进入有效动画区间前的时间。传统写法使用 animation-delay。
animation-delay-end 结尾延迟 1s|在有效动画区间之后附加时间，区别于最后一帧是否保留。
animation-direction 播放方向 alternate-reverse|第一轮倒放，下一轮正放。比较 normal、reverse、alternate。
animation-fill-mode 有效区间外的状态 forwards|结束后保留最后采样值，backwards 影响延迟期，both 兼有二者。
animation-iteration-count 重复次数 2.5|支持非负小数，示例完成两轮再播放半轮。infinite 持续循环。
animation-play-state 播放状态 paused|改为 running 恢复。动态切换状态可从暂停位置继续播放。
animation-composition 多效果合成 add|把动画产生的变换与原有值叠加。先给元素加 rotate(12deg) 再比较 replace。`)
const timelines = '时间线与触发器'
const track = { ...scroll, tip:'滚动预览中的列表。浏览器可能认识动画却不支持指定时间线，注意检查语法支持。命名时间线使用双横线前缀。' }
const scrub = keyframes + 'div { overflow: auto; height: 142px; scroll-timeline: --feed block; }\np { height: 105px; width: 110px; background: #3388ff33; animation: drift auto linear both; animation-timeline: --feed; @demo}'
teach(timelines, { ...target,tip:track.tip },`
animation-timeline 动画进度来源 scroll()|把播放进度交给最近的滚动容器。也可使用 view() 或命名时间线。
animation-range 动画映射区间 10% 80%|滚到一成时播放，八成时完成。与视图时间线配合可使用 entry、exit 等阶段。
animation-range-start 动画区间起点 25%|把播放起点推到时间线的四分之一处。
animation-range-end 动画区间终点 70%|在时间线结束前让动画达到末帧。
animation-range-center 指针区间中心 50%|指定指针驱动区间的中心位置，需切换到 pointer-timeline 定义的时间线。
view-timeline 视图时间线 --card block|以元素进入和离开滚动区的进度建立时间线。用 animation-timeline: --card 引用。
view-timeline-axis 视图追踪轴 block|沿块方向追踪显示比例，横向滚动区可试 x。
view-timeline-inset 视图观察区内缩 12px 20px|缩小用于计算进入和离开的观察范围，分别控制首尾。
view-timeline-name 视图时间线命名 --card|给观察对象起名，让自身或后代通过同名时间线读进度。`, scrub)
teach(timelines,track,`
scroll-timeline 滚动时间线 --feed block|命名滚动容器并选择追踪方向，子项用 animation-timeline 引用它。
scroll-timeline-axis 滚动进度轴 y|把追踪轴指定为物理纵向。改成 x 时需提供横向滚动范围。
scroll-timeline-name 滚动时间线命名 --feed|同一个滚动进度可驱动多个后代元素，名字必须一致。
timeline-scope 时间线作用域 --feed|把声明放到共同祖先上，让滚动区外的兄弟元素也能引用名字。`,
  scrub.replace(' @demo','').replace('block; }','block; @demo}'))
teach(timelines,{ ...motion, markup:'<button>触发</button><article>出发</article>', scope:'新动画草案将指针、滚动进度或事件作为触发条件。命名后还要将动画绑定到同一名称。' },`
pointer-timeline 指针时间线 --cursor x|在交互区域建立横向指针时间线，目标用 animation-timeline: --cursor 接收。
pointer-timeline-axis 指针追踪方向 x|沿水平方向映射指针位置，y 改为垂直。
pointer-timeline-name 指针时间线名称 --cursor|给指针位置提供名称，供后代动画引用。
trigger-scope 触发器作用域 --go|把同一触发器名限定在一组控件和动画之间。
event-trigger 事件触发器 --go click()|在事件源上声明触发器，目标动画通过同名 animation-trigger 关联。
event-trigger-name 事件触发器名称 --go|与 event-trigger-source 组成一个命名触发条件。
event-trigger-source 触发事件 click()|指定点击动作，换成 pointerenter() 试验指针进入。
animation-trigger 动画触发动作 --go play|将动画与 --go 触发器连接，并指定触发时播放。
timeline-trigger 时间线触发器 --go view()|将元素进入视图区间作为触发条件。
timeline-trigger-source 触发进度来源 view()|关联视图、滚动或命名时间线，需要命名触发器。
timeline-trigger-name 时间触发器名称 --go|让目标使用 animation-trigger 引用相同名称。
timeline-trigger-range 触发区间组合 20% 60% / 10% 90%|斜杠前定义进入激活的范围，之后定义保持激活的范围。`, keyframes + 'article { width: fit-content; animation: drift 2s both; event-trigger: --go click(); animation-trigger: --go play; @demo}')
for (const [key,title] of [['activation','进入激活'],['active','维持激活']]) for (const [edge,label,value] of [['','区间','20% 80%'],['-start','起点','20%'],['-end','终点','80%']]) {
  teach(timelines,track,'timeline-trigger-' + key + '-range' + edge + ' ' + title + label + ' ' + value + '|在命名触发器中配置' + title + '的' + label + '，移动边界观察何时开始或退出。','div { overflow: auto; height: 140px; timeline-trigger: --go scroll(self); @demo}\np { height: 90px; }')
}
teach(transitions,{ ...box,scope:'用于发生视图切换的页面或组件。要在独立页面调用 document.startViewTransition 更新 DOM，或启用跨文档视图过渡。', tip:'这里可以观察静态样式。普通 CSS 重绘不会创建视图过渡快照。' },`
view-transition-name 视图快照名称 cover|让前后两个状态中同名元素的快照互相过渡。同一个状态中名字不能重复。
view-transition-class 过渡快照分组 tile|给多个快照复用一套过渡样式。仍需提供各自的 view-transition-name。
view-transition-group 过渡组嵌套 nearest|将快照交给最近的过渡组，便于跟随祖先共同变换。
view-transition-scope 过渡名称作用域 all|隔离子树内的过渡名称，适合重复组件。
overlay 顶层保留策略 auto|由浏览器管理 dialog 或 popover 的顶层状态。作者可用 transition: overlay .3s allow-discrete 延迟移出。`,'article { view-transition-name: cover; @demo}')
