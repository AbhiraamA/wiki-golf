/** Pixel sprites as character grids. Each character is one pixel; `.` is transparent. */

export const PALETTE: Record<string, string> = {
  R: '#E8452C', // cap, flag
  S: '#F0B98D', // skin
  W: '#FFFDF7', // shirt, ball
  N: '#2B3A67', // trousers
  K: '#142019', // shoes, outlines, pole
  C: '#D9D3C0', // club shaft
  H: '#5A6358', // club head
  G: '#C9C9C9', // ball shading
};

export type Pose = 'address' | 'back' | 'through' | 'cheer';

/** The golfer faces right. All poses are 16×15 with the feet on the bottom row; at address the
club head rests at column 11, so the ball belongs just right of it. */
export const GOLFER: Record<Pose, readonly string[]> = {
  address: [
    '................',
    '....RRR.........',
    '....RRRR........',
    '....SSS.........',
    '....SSS.........',
    '....WWW.........',
    '...WWWWW........',
    '...WWWWSS.......',
    '...WWWW.SC......',
    '...NNNN..C......',
    '...NNNN..C......',
    '...NN.NN..C.....',
    '...NN.NN..C.....',
    '...NN.NN...C....',
    '...KKKKKK..HH...',
  ],
  back: [
    'HH..............',
    '.CC.RRR.........',
    '...CRRRR........',
    '...CSSS.........',
    '...SSSS.........',
    '...SWWW.........',
    '...WWWWW........',
    '...WWWWW........',
    '....WWWW........',
    '....NNNN........',
    '....NNNN........',
    '...NN.NN........',
    '...NN.NN........',
    '...NN.NN........',
    '...KKKKKK.......',
  ],
  through: [
    '.........CCHH...',
    '....RRR.SC......',
    '....RRRRS.......',
    '....SSSWS.......',
    '....SSSW........',
    '....WWWW........',
    '....WWWW........',
    '....WWW.........',
    '....WWW.........',
    '....NNNN........',
    '....NNNN........',
    '...NN.NN........',
    '..NN...NN.......',
    '..NN...NN.......',
    '..KK...KKK......',
  ],
  cheer: [
    '.S.......S......',
    '.SS.RRR.SS......',
    '..W.RRRRW.......',
    '..WWSSSWW.......',
    '...WSSSW........',
    '....WWW.........',
    '....WWW.........',
    '....WWW.........',
    '....WWW.........',
    '....NNNN........',
    '....NNNN........',
    '...NN.NN........',
    '...NN.NN........',
    '...NN.NN........',
    '...KKKKKK.......',
  ],
};

export const FLAG_A = ['KRRRRR..', 'KRRRRRR.', 'KRRRR...', 'KRR.....'] as const;
export const FLAG_B = ['KRRR....', 'KRRRRRR.', 'KRRRRRR.', 'K..RR...'] as const;

export const BALL = ['.KKK.', 'KWWWK', 'KWWGK', 'KWWWK', '.KKK.'] as const;

/** Merge horizontal runs of one colour so a sprite needs few `<rect>`s. */
export function runs(rows: readonly string[]): { x: number; y: number; w: number; fill: string }[] {
  const out: { x: number; y: number; w: number; fill: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x] ?? '.';
      let end = x + 1;
      while (row[end] === c) end++;
      const fill = PALETTE[c];
      if (fill) out.push({ x, y, w: end - x, fill });
      x = end;
    }
  });
  return out;
}
