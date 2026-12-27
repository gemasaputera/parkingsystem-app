// ScanPark Select Input design system — Figma Plugin API script
//
// Builds a "Select Input" component set (Type × Status × State = 18 components)
// into frame 33-895 of the ScanPark file, below the Text Input set.
//
// Structure per component:
//   Label (Raleway SemiBold 14, #1E1E1E)
//   Trigger row (height 48, padding 16/12, gap 8, value/placeholder + chevron)
//   Helper text (Error/Success only, Raleway Regular 12)
//
// Tokens (same family as Text Input):
//   Border default #D9D9D9 · Error #DB222A · Success #16A34A
//   Trigger bg #FFFFFF · Ghost bg #F5F6FA
//   Radius 8 (Bordered/Ghost) · 0 (Underline, bottom border 1.5 only)
//   Chevron 10×5 stroke, accent-colored on Error/Success
//
// Run: Figma desktop → Plugins → Development → ScanPark Select Input

const FRAME_ID = "33:895";
const FONT_SEMI = { family: "Raleway", style: "SemiBold" };
const FONT_REG = { family: "Raleway", style: "Regular" };

const C = {
  label: "1E1E1E",
  value: "1E1E1E",
  placeholder: "A7A7A7",
  chevron: "A7A7A7",
  border: "D9D9D9",
  error: "DB222A",
  success: "16A34A",
  inputBg: "FFFFFF",
  ghostBg: "F5F6FA",
};

const hex = (h, a = 1) => ({
  r: parseInt(h.slice(0, 2), 16) / 255,
  g: parseInt(h.slice(2, 4), 16) / 255,
  b: parseInt(h.slice(4, 6), 16) / 255,
  a,
});

const TYPES = ["Bordered", "Underline", "Ghost"];
const STATUSES = ["Default", "Error", "Success"];
const STATES = ["Empty", "Filled"];

function statusColor(status) {
  if (status === "Error") return C.error;
  if (status === "Success") return C.success;
  return C.border;
}

function makeText(chars, font, size, color) {
  const t = figma.createText();
  t.fontName = font;
  t.characters = chars;
  t.fontSize = size;
  t.fills = [{ type: "SOLID", color: hex(color) }];
  return t;
}

function makeChevron(color) {
  const v = figma.createVector();
  v.name = "Chevron";
  try {
    v.vectorPaths = [{ windingRule: "NONE", data: "M 0 0 L 5 5 L 10 0" }];
  } catch (e) {
    // fallback: plain line if vectorPaths unsupported
  }
  v.strokes = [{ type: "SOLID", color: hex(color) }];
  v.strokeWeight = 1.5;
  v.strokeCap = "ROUND";
  v.fills = [];
  return v;
}

function buildSelect(type, status, state) {
  const accent = statusColor(status);
  const filled = state === "Filled";

  const root = figma.createComponent();
  root.name = `Type=${type}, Status=${status}, State=${state}`;
  root.layoutMode = "VERTICAL";
  root.primaryAxisSizingMode = "AUTO";
  root.counterAxisSizingMode = "FIXED";
  root.itemSpacing = 6;
  root.fills = [];

  // Label
  root.appendChild(makeText("Label", FONT_SEMI, 14, C.label));

  // Trigger row
  const row = figma.createFrame();
  row.name = "Trigger";
  row.layoutMode = "HORIZONTAL";
  row.primaryAxisSizingMode = "AUTO";
  row.counterAxisSizingMode = "FIXED";
  row.counterAxisAlignItems = "CENTER";
  row.paddingLeft = 16;
  row.paddingRight = 16;
  row.paddingTop = 12;
  row.paddingBottom = 12;
  row.itemSpacing = 8;
  row.fills = [{ type: "SOLID", color: hex(type === "Ghost" ? C.ghostBg : C.inputBg) }];

  if (type === "Bordered") {
    row.strokes = [{ type: "SOLID", color: hex(accent) }];
    row.strokeWeight = 1.5;
    row.strokeAlign = "INSIDE";
    row.cornerRadius = 8;
  } else if (type === "Ghost") {
    row.strokes = [];
    row.cornerRadius = 8;
  } else {
    // Underline: bottom border only
    row.strokes = [{ type: "SOLID", color: hex(accent) }];
    row.strokeWeight = 0;
    row.strokeBottomWeight = 1.5;
    row.strokeAlign = "INSIDE";
    row.cornerRadius = 0;
  }

  const value = makeText(filled ? "Option" : "Placeholder", FONT_REG, 16, filled ? C.value : C.placeholder);
  value.layoutGrow = 1;
  row.appendChild(value);

  row.appendChild(makeChevron(status === "Default" ? C.chevron : accent));

  row.resize(320, 48);
  row.layoutAlign = "STRETCH";
  root.appendChild(row);

  // Helper text (Error / Success only)
  if (status === "Error") root.appendChild(makeText("Error message", FONT_REG, 12, C.error));
  if (status === "Success") root.appendChild(makeText("Success message", FONT_REG, 12, C.success));

  return root;
}

(async () => {
  await figma.loadFontAsync(FONT_SEMI);
  await figma.loadFontAsync(FONT_REG);

  const frame = await figma.getNodeByIdAsync(FRAME_ID);
  if (!frame || frame.type !== "FRAME") {
    figma.notify(`Frame ${FRAME_ID} not found in this file`);
    return;
  }

  // Re-runnable: clear a previous "Select Input" set in this frame
  for (const child of [...frame.children]) {
    if (child.name === "Select Input") child.remove();
  }

  const comps = [];
  TYPES.forEach((type, tIdx) => {
    STATUSES.forEach((status, sIdx) => {
      STATES.forEach((state, stIdx) => {
        const c = buildSelect(type, status, state);
        const idx = tIdx * 6 + sIdx * 2 + stIdx;
        c.x = (idx % 4) * 340; // 4 per row, fits the 1440 frame
        c.y = Math.floor(idx / 4) * 170;
        comps.push(c);
      });
    });
  });

  const set = figma.combineAsVariants(comps, frame);
  set.name = "Select Input";
  set.description =
    "ScanPark select input. Types: Bordered / Underline / Ghost. Status: Default / Error (#DB222A) / Success (#16A34A). State: Empty / Filled. Raleway, radius 8, chevron on the right.";

  // Place below the Text Input set if present
  const prev = frame.children.find((c) => c.name === "Text Input");
  set.x = 40;
  set.y = prev ? prev.y + prev.height + 60 : 720;

  // Grow the frame so nothing clips
  frame.resize(
    Math.max(frame.width, 1440),
    Math.max(frame.height, set.y + set.height + 40)
  );

  figma.currentPage.selection = [set];
  figma.viewport.scrollAndZoomIntoView([set]);
  figma.notify("Select Input component set created — 18 variants ✓");
})();
