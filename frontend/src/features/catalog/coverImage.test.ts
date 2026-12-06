import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { coverImage } from './coverImage.ts'

const items = [
  { slug: 'no-photo', imageUrl: null },
  { slug: 'mojito', imageUrl: '/m.jpg' },
  { slug: 'negroni', imageUrl: '/n.jpg' },
]

describe('coverImage', () => {
  it('커서를 올린 레시피의 사진을 쓴다', () => {
    assert.equal(coverImage(items, 'negroni', '/cover.jpg'), '/n.jpg')
  })
  it('고른 게 없거나 사진이 없으면 목록의 첫 사진', () => {
    assert.equal(coverImage(items, null, '/cover.jpg'), '/m.jpg')
    assert.equal(coverImage(items, 'no-photo', '/cover.jpg'), '/m.jpg')
    assert.equal(coverImage(items, 'gone', '/cover.jpg'), '/m.jpg')
  })
  it('사진이 하나도 없으면 기본 표지', () => {
    assert.equal(coverImage([], 'x', '/cover.jpg'), '/cover.jpg')
  })
})
