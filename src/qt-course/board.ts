import { quick } from './project.ts'

// The project grows one feature per checkpoint. Earlier edits are carried forward.
export function board(step: number) {
  const toggle = step >= 2
  const remove = step >= 3
  const persist = step >= 4
  const restore = step >= 5
  const edit = (at: number, starter: string, solution: string) =>
    step === at ? `«${starter}⇒${solution}»` : solution

  const header = `#pragma once
#include <QtCore>
#include <QtQml/qqmlregistration.h>

class Board : public QAbstractListModel {
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(QString summary READ summary NOTIFY changed)
    Q_PROPERTY(QString message READ message NOTIFY changed)
    struct Task { QString title; bool done; };
    QList<Task> rows;
    QString status;
    enum { Title = Qt::UserRole + 1, Done };
${persist ? `
    QString path() const {
        const auto dir = QStandardPaths::writableLocation(QStandardPaths::AppDataLocation);
        if (dir.isEmpty() || !QDir().mkpath(dir)) return {};
        return QDir(dir).filePath("study-board.json");
    }

    bool save() const {
        QJsonArray array;
        for (const auto &row : rows)
            array.append(QJsonObject{{"title", row.title}, {"done", row.done}});
        auto data = QJsonDocument(array).toJson(QJsonDocument::Compact);
        QSaveFile file(path());
        if (!file.open(QIODevice::WriteOnly)) return false;
        if (file.write(data) != data.size()) return false;
        return ${edit(4, 'false', 'file.commit()')};
    }
` : ''}${restore ? `
    bool loaded = true;
    bool load() {
        const auto name = path();
        if (name.isEmpty()) return false;
        QFile file(name);
        if (!file.exists()) return true;
        if (!file.open(QIODevice::ReadOnly)) return false;
        const auto doc = QJsonDocument::fromJson(file.readAll());
        if (file.error() != QFileDevice::NoError || !doc.isArray()) return false;
        QList<Task> next;
        for (const auto &value : doc.array()) {
            const auto obj = value.toObject();
            const auto text = obj.value("title").toString().trimmed();
            if (text.isEmpty() || !obj.value("done").isBool()) return false;
            next.append(Task{text, obj.value("done").toBool()});
        }
        ${edit(5, 'rows.clear();', 'rows.swap(next);')}
        return true;
    }
` : ''}
    void updateSummary() {
${restore ? '        if (!loaded) status = "Read error · saving disabled";\n        else ' : '        '}${persist ? 'status = save() ? "Saved" : "Save failed · changes in memory";' : 'status = "Session only";'}
        emit changed();
    }

public:
${restore ? `    Board() {
        loaded = load();
        if (!loaded) status = "Read error · saving disabled";
    }

` : ''}    QString message() const { return status; }
    QString summary() const {
        int n = 0;
        for (const auto &t : rows) if (t.done) ++n;
        return QString("%1 / %2").arg(n).arg(rows.size());
    }

    int rowCount(const QModelIndex &parent = {}) const override {
        return parent.isValid() ? 0 : int(rows.size());
    }
    QHash<int, QByteArray> roleNames() const override {
        return {{Title, "title"}, {Done, "done"}};
    }
    QVariant data(const QModelIndex &i, int role) const override {
        if (!checkIndex(i, CheckIndexOption::IndexIsValid)) return {};
        const auto &t = rows.at(i.row());
        if (role == Title) return t.title;
        if (role == Done) return t.done;
        return {};
    }

    Q_INVOKABLE bool add(QString title) {
        title = title.trimmed();
        if (${edit(1, 'false', 'title.isEmpty()')}) return false;
        int row = rowCount();
        beginInsertRows({}, row, row);
        rows.append(Task{title, false});
        endInsertRows();
        updateSummary();
        return true;
    }
${toggle ? `
    Q_INVOKABLE void toggle(int row) {
        if (row < 0 || row >= rowCount()) return;
        rows[row].done = !rows[row].done;
        const auto i = index(row);
        emit dataChanged(i, i, {${edit(2, 'Title', 'Done')}});
        updateSummary();
    }
` : ''}${remove ? `
    Q_INVOKABLE void removeTask(int row) {
        if (row < 0 || row >= rowCount()) return;
        beginRemoveRows({}, row, row);
        ${edit(3, 'rows.removeLast();', 'rows.removeAt(row);')}
        endRemoveRows();
        updateSummary();
    }
` : ''}
signals:
    void changed();
};`

  return quick(`import QtQuick
import QtQuick.Layouts
import QtQuick.Controls

ApplicationWindow {
    visible: true
    width: 420; height: 560
    title: qsTr("Study board")
    color: "#f1f7f4"
    Board { id: board }

    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 18
        spacing: 12
        RowLayout {
            Label {
                text: qsTr("Study board")
                font.pixelSize: 24
                font.bold: true
                color: "#133735"
                Layout.fillWidth: true
            }
            Label { text: board.summary; color: "#136843" }
        }
        RowLayout {
            TextField {
                id: input
                Layout.fillWidth: true
                placeholderText: qsTr("New task")
                onAccepted: submit()
                function submit() {
                    if (board.add(text)) clear()
                }
            }
            Button { text: qsTr("Add"); onClicked: input.submit() }
        }
        ListView {
            Layout.fillWidth: true
            Layout.fillHeight: true
            clip: true
            spacing: 8
            model: board
            ScrollBar.vertical: ScrollBar {}
            delegate: Rectangle {
                id: card
                required property string title
                required property int index
                required property bool done
                width: ListView.view.width
                height: 58
                color: "white"
                radius: 12
                RowLayout {
                    anchors.fill: parent
                    anchors.margins: 8${toggle ? `
                    CheckBox {
                        checked: card.done
                        Accessible.name: card.title
                        onClicked: board.toggle(card.index)
                    }` : ''}
                    Label {
                        Layout.fillWidth: true
                        text: card.title
                        textFormat: Text.PlainText
                        elide: Text.ElideRight
                        font.strikeout: card.done
                        color: card.done ? "#687970" : "#143534"
                    }${remove ? `
                    Button {
                        text: qsTr("Delete")
                        onClicked: board.removeTask(card.index)
                    }` : ''}
                }
            }
        }
        Label {
            Layout.fillWidth: true
            text: board.message
            color: "#315d4b"
            wrapMode: Text.Wrap
        }
    }
}`, { 'board.h': header })
}
