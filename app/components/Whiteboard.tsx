"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./Whiteboard.module.css";

type Tool = "select" | "pan" | "pen" | "eraser" | "text" | "rect" | "oval";
type Pt = { x: number; y: number };
type Stroke = { kind: "stroke"; id: number; points: Pt[]; color: string; width: number };
type TextItem = {
  kind: "text";
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
};
type Shape = {
  kind: "shape";
  id: number;
  shape: "rect" | "oval";
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  width: number;
  filled: boolean;
};
type Item = Stroke | TextItem | Shape;
type ShapeDraft = {
  id: number;
  shape: "rect" | "oval";
  a: Pt;
  b: Pt;
  color: string;
  width: number;
  filled: boolean;
};
type View = { x: number; y: number; scale: number };
type Draft = {
  id: number;
  /** set when editing an existing text item */
  editId?: number;
  x: number;
  y: number;
  value: string;
  size: number;
  color: string;
};
type Gesture =
  | { type: "none" }
  | { type: "pan"; last: Pt }
  | { type: "draw" }
  | { type: "shape" }
  | { type: "erase"; base: Item[] }
  | { type: "move"; base: Item[]; id: number; start: Pt }
  | { type: "resize"; base: Item[]; id: number; handle: HandleId; start: Pt; b0: Bounds }
  | { type: "text"; start: Pt }
  | { type: "pinch"; dist: number; mid: Pt };

const MIN_SCALE = 0.1;
const MAX_SCALE = 10;
const LINE_HEIGHT = 1.25;
const FONT = "Inter, system-ui, sans-serif";
const COLORS = ["#111111", "#dc2626", "#2563eb", "#16a34a", "#f59e0b"];
const MAIN_TOOLS: { id: Tool; label: string; icon: string }[] = [
  { id: "select", label: "Select, move and resize (double-click text to edit)", icon: "fa-solid fa-arrow-pointer" },
  { id: "pan", label: "Pan (or hold Space)", icon: "fa-solid fa-hand" },
  { id: "pen", label: "Pen (hold Shift for a straight line)", icon: "fa-solid fa-pen" },
  { id: "eraser", label: "Eraser", icon: "fa-solid fa-eraser" },
  { id: "text", label: "Text", icon: "fa-solid fa-font" },
];

const clamp = (n: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, n));

/* ---------- geometry helpers (world coordinates) ---------- */

/** Snap b to the nearest 45° direction from a (Shift on strokes). */
function snapPoint(a: Pt, b: Pt): Pt {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (!len) return b;
  const step = Math.PI / 4;
  const ang = Math.round(Math.atan2(dy, dx) / step) * step;
  return { x: a.x + Math.cos(ang) * len, y: a.y + Math.sin(ang) * len };
}

function snapStroke(s: Stroke): Stroke {
  if (s.points.length < 2) return s;
  const a = s.points[0];
  return { ...s, points: [a, snapPoint(a, s.points[s.points.length - 1])] };
}

/** Turn a drag (a → b) into a shape; Shift forces a square / circle. */
function shapeFrom(d: ShapeDraft, shift: boolean): Shape {
  let dx = d.b.x - d.a.x;
  let dy = d.b.y - d.a.y;
  if (shift) {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    dx = (dx < 0 ? -1 : 1) * m;
    dy = (dy < 0 ? -1 : 1) * m;
  }
  return {
    kind: "shape",
    id: d.id,
    shape: d.shape,
    x: Math.min(d.a.x, d.a.x + dx),
    y: Math.min(d.a.y, d.a.y + dy),
    w: Math.abs(dx),
    h: Math.abs(dy),
    color: d.color,
    width: d.width,
    filled: d.filled,
  };
}

