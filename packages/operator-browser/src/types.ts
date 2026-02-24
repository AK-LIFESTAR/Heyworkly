export interface BrowserInstance {
  id: string;
  status: 'idle' | 'busy' | 'closed';
  currentUrl?: string;
  createdAt: number;
}

export interface DOMElement {
  id: number;
  tag: string;
  role?: string;
  text: string;
  attributes: Record<string, string>;
  rect: { x: number; y: number; width: number; height: number };
  interactive: boolean;
}

export interface DOMSnapshot {
  url: string;
  title: string;
  elements: DOMElement[];
  timestamp: number;
}

export interface A11yNode {
  role: string;
  name: string;
  value?: string;
  description?: string;
  children: A11yNode[];
}

export interface ScreenshotResult {
  base64: string;
  width: number;
  height: number;
  timestamp: number;
}
