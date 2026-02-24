export interface ScreenObservation {
  screenshot: string;
  width: number;
  height: number;
  timestamp: number;
}

export interface GroundingExpertResult {
  strategy: 'visual' | 'textual' | 'structural';
  x: number;
  y: number;
  confidence: number;
  elementDescription?: string;
  selector?: string;
}

export interface ScreenDiffResult {
  changed: boolean;
  changePercentage: number;
  changedRegions: Array<{ x: number; y: number; width: number; height: number }>;
}

export interface ActionCommand {
  type: 'click' | 'type' | 'keypress' | 'scroll' | 'moveMouse' | 'screenshot';
  x?: number;
  y?: number;
  text?: string;
  keys?: string;
  button?: 'left' | 'right' | 'double';
  direction?: 'up' | 'down';
}
