import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { encodedAs, fitSize, MAX_EDGE, needsShrink, renamed, TARGET_BYTES } from './shrinkPlan.ts'

describe('fitSize', () => {
  it('긴 변을 1600px로 맞추고 비율을 지킨다', () => {
    assert.deepEqual(fitSize({ width: 4032, height: 3024 }), { width: MAX_EDGE, height: 1200 })
    assert.deepEqual(fitSize({ width: 3024, height: 4032 }), { width: 1200, height: MAX_EDGE })
  })
  it('작은 사진은 키우지 않는다', () => {
    assert.deepEqual(fitSize({ width: 800, height: 600 }), { width: 800, height: 600 })
  })
  it('아주 길쭉해도 1px 아래로 내려가지 않는다', () => {
    assert.deepEqual(fitSize({ width: 100000, height: 10 }), { width: MAX_EDGE, height: 1 })
  })
})

describe('needsShrink', () => {
  it('1MB 이하는 그대로, 넘으면 줄인다', () => {
    assert.equal(needsShrink(TARGET_BYTES), false)
    assert.equal(needsShrink(TARGET_BYTES + 1), true)
  })
})

describe('encodedAs · renamed', () => {
  it('브라우저가 PNG로 대체하면 인코딩 실패로 본다', () => {
    assert.equal(encodedAs('image/webp', 'image/webp'), true)
    assert.equal(encodedAs('image/webp', 'image/png'), false)
  })
  it('확장자를 결과 형식에 맞춘다', () => {
    assert.equal(renamed('IMG_0001.HEIC.jpeg', 'image/webp'), 'IMG_0001.HEIC.webp')
    assert.equal(renamed('cocktail.png', 'image/jpeg'), 'cocktail.jpg')
    assert.equal(renamed('.png', 'image/jpeg'), 'photo.jpg')
  })
})
