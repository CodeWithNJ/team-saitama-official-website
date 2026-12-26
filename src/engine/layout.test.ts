import { describe, expect, it } from "vitest";

import {
  CELL,
  chairPoint,
  facadeCamera,
  layoutFor,
  roomCamera,
  WINDOW_CELLS,
  windowRect,
} from "@/engine/layout";
import type { Camera, RoomView, StageView } from "@/engine/types";
import { memberIndex, roomFocus } from "@/lib/story";

describe("layoutFor", () => {
  it("uses the wide arrangement at 1440x900", () => {
    const layout = layoutFor(1440, 900);
    expect(layout.a).toBe(1.6);
    expect(layout.tall).toBe(false);
    expect(layout.sign).toBe(1.36);
    expect(layout.cells).toBe(WINDOW_CELLS.wide);
    expect(layout.night).toEqual({ x: 0, y: -0.075, z: 1 });
    expect(layout.dawn).toEqual({ x: 0, y: 0.17, z: 1 });
  });

  it("uses the tall arrangement at 390x844", () => {
    const layout = layoutFor(390, 844);
    const a = 390 / 844;
    expect(layout.tall).toBe(true);
    expect(layout.sign).toBe(0.7);
    expect(layout.cells).toBe(WINDOW_CELLS.tall);
    expect(layout.night).toEqual({ x: 0, y: -0.27, z: 0.62 * (a / 0.49) });
    expect(layout.dawn).toEqual({ x: 0, y: 0, z: 0.62 * (a / 0.49) });
  });

  it("switches to tall below aspect 0.85", () => {
    expect(layoutFor(85, 100).tall).toBe(false);
    expect(layoutFor(84.9, 100).tall).toBe(true);
  });

  it("stops zooming out at aspect 0.49", () => {
    expect(layoutFor(49, 100).night.z).toBe(0.62);
    expect(layoutFor(70, 100).night.z).toBe(0.62);
    expect(layoutFor(24.5, 100).night.z).toBeCloseTo(0.31, 12);
  });

  it("caps the sign width at 1.36", () => {
    expect(layoutFor(300, 100).sign).toBe(1.36);
    expect(layoutFor(100, 100).sign).toBe(0.86);
  });

  it("lowers the night camera from aspect 1.67, by at most 0.085", () => {
    expect(layoutFor(167, 100).night.y).toBe(-0.075);
    expect(layoutFor(200, 100).night.y).toBeCloseTo(-0.075 - 0.33 * 0.17, 12);
    expect(layoutFor(400, 100).night.y).toBeCloseTo(-0.16, 12);
  });

  it("aims into the middle lit window in both arrangements", () => {
    // The middle window is cell [0, 1] in both arrangements.
    for (const [w, h] of [
      [1440, 900],
      [390, 844],
    ] as const) {
      const { into } = layoutFor(w, h);
      expect(into.x).toBe(0 * CELL[0]);
      expect(into.y).toBeCloseTo(-0.045 - 1.5 * 0.2 - 0.004, 12);
      expect(into.z).toBe(9);
    }
  });
});

describe("constants", () => {
  it("copies the cell size and window cells", () => {
    expect(CELL).toEqual([0.215, 0.2]);
    expect(WINDOW_CELLS.wide).toEqual([
      [-3, 0],
      [-1, 0],
      [0, 1],
      [2, 0],
      [3, 1],
    ]);
    expect(WINDOW_CELLS.tall).toEqual([
      [-1, 0],
      [1, 0],
      [0, 1],
      [-1, 2],
      [1, 2],
    ]);
  });
});

const WIDE = layoutFor(1440, 900);
const TALL = layoutFor(390, 844);

function expectCamera(actual: Camera, expected: Camera) {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
  expect(actual.z).toBeCloseTo(expected.z, 6);
}

describe("facadeCamera", () => {
  describe.each([
    // At s = 0.5: smootherstep(0.56) = 0.611425.
    { name: "wide", layout: WIDE, half: { x: 0, y: -0.302813, z: 3.8321933 } },
    { name: "tall", layout: TALL, half: { x: 0, y: -0.3386092, z: 3.110838 } },
  ])("$name", ({ layout, half }) => {
    it.each([true, false])("flies into the window, still %s", (still) => {
      const at = (s: number) => facadeCamera(0, { s, q5: 0, still }, layout);
      expectCamera(at(0), layout.night);
      expectCamera(at(0.5), half);
      expectCamera(at(1), layout.into);
      // Past the scene it stays there; before it, it stays outside.
      expectCamera(at(3), layout.into);
      expectCamera(at(-1), layout.night);
    });

    it("settles on the sunrise view with q5", () => {
      const at = (q5: number, still: boolean) =>
        facadeCamera(5, { s: 5, q5, still }, layout);
      const { dawn } = layout;
      expectCamera(at(0, false), { ...dawn, y: dawn.y + 0.05 });
      expectCamera(at(0.5, false), { ...dawn, y: dawn.y + 0.025 });
      expectCamera(at(1, false), dawn);
      expectCamera(at(0, true), dawn);
      expectCamera(at(1, true), dawn);
    });
  });

  it("ignores q5 at night", () => {
    const at = (q5: number) =>
      facadeCamera(0, { s: 0.3, q5, still: false }, WIDE);
    expect(at(1)).toEqual(at(0));
  });
});

