import { h, render } from 'preact';
import type { ComponentChild, ComponentType } from 'preact';
import { parseTipText } from './tooltip-copy.js';

type ParsedTipShape = ReturnType<typeof parseTipText>;

interface MiniNode {
 nodeType: number;
 parentNode: MiniElement | null;
 readonly nextSibling: MiniNode | null;
 remove(): void;
}

class MiniText implements MiniNode {
 nodeType = 3;
 parentNode: MiniElement | null = null;
 data: string;

 constructor(text: string) {
  this.data = String(text);
 }

 get nodeValue(): string {
  return this.data;
 }
 set nodeValue(v: string) {
  this.data = String(v);
 }

 get nextSibling(): MiniNode | null {
  if (!this.parentNode) return null;
  const idx = this.parentNode.childNodes.indexOf(this);
  return idx >= 0 ? (this.parentNode.childNodes[idx + 1] ?? null) : null;
 }

 remove(): void {
  if (this.parentNode) this.parentNode.removeChild(this);
 }
}

class MiniElement implements MiniNode {
 nodeType = 1;
 parentNode: MiniElement | null = null;
 childNodes: MiniNode[] = [];
 nodeName: string;
 tagName: string;
 localName: string;
 attributes = new Map<string, string>();
 dataset: Record<string, string> = {};
 style: Record<string, unknown> & { setProperty: (k: string, v: string) => void; removeProperty: (k: string) => void };
 value = '';
 checked = false;
 disabled = false;
 inert = false;
 open = false;

 constructor(tag: string) {
  this.localName = tag.toLowerCase();
  this.nodeName = tag.toUpperCase();
  this.tagName = this.nodeName;
  const styleObj: Record<string, unknown> = {};
  styleObj.setProperty = (k: string, v: string) => {
   styleObj[k] = v;
  };
  styleObj.removeProperty = (k: string) => {
   delete styleObj[k];
  };
  this.style = styleObj as MiniElement['style'];
 }

 get className(): string {
  return this.attributes.get('class') ?? '';
 }
 set className(v: string) {
  if (v) this.attributes.set('class', String(v));
  else this.attributes.delete('class');
 }

 get firstChild(): MiniNode | null {
  return this.childNodes[0] ?? null;
 }

 get nextSibling(): MiniNode | null {
  if (!this.parentNode) return null;
  const idx = this.parentNode.childNodes.indexOf(this);
  return idx >= 0 ? (this.parentNode.childNodes[idx + 1] ?? null) : null;
 }

 appendChild<T extends MiniNode>(child: T): T {
  child.remove();
  child.parentNode = this;
  this.childNodes.push(child);
  return child;
 }

 insertBefore<T extends MiniNode>(child: T, ref: MiniNode | null): T {
  child.remove();
  child.parentNode = this;
  if (!ref) {
   this.childNodes.push(child);
   return child;
  }
  const idx = this.childNodes.indexOf(ref);
  if (idx >= 0) this.childNodes.splice(idx, 0, child);
  else this.childNodes.push(child);
  return child;
 }

 removeChild<T extends MiniNode>(child: T): T {
  const idx = this.childNodes.indexOf(child);
  if (idx >= 0) {
   this.childNodes.splice(idx, 1);
   child.parentNode = null;
  }
  return child;
 }

 remove(): void {
  if (this.parentNode) this.parentNode.removeChild(this);
 }

 setAttribute(name: string, val: unknown): void {
  const str = String(val);
  this.attributes.set(name, str);
  if (name.startsWith('data-')) {
   const camel = name.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
   this.dataset[camel] = str;
  }
 }

 getAttribute(name: string): string | null {
  return this.attributes.get(name) ?? null;
 }

 hasAttribute(name: string): boolean {
  return this.attributes.has(name);
 }

 removeAttribute(name: string): void {
  this.attributes.delete(name);
 }

 addEventListener(): void {}
 removeEventListener(): void {}
 focus(): void {}
 blur(): void {}
 showModal(): void {
  this.open = true;
  this.attributes.set('open', '');
 }
 close(): void {
  this.open = false;
  this.attributes.delete('open');
 }
 showPopover(): void {}
 hidePopover(): void {}
 contains(target: unknown): boolean {
  let cur = target as MiniNode | null | undefined;
  while (cur) {
   if (cur === this) return true;
   cur = cur.parentNode;
  }
  return false;
 }
 closest(): null {
  return null;
 }
 matches(): boolean {
  return false;
 }
 querySelector(): null {
  return null;
 }
 querySelectorAll(): never[] {
  return [];
 }
 getBoundingClientRect() {
  return { left: 100, top: 100, right: 160, bottom: 140, width: 60, height: 40, x: 100, y: 100 };
 }
 getClientRects() {
  return [this.getBoundingClientRect()];
 }
}

