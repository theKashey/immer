import {Immer, enableMapSet} from "../src/immer"

enableMapSet()

describe.each([false, true])("copying Sets, autoFreeze=%s", autoFreeze => {
	const {produce} = new Immer({autoFreeze})

	test("a Set of primitives keeps its order and leaves the base alone", () => {
		const base = new Set([3, 1, 2])
		const next = produce(base, d => {
			d.delete(1)
			d.add(4)
		})
		expect([...next]).toEqual([3, 2, 4])
		expect([...base]).toEqual([3, 1, 2])
	})

	test("a draft added to a Set of primitives is finalized", () => {
		const base = {item: {v: 0}, set: new Set([1])}
		const next = produce(base, d => {
			d.set.add(d.item)
			d.item.v = 1
		})
		expect([...next.set]).toEqual([1, {v: 1}])
		expect([...next.set][1]).toBe(next.item)
	})

	test("an edited item keeps its place among primitives", () => {
		const base = new Set([1, {v: 0}, 2])
		const next = produce(base, d => {
			for (const x of d) if (typeof x === "object") x.v = 1
		})
		expect([...next]).toEqual([1, {v: 1}, 2])
		expect([...base]).toEqual([1, {v: 0}, 2])
	})
})
