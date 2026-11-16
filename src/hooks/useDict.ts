import type { DictResult } from '@/api'
import { useEffect, useSyncExternalStore } from 'react'

import { getDictByTypeApi } from '@/api'

export interface DictObject {
  list: { value: DictResult['dictValue'], label: DictResult['dictLabel'], [key: string]: unknown }[]
  /** dictValue -> dictLabel */
  valueToLabel: Record<string, string>
  /** dictLabel -> dictValue */
  labelToValue: Record<string, DictResult['dictValue']>
}

type DictMap<T extends string[]> = {
  [K in T[number]]: DictObject
}

// useSyncExternalStore 要求 getSnapshot 返回稳定引用，否则无限渲染
const EMPTY_DICT: DictObject = { list: [], valueToLabel: {}, labelToValue: {} }

const dictMapCache = new Map<string, DictObject>()
const dictListeners = new Map<string, Set<() => void>>()
const dictRevisions = new Map<string, number>()
// 请求单飞：并发挂载复用同一个 Promise，避免重复请求
const dictPromiseCache = new Map<string, Promise<DictObject>>()

function subscribeDict(dict: string, listener: () => void): () => void {
  let listeners = dictListeners.get(dict)
  if (!listeners) {
    listeners = new Set()
    dictListeners.set(dict, listeners)
  }
  listeners.add(listener)
  return () => {
    listeners!.delete(listener)
    if (listeners!.size === 0)
      dictListeners.delete(dict)
  }
}

function getDict(dict: string): DictObject {
  return dictMapCache.get(dict) ?? EMPTY_DICT
}

function getRevision(dict: string): number {
  return dictRevisions.get(dict) ?? 0
}

function notifyDict(dict: string) {
  dictRevisions.set(dict, getRevision(dict) + 1)
  dictListeners.get(dict)?.forEach(cb => cb())
}

function fetchDict(dict: string): Promise<DictObject> {
  const cached = dictMapCache.get(dict)
  if (cached)
    return Promise.resolve(cached)

  const flying = dictPromiseCache.get(dict)
  if (flying)
    return flying

  const promise = getDictByTypeApi(dict)
    .then((res: DictResult[]) => {
      const value = transformDict(res)
      dictMapCache.set(dict, value)
      dictPromiseCache.delete(dict)
      notifyDict(dict)
      return value
    })
    .catch((err) => {
      // 失败时清除 promise，允许后续调用重试
      dictPromiseCache.delete(dict)
      throw err
    })

  dictPromiseCache.set(dict, promise)
  return promise
}

export function useDictItem(dict: string): DictObject {
  const value = useSyncExternalStore(
    cb => subscribeDict(dict, cb),
    () => getDict(dict),
  )

  useEffect(() => {
    if (!dictMapCache.has(dict) && !dictPromiseCache.has(dict))
      fetchDict(dict)
  }, [dict])

  return value
}

/**
 * 字典 hooks，一次订阅多个字典类型
 */
export function useDict<T extends string[]>(...dicts: T): DictMap<T> {
  const signature = dicts.join('\0')

  useSyncExternalStore(
    (cb) => {
      const unsubs = dicts.map(dict => subscribeDict(dict, cb))
      return () => unsubs.forEach(unsub => unsub())
    },
    () => dicts.map(dict => `${dict}:${getRevision(dict)}`).join('|'),
  )

  useEffect(() => {
    const types = signature ? signature.split('\0') : []
    for (const dict of types) {
      if (!dictMapCache.has(dict) && !dictPromiseCache.has(dict))
        fetchDict(dict)
    }
  }, [signature])

  const result = {} as DictMap<T>
  for (const dict of dicts)
    result[dict as T[number]] = getDict(dict)
  return result
}

function transformDict(items: DictResult[]): DictObject {
  const valueToLabel: Record<string, string> = {}
  const labelToValue: Record<string, DictResult['dictValue']> = {}
  for (const item of items) {
    valueToLabel[item.dictValue] = item.dictLabel
    labelToValue[item.dictLabel] = item.dictValue
  }
  return {
    list: items.map(item => ({ ...item, value: item.dictValue, label: item.dictLabel })),
    valueToLabel,
    labelToValue,
  }
}
