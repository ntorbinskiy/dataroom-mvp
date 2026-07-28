import { openDataroomDb } from './db'
import type { DataroomDB } from './db'
import type { ShareStore } from '@/data/local-shares'

export function createIndexedDbShareStore(): ShareStore {
  let dbPromise: Promise<DataroomDB> | null = null

  function db(): Promise<DataroomDB> {
    dbPromise ??= openDataroomDb()
    return dbPromise
  }

  return {
    async getByToken(token) {
      return (await (await db()).get('shares', token)) ?? null
    },

    async getByNode(nodeId) {
      return (await (await db()).getFromIndex('shares', 'byNode', nodeId)) ?? null
    },

    async put(share) {
      await (await db()).put('shares', share)
    },

    async deleteByNode(nodeId) {
      const database = await db()
      const existing = await database.getFromIndex('shares', 'byNode', nodeId)
      if (existing === undefined) return
      await database.delete('shares', existing.token)
    },
  }
}
