import {Immer} from "../src/immer"

describe("records with integer keys", () => {
	const {produce} = new Immer({autoFreeze: true})
	const base = produce({1: {v: 1}, 2: {v: 2}, 10: {v: 10}}, d => {
		d[2].v = 3
	})
	it("edits, adds and deletes without touching the base", () => {
		const next = produce(base, d => {
			d[1].v = 5
			d[3] = {v: 3}
			delete d[10]
		})
		expect(next).toEqual({1: {v: 5}, 2: {v: 3}, 3: {v: 3}})
		expect(base).toEqual({1: {v: 1}, 2: {v: 3}, 10: {v: 10}})
		expect(next[2]).toBe(base[2])
		expect(Object.isFrozen(next)).toBe(true)
	})
	it("keeps an own __proto__ key as data", () => {
		const state = JSON.parse('{"1":{"v":1},"__proto__":{"polluted":true}}')
		const next = produce(state, d => {
			d[1].v = 2
		})
		expect(Object.getPrototypeOf(next)).toBe(Object.prototype)
		expect(Object.keys(next)).toEqual(["1", "__proto__"])
		expect(next.polluted).toBe(undefined)
	})
	it("keeps symbol keys and reads getters as before", () => {
		const s = Symbol("s")
		const next = produce(
			{
				1: {v: 1},
				[s]: 7,
				get two() {
					return 2
				}
			},
			d => {
				d[1].v = 2
			}
		)
		expect(next[s]).toBe(7)
		expect(Object.getOwnPropertyDescriptor(next, "two").value).toBe(2)
	})
})
