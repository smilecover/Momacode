import { chapter } from '../course.ts'
import { lab, cpp } from './project.ts'

export const ch7 = chapter(7, '网络与协议', '异步请求、超时、TCP 与 UDP', [
  lab('构造 URL 与查询参数', 15,
    'QUrl 把协议、主机、路径、查询和片段分开表示。拼接用户给出的搜索词时，文本中的 & 可能被解释为下一个参数。QUrlQuery 让每个键值对拥有独立边界。',
    '先通过 addQueryItem 组织参数，再 setQuery 写回。toEncoded 适合观察传输表示。编码规则要遵守服务协议，尤其注意表单把加号当空格的约定与普通 URL 查询的差异。',
    '不要先对整条 URL 做百分号编码。URL 可以出现在日志中，避免把敏感信息放进搜索参数。',
    cpp('Core Network', `QUrl url("https://example.org/search");
QUrlQuery query;
query.addQueryItem("q", "Qt & C++");
query.addQueryItem("page", "2");
«url.setFragment("page");⇒url.setQuery(query);»
qInfo() << url.toEncoded();
qInfo() << QUrlQuery(url).queryItems().size();`),
    '将两个查询项写回 URL，保留搜索词中的 &。',
    '编码结果里词内的 & 表示为 %26，查询项总数为 2。程序不会发起网络请求。',
    '加入同名 tag 两次，比较 queryItemValue 和 allQueryItemValues 的结果。',
    '为什么不把查询条件放在 fragment 中？', ['片段会自动转为 POST', '片段会创建数据库', '片段通常仅供客户端使用'], 2,
    'HTTP 请求目标不包含 URL 的片段部分。'),
  lab('QNetworkAccessManager 与回复', 19,
    'QNetworkAccessManager 管理请求、连接与缓存，通常在所属线程中长期复用。get 会立即返回 QNetworkReply 指针，数据稍后到达。用本地 data URL 可以离线练习完整的异步读取过程。',
    '把 finished 接到带上下文的回调，先检查 error，成功后读取剩余字节。真实 HTTP 还要检查 HttpStatusCodeAttribute 和内容类型，再解析业务数据。大文件应连接 readyRead 分块消费。',
    '回复在 finished 时也可能表示失败。不要在信号回调里直接销毁它，用 deleteLater 安排安全清理。',
    cpp('Core Network', `QNetworkAccessManager manager;
QNetworkRequest req(QUrl("data:text/plain,Qt6"));
auto *reply = manager.get(req);
QObject::connect(reply, &QNetworkReply::finished, &app, [reply] {
    if (reply->error() == QNetworkReply::NoError)
        qInfo() << reply->«read(1)⇒readAll()»;
    else qWarning() << reply->errorString();
    reply->deleteLater();
    QCoreApplication::quit();
});
return app.exec();`),
    '一次取出回复中所有尚未读取的字节。',
    '离线输出完整的 Qt6，随后退出事件循环。',
    '先 read(1) 再 readAll，观察第二次读取还剩哪些字节。用空载荷验证成功和非空是两个条件。',
    'finished 是成功的充分条件吗？', ['还要检查错误和协议状态', '只要触发就成功', '只有成功才会发出'], 0,
    '完成说明请求已经结束，错误也会结束请求。'),
  lab('取消、超时和过期结果', 18,
    '输入变化快于响应时，旧请求可能最后返回。发出请求时保存递增序号，完成时与最新序号比较，只有最新结果能更新界面。取消旧请求可以减少资源消耗，序号仍是最后的保护。',
    '本例用两个定时事件模拟乱序。真实请求可给 QNetworkRequest 设置 setTransferTimeout 限制无数据传输的时间。要限制总时长，可用以 reply 为上下文的单次计时器，在仍运行时调用 abort。',
    '超时、用户取消和网络错误应分别提示。不要让延迟回调引用早已销毁的局部请求对象，也不要无限重试非幂等写操作。',
    cpp('Core Network', `int latest = 0;
auto search = [&](QString word, int delay) {
    int id = ++latest;
    QTimer::singleShot(delay, &app, [word, id, &latest] {
        if (id «==⇒!=» latest) return;
        qInfo() << word;
    });
};
search("Q", 80);
search("Qt", 10);
QTimer::singleShot(160, &app, &QCoreApplication::quit);
return app.exec();`),
    '丢弃序号已经过期的结果。',
    '只输出 Qt，随后到达的 Q 没有覆盖最新状态。',
    '再加入第三个请求，调换完成顺序。验证判断依据是发起顺序而非完成时刻。',
    '为什么取消后仍建议比较请求序号？', ['序号可代替所有网络错误', '旧结果可能已经进入回调队列', '序号会降低延迟'], 1,
    '序号把结果与当前意图对应起来，可以识别过期回调。'),
  lab('TCP 字节流与分帧', 20,
    'QTcpSocket 连接后可以 write，收到 readyRead 时只能确定有字节可读。一次发送可能拆成多次读取，多次发送也可能合并到一起。协议需要自行定义消息边界。',
    '示例以换行分隔 UTF-8 消息，用 QByteArray 模拟两次 readAll。先追加到持久缓冲区，再循环找分隔符。每轮取走一帧并保留剩余字节，完整后才解码。每个套接字都要有独立缓冲区。',
    '生产中限制帧长和缓冲区上限。二进制载荷可能包含分隔符，可改用明确字节序的长度前缀，分配内存前先校验长度。',
    cpp('Core Network', `QByteArray buffer;
auto feed = [&](const QByteArray &chunk) {
    buffer += chunk;
    qsizetype end;
    «if⇒while» ((end = buffer.indexOf('\\n')) >= 0) {
        qInfo() << QString::fromUtf8(buffer.left(end));
        buffer.remove(0, end + 1);
    }
};
feed("Hel");
feed("lo\\nQt\\nPar");
qInfo() << buffer;`),
    '在一次读取中处理所有完整帧，保留最后的不完整消息。',
    '依次输出 Hello、Qt 和剩余的 Par。',
    '逐字节喂入同一串数据，再一次性输入整段。两种分块方式应得到一致结果。',
    '一次 readyRead 能确定收到几条完整消息吗？', ['总是一条', '总是等于 write 次数', '不能，需要协议解析'], 2,
    'TCP 提供按序字节流，消息边界由应用层协议定义。'),
  lab('UDP 本机数据报', 19,
    'QUdpSocket 以数据报为单位收发。接收端绑定回环地址并请求端口 0，系统选择可用端口，发送端用 localPort 取得真实端口。练习数据只在本机传递。',
    '监听 readyRead 后循环检查 hasPendingDatagrams。receiveDatagram 保留一份数据报和来源信息。希望发现丢失、重复或乱序时，协议中要携带序号并明确处理策略。',
    'UDP 不保证交付。发送函数成功仅说明本地接受了数据，不能作为对端完成处理的证据。示例用超时退出避免等待过久。',
    cpp('Core Network', `QUdpSocket receiver, sender;
QHostAddress local(QHostAddress::LocalHost);
if (!receiver.bind(local, 0)) return 1;
QObject::connect(&receiver, &QUdpSocket::readyRead, &app, [&] {
    while (receiver.hasPendingDatagrams())
        qInfo() << receiver.receiveDatagram().data();
    app.quit();
});
QTimer::singleShot(0, &app, [&] {
    sender.writeDatagram(QByteArray("Qt"), local, «sender⇒receiver».localPort());
});
QTimer::singleShot(1500, &app, [] { QCoreApplication::exit(2); });
return app.exec();`),
    '将数据报发往接收端实际绑定的端口。',
    '本机允许回环通信时输出 Qt 并正常退出。超时则返回 2。',
    '在同一回调发送两个不同编号的数据报，改为收到两个后退出，分别记录来源端口。',
    'UDP 与 TCP 在消息边界上有何差别？', ['TCP 一次读取固定一帧', 'UDP 保留数据报边界', '两者都按行读取'], 1,
    'UDP 逐个接收数据报，TCP 需要额外的分帧协议。'),
])