describe("windowRect", () => {
  const wide: StageView = {
    width: 1440,
    height: 900,
    shownWidth: 1440,
    shownHeight: 900,
  };
  const tall: StageView = {
    width: 390,
    height: 844,
    shownWidth: 390,
    shownHeight: 844,
  };

  function expectRect(
    actual: ReturnType<typeof windowRect>,
    [x, y, width, height]: readonly [number, number, number, number],
  ) {
    expect(actual.x).toBeCloseTo(x, 4);
    expect(actual.y).toBeCloseTo(y, 4);
    expect(actual.width).toBeCloseTo(width, 4);
    expect(actual.height).toBeCloseTo(height, 4);
  }

  it("covers the windows at 1440x900", () => {
    const frame = { cam: WIDE.night, pointer: [0, 0], view: wide } as const;
    expectRect(windowRect([0, 1], frame), [640.8, 629.1, 158.4, 135]);
    expectRect(windowRect([-3, 0], frame), [60.3, 449.1, 158.4, 135]);
  });

  it("covers the windows at 390x844", () => {
    // 844 * 0.62 * (390 / 844 / 0.49) = 493.469388 pixels per unit.
    const frame = { cam: TALL.night, pointer: [0, 0], view: tall } as const;
    expectRect(
      windowRect([0, 1], frame),
      [151.574694, 423.973878, 86.850612, 74.020408],
    );
    expectRect(
      windowRect([1, 2], frame),
      [257.670612, 522.667755, 86.850612, 74.020408],
    );
  });

  it("moves against the pointer, by the same pixels at any zoom", () => {
    expectRect(
      windowRect([0, 1], { cam: WIDE.night, pointer: [1, 1], view: wide }),
      [637.2, 626.4, 158.4, 135],
    );
    expectRect(
      windowRect([0, 1], {
        cam: TALL.night,
        pointer: [-0.5, -0.5],
        view: tall,
      }),
      [153.262694, 425.239878, 86.850612, 74.020408],
    );
  });

  it("stretches only the vertical values to the shown height", () => {
    // Drift included: 1.2 * 626.4 and 1.2 * 135.
    expectRect(
      windowRect([0, 1], {
        cam: WIDE.night,
        pointer: [1, 1],
        view: { ...wide, shownHeight: 1080 },
      }),
      [637.2, 751.68, 158.4, 162],
    );
  });

  it("lands on the world point the shader samples there", () => {
    const cam = { x: 0.03, y: -0.2, z: 1.7 };
    const pointer = [0.6, -0.8] as const;
    const view = {
      width: 1000,
      height: 700,
      shownWidth: 985,
      shownHeight: 770,
    };
    const rect = windowRect([2, 1], { cam, pointer, view });
    // The start of main() in the facade shader, for the top left corner.
    const uv = [rect.x / view.shownWidth, 1 - rect.y / view.shownHeight];
    const aspect = view.width / view.height;
    const px =
      ((uv[0] - 0.5) * aspect) / cam.z + cam.x + (pointer[0] * 0.004) / cam.z;
    const py = (uv[1] - 0.5) / cam.z + cam.y + (pointer[1] * -0.003) / cam.z;
    expect(px).toBeCloseTo(2 * 0.215 - 0.088, 10);
    expect(py).toBeCloseTo(-0.045 - 1.5 * 0.2 + 0.071, 10);
  });
});

/** The team scene's progress at step `t`: 0 is the wide view, 1 to 5 the people. */
const q1At = (t: number) => t / 5.999;

function expectRoom(
  actual: RoomView,
  [x, y, z, who, focus]: readonly [number, number, number, number, number],
) {
  expectCamera(actual.cam, { x, y, z });
  expect(actual.who).toBeCloseTo(who, 6);
  expect(actual.focus).toBeCloseTo(focus, 6);
}

// Worked by hand from `_e`: x, y, z for the wide view and each person.
// Wide: z = 941 * 0.985, then 505, which is 808 px across. The first person's
// 205 + 0.23 * 808 = 390.84 is held at the painting's edge, 404.
const WIDE_VIEWS = [
  [836, 477.5575, 926.885],
  [404, 545, 505],
  [697.84, 545, 505],
  [626.32, 545, 505],
  [937.32, 545, 505],
  [1218.32, 545, 505],
] as const;
// Tall: z = 941 * 0.97, which is 421.777607 px across, then 690.
// The wide view is given where its pan ends.
const TALL_VIEWS = [
  [1429.111197, 470, 912.77],
  [205, 618, 690],
  [512, 618, 690],
  [796, 618, 690],
  [1107, 618, 690],
  [1388, 618, 690],
] as const;

describe("roomCamera", () => {
  it.each([true, false])("starts on the wide view, still %s", (still) => {
    expectRoom(roomCamera(WIDE, 0, still), [...WIDE_VIEWS[0], 0, 0]);
    expectRoom(roomCamera(TALL, 0, still), [230.888803, 470, 912.77, 0, 0]);
  });

  it.each([true, false])("pans along the desk when tall, still %s", (still) => {
    // smootherstep(0.3125 * 1.6) = 0.5.
    expectRoom(roomCamera(TALL, q1At(0.3125), still), [830, 470, 912.77, 0, 0]);
    expectRoom(roomCamera(WIDE, q1At(0.3125), still), [...WIDE_VIEWS[0], 0, 0]);
  });

  it("holds the end of the pan until the cut when still", () => {
    for (const t of [0.625, 0.7, 0.7599])
      expectRoom(roomCamera(TALL, q1At(t), true), [...TALL_VIEWS[0], 0, 0]);
  });

  it.each([1, 2, 3, 4, 5])("rests on person %i", (n) => {
    for (const still of [true, false]) {
      const q1 = q1At(n + 0.3);
      expectRoom(roomCamera(WIDE, q1, still), [...WIDE_VIEWS[n], n - 1, 1]);
      expectRoom(roomCamera(TALL, q1, still), [...TALL_VIEWS[n], n - 1, 1]);
    }
  });

  it("is halfway to the first person at t = 0.76, without pulling back", () => {
    expectRoom(
      roomCamera(WIDE, q1At(0.76), false),
      [620, 511.27875, 715.9425, 0, 0.5],
    );
    expectRoom(
      roomCamera(TALL, q1At(0.76), false),
      [817.055598, 544, 801.385, 0, 0.5],
    );
  });

  it("pulls back by 34 halfway between two people", () => {
    expectRoom(roomCamera(WIDE, q1At(1.76), false), [550.92, 545, 539, 0.5, 1]);
    expectRoom(roomCamera(TALL, q1At(3.76), false), [951.5, 618, 724, 2.5, 1]);
    // After the last person it only pulls back.
    expectRoom(roomCamera(WIDE, q1At(5.76), false), [1218.32, 545, 539, 4, 1]);
  });

  it("looks at the person roomFocus gives", () => {
    for (let q1 = 0; q1 <= 1; q1 += 0.01) {
      expect(roomCamera(WIDE, q1, false)).toMatchObject(roomFocus(q1));
    }
  });

  it("fits narrow and very wide windows inside the painting", () => {
    // Aspect 4: 1672 / 4 = 418 px high, the full width of the painting.
    const panorama = layoutFor(4000, 1000);
    expectRoom(roomCamera(panorama, q1At(1.3), false), [836, 545, 418, 0, 1]);
    expectRoom(roomCamera(panorama, 0, false), [836, 505, 411.73, 0, 0]);
    // Aspect 0.6: 330 / 0.6 = 550 px high, 330 across.
    expectRoom(
      roomCamera(layoutFor(600, 1000), q1At(1.3), false),
      [205, 590, 550, 0, 1],
    );
  });

  describe("still", () => {
    it.each([
      { name: "wide", layout: WIDE, views: WIDE_VIEWS },
      { name: "tall", layout: TALL, views: TALL_VIEWS },
    ])("cuts when the text changes, $name", ({ layout, views }) => {
      for (let n = 1; n <= 5; n++) {
        const before = roomCamera(layout, q1At(n - 0.2401), true);
        const after = roomCamera(layout, q1At(n - 0.2399), true);
        expectRoom(before, [
          ...views[n - 1],
          Math.max(0, n - 2),
          n === 1 ? 0 : 1,
        ]);
        expectRoom(after, [...views[n], n - 1, 1]);
      }
    });

    it("always shows the person the text is about", () => {
      for (let i = 0; i <= 2000; i++) {
        const q1 = i / 2000;
        const member = memberIndex({
          s: 1,
          q: [1, q1, 0, 0, 0, 0],
          fade: [0, 1, 1, 1, 1, 1],
        });
        const { who, focus } = roomCamera(WIDE, q1, true);
        expect(focus ? who : -1).toBe(member);
      }
    });
  });
});

describe("chairPoint", () => {
  const wide: StageView = {
    width: 1440,
    height: 900,
    shownWidth: 1440,
    shownHeight: 900,
  };
  const tall: StageView = {
    width: 390,
    height: 844,
    shownWidth: 390,
    shownHeight: 844,
  };
  const still = [0, 0] as const;

  function expectPoint(
    actual: ReturnType<typeof chairPoint>,
    [x, y, scaleX, scaleY, opacity]: readonly [
      number,
      number,
      number,
      number,
      number,
    ],
  ) {
    expect(actual.x).toBeCloseTo(x, 4);
    expect(actual.y).toBeCloseTo(y, 4);
    expect(actual.scaleX).toBeCloseTo(scaleX, 6);
    expect(actual.scaleY).toBeCloseTo(scaleY, 6);
    expect(actual.opacity).toBeCloseTo(opacity, 6);
  }

  it("sits on the middle chair in the wide view at 1440x900", () => {
    // 900 / 926.885 per painting pixel; the drift is under 0.001 px here.
    expectPoint(
      chairPoint(2, {
        s: 1,
        layout: WIDE,
        room: roomCamera(WIDE, 0, false),
        pointer: still,
        view: wide,
      }),
      [704.464092, 681.525959, 0.970994, 0.970994, 1],
    );
  });

  it("sits on the first chair in the wide view at 390x844", () => {
    // The camera is at the left end of its pan: 230.888803, 470, 912.77.
    expectPoint(
      chairPoint(0, {
        s: 1,
        layout: TALL,
        room: roomCamera(TALL, 0, false),
        pointer: still,
        view: tall,
      }),
      [97.243267, 649.465846, 0.924658, 0.924658, 1],
    );
  });

  it("drifts with the camera and pointer up close at 1440x900", () => {
    // Camera 697.84, 545, 505, so the drift is whole:
    // x = 442 - 0.36 * (-138.16 * 0.045 + 6) = 442.078192
    // y = 716 - 0.36 * (75 * 0.03 - 3) = 716.27, both times 900 / 505.
    expectPoint(
      chairPoint(1, {
        s: 1,
        layout: WIDE,
        room: roomCamera(WIDE, q1At(2.3), false),
        pointer: [1, -1],
        view: wide,
      }),
      [264.186877, 755.233663, 1.782178, 1.782178, 1],
    );
  });

  it("drifts with the camera and pointer up close at 390x844", () => {
    // Camera 512, 618, 690; (941 / 690 - 1) / 0.4 = 0.909420, so 97.7% of the drift.
    expectPoint(
      chairPoint(1, {
        s: 1,
        layout: TALL,
        room: roomCamera(TALL, q1At(2.3), false),
        pointer: [-0.5, 0.5],
        view: tall,
      }),
      [116.939088, 539.317292, 1.223188, 1.223188, 0],
    );
  });

  it("stretches with the shown size, drift included", () => {
    // The up-close values at 1440x900, times 1425 / 1440 and 1080 / 900.
    expectPoint(
      chairPoint(1, {
        s: 1,
        layout: WIDE,
        room: roomCamera(WIDE, q1At(2.3), false),
        pointer: [1, -1],
        view: { ...wide, shownWidth: 1425, shownHeight: 1080 },
      }),
      [261.43493, 906.280396, 1.763614, 2.138614, 1],
    );
  });

  it("fades in from stage 0.84 and out by 1.5", () => {
    const opacity = (s: number) =>
      chairPoint(0, {
        s,
        layout: WIDE,
        room: roomCamera(WIDE, 0, false),
        pointer: still,
        view: wide,
      }).opacity;
    expect(opacity(0)).toBe(0);
    expect(opacity(0.84)).toBe(0);
    expect(opacity(0.89)).toBeCloseTo(0.45, 6);
    expect(opacity(1)).toBe(1);
    expect(opacity(1.3)).toBeCloseTo(0.6, 6);
    expect(opacity(1.5)).toBe(0);
    expect(opacity(3)).toBe(0);
  });

  it("dims the others on wide screens and hides every name on tall ones", () => {
    const opacities = (layout: typeof WIDE, view: StageView, t: number) =>
      [0, 1, 2, 3, 4].map((index) =>
        chairPoint(index, {
          s: 1,
          layout,
          room: roomCamera(layout, q1At(t), false),
          pointer: still,
          view,
        }).opacity.toFixed(4),
      );
    expect(opacities(WIDE, wide, 2.3)).toEqual([
      "0.2200",
      "1.0000",
      "0.2200",
      "0.2200",
      "0.2200",
    ]);
    // Halfway between the first two: 1 - 0.78 * 0.5.
    expect(opacities(WIDE, wide, 1.76).slice(0, 3)).toEqual([
      "0.6100",
      "0.6100",
      "0.2200",
    ]);
    expect(opacities(TALL, tall, 2.3)).toEqual(Array(5).fill("0.0000"));
    expect(opacities(TALL, tall, 0.76)).toEqual(Array(5).fill("0.5000"));
  });
});
