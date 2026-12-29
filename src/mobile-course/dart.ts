import { basics } from './dart-basics.ts'
import { model } from './dart-model.ts'
import { asyncChapters } from './dart-async.ts'
import { practice } from './dart-practice.ts'
import { dartProject } from './books.ts'

export const dartChapters = [...basics, ...model, ...asyncChapters, ...practice, dartProject]
