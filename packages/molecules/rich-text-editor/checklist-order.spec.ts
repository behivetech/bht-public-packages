import { getChecklistOrder, getChecklistTarget } from "./checklist-order.js";

describe("getChecklistTarget", () => {
  it("sends an item that was just checked to the end of the list", () => {
    expect(getChecklistTarget([true, false, false], 0)).toBe(2);
  });

  it("puts a checked item below items that were checked before it", () => {
    expect(getChecklistTarget([true, false, true, true], 0)).toBe(3);
  });

  it("returns an unchecked item to the end of the unchecked items", () => {
    // [todo, todo, done, done]: the last item is cleared.
    expect(getChecklistTarget([false, false, true, false], 3)).toBe(2);
  });

  it("leaves an unchecked item at the top when everything else is checked", () => {
    expect(getChecklistTarget([false, true, true], 0)).toBe(0);
  });

  it("leaves the only item where it is", () => {
    expect(getChecklistTarget([true], 0)).toBe(0);
    expect(getChecklistTarget([false], 0)).toBe(0);
  });

  it("keeps an item that is already last when it is checked", () => {
    expect(getChecklistTarget([false, false, true], 2)).toBe(2);
  });
});

describe("getChecklistOrder", () => {
  it("moves a checked first item to the end and keeps the rest in order", () => {
    expect(getChecklistOrder([true, false, false], 0)).toEqual([1, 2, 0]);
  });

  it("moves a cleared item to just above the checked items", () => {
    // [todo, todo, done, done]: the last item is cleared, so it goes above the
    // item that is still done.
    expect(getChecklistOrder([false, false, true, false], 3)).toEqual([
      0, 1, 3, 2,
    ]);
  });

  it("is the identity when the item stays", () => {
    expect(getChecklistOrder([false, true, true], 0)).toEqual([0, 1, 2]);
  });

  it("never loses or repeats an item", () => {
    const order = getChecklistOrder([true, false, true, false, false], 2);

    expect([...order].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it("keeps a cleared item above every ticked item in a list that was never split", () => {
    // [Milk, Bread done, Eggs done, Tea]: Bread is cleared.
    expect(getChecklistOrder([false, false, true, false], 1)).toEqual([
      0, 3, 1, 2,
    ]);
  });

  it("splits an unsplit list when an item is ticked", () => {
    // [Milk, Bread done, Eggs, Tea]: Milk is ticked, so Bread stays done, Eggs
    // and Tea come up, and Milk goes last.
    expect(getChecklistOrder([true, true, false, false], 0)).toEqual([
      2, 3, 1, 0,
    ]);
  });

  it("never leaves a ticked item above an unticked one", () => {
    const flags = [false, true, false, true, true, false, false];

    flags.forEach((_, changed) => {
      const after = flags.map((value, index) =>
        index === changed ? !value : value,
      );
      const order = getChecklistOrder(after, changed);
      const result = order.map((index) => after[index]);
      const firstDone = result.indexOf(true);

      expect(firstDone === -1 || !result.slice(firstDone).includes(false)).toBe(
        true,
      );
    });
  });
});
