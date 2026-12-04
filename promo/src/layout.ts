import { useVideoConfig } from 'remotion';

/** Where the hero screen and the text sit, for 16:9 and for square. */
export type Layout = {
  W: number;
  H: number;
  square: boolean;
  /** hero screen width (the window, content is 16:9 below a chrome bar) */
  screenW: number;
  barH: number;
  /** hero screen centre when it is "home" */
  homeX: number;
  homeY: number;
  /** hero screen centre during the montage, making room for the labels */
  montageX: number;
  montageY: number;
  /** where a montage label sits (centre) */
  labelX: number;
  labelY: number;
  /** vertical centre of the text line above the screen */
  textY: number;
  /** font sizes */
  big: number;
  mid: number;
  small: number;
  label: number;
};

export const useLayout = (): Layout => {
  const { width: W, height: H } = useVideoConfig();
  const square = Math.abs(W - H) < 10;
  if (square) {
    return {
      W, H, square,
      screenW: 900, barH: 36,
      homeX: W / 2, homeY: 610,
      montageX: W / 2, montageY: 520,
      labelX: W / 2, labelY: 935,
      textY: 175,
      big: 92, mid: 64, small: 38, label: 96,
    };
  }
  return {
    W, H, square,
    screenW: 1100, barH: 40,
    homeX: W / 2, homeY: 600,
    montageX: 720, montageY: 560,
    labelX: 1590, labelY: 540,
    textY: 150,
    big: 124, mid: 84, small: 42, label: 108,
  };
};

/** Height of the whole window for a given width (16:9 content plus the bar). */
export const screenH = (w: number, barH: number) => (w * 9) / 16 + barH;