function serializeHtml(node: MiniNode): string {
 if (node.nodeType === 3) return (node as MiniText).data;
 const el = node as MiniElement;
 const attrs = [...el.attributes.entries()].map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`).join('');
 const inner = el.childNodes.map(serializeHtml).join('');
 return `<${el.localName}${attrs}>${inner}</${el.localName}>`;
}

function collectVisibleText(node: MiniNode, out: string[]): void {
 if (node.nodeType === 3) {
  const txt = (node as MiniText).data.trim();
  if (txt) out.push(txt);
  return;
 }
 const el = node as MiniElement;
 if (el.localName === 'script' || el.localName === 'style') return;
 if (el.attributes.get('hidden') === 'true' || el.attributes.get('aria-hidden') === 'true') return;
 for (const child of el.childNodes) collectVisibleText(child, out);
}

function walkElements(node: MiniNode, visit: (el: MiniElement) => void): void {
 if (node.nodeType !== 1) return;
 const el = node as MiniElement;
 visit(el);
 for (const child of el.childNodes) walkElements(child, visit);
}

export interface RenderProbeResult {
 html: string;
 visibleText: string;
 selectCount: number;
 tips: { tag: string; raw: string; parsed: ParsedTipShape }[];
 paragraphTexts: string[];
 smallTexts: string[];
 tabLabels: string[];
}

/**
 * Deterministic Node-compatible Preact render probe for Visual Gravity (`VG-01..VG-07`) tests.
 * Executes real Preact component trees & hooks without browser dependencies or bundle impact.
 */
export function probeComponent<P extends object>(
 Component: ComponentType<P>,
 props: P,
 options?: { search?: string; width?: number; height?: number }
): RenderProbeResult {
 return probeVNode(h(Component, props), options);
}

export function probeVNode(
 vnode: ComponentChild,
 options?: { search?: string; width?: number; height?: number }
): RenderProbeResult {
 const g = globalThis as Record<string, unknown>;
 const prevDoc = g.document;
 const prevWin = g.window;
 const prevLoc = g.location;
 const prevMatchMedia = g.matchMedia;
 const prevRaf = g.requestAnimationFrame;
 const prevCaf = g.cancelAnimationFrame;
 const prevIw = g.innerWidth;
 const prevIh = g.innerHeight;
 const prevQm = g.queueMicrotask;
 const pendingMicrotasks: (() => void)[] = [];

 const docEl = new MiniElement('html');
 const bodyEl = new MiniElement('body');
 const fakeDoc = {
  documentElement: docEl,
  body: bodyEl,
  activeElement: null,
  hidden: false,
  createElement: (tag: string) => new MiniElement(tag),
  createElementNS: (_ns: string, tag: string) => new MiniElement(tag),
  createTextNode: (text: string) => new MiniText(text),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  removeEventListener: () => {}
 };
 const fakeLoc = {
  search: options?.search ?? '',
  href: `http://127.0.0.1/${options?.search ?? ''}`,
  origin: 'http://127.0.0.1'
 };
 const matchMediaFn = () => ({
  matches: false,
  addEventListener: () => {},
  removeEventListener: () => {}
 });
 const fakeWin = {
  innerWidth: options?.width ?? 1280,
  innerHeight: options?.height ?? 720,
  location: fakeLoc,
  document: fakeDoc,
  matchMedia: matchMediaFn,
  addEventListener: () => {},
  removeEventListener: () => {},
  setTimeout: globalThis.setTimeout.bind(globalThis),
  clearTimeout: globalThis.clearTimeout.bind(globalThis),
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {}
 };

 g.document = fakeDoc;
 g.window = fakeWin;
 g.location = fakeLoc;
 g.matchMedia = matchMediaFn;
 g.innerWidth = fakeWin.innerWidth;
 g.innerHeight = fakeWin.innerHeight;
 g.requestAnimationFrame = () => 0;
 g.cancelAnimationFrame = () => {};
 g.queueMicrotask = (cb: () => void) => {
  pendingMicrotasks.push(cb);
 };

 const root = new MiniElement('div');
 bodyEl.appendChild(root);

 try {
  render(vnode, root as unknown as Element);
  while (pendingMicrotasks.length > 0) pendingMicrotasks.shift()!();
  const html = root.childNodes.map(serializeHtml).join('');
  const textChunks: string[] = [];
  collectVisibleText(root, textChunks);

  let selectCount = 0;
  const tips: { tag: string; raw: string; parsed: ParsedTipShape }[] = [];
  const paragraphTexts: string[] = [];
  const smallTexts: string[] = [];
  const tabLabels: string[] = [];

  walkElements(root, el => {
   if (el.localName === 'select') selectCount++;
   const tip = el.getAttribute('data-tip');
   if (tip !== null) {
    tips.push({ tag: el.localName, raw: tip, parsed: parseTipText(tip) });
   }
   if (el.localName === 'p') {
    const chunks: string[] = [];
    collectVisibleText(el, chunks);
    const joined = chunks.join(' ').trim();
    if (joined) paragraphTexts.push(joined);
   }
   if (el.localName === 'small') {
    const chunks: string[] = [];
    collectVisibleText(el, chunks);
    const joined = chunks.join(' ').trim();
    if (joined) smallTexts.push(joined);
   }
   if (el.getAttribute('role') === 'tab') {
    const chunks: string[] = [];
    collectVisibleText(el, chunks);
    tabLabels.push(chunks.join(' ').trim());
   }
  });

  render(null, root as unknown as Element);
  while (pendingMicrotasks.length > 0) pendingMicrotasks.shift()!();
  return {
   html,
   visibleText: textChunks.join(' '),
   selectCount,
   tips,
   paragraphTexts,
   smallTexts,
   tabLabels
  };
 } finally {
  if (prevDoc === undefined) delete g.document;
  else g.document = prevDoc;
  if (prevWin === undefined) delete g.window;
  else g.window = prevWin;
  if (prevLoc === undefined) delete g.location;
  else g.location = prevLoc;
  if (prevMatchMedia === undefined) delete g.matchMedia;
  else g.matchMedia = prevMatchMedia;
  if (prevIw === undefined) delete g.innerWidth;
  else g.innerWidth = prevIw;
  if (prevIh === undefined) delete g.innerHeight;
  else g.innerHeight = prevIh;
  if (prevRaf === undefined) delete g.requestAnimationFrame;
  else g.requestAnimationFrame = prevRaf;
  if (prevCaf === undefined) delete g.cancelAnimationFrame;
  else g.cancelAnimationFrame = prevCaf;
  if (prevQm === undefined) delete g.queueMicrotask;
  else g.queueMicrotask = prevQm;
 }
}
