import type { HeyWorklyAPI } from '../preload/index';

declare global {
  interface Window {
    heyworkly: HeyWorklyAPI;
  }
}
