#include "board.h"
#include <QtTest>
class BoardTest : public QObject {
    Q_OBJECT
private slots:
    void persistence()
    {
        QStandardPaths::setTestModeEnabled(true);
        QCoreApplication::setApplicationName("MomacodeBoard-" + QUuid::createUuid().toString(QUuid::WithoutBraces));
        const QString dir = QStandardPaths::writableLocation(QStandardPaths::AppDataLocation);
        QVERIFY(!dir.isEmpty() && !QDir(dir).exists());
        QFile store(QDir(dir).filePath("study-board.json"));
        {
            Board b;
            QAbstractItemModelTester tester(&b);
            QSignalSpy spy(&b, &Board::changed);
            QVERIFY(!b.add("   "));
            QCOMPARE(b.rowCount(), 0);
            QVERIFY(b.add(" A "));
            QVERIFY(b.add("B"));
            QVERIFY(b.add("C"));
            b.toggle(1);
            b.toggle(3);
            QCOMPARE(b.summary(), QString("1 / 3"));
            QCOMPARE(spy.count(), 4);
            QCOMPARE(b.message(), QString("Saved"));
        }
        {
            Board b;
            QAbstractItemModelTester tester(&b);
            QCOMPARE(b.summary(), QString("1 / 3"));
            QCOMPARE(b.data(b.index(0), Qt::UserRole + 1).toString(), QString("A"));
            QCOMPARE(b.data(b.index(1), Qt::UserRole + 2).toBool(), true);
            b.removeTask(-1);
            b.removeTask(1);
            QCOMPARE(b.summary(), QString("0 / 2"));
        }
        Board fresh;
        QCOMPARE(fresh.rowCount(), 2);
        QCOMPARE(fresh.data(fresh.index(1), Qt::UserRole + 1).toString(), QString("C"));
        const QByteArray broken = R"([{"title":"A","done":false},{"title":"B"}])";
        QVERIFY(store.open(QIODevice::WriteOnly));
        QCOMPARE(store.write(broken), broken.size());
        store.close();
        Board recovered;
        QCOMPARE(recovered.rowCount(), 0);
        QVERIFY(recovered.message().startsWith("Read error"));
        recovered.add("D");
        QVERIFY(store.open(QIODevice::ReadOnly));
        QCOMPARE(store.readAll(), broken);
        store.close();
        QVERIFY(store.remove());
        QVERIFY(QDir().rmdir(dir));
    }
};
QTEST_MAIN(BoardTest)
#include "main.moc"