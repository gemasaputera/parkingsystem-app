// ScanPark Button design system — Figma Plugin API script
//
// Builds a "Button" component set (Variant × State = 10 components) into frame 33-895
// of the ScanPark file.
//
// Tokens:
//   Primary   #DB222A   (fill), hover #C61E25, focus ring rgba(219,34,42,.25)
//   Secondary #FF8600   (border + label), hover tint #FFF4E8, focus ring rgba(255,134,0,.25)
//   Disabled  #E9E9E9 fill / #A3A3A3 label
//   Label     Raleway SemiBold 16
//   Shape     height 48, pill radius 24, padding 24/12, min-width 120
//
// Run: Figma desktop → Plugins → Development → New plugin → paste this file → Run

const FRAME_ID = "33:895";
const FONT = { family: "Raleway", style: "SemiBold" };

const C = {
  primaryRed: "DB222A",
  primaryRedHover: "C61E25",
  orange: "FF8600",
  orangeTint: "FFF4E8",
  white: "FFFFFF",
  disabledBg: "E9E9E9",
  disabledText: "A3A3A3",
};

const hex = (h, a = 1) => ({
  r: parseInt(h.slice(0, 2), 16) / 255,
  g: parseInt(h.slice(2, 4), 16) / 255,
  b: parseInt(h.slice(4, 6), 16) / 255,
  a,
});

const STATES = ["Idle", "Hover", "Focus", "Disabled", "Loading"];

function style(variant, state) {
  const primary = variant === "Primary";
  switch (state) {
    case "Idle":
      return primary
        ? { fill: C.primaryRed, text: C.white }
        : { fill: C.white, text: C.orange, stroke: C.orange };
    case "Hover":
      return primary
        ? { fill: C.primaryRedHover, text: C.white }
        : { fill: C.orangeTint, text: C.orange, stroke: C.orange };
    case "Focus":
      return primary
        ? { fill: C.primaryRed, text: C.white, ring: C.primaryRed }
        : { fill: C.white, text: C.orange, stroke: C.orange, ring: C.orange };
    case "Disabled":
      return { fill: C.disabledBg, text: C.disabledText };
    case "Loading":
      return primary
        ? { fill: C.primaryRed, text: C.white, spinner: C.white, dim: true }
        : { fill: C.white, text: C.orange, stroke: C.orange, spinner: C.orange, dim: true };
  }
}

function buildComponent(variant, state) {
  const s = style(variant, state);

  const btn = figma.createComponent();
  btn.name = `Variant=${variant}, State=${state}`;
  btn.layoutMode = "HORIZONTAL";
  btn.primaryAxisSizingMode = "AUTO"; // width hugs content
  btn.counterAxisSizingMode = "FIXED"; // height fixed at 48
  btn.primaryAxisAlignItems = "CENTER";
  btn.counterAxisAlignItems = "CENTER";
  btn.paddingLeft = 24;
  btn.paddingRight = 24;
  btn.paddingTop = 12;
  btn.paddingBottom = 12;
  btn.itemSpacing = 8;
  btn.cornerRadius = 24; // full rounded (height / 2)

  btn.fills = [{ type: "SOLID", color: hex(s.fill) }];

  if (s.stroke) {
    btn.strokes = [{ type: "SOLID", color: hex(s.stroke) }];
    btn.strokeWeight = 1.5;
    btn.strokeAlign = "INSIDE";
  } else {
    btn.strokes = [];
  }

  if (s.ring) {
    btn.effects = [
      {
        type: "DROP_SHADOW",
        color: hex(s.ring, 0.25),
        offset: { x: 0, y: 0 },
        radius: 0,
        spread: 4,
        visible: true,
        blendMode: "NORMAL",
      },
    ];
  } else {
    btn.effects = [];
  }

  if (state === "Loading") {
    const spinner = figma.createEllipse();
    spinner.name = "Spinner";
    spinner.resize(16, 16);
    spinner.arcData = { startingAngle: -Math.PI / 2, endingAngle: Math.PI * 1.25, innerRadius: 0.78 };
    spinner.fills = [{ type: "SOLID", color: hex(s.spinner) }];
    btn.appendChild(spinner);
  }

  const label = figma.createText();
  label.fontName = FONT;
  label.characters = "Label";
  label.fontSize = 16;
  label.fills = [{ type: "SOLID", color: hex(s.text) }];
  if (s.dim) label.opacity = 0.4;
  btn.appendChild(label);

  btn.resize(btn.width, 48);
  try {
    btn.minWidth = 120;
  } catch (e) {
    // minWidth unsupported in this plugin API version — safe to skip
  }
  return btn;
}

(async () => {
  await figma.loadFontAsync(FONT);

  const frame = await figma.getNodeByIdAsync(FRAME_ID);
  if (!frame || frame.type !== "FRAME") {
    figma.notify(`Frame ${FRAME_ID} not found in this file`);
    return;
  }

  // Remove a previous "Button" set in this frame so the script is re-runnable
  for (const child of [...frame.children]) {
    if (child.name === "Button") child.remove();
  }

  const variants = ["Primary", "Secondary"];
  const comps = [];
  variants.forEach((variant, row) => {
    STATES.forEach((state, col) => {
      const c = buildComponent(variant, state);
      c.x = col * 260; // grid layout inside the component set
      c.y = row * 96;
      comps.push(c);
    });
  });

  const set = figma.combineAsVariants(comps, frame);
  set.name = "Button";
  set.description =
    "ScanPark button. Variants: Primary #DB222A / Secondary #FF8600. States: Idle, Hover, Focus, Disabled, Loading. Raleway SemiBold 16, pill radius.";
  set.x = 40;
  set.y = 40;

  figma.currentPage.selection = [set];
  figma.viewport.scrollAndZoomIntoView([set]);
  figma.notify("Button component set created — 10 variants ✓");
})();
