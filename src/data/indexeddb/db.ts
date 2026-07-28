import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import type { Dataroom, DataroomNode } from '@/core/types'
import type { Share } from '@/core/share.port'

export interface DataroomDBSchema extends DBSchema {
  datarooms: { key: string; value: Dataroom }
  nodes: {
    key: string
    value: DataroomNode
    indexes: { byDataroom: string }
  }
  blobs: { key: string; value: Blob }
  shares: {
    key: string
    value: Share
    indexes: { byNode: string }
  }
}

export type DataroomDB = IDBPDatabase<DataroomDBSchema>

export function openDataroomDb(): Promise<DataroomDB> {
  return openDB<DataroomDBSchema>('dataroom-db', 2, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('datarooms', { keyPath: 'id' })
        const nodes = db.createObjectStore('nodes', { keyPath: 'id' })
        nodes.createIndex('byDataroom', 'dataroomId')
        db.createObjectStore('blobs')
      }
      if (oldVersion < 2) {
        const shares = db.createObjectStore('shares', { keyPath: 'token' })
        shares.createIndex('byNode', 'nodeId')
      }
    },
  })
}
