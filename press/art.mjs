// Draws the blog's illustrations: node press/art.mjs writes assets/press/art/*.svg. Flat isometric-light scenes, one motif per topic.
import { mkdirSync, writeFileSync } from 'node:fs';

const R = (x, y, w, h, r, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const C = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const P = (d, stroke, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const glass = 'url(#g)';
const lines = (x, y, ws, c, gap = 16) => ws.map((w, i) => R(x, y + i * gap, w, 6, 3, c)).join('');
// A cube seen from above and to the side.
const cube = (x, y, s, [top, left, right]) => `<path d="M${x} ${y}l${s} ${-s / 2}l${s} ${s / 2}l${-s} ${s / 2}z" fill="${top}"/><path d="M${x} ${y}l${s} ${s / 2}v${s}l${-s} ${-s / 2}z" fill="${left}"/><path d="M${x + s} ${y + s / 2}l${s} ${-s / 2}v${s}l${-s} ${s / 2}z" fill="${right}"/>`;
const spark = (x, y, s, c) => `<path d="M${x} ${y - s}q${s / 8} ${s * 7 / 8} ${s} ${s}q${-s * 7 / 8} ${s / 8} ${-s} ${s}q${-s / 8} ${-s * 7 / 8} ${-s} ${-s}q${s * 7 / 8} ${-s / 8} ${s} ${-s}z" fill="${c}"/>`;

const scene = (a, b, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320" role="img" aria-hidden="true">
<defs><radialGradient id="h"><stop stop-color="${a}" stop-opacity=".55"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
<linearGradient id="g" x2="0" y2="1"><stop stop-color="#23242c"/><stop offset="1" stop-color="#121318"/></linearGradient>
<linearGradient id="a" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
${C(250, 150, 190, 'url(#h)')}${C(240, 160, 140, 'none', 'stroke="#ffffff14" stroke-dasharray="2 9"')}
${body}${spark(52, 62, 11, b)}${spark(428, 246, 8, a)}${spark(404, 52, 6, '#fff')}${C(70, 262, 4, a)}${C(442, 150, 3, b)}
</svg>`;

export const ART = {
  agents: scene('#7c6cf2', '#7ee2a8', `${P('M120 90L240 160L372 84M240 160L110 236M240 160L364 238', 'url(#a)', 2.5, 'stroke-dasharray="6 8"')}
${[[120, 90], [372, 84], [110, 236], [364, 238]].map(([x, y], i) => R(x - 32, y - 26, 64, 52, 14, glass, 'stroke="#ffffff22"') + C(x - 10, y - 2, 5, i % 2 ? '#7ee2a8' : '#9b9cf8') + C(x + 10, y - 2, 5, i % 2 ? '#7ee2a8' : '#9b9cf8') + R(x - 12, y + 11, 24, 4, 2, '#ffffff55')).join('')}
${R(186, 108, 108, 100, 30, 'url(#a)')}${R(202, 132, 76, 44, 18, '#0d0e13')}${C(224, 154, 8, '#7ee2a8')}${C(256, 154, 8, '#7ee2a8')}${P('M240 108V88', '#9b9cf8', 5)}${C(240, 82, 9, '#7ee2a8')}`),
  models: scene('#4f8cff', '#c471f5', `${[80, 200, 320, 420].map((x, c, xs) => c < 3 ? [[3, 4], [4, 4], [4, 2]][c] && Array.from({ length: [3, 5, 5][c] }, (_, i) => Array.from({ length: [5, 5, 2][c] }, (_, j) => P(`M${x} ${160 + (i - ([3, 5, 5][c] - 1) / 2) * 48}L${xs[c + 1]} ${160 + (j - ([5, 5, 2][c] - 1) / 2) * 48}`, '#8fb8ff33', 1.2)).join('')).join('') : '').join('')}
${[[80, 3], [200, 5], [320, 5], [420, 2]].map(([x, n]) => Array.from({ length: n }, (_, i) => C(x, 160 + (i - (n - 1) / 2) * 48, 15, glass, 'stroke="url(#a)" stroke-width="3"') + C(x, 160 + (i - (n - 1) / 2) * 48, 5, (i + n) % 2 ? '#8fb8ff' : '#e0a6ff')).join('')).join('')}`),
  code: scene('#20c997', '#4f8cff', `${R(78, 60, 300, 200, 18, glass, 'stroke="#ffffff22"')}${C(102, 84, 6, '#ff7b72')}${C(122, 84, 6, '#ffd766')}${C(142, 84, 6, '#7ee2a8')}
${lines(104, 114, [90], '#c9a6ff')}${lines(204, 114, [110], '#ffffff33')}${lines(124, 138, [60], '#7ee2a8')}${lines(194, 138, [130], '#8fb8ff')}${lines(124, 162, [150], '#ffffff33')}${lines(144, 186, [80], '#ffd766')}${lines(234, 186, [60], '#7ee2a8')}${lines(124, 210, [110], '#8fb8ff')}${lines(104, 234, [40], '#c9a6ff')}
${R(300, 178, 120, 92, 18, 'url(#a)')}${P('M334 204l-18 20 18 20M386 204l18 20-18 20M368 198l-16 52', '#08090a', 7)}`),
  web: scene('#ff7ab6', '#ffb35c', `${R(70, 56, 320, 214, 18, glass, 'stroke="#ffffff22"')}${R(90, 72, 200, 14, 7, '#ffffff1c')}${C(352, 79, 6, '#ff7ab6')}${C(370, 79, 6, '#ffb35c')}
${R(90, 102, 150, 92, 14, 'url(#a)')}${C(128, 132, 14, '#fff')}${P('M94 190l48-40 34 28 28-22 34 34', '#08090a', 6)}${lines(256, 108, [110, 90, 100, 60], '#ffffff33', 20)}${[90, 190, 290].map((x, i) => R(x, 208, 86, 46, 12, ['#ff7ab622', '#ffb35c22', '#8fb8ff22'][i], `stroke="${['#ff7ab6', '#ffb35c', '#8fb8ff'][i]}"`)).join('')}
<path d="M338 176l70 44-32 6-16 30z" fill="#fff" stroke="#08090a" stroke-width="4"/>`),
  apps: scene('#ffd766', '#ff7b72', `${R(66, 74, 230, 170, 18, glass, 'stroke="#ffffff22"')}${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => R(88 + c * 50, 96 + r * 46, 36, 36, 11, ['#8fb8ff', '#7ee2a8', '#ffa6c9', '#ffd766', '#c9a6ff', '#ff7b72'][(r * 4 + c) % 6], (r + c) % 3 ? 'opacity=".55"' : '')).join('')).join('')}
${R(284, 46, 126, 232, 28, 'url(#a)')}${R(294, 56, 106, 212, 20, '#0d0e13')}${R(326, 64, 42, 10, 5, '#000')}${R(308, 90, 78, 50, 12, '#ffd76633')}${lines(308, 154, [78, 60, 70], '#ffffff44', 18)}${R(308, 222, 78, 28, 14, 'url(#a)')}`),
  play: scene('#c471f5', '#4fd1ff', `${cube(150, 118, 46, ['#c9a6ff', '#7c4fd0', '#9b6bea'])}${cube(242, 164, 46, ['#8fe3ff', '#2b8fc4', '#4fb8e8'])}${cube(196, 68, 46, ['#ffd0e6', '#c9528a', '#ee74ac'])}
${R(92, 204, 150, 78, 39, glass, 'stroke="url(#a)" stroke-width="3"')}${P('M128 228v30M113 243h30', '#fff', 8)}${C(196, 236, 8, '#7ee2a8')}${C(216, 250, 8, '#ffd766')}${P('M356 80v34M339 97h34', '#4fd1ff', 6)}${C(378, 200, 14, 'none', 'stroke="#c9a6ff" stroke-width="5"')}`),
  security: scene('#7ee2a8', '#4f8cff', `<path d="M240 48l110 40v70c0 62-46 100-110 122-64-22-110-60-110-122V88z" fill="url(#g)" stroke="url(#a)" stroke-width="5"/>${R(202, 148, 76, 62, 14, 'url(#a)')}${P('M216 148v-18a24 24 0 0 1 48 0v18', '#fff', 9)}${C(240, 174, 9, '#08090a')}${R(236, 176, 8, 18, 4, '#08090a')}${P('M62 120h50l20 20M418 120h-50l-20 20M70 210h56M410 210h-56', '#7ee2a866', 3)}${C(62, 120, 6, '#7ee2a8')}${C(418, 120, 6, '#8fb8ff')}`),
  learning: scene('#ffb35c', '#7ee2a8', `${[[236, '#8fb8ff', 220], [206, '#ff7ab6', 190], [176, '#7ee2a8', 208]].map(([y, c, w]) => R(240 - w / 2, y, w, 28, 8, c) + R(240 - w / 2 + 16, y + 8, w - 40, 12, 4, '#ffffffcc')).join('')}
<path d="M240 52l120 46-120 46-120-46z" fill="url(#a)"/><path d="M178 122v34c34 22 90 22 124 0v-34l-62 24z" fill="#23242c" stroke="#ffffff33"/>${P('M360 98v62', '#ffd766', 4)}${C(360, 164, 8, '#ffd766')}`),
  release: scene('#7ee2a8', '#c471f5', `<path d="M240 46c46 30 60 84 46 140h-92c-14-56 0-110 46-140z" fill="url(#g)" stroke="url(#a)" stroke-width="5"/>${C(240, 120, 22, 'url(#a)')}${C(240, 120, 9, '#08090a')}<path d="M194 148l-38 56 42-10zM286 148l38 56-42-10z" fill="url(#a)"/><path d="M214 196q26 76 26 90q0-14 26-90z" fill="#ffd766"/><path d="M226 196q14 46 14 56q0-10 14-56z" fill="#ff7b72"/>${P('M100 96v40M120 190v26M376 110v30M356 200v46', '#ffffff55', 4)}`),
  new: scene('#ff7ab6', '#ffd766', `${R(150, 148, 180, 118, 14, glass, 'stroke="#ffffff22"')}${R(136, 124, 208, 34, 10, 'url(#a)')}${R(228, 124, 24, 142, 4, '#ffffffdd')}${P('M240 124c-70-8-62-70-22-54 18 8 22 40 22 54zM240 124c70-8 62-70 22-54-18 8-22 40-22 54z', 'url(#a)', 9)}${spark(150, 70, 14, '#8fb8ff')}${spark(336, 82, 18, '#7ee2a8')}${C(112, 170, 8, '#ffd766')}${C(372, 190, 10, '#ff7ab6')}`),
  rising: scene('#7c6cf2', '#7ee2a8', `${[60, 92, 80, 128, 168, 224].map((h, i) => R(72 + i * 58, 276 - h, 38, h, 10, 'url(#a)', `opacity="${0.35 + i * 0.13}"`)).join('')}${P('M80 178L140 150L198 164L256 110L314 82L386 34', '#fff', 4)}${P('M352 34h34v34', '#fff', 4)}${spark(198, 92, 14, '#ffd766')}`),
};

if (process.argv[1]?.endsWith('art.mjs')) {
  mkdirSync('assets/press/art', { recursive: true });
  for (const [k, svg] of Object.entries(ART)) writeFileSync(`assets/press/art/${k}.svg`, svg);
}
