// ScanPark Text Input design system — Figma Plugin API script
//
// Builds a "Text Input" component set (Type × Status × Icon = 27 components) into
// frame 33-895 of the ScanPark file.
//
// Structure per component:
//   Label (Raleway SemiBold 14, #1E1E1E)
//   Input row (height 48, padding 16/12, gap 8, Raleway Regular 16 placeholder #A7A7A7)
//   Helper text (Error/Success only, Raleway Regular 12)
//
// Tokens:
//   Border default  #D9D9D9 · Error #DB222A · Success #16A34A
//   Input bg        #FFFFFF · Ghost bg #F5F6FA
//   Radius          8 (Bordered/Ghost) · 0 (Underline, bottom border 1.5 only)
//   Icons           None / Left / Right — 20×20 neutral slot, swap for real icons
//
// Run: Figma desktop → Plugins → Development → ScanPark Text Input

const FRAME_ID = "33:895";
const FONT_SEMI = { family: "Raleway", style: "SemiBold" };
const FONT_REG = { family: "Raleway", style: "Regular" };

const C = {
  label: "1E1E1E",
  placeholder: "A7A7A7",
  border: "D9D9D9",
  error: "DB222A",
  success: "16A34A",
  inputBg: "FFFFFF",
  ghostBg: "F5F6FA",
  iconSlot: "D9D9D9",
};

const hex = (h, a = 1) => ({
  r: parseInt(h.slice(0, 2), 16) / 255,
  g: parseInt(h.slice(2, 4), 16) / 255,
  b: parseInt(h.slice(4, 6), 16) / 255,
  a,
});

const TYPES = ["Bordered", "Underline", "Ghost"];
const STATUSES = ["Default", "Error", "Success"];
const ICONS = ["None", "Left", "Right"];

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

function makeIconSlot(name) {
  const icon = figma.createRectangle();
  icon.name = name;
  icon.resize(20, 20);
  icon.cornerRadius = 4;
  icon.fills = [{ type: "SOLID", color: hex(C.iconSlot) }];
  return icon;
}

function buildInput(type, status, icon) {
  const accent = statusColor(status);

  const root = figma.createComponent();
  root.name = `Type=${type}, Status=${status}, Icon=${icon}`;
  root.layoutMode = "VERTICAL";
  root.primaryAxisSizingMode = "AUTO"; // height hugs content
  root.counterAxisSizingMode = "FIXED"; // width fixed at 320
  root.itemSpacing = 6;
  root.fills = [];

  // Label
  root.appendChild(makeText("Label", FONT_SEMI, 14, C.label));

  // Input row
  const row = figma.createFrame();
  row.name = "Input";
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

  if (type === "Bordered" || type === "Ghost") {
    if (type === "Bordered") {
      row.strokes = [{ type: "SOLID", color: hex(accent) }];
      row.strokeWeight = 1.5;
      row.strokeAlign = "INSIDE";
      row.cornerRadius = 8;
    } else {
      row.strokes = [];
      row.cornerRadius = 8;
    }
  } else {
    // Underline: bottom border only
    row.strokes = [{ type: "SOLID", color: hex(accent) }];
    row.strokeWeight = 0;
    row.strokeBottomWeight = 1.5;
    row.strokeAlign = "INSIDE";
    row.cornerRadius = 0;
  }

  if (icon === "Left") row.appendChild(makeIconSlot("Icon Left"));

  const placeholder = makeText("Placeholder", FONT_REG, 16, C.placeholder);
  placeholder.layoutGrow = 1; // take remaining width
  row.appendChild(placeholder);

  if (icon === "Right") row.appendChild(makeIconSlot("Icon Right"));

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

  // Re-runnable: clear a previous "Text Input" set in this frame
  for (const child of [...frame.children]) {
    if (child.name === "Text Input") child.remove();
  }

  const comps = [];
  TYPES.forEach((type, tIdx) => {
    STATUSES.forEach((status, sIdx) => {
      ICONS.forEach((icon, iIdx) => {
        const c = buildInput(type, status, icon);
        const idx = tIdx * 9 + sIdx * 3 + iIdx;
        c.x = (idx % 4) * 340; // 4 per row, fits the 1440 frame
        c.y = Math.floor(idx / 4) * 170;
        comps.push(c);
      });
    });
  });

  const set = figma.combineAsVariants(comps, frame);
  set.name = "Text Input";
  set.description =
    "ScanPark text input. Types: Bordered / Underline / Ghost. Status: Default / Error (#DB222A) / Success (#16A34A). Icons: None / Left / Right (20×20 swap slots). Raleway, radius 8.";
  set.x = 40;
  set.y = 360; // below the Button set

  // Grow the frame so nothing clips
  frame.resize(
    Math.max(frame.width, 1440),
    Math.max(frame.height, set.y + set.height + 40)
  );

  figma.currentPage.selection = [set];
  figma.viewport.scrollAndZoomIntoView([set]);
  figma.notify("Text Input component set created — 27 variants ✓");
})();