function drawItem(ctx: CanvasRenderingContext2D, item: Item) {
  if (item.kind === "stroke") {
    const p = item.points;
    ctx.strokeStyle = item.color;
    ctx.fillStyle = item.color;
    ctx.lineWidth = item.width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (p.length === 1) {
      ctx.beginPath();
      ctx.arc(p[0].x, p[0].y, item.width / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(p[0].x, p[0].y);
    for (let i = 1; i < p.length - 1; i++) {
      const mx = (p[i].x + p[i + 1].x) / 2;
      const my = (p[i].y + p[i + 1].y) / 2;
      ctx.quadraticCurveTo(p[i].x, p[i].y, mx, my);
    }
    const last = p[p.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  } else if (item.kind === "shape") {
    ctx.beginPath();
    if (item.shape === "rect") {
      ctx.rect(item.x, item.y, item.w, item.h);
    } else {
      ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, item.w / 2, item.h / 2, 0, 0, Math.PI * 2);
    }
    if (item.filled) {
      ctx.fillStyle = item.color;
      ctx.fill();
    } else {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = item.width;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = item.color;
    ctx.font = `${item.size}px ${FONT}`;
    ctx.textBaseline = "top";
    const lh = item.size * LINE_HEIGHT;
    item.text.split("\n").forEach((line, i) => {
      ctx.fillText(line, item.x, item.y + i * lh + (lh - item.size) / 2);
    });
  }
}

let measureCtx: CanvasRenderingContext2D | null = null;
function textBox(item: TextItem) {
  if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
  const ctx = measureCtx!;
  ctx.font = `${item.size}px ${FONT}`;
  const lines = item.text.split("\n");
  return {
    w: Math.max(...lines.map((l) => ctx.measureText(l).width)),
    h: lines.length * item.size * LINE_HEIGHT,
  };
}

type Bounds = { x: number; y: number; w: number; h: number };
type HandleId = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

const CORNER_HANDLES: HandleId[] = ["nw", "ne", "se", "sw"];
const ALL_HANDLES: HandleId[] = [...CORNER_HANDLES, "n", "e", "s", "w"];
const HANDLE_CURSOR: Record<HandleId, string> = {
  nw: "nwse-resize",
  se: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
};
const MIN_TEXT = 4;

/** Bounds of the item's geometry (no stroke padding). */
function geomBounds(item: Item): Bounds {
  if (item.kind === "text") {
    const { w, h } = textBox(item);
    return { x: item.x, y: item.y, w, h };
  }
  if (item.kind === "shape") return { x: item.x, y: item.y, w: item.w, h: item.h };
  const xs = item.points.map((p) => p.x);
  const ys = item.points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** The dashed selection rectangle: geometry + half the line width + a little air. */
function selectionBox(item: Item, scale: number): Bounds {
  const b = geomBounds(item);
  const half =
    item.kind === "text" || (item.kind === "shape" && item.filled) ? 0 : item.width / 2;
  const pad = 5 / scale + half;
  return { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 };
}

const handlesFor = (item: Item) => (item.kind === "text" ? CORNER_HANDLES : ALL_HANDLES);

function handlePoint(box: Bounds, h: HandleId): Pt {
  return {
    x: h.includes("w") ? box.x : h.includes("e") ? box.x + box.w : box.x + box.w / 2,
    y: h.includes("n") ? box.y : h.includes("s") ? box.y + box.h : box.y + box.h / 2,
  };
}

/** New edges after dragging `handle` by (dx, dy). `lock` keeps the aspect ratio (corners only). */
function resizeBox(b0: Bounds, handle: HandleId, dx: number, dy: number, lock: boolean) {
  let x1 = b0.x;
  let y1 = b0.y;
  let x2 = b0.x + b0.w;
  let y2 = b0.y + b0.h;
  const hw = handle.includes("w");
  const he = handle.includes("e");
  const hn = handle.includes("n");
  const hs = handle.includes("s");
  if (hw) x1 += dx;
  if (he) x2 += dx;
  if (hn) y1 += dy;
  if (hs) y2 += dy;
  if (lock && (hw || he) && (hn || hs) && b0.w > 0 && b0.h > 0) {
    const ax = hw ? b0.x + b0.w : b0.x; // the fixed (opposite) corner
    const ay = hn ? b0.y + b0.h : b0.y;
    let w = (hw ? x1 : x2) - ax;
    let h = (hn ? y1 : y2) - ay;
    const k = Math.max(Math.abs(w) / b0.w, Math.abs(h) / b0.h);
    w = (w < 0 ? -1 : 1) * b0.w * k;
    h = (h < 0 ? -1 : 1) * b0.h * k;
    if (hw) x1 = ax + w;
    else x2 = ax + w;
    if (hn) y1 = ay + h;
    else y2 = ay + h;
  }
  return { x1, y1, x2, y2 };
}

function applyBox(
  item: Item,
  b0: Bounds,
  box: { x1: number; y1: number; x2: number; y2: number },
): Item {
  const { x1, y1, x2, y2 } = box;
  if (item.kind === "shape") {
    return {
      ...item,
      x: Math.min(x1, x2),
      y: Math.min(y1, y2),
      w: Math.abs(x2 - x1),
      h: Math.abs(y2 - y1),
    };
  }
  if (item.kind === "text") {
    const k = b0.w > 0 ? Math.abs(x2 - x1) / b0.w : 1;
    return { ...item, size: Math.max(item.size * k, MIN_TEXT), x: Math.min(x1, x2), y: Math.min(y1, y2) };
  }
  const sx = b0.w > 0 ? (x2 - x1) / b0.w : 1;
  const sy = b0.h > 0 ? (y2 - y1) / b0.h : 1;
  return {
    ...item,
    points: item.points.map((p) => ({
      x: x1 + (p.x - b0.x) * sx,
      y: y1 + (p.y - b0.y) * sy,
    })),
  };
}

function distToSegment(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** r = extra tolerance in world units. Filled shapes hit inside; outlines hit near the edge. */
function hitsItem(item: Item, p: Pt, r: number) {
  if (item.kind === "stroke") {
    const pts = item.points;
    const reach = r + item.width / 2;
    if (pts.length === 1) return Math.hypot(p.x - pts[0].x, p.y - pts[0].y) <= reach;
    for (let i = 0; i < pts.length - 1; i++) {
      if (distToSegment(p, pts[i], pts[i + 1]) <= reach) return true;
    }
    return false;
  }
  if (item.kind === "shape") {
    const reach = r + (item.filled ? 0 : item.width / 2);
    if (item.shape === "rect") {
      const inOuter =
        p.x >= item.x - reach &&
        p.x <= item.x + item.w + reach &&
        p.y >= item.y - reach &&
        p.y <= item.y + item.h + reach;
      if (!inOuter) return false;
      if (item.filled) return true;
      const inInner =
        p.x > item.x + reach &&
        p.x < item.x + item.w - reach &&
        p.y > item.y + reach &&
        p.y < item.y + item.h - reach;
      return !inInner;
    }
    const rx = item.w / 2;
    const ry = item.h / 2;
    const cx = item.x + rx;
    const cy = item.y + ry;
    const ox = Math.max(rx + reach, 1e-6);
    const oy = Math.max(ry + reach, 1e-6);
    if (((p.x - cx) / ox) ** 2 + ((p.y - cy) / oy) ** 2 > 1) return false;
    if (item.filled) return true;
    const ix = rx - reach;
    const iy = ry - reach;
    if (ix <= 0 || iy <= 0) return true;
    return ((p.x - cx) / ix) ** 2 + ((p.y - cy) / iy) ** 2 >= 1;
  }
  const { w, h } = textBox(item);
  return p.x >= item.x - r && p.x <= item.x + w + r && p.y >= item.y - r && p.y <= item.y + h + r;
}

function translateItem(item: Item, dx: number, dy: number): Item {
  if (item.kind === "stroke") {
    return { ...item, points: item.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) };
  }
  return { ...item, x: item.x + dx, y: item.y + dy };
}

function IconButton(props: {
  icon: string;
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  iconClassName?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.btn}
      title={props.label}
      aria-label={props.label}
      aria-pressed={props.pressed}
      disabled={props.disabled}
      onClick={props.onClick}
    >
      <i className={`${props.icon} ${props.iconClassName ?? ""}`} aria-hidden="true" />
    </button>
  );
}

/* ---------------------------------- component ---------------------------------- */

export default function Whiteboard({ image }: { image?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Imperative drawing state lives in refs so pointer-moves don't re-render React.
  const itemsRef = useRef<Item[]>([]);
  const undoRef = useRef<Item[][]>([]);
  const redoRef = useRef<Item[][]>([]);
  const liveRef = useRef<Stroke | null>(null);
  const liveShapeRef = useRef<ShapeDraft | null>(null);
  const viewRef = useRef<View>({ x: 0, y: 0, scale: 1 });
  const sizeRef = useRef({ w: 0, h: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fittedRef = useRef(false);
  const rafRef = useRef(0);
  const pointersRef = useRef(new Map<number, Pt>());
  const gestureRef = useRef<Gesture>({ type: "none" });
  const spaceRef = useRef(false);
  const shiftRef = useRef(false);
  const toolRef = useRef<Tool>("pen");
  const selectedRef = useRef<number | null>(null);
  const draftRef = useRef<Draft | null>(null);
  const idRef = useRef(0);
  const editingRef = useRef<number | null>(null);

  const [tool, setToolState] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(3);
  const [filled, setFilled] = useState(false);
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });
  const [draft, setDraftState] = useState<Draft | null>(null);
  const [selected, setSelectedState] = useState<number | null>(null);
  const [flags, setFlags] = useState({ undo: false, redo: false });

  /* ----- rendering ----- */
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const { x, y, scale } = viewRef.current;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * x, dpr * y);

    // The question image is drawn first, at a fixed world position. It is not
    // an item, so it can't be selected, dragged, or erased.
    if (imgRef.current) ctx.drawImage(imgRef.current, 0, 0);

    for (const item of itemsRef.current) {
      if (item.id !== editingRef.current) drawItem(ctx, item);
    }

    const live = liveRef.current;
    if (live) drawItem(ctx, shiftRef.current ? snapStroke(live) : live);
    const liveShape = liveShapeRef.current;
    if (liveShape) drawItem(ctx, shapeFrom(liveShape, shiftRef.current));

    // Selection outline + resize handles (select tool only)
    if (toolRef.current === "select" && selectedRef.current !== null) {
      const sel = itemsRef.current.find((it) => it.id === selectedRef.current);
      if (sel && sel.id !== editingRef.current) {
        const box = selectionBox(sel, scale);
        const hs = 8 / scale;
        ctx.save();
        ctx.strokeStyle = "#3b82f6";
        ctx.fillStyle = "#ffffff";
        ctx.lineWidth = 1.5 / scale;
        ctx.setLineDash([6 / scale, 4 / scale]);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.setLineDash([]);
        for (const h of handlesFor(sel)) {
          const hp = handlePoint(box, h);
          ctx.fillRect(hp.x - hs / 2, hp.y - hs / 2, hs, hs);
          ctx.strokeRect(hp.x - hs / 2, hp.y - hs / 2, hs, hs);
        }
        ctx.restore();
      }
    }
  }, []);

  const requestRender = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      render();
    });
  }, [render]);

  const applyView = useCallback(
    (v: View) => {
      viewRef.current = v;
      setView(v);
      requestRender();
    },
    [requestRender],
  );

  const zoomAt = useCallback(
    (sx: number, sy: number, factor: number) => {
      const v = viewRef.current;
      const scale = clamp(v.scale * factor);
      const f = scale / v.scale;
      applyView({ scale, x: sx - (sx - v.x) * f, y: sy - (sy - v.y) * f });
    },
    [applyView],
  );

  const fit = useCallback(() => {
    const { w, h } = sizeRef.current;
    const img = imgRef.current;
    if (!w || !h) return;
    if (!img) return applyView({ x: 0, y: 0, scale: 1 });
    const pad = 32;
    const scale = clamp(
      Math.min(1, (w - pad * 2) / img.naturalWidth, (h - pad * 2) / img.naturalHeight),
    );
    applyView({
      scale,
      x: (w - img.naturalWidth * scale) / 2,
      y: (h - img.naturalHeight * scale) / 2,
    });
  }, [applyView]);

  const maybeFit = useCallback(() => {
    if (fittedRef.current || !sizeRef.current.w) return;
    if (image && !imgRef.current) return;
    fittedRef.current = true;
    fit();
  }, [fit, image]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      sizeRef.current = { w: r.width, h: r.height };
      maybeFit();
      requestRender();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [maybeFit, requestRender]);

  useEffect(() => {
    let cancelled = false;
    imgRef.current = null;
    fittedRef.current = false;
    if (!image) {
      maybeFit();
      requestRender();
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      maybeFit();
      requestRender();
    };
    img.src = image;
    return () => {
      cancelled = true;
    };
  }, [image, maybeFit, requestRender]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  /* ----- wheel zoom (needs a non-passive listener to preventDefault) ----- */
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const k = e.ctrlKey ? 0.01 : 0.0015; // ctrlKey = trackpad pinch
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * k));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  /* ----- history ----- */
  const syncFlags = useCallback(
    () => setFlags({ undo: undoRef.current.length > 0, redo: redoRef.current.length > 0 }),
    [],
  );

  const commit = useCallback(
    (next: Item[]) => {
      undoRef.current.push(itemsRef.current);
      redoRef.current = [];
      itemsRef.current = next;
      syncFlags();
      requestRender();
    },
    [syncFlags, requestRender],
  );

  const undo = useCallback(() => {
    const prev = undoRef.current.pop();
    if (!prev) return;
    redoRef.current.push(itemsRef.current);
    itemsRef.current = prev;
    syncFlags();
    requestRender();
  }, [syncFlags, requestRender]);

  const redo = useCallback(() => {
    const next = redoRef.current.pop();
    if (!next) return;
    undoRef.current.push(itemsRef.current);
    itemsRef.current = next;
    syncFlags();
    requestRender();
  }, [syncFlags, requestRender]);

  /* ----- selection ----- */
  const select = useCallback(
    (id: number | null) => {
      selectedRef.current = id;
      setSelectedState(id);
      requestRender();
    },
    [requestRender],
  );

  const deleteSelected = useCallback(() => {
    const id = selectedRef.current;
    if (id === null) return;
    commit(itemsRef.current.filter((it) => it.id !== id));
    select(null);
  }, [commit, select]);

  const clearAll = () => {
    if (itemsRef.current.length) commit([]);
    select(null);
  };

  /* ----- text drafts ----- */
  const setDraft = useCallback((d: Draft | null) => {
    draftRef.current = d;
    setDraftState(d);
  }, []);

  const commitDraft = useCallback(
    (id?: number) => {
      const d = draftRef.current;
      if (!d || (id !== undefined && d.id !== id)) return;
      draftRef.current = null;
      setDraftState(null);

      if (d.editId !== undefined) {
        // editing an existing text item
        const editId = d.editId;
        editingRef.current = null;
        const cur = itemsRef.current;
        const orig = cur.find((it) => it.id === editId);
        if (!orig || orig.kind !== "text" || orig.text === d.value) {
          requestRender();
        } else if (d.value.trim()) {
          commit(cur.map((it) => (it.id === editId ? { ...orig, text: d.value } : it)));
        } else {
          commit(cur.filter((it) => it.id !== editId)); // emptied text = delete
          select(null);
        }
        return;
      }

      if (d.value.trim()) {
        commit([
          ...itemsRef.current,
          {
            kind: "text",
            id: ++idRef.current,
            x: d.x,
            y: d.y,
            text: d.value,
            color: d.color,
            size: d.size,
          },
        ]);
      }
    },
    [commit, select, requestRender],
  );

  const cancelDraft = useCallback(() => {
    draftRef.current = null;
    setDraftState(null);
    editingRef.current = null;
    requestRender();
  }, [requestRender]);

  const openEdit = useCallback(
    (item: TextItem) => {
      editingRef.current = item.id;
      setDraft({
        id: ++idRef.current,
        editId: item.id,
        x: item.x,
        y: item.y,
        value: item.text,
        size: item.size,
        color: item.color,
      });
      requestRender();
    },
    [setDraft, requestRender],
  );

  const changeTool = (t: Tool) => {
    commitDraft();
    select(null);
    toolRef.current = t;
    setToolState(t);
    if (canvasRef.current) canvasRef.current.style.cursor = "";
    requestRender();
  };

  /* ----- keyboard ----- */
  useEffect(() => {
    const typing = (t: EventTarget | null) =>
      t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    const down = (e: KeyboardEvent) => {
      if (e.key === "Shift" && !shiftRef.current) {
        shiftRef.current = true;
        requestRender();
      }
      if (typing(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
        spaceRef.current = true;
        e.preventDefault();
      } else if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && key === "y") {
        e.preventDefault();
        redo();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedRef.current !== null) {
        e.preventDefault();
        deleteSelected();
      } else if (
        e.key === "Enter" &&
        toolRef.current === "select" &&
        selectedRef.current !== null &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        const it = itemsRef.current.find((x) => x.id === selectedRef.current);
        if (it && it.kind === "text") {
          e.preventDefault();
          openEdit(it);
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        shiftRef.current = false;
        requestRender();
      }
      if (e.code === "Space") spaceRef.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [undo, redo, deleteSelected, openEdit, requestRender]);

  /* ----- pointer handling ----- */
  const toScreen = (e: { clientX: number; clientY: number }): Pt => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const toWorld = (s: Pt): Pt => {
    const v = viewRef.current;
    return { x: (s.x - v.x) / v.scale, y: (s.y - v.y) / v.scale };
  };

  const pickAt = (w: Pt): Item | null => {
    const r = 6 / viewRef.current.scale;
    const items = itemsRef.current;
    for (let i = items.length - 1; i >= 0; i--) {
      if (hitsItem(items[i], w, r)) return items[i];
    }
    return null;
  };

  const handleAt = (item: Item, w: Pt): HandleId | null => {
    const scale = viewRef.current.scale;
    const box = selectionBox(item, scale);
    const tol = 8 / scale;
    for (const h of handlesFor(item)) {
      const hp = handlePoint(box, h);
      if (Math.hypot(w.x - hp.x, w.y - hp.y) <= tol) return h;
    }
    return null;
  };

  const selectedItem = () =>
    selectedRef.current !== null
      ? itemsRef.current.find((it) => it.id === selectedRef.current)
      : undefined;

  const eraseAt = (w: Pt) => {
    const r = 10 / viewRef.current.scale;
    const cur = itemsRef.current;
    const next = cur.filter((it) => !hitsItem(it, w, r));
    if (next.length !== cur.length) {
      itemsRef.current = next;
      requestRender();
    }
  };

  /** Erase and move edit itemsRef live; on release, store the pre-gesture state for undo. */
  const endEdit = (g: Gesture) => {
    if (
      (g.type === "erase" || g.type === "move" || g.type === "resize") &&
      itemsRef.current !== g.base
    ) {
      undoRef.current.push(g.base);
      redoRef.current = [];
      syncFlags();
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    commitDraft();
    shiftRef.current = e.shiftKey;
    const s = toScreen(e);
    pointersRef.current.set(e.pointerId, s);

    if (pointersRef.current.size === 2) {
      endEdit(gestureRef.current);
      liveRef.current = null;
      liveShapeRef.current = null;
      const [a, b] = [...pointersRef.current.values()];
      gestureRef.current = {
        type: "pinch",
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      };
      requestRender();
      return;
    }
    if (pointersRef.current.size > 2) return;

    const w = toWorld(s);
    if (e.button === 1 || spaceRef.current || tool === "pan") {
      gestureRef.current = { type: "pan", last: s };
    } else if (tool === "select") {
      const cur = selectedItem();
      const handle = cur ? handleAt(cur, w) : null;
      if (cur && handle) {
        gestureRef.current = {
          type: "resize",
          base: itemsRef.current,
          id: cur.id,
          handle,
          start: w,
          b0: geomBounds(cur),
        };
        e.currentTarget.style.cursor = HANDLE_CURSOR[handle];
      } else {
        const hit = pickAt(w);
        select(hit ? hit.id : null);
        gestureRef.current = hit
          ? { type: "move", base: itemsRef.current, id: hit.id, start: w }
          : { type: "none" };
      }
    } else if (tool === "pen") {
      liveRef.current = {
        kind: "stroke",
        id: ++idRef.current,
        points: [w],
        color,
        width: size / viewRef.current.scale, // sizes are screen px at draw time
      };
      gestureRef.current = { type: "draw" };
      requestRender();
    } else if (tool === "rect" || tool === "oval") {
      liveShapeRef.current = {
        id: ++idRef.current,
        shape: tool,
        a: w,
        b: w,
        color,
        width: size / viewRef.current.scale,
        filled,
      };
      gestureRef.current = { type: "shape" };
      requestRender();
    } else if (tool === "eraser") {
      gestureRef.current = { type: "erase", base: itemsRef.current };
      eraseAt(w);
    } else {
      gestureRef.current = { type: "text", start: s };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointersRef.current.has(e.pointerId)) {
      // hover feedback: "move" cursor over anything the select tool can grab
      if (tool === "select" && e.pointerType === "mouse") {
        const w = toWorld(toScreen(e));
        const cur = selectedItem();
        const h = cur ? handleAt(cur, w) : null;
        e.currentTarget.style.cursor = h ? HANDLE_CURSOR[h] : pickAt(w) ? "move" : "";
      }
      return;
    }
    if (shiftRef.current !== e.shiftKey) {
      shiftRef.current = e.shiftKey;
      requestRender();
    }
    const s = toScreen(e);
    pointersRef.current.set(e.pointerId, s);
    const g = gestureRef.current;

    if (g.type === "pan") {
      const v = viewRef.current;
      applyView({ ...v, x: v.x + s.x - g.last.x, y: v.y + s.y - g.last.y });
      g.last = s;
    } else if (g.type === "draw") {
      liveRef.current?.points.push(toWorld(s));
      requestRender();
    } else if (g.type === "shape") {
      if (liveShapeRef.current) liveShapeRef.current.b = toWorld(s);
      requestRender();
    } else if (g.type === "erase") {
      eraseAt(toWorld(s));
    } else if (g.type === "move") {
      const w = toWorld(s);
      let dx = w.x - g.start.x;
      let dy = w.y - g.start.y;
      if (e.shiftKey) {
        // lock movement to the horizontal or vertical axis
        if (Math.abs(dx) >= Math.abs(dy)) dy = 0;
        else dx = 0;
      }
      itemsRef.current =
        dx === 0 && dy === 0
          ? g.base
          : g.base.map((it) => (it.id === g.id ? translateItem(it, dx, dy) : it));
      requestRender();
    } else if (g.type === "resize") {
      const w = toWorld(s);
      const dx = w.x - g.start.x;
      const dy = w.y - g.start.y;
      const orig = g.base.find((it) => it.id === g.id);
      if (!orig) return;
      if (dx === 0 && dy === 0) {
        itemsRef.current = g.base;
      } else {
        const box = resizeBox(g.b0, g.handle, dx, dy, e.shiftKey || orig.kind === "text");
        itemsRef.current = g.base.map((it) => (it.id === g.id ? applyBox(it, g.b0, box) : it));
      }
      requestRender();
    } else if (g.type === "pinch") {
      const pts = [...pointersRef.current.values()];
      if (pts.length < 2) return;
      const [a, b] = pts;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const v = viewRef.current;
      const scale = clamp(v.scale * (dist / g.dist));
      const f = scale / v.scale;
      applyView({
        scale,
        x: mid.x - (g.mid.x - v.x) * f,
        y: mid.y - (g.mid.y - v.y) * f,
      });
      g.dist = dist;
      g.mid = mid;
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointersRef.current.delete(e.pointerId)) return;
    shiftRef.current = e.shiftKey;
    const g = gestureRef.current;
    const scale = viewRef.current.scale;

    if (g.type === "draw" && liveRef.current) {
      const stroke = shiftRef.current ? snapStroke(liveRef.current) : liveRef.current;
      liveRef.current = null;
      commit([...itemsRef.current, stroke]);
    } else if (g.type === "shape" && liveShapeRef.current) {
      const shape = shapeFrom(liveShapeRef.current, shiftRef.current);
      liveShapeRef.current = null;
      if (shape.w * scale >= 3 || shape.h * scale >= 3) commit([...itemsRef.current, shape]);
      else requestRender();
    } else if (g.type === "erase" || g.type === "move" || g.type === "resize") {
      endEdit(g);
    } else if (g.type === "text" && e.type === "pointerup") {
      const s = toScreen(e);
      if (Math.hypot(s.x - g.start.x, s.y - g.start.y) < 6) {
        const w = toWorld(g.start);
        const hit = pickAt(w);
        if (hit && hit.kind === "text") {
          openEdit(hit); // tapping existing text edits it instead of stacking new text on it
        } else {
          setDraft({
            id: ++idRef.current,
            x: w.x,
            y: w.y,
            value: "",
            color,
            size: (12 + size * 2) / scale,
          });
        }
      }
    }
    gestureRef.current = { type: "none" };
  };

  const zoomCenter = (factor: number) =>
    zoomAt(sizeRef.current.w / 2, sizeRef.current.h / 2, factor);

  const longestLine = draft ? Math.max(...draft.value.split("\n").map((l) => l.length)) : 0;
  const fillStyle = filled ? "fa-solid" : "fa-regular";

  return (
    <div className={styles.root}>
      <canvas
        ref={canvasRef}
        className={`${styles.canvas} ${styles[tool]}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => {
          if (tool !== "select") return;
          const hit = pickAt(toWorld(toScreen(e)));
          if (hit && hit.kind === "text") openEdit(hit);
        }}
        onContextMenu={(e) => e.preventDefault()}
      />

      {draft && (
        <textarea
          key={draft.id}
          autoFocus
          className={styles.textInput}
          value={draft.value}
          rows={draft.value.split("\n").length}
          spellCheck={false}
          style={{
            left: draft.x * view.scale + view.x,
            top: draft.y * view.scale + view.y,
            fontSize: draft.size * view.scale,
            lineHeight: LINE_HEIGHT,
            fontFamily: FONT,
            color: draft.color,
            width: `${Math.max(6, longestLine + 2)}ch`,
          }}
          onChange={(e) => setDraft({ ...draft, value: e.target.value })}
          onBlur={() => commitDraft(draft.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              commitDraft(draft.id);
            } else if (e.key === "Escape") {
              cancelDraft();
            }
          }}
        />
      )}

      <div className={styles.toolbar} role="toolbar" aria-label="Whiteboard tools">
        {MAIN_TOOLS.map((t) => (
          <IconButton
            key={t.id}
            icon={t.icon}
            label={t.label}
            pressed={tool === t.id}
            onClick={() => changeTool(t.id)}
          />
        ))}
        <span className={styles.divider} />
        <IconButton
          icon={`${fillStyle} fa-square`}
          label="Rectangle (hold Shift for a square)"
          pressed={tool === "rect"}
          onClick={() => changeTool("rect")}
        />
        <IconButton
          icon={`${fillStyle} fa-circle`}
          iconClassName={styles.ovalIcon}
          label="Oval (hold Shift for a circle)"
          pressed={tool === "oval"}
          onClick={() => changeTool("oval")}
        />
        <IconButton
          icon="fa-solid fa-fill-drip"
          label={filled ? "Shapes: filled" : "Shapes: outline"}
          pressed={filled}
          onClick={() => setFilled((f) => !f)}
        />
        <span className={styles.divider} />
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className={styles.swatch}
            style={{ background: c }}
            aria-label={`Color ${c}`}
            aria-pressed={color === c}
            onClick={() => setColor(c)}
          />
        ))}
        <input
          type="range"
          min={1}
          max={12}
          value={size}
          aria-label="Brush size"
          className={styles.range}
          onChange={(e) => setSize(Number(e.target.value))}
        />
        <span className={styles.divider} />
        <IconButton icon="fa-solid fa-rotate-left" label="Undo" disabled={!flags.undo} onClick={undo} />
        <IconButton icon="fa-solid fa-rotate-right" label="Redo" disabled={!flags.redo} onClick={redo} />
        <IconButton
          icon="fa-solid fa-trash"
          label="Delete selected"
          disabled={selected === null}
          onClick={deleteSelected}
        />
        <IconButton icon="fa-solid fa-broom" label="Clear board" onClick={clearAll} />
      </div>

      <div className={styles.zoom}>
        <IconButton icon="fa-solid fa-minus" label="Zoom out" onClick={() => zoomCenter(1 / 1.25)} />
        <span className={styles.zoomLabel}>{Math.round(view.scale * 100)}%</span>
        <IconButton icon="fa-solid fa-plus" label="Zoom in" onClick={() => zoomCenter(1.25)} />
        <IconButton icon="fa-solid fa-expand" label="Fit to question" onClick={fit} />
      </div>
    </div>
  );
}