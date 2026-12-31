export interface QueueReconcileResult {
  queue: string[]
  known: Set<string>
  changed: boolean
}

/**
 * 曲库变化时校正播放队列。
 *
 * - 保留队列中仍在曲库里的曲目，维持用户排好的顺序
 * - 仅追加「从未出现过」的新曲目；被用户移出队列的曲目（在 known 中）不会自行返回
 * - 首次加载且此前没有保存过 known 时：若保存过队列（旧版本数据），把当前曲库都视作已知，
 *   只保留已保存队列里仍存在的曲目；若是全新安装（没有保存过队列），则把所有曲目填入队列
 * - 元数据更新等导致 tracks 变化但曲目集合不变时返回 changed=false，避免无意义的队列状态更新
 */
export function reconcileQueue(
  prevQueue: string[],
  libraryIds: string[],
  knownIds: Set<string> | null,
  hasStoredQueue = true,
): QueueReconcileResult {
  const nextKnown = new Set(knownIds ?? [])
  if (libraryIds.length === 0) {
    return { queue: prevQueue, known: knownIds ?? nextKnown, changed: false }
  }
  const inLibrary = new Set(libraryIds)
  if (knownIds === null && hasStoredQueue) {
    for (const id of libraryIds) nextKnown.add(id)
  }
  const valid = prevQueue.filter((id) => inLibrary.has(id))
  const fresh = libraryIds.filter((id) => !nextKnown.has(id))
  for (const id of libraryIds) nextKnown.add(id)
  const queue = [...valid, ...fresh]
  const changed =
    queue.length !== prevQueue.length || queue.some((id, index) => id !== prevQueue[index])
  return { queue: changed ? queue : prevQueue, known: nextKnown, changed }
}

/**
 * 本地曲库恢复后校正当前曲目（只在 IndexedDB 读取结束后调用一次）：
 * - 仍存在于当前曲库或已恢复记录中的 id 保持不动
 * - 其他设备遗留的 local:* id（本机 IndexedDB 里没有）回退到曲库第一首或已恢复的本地曲目
 * - 非本地 id 暂不判定，等扫描曲目加载完成后由 refreshTracks 处理，避免本地库先就绪时把记住的扫描曲目冲掉
 */
export function reconcileCurrentTrackAfterLocalRestore(
  prevId: string | null,
  libraryIds: string[],
  localIds: string[],
): string | null {
  if (prevId && (libraryIds.includes(prevId) || localIds.includes(prevId))) return prevId
  if (prevId && !prevId.startsWith('local:')) return prevId
  return libraryIds[0] ?? localIds[0] ?? null
}
