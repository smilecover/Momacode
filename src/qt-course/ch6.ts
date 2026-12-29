import { chapter } from '../course.ts'
import { lab, core, cpp } from './project.ts'

export const ch6 = chapter(6, '文件与数据库', '设置、JSON、安全写入与 SQLite', [
  lab('路径与 QSettings 偏好', 16,
    '用户偏好适合存入 QSettings，较大的文档和数据库可放进 QStandardPaths::AppDataLocation 返回的应用目录。使用前设置组织名和应用名，检查路径非空，用 QDir::mkpath 建立目录。',
    '设置使用分组和键避免重名。示例在临时目录使用 IniFormat，便于观察且不污染系统设置。第一个对象写入后同步，第二个对象模拟重启读取。首次使用时传入合理默认值。',
    '工作目录受启动方式影响。不要假设安装目录可写，也不要用普通偏好设置存储敏感凭据。',
    core(`QTemporaryDir dir;
if (!dir.isValid()) return 1;
QString path = dir.filePath("prefs.ini");
QSettings prefs(path, QSettings::IniFormat);
prefs.setValue("editor/size", 18);
prefs.sync();
if (prefs.status() != QSettings::NoError) return 2;
QSettings fresh(path, QSettings::IniFormat);
qInfo() << fresh.value("«view⇒editor»/size", 14).toInt();`),
    '让读取时使用与写入一致的分组。',
    '打印刚保存的字号 18。临时目录在程序结束后清理。',
    '删去写入语句再运行，验证首次启动使用 14。把相同键放进 beginGroup 与 endGroup 之间。',
    '为什么提供默认值？', ['处理第一次运行时不存在的键', '保证磁盘一定可写', '强制清空旧值'], 0,
    '默认值让缺失的偏好有可解释的初始行为。'),
  lab('QFile 与文本流', 16,
    'QFile 提供文件读写和错误信息。QTextStream 在字节设备与 QString 之间转换，并能按行读取。读取大文件时逐行处理，避免 readAll 一次占用整份文件大小的内存。',
    '先检查 open，再设置流编码。readLine 去掉行尾，trimmed 处理首尾空白。这里用临时目录准备固定输入，写完关闭后再以只读方式打开。',
    '空行不等于文件结尾。循环应检查 atEnd，循环后还要检查设备错误，区分正常结束与读取失败。',
    core(`QTemporaryDir dir;
if (!dir.isValid()) return 1;
QFile f(dir.filePath("tasks.txt"));
QByteArray data("Qt\\n   \\nC++\\n");
if (!f.open(QIODevice::WriteOnly) || f.write(data) != data.size()) return 2;
f.close();
if (!f.open(QIODevice::ReadOnly | QIODevice::Text)) return 3;
QTextStream in(&f);
in.setEncoding(QStringConverter::Utf8);
int count = 0;
while (!in.atEnd()) {
    QString line = in.readLine();
    if (!line.«isEmpty⇒trimmed().isEmpty»()) ++count;
}
if (f.error() != QFileDevice::NoError) return 4;
qInfo() << count;`),
    '统计有效任务数，忽略只包含空格的行。',
    '输出 2，Qt 和 C++ 两行被保留。',
    '加入真正的空行、制表符和没有换行符的最后一行，预先写出期待结果。',
    '为什么不能遇到空行就终止循环？', ['空行必然触发异常', 'readLine 会清空整个文件', '后面可能还有有效记录'], 2,
    '内容是否为空与设备是否读完是两件事。'),
  lab('JSON 解析与字段校验', 17,
    '配置文件载入可拆为三层。先用 QJsonParseError 定位语法错误，再验证顶层是对象或数组，最后按业务规则检查字段类型、范围和必填项。',
    'QJsonValue 对缺失字段返回 Undefined，对显式 null 返回 Null。直接 toString 可能让缺失字段和空字符串看起来一样。先做类型检查，再处理空白，让错误有明确来源。',
    '字符串 "12" 和数字 12 是不同的 JSON 类型。对格式变化设置版本号并显式迁移，避免静默写回错误值。',
    core(`QJsonParseError err;
auto doc = QJsonDocument::fromJson(R"({"title":"  Qt  "})", &err);
if (err.error != QJsonParseError::NoError || !doc.isObject()) return 1;
auto title = doc.object().value("title");
if (!title.«isDouble⇒isString»()) return 2;
QString text = title.toString().trimmed();
if (text.isEmpty()) return 3;
qInfo() << text;`),
    '只接收字符串标题，并保留非空校验。',
    '正常输入输出 Qt。改成数字标题时进程返回 2。',
    '分别测试空对象、null、纯空格和缺失右括号，记录各自在哪层被拒绝。',
    '合法 JSON 是否保证拥有合适的业务字段？', ['保证所有字段存在', '不保证，还要校验结构和类型', '保证所有数字为整数'], 1,
    'JSON 解析只负责语法，业务约束需要程序自己表达。'),
  lab('QSaveFile 可靠替换', 17,
    '直接以 WriteOnly 打开已有文件可能先截断旧内容。QSaveFile 默认把数据写到临时文件，最后用 commit 完成替换。失败时可以放弃本次写入，旧版内容仍有机会保留。',
    '检查 open 和 write 返回值，一旦发现上游数据不完整可调用 cancelWriting。commit 同样要检查，它可能因文件系统或权限问题失败。只有成功后才应清除界面的未保存标记。',
    '析构未提交的 QSaveFile 会放弃临时内容。开启直接写入回退可能失去原子替换保障，不能将一次提交当成多文件事务。',
    core(`QTemporaryDir dir;
if (!dir.isValid()) return 1;
QString path = dir.filePath("tasks.json");
QSaveFile out(path);
QByteArray json = "[]";
if (!out.open(QIODevice::WriteOnly) || out.write(json) != json.size()) return 2;
«out.cancelWriting();⇒if (!out.commit()) return 3;»
QFile saved(path);
if (!saved.open(QIODevice::ReadOnly)) return 4;
qInfo() << saved.readAll();`),
    '检查提交结果，失败返回 3。',
    '重新打开目标文件能读到空数组 []。',
    '先在临时目录写入旧版内容，在 commit 前取消写入，验证旧文件保持原样。',
    '哪一步成功后才能将界面标为已保存？', ['构造 QSaveFile', 'commit 返回 true', '组织好 JSON'], 1,
    '写入临时文件之后还需要成功提交目标文件。'),
  lab('SQLite 绑定参数与事务', 22,
    'QtSql 通过驱动提供统一接口。为练习创建 QSQLITE 内存数据库，检查 open，并在事务内准备查询。命名占位符让值与 SQL 结构分离，带引号的标题也能原样保存。',
    '事务把相关写入组织为一个整体。先开启再执行，任一操作失败就回滚，最后检查 commit。SELECT 成功后调用 next 移到记录再取列值。生产中用 lastError 记录失败步骤。',
    '查询应在所属连接的线程中使用。连接名要唯一，需要 removeDatabase 时先让查询和所有连接句柄离开作用域。',
    cpp('Core Sql', `auto db = QSqlDatabase::addDatabase("QSQLITE");
db.setDatabaseName(":memory:");
if (!db.open()) return 1;
QSqlQuery q(db);
if (!q.exec("CREATE TABLE task(title TEXT UNIQUE)") || !db.transaction()) return 2;
if (!q.prepare("INSERT INTO task VALUES (:title)")) { db.rollback(); return 3; }
q.bindValue("«:name⇒:title»", "Moma's Qt");
if (!q.exec() || !db.commit()) { db.rollback(); return 4; }
if (!q.exec("SELECT title FROM task") || !q.next()) return 5;
qInfo() << q.value(0).toString();`),
    '修正参数名，与 INSERT 中的命名占位符保持一致。',
    '查询输出包含单引号的 Moma\'s Qt，重启后使用全新内存库。',
    '在同一事务中插入两个相同标题，触发唯一约束。回滚后用 COUNT(*) 验证没有部分写入。',
    '为什么不直接把标题拼进 SQL？', ['参数绑定能正确区分数据与查询结构', '绑定自动创建表', '绑定会替你提交事务'], 0,
    '驱动按参数传递值，查询结构不随标题内容变化。'),
])
