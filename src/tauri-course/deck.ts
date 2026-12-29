import { demo } from './project.ts'

const reading = `#[derive(Clone, serde::Serialize, serde::Deserialize)]
struct Card {
    id: u32,
    question: String,
    answer: String,
    reviews: u32,
}

#[derive(Clone, serde::Serialize, serde::Deserialize)]
struct Deck {
    schema: u32,
    revision: u32,
    next: u32,
    cards: Vec<Card>,
}

fn initial() -> Deck {
    let card = Card {
        id: 1,
        question: "哪条 API 可调用 Rust 命令？".into(),
        answer: "invoke".into(),
        reviews: 0,
    };
    Deck { schema: 1, revision: 0, next: 2, cards: vec![card] }
}`

const disk = `use std::path::Path;
use std::io::{ErrorKind, Write};

fn load(path: &Path) -> Result<Deck, String> {
    let raw = match std::fs::read(path) {
        Ok(data) => data,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(initial()),
        Err(_) => return Err("无法读取存档".into()),
    };
    let deck: Deck = serde_json::from_slice(&raw).map_err(|_| "存档解析失败")?;
    let mut ids = std::collections::HashSet::new();
    let invalid = deck.cards.iter().any(|c| {
        c.id == 0 || c.id >= deck.next || !ids.insert(c.id)
            || c.question.trim().is_empty() || c.answer.trim().is_empty()
    });
    if deck.schema != 1 || deck.next == 0 || invalid {
        return Err("存档版本或数据异常".into());
    }
    Ok(deck)
}

fn save(path: &Path, deck: &Deck) -> Result<(), String> {
    let dir = path.parent().ok_or("目录不存在")?;
    let mut tmp = tempfile::NamedTempFile::new_in(dir).map_err(|_| "无法创建临时文件")?;
    let data = serde_json::to_vec(deck).map_err(|_| "编码失败")?;
    tmp.write_all(&data).map_err(|_| "写入失败")?;
    tmp.as_file().sync_all().map_err(|_| "同步失败")?;
    tmp.persist(path).map_err(|_| "提交失败")?;
    Ok(())
}`

const tests = `#[cfg(test)]
mod tests {
    use super::*;

    fn add(question: &str) -> Edit {
        Edit::Add { question: question.into(), answer: "42".into() }
    }

    #[test]
    fn validate_and_conflict() {
        let before = initial();
        assert!(apply(&before, 0, add(" ")).is_err());
        let after = apply(&before, 0, add(" B ")).unwrap();
        assert_eq!(after.cards[1].question, "B");
        assert_eq!(after.revision, 1);
        assert!(apply(&after, 0, add("stale")).is_err());
        assert_eq!(before.cards.len(), 1);
    }

    #[test]
    fn review_and_delete_by_id() {
        let deck = apply(&initial(), 0, add("B")).unwrap();
        let deck = apply(&deck, 1, Edit::Review { id: 2 }).unwrap();
        let deck = apply(&deck, 2, Edit::Remove { id: 1 }).unwrap();
        assert_eq!(deck.cards[0].id, 2);
        assert_eq!(deck.cards[0].reviews, 1);
        assert!(apply(&deck, 3, Edit::Review { id: 1 }).is_err());
    }

    #[test]
    fn roundtrip_and_corruption() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("deck.json");
        let deck = apply(&load(&path).unwrap(), 0, add("B")).unwrap();
        save(&path, &deck).unwrap();
        assert_eq!(load(&path).unwrap().cards.len(), 2);
        std::fs::write(&path, b"{").unwrap();
        assert!(load(&path).is_err());
        assert_eq!(std::fs::read(&path).unwrap(), b"{");
    }
}`

export function deck(step: number) {
  const write = step >= 2
  const review = step >= 3
  const persist = step >= 4
  const final = step >= 5
  const edit = (at: number, from: string, to: string) => step === at ? `«${from}⇒${to}»` : to

  const update = `#[derive(serde::Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
enum Edit {
    Add { question: String, answer: String },${review ? `
    Review { id: u32 },
    Remove { id: u32 },` : ''}
}

fn apply(old: &Deck, base: u32, edit: Edit) -> Result<Deck, String> {
    ${final ? `if ${edit(5, 'false', 'base != old.revision')} { return Err("版本冲突，请刷新后重试".into()); }` : 'let _ = base; // 最后一节增加版本校验'}
    let mut next = old.clone();
    match edit {
        Edit::Add { question, answer } => {
            let question = question.trim();
            let answer = answer.trim();
            if ${edit(2, 'false', 'question.is_empty() || answer.is_empty()')} {
                return Err("请填写问题和答案".into());
            }
            if question.chars().count() > 120 || answer.chars().count() > 500 {
                return Err("内容过长".into());
            }
            let id = next.next;
            next.next = id.checked_add(1).ok_or("编号已满")?;
            next.cards.push(Card {
                id, question: question.into(), answer: answer.into(), reviews: 0,
            });
        }${review ? `
        Edit::Review { id } => {
            let card = next.cards.iter_mut().find(|c| ${edit(3, 'c.id == 1', 'c.id == id')})
                .ok_or("卡片不存在")?;
            card.reviews = card.reviews.checked_add(1).ok_or("次数已满")?;
        }
        Edit::Remove { id } => {
            let len = next.cards.len();
            next.cards.retain(|c| ${edit(3, 'c.id == id', 'c.id != id')});
            if next.cards.len() == len { return Err("卡片不存在".into()); }
        }` : ''}
    }
    next.revision = old.revision.checked_add(1).ok_or("版本已满")?;
    Ok(next)
}`

  const state = `use std::sync::{Arc, Mutex};
struct Store {
    data: Mutex<Result<Deck, String>>,${persist ? '\n    path: Option<std::path::PathBuf>,' : ''}
}
type Shared = Arc<Store>;

#[tauri::command]
async fn snapshot(state: tauri::State<'_, Shared>) -> Result<Deck, String> {
    let store = Arc::clone(state.inner());
    tauri::async_runtime::spawn_blocking(move || {
        let data = store.data.lock().map_err(|_| "状态不可用")?;
        data.clone()
    }).await.map_err(|_| "读取任务失败")?
}${write ? `

#[tauri::command]
async fn change(state: tauri::State<'_, Shared>, base: u32, edit: Edit) -> Result<Deck, String> {
    let store = Arc::clone(state.inner());
    tauri::async_runtime::spawn_blocking(move || {
        let mut data = store.data.lock().map_err(|_| "状态不可用")?;
        let old = data.as_ref().map_err(Clone::clone)?;
        let next = apply(old, base, edit)?;
        ${persist ? edit(4, '// save before publishing', 'save(store.path.as_deref().ok_or("无存档路径")?, &next)?;') + '\n        ' : ''}*data = Ok(next.clone());
        Ok(next)
    }).await.map_err(|_| "更新任务失败")?
}` : ''}`

  const setup = persist ? `        .setup(|app| {
            use tauri::Manager;
            let path = app.path().app_data_dir().ok().map(|d| d.join("deck-v1.json"));
            let loaded = path.as_deref().ok_or_else(|| "目录不可用".to_string())
                .and_then(|file| {
                    std::fs::create_dir_all(file.parent().ok_or("无父目录")?)
                        .map_err(|_| "无法创建目录")?;
                    load(file)
                });
            app.manage(Arc::new(Store { data: Mutex::new(loaded), path }));
            Ok(())
        })` : '        .manage(Arc::new(Store { data: Mutex::new(Ok(initial())) }))'

  const web = `<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'

type Card = { id: number; question: string; answer: string; reviews: number }
type Deck = { revision: number; cards: Card[] }
const deck = ref<Deck>()
const busy = ref(false)
const error = ref('')
const revealed = ref<number>()
${write ? `const question = ref('')
const answer = ref('')
type Edit = { op: 'add'; question: string; answer: string }${review ? " | { op: 'review' | 'remove'; id: number }" : ''}

async function change(edit: Edit) {
  if (busy.value || !deck.value) return
  busy.value = true
  error.value = ''
  try {
    deck.value = await invoke<Deck>('change', { edit, base: deck.value.revision })
    if (edit.op === 'add') { question.value = ''; answer.value = '' }
    revealed.value = undefined
  } catch (e) { error.value = String(e) }
  finally { busy.value = false }
}
` : ''}
async function refresh() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try { deck.value = await invoke<Deck>('${edit(1, 'load', 'snapshot')}') }
  catch (e) { error.value = String(e) }
  finally { busy.value = false }
}
onMounted(refresh)
</script>

<template>
  <main>
    <h1>小墨记忆卡</h1>
    <button :disabled="busy" @click="refresh">刷新</button>
    <span v-if="deck">共 {{ deck.cards.length }} 张 · 版本 {{ deck.revision }}</span>
    <p role="alert" v-if="error">{{ error }}</p>${write ? `
    <form @submit.prevent="change({ op: 'add', question, answer })">
      <input v-model="question" placeholder="问题" aria-label="问题">
      <input v-model="answer" placeholder="答案" aria-label="答案">
      <button :disabled="busy || !deck">添加</button>
    </form>` : ''}
    <article v-for="card in deck?.cards" :key="card.id">
      <strong>{{ card.question }}</strong>
      <p v-if="revealed === card.id">{{ card.answer }}</p>
      <p>已复习 {{ card.reviews }} 次</p>
      <button @click="revealed = revealed === card.id ? undefined : card.id">翻面</button>${review ? `
      <button :disabled="busy" @click="change({ op: 'review', id: card.id })">记住了</button>
      <button :disabled="busy" @click="change({ op: 'remove', id: card.id })">删除</button>` : ''}
    </article>
  </main>
</template>`
  const rust = [reading, write && update, persist && disk, state, final && tests].filter(Boolean).join('\n\n')
  return demo(rust, '', { setup, web, deps: persist ? 'tempfile = "3"' : '' })
}
