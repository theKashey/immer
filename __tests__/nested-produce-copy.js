import {
	Immer,
	enableArrayMethods,
	enablePatches,
	applyPatches,
	current
} from "../src/immer"

enableArrayMethods()
enablePatches()

const makeState = () => ({
	list: [{v: 0}, {v: 1}, {v: 2}, {v: 3}],
	table: {a: {v: 0}, b: {v: 1}, c: {v: 2}}
})

describe.each([false, true])(
	"nested produce on a draft, strict copy=%s",
	useStrictShallowCopy => {
		const {produce, produceWithPatches} = new Immer({useStrictShallowCopy})

		test("the result does not follow later edits of the outer draft", () => {
			produce(makeState(), draft => {
				const list = produce(draft.list, d => {
					d[1].v = 10
				})
				const table = produce(draft.table, d => {
					d.b.v = 10
				})
				draft.list[0].v = 99
				draft.table.a.v = 99
				expect(list[0].v).toBe(0)
				expect(table.a.v).toBe(0)
			})
		})

		test("the result stays usable after the outer recipe ends", () => {
			const base = makeState()
			let list, table
			produce(base, draft => {
				list = produce(draft.list, d => {
					d[1].v = 10
				})
				table = produce(draft.table, d => {
					d.b.v = 10
				})
			})
			expect(list).toEqual([{v: 0}, {v: 10}, {v: 2}, {v: 3}])
			expect(table).toEqual({a: {v: 0}, b: {v: 10}, c: {v: 2}})
			expect(list[0]).toBe(base.list[0])
			expect(table.a).toBe(base.table.a)
		})

		test.each([
			["nothing", () => {}],
			["a read", d => void d.list[0].v],
			["a read of the edited item", d => void d.list[1].v],
			["an edit", d => void (d.list[0].v = 5)],
			["an edit of the edited item", d => void (d.list[1].v = 5)]
		])("keeps what the outer draft holds after %s", (_name, before) => {
			const base = makeState()
			const next = produce(base, draft => {
				before(draft)
				draft.list = produce(draft.list, d => {
					d[1].v++
				})
			})
			const expected = produce(base, draft => {
				before(draft)
				draft.list[1].v++
			})
			expect(next).toEqual(expected)
			expect(base).toEqual(makeState())
		})

		test("editing an item after reversing leaves the outer draft alone", () => {
			produce(makeState(), draft => {
				const next = produce(draft, d => {
					d.list.reverse()
					d.list[0].v = 10
				})
				expect(next.list.map(x => x.v)).toEqual([10, 2, 1, 0])
				expect(current(draft)).toEqual(makeState())
			})
		})

		test("patches name only the items that changed", () => {
			produce(makeState(), draft => {
				const [next, patches, inverse] = produceWithPatches(draft, d => {
					d.list.splice(1, 1)
				})
				expect(patches.map(p => p.path.join("."))).toEqual([
					"list.1",
					"list.2",
					"list.3"
				])
				expect(applyPatches(makeState(), patches)).toEqual(next)
				expect(applyPatches(next, inverse)).toEqual(makeState())
			})
		})
	}
)
