/* Opening screen. One drawing, used twice:
   - build.js renders it to PNG launch images (what iPhone shows the instant the icon is tapped)
   - the page draws the same SVG at the real screen size, animates it, then hands off to the app */
(function (root) {
  'use strict';
  var OUT = 'stroke="#1F4466"';

  function wave(W, y, amp, len, phase) {
    var d = 'M' + phase + ' ' + y;
    for (var x = 0; x < W + len; x += len) {
      var x0 = x + phase;
      d += ' C' + (x0 + len * 0.25) + ' ' + (y - amp) + ' ' + (x0 + len * 0.25) + ' ' + (y - amp) + ' ' + (x0 + len * 0.5) + ' ' + y;
      d += ' S' + (x0 + len * 0.75) + ' ' + (y + amp) + ' ' + (x0 + len) + ' ' + y;
    }
    return d;
  }

  function drip(still) {
    return '' +
      '<ellipse cx="80" cy="262" rx="17" ry="10" fill="#2F8FD6" ' + OUT + ' stroke-width="5"/>' +
      '<ellipse cx="128" cy="262" rx="17" ry="10" fill="#2F8FD6" ' + OUT + ' stroke-width="5"/>' +
      '<ellipse cx="187" cy="198" rx="10" ry="15" transform="rotate(-25 187 198)" fill="#5DBBEE" ' + OUT + ' stroke-width="5"/>' +
      '<ellipse cx="21" cy="198" rx="10" ry="15" transform="rotate(25 21 198)" fill="#5DBBEE" ' + OUT + ' stroke-width="5"/>' +
      '<path d="M104 18C132 62 186 110 186 178A82 82 0 0 1 22 178C22 110 76 62 104 18Z" fill="url(#sp-body)" ' + OUT + ' stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M104 20c-7-8-5-17 5-21" fill="none" ' + OUT + ' stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="104" cy="214" rx="52" ry="34" fill="#E3F8FF" opacity="0.55"/>' +
      '<ellipse cx="62" cy="120" rx="8" ry="19" transform="rotate(28 62 120)" fill="#FFFFFF" opacity="0.85"/>' +
      '<circle cx="52" cy="150" r="5" fill="#FFFFFF" opacity="0.85"/>' +
      '<ellipse cx="54" cy="192" rx="13" ry="8" fill="#F58FA0" opacity="0.6"/>' +
      '<ellipse cx="154" cy="192" rx="13" ry="8" fill="#F58FA0" opacity="0.6"/>' +
      '<ellipse cx="78" cy="160" rx="19" ry="22" fill="#FFFFFF" ' + OUT + ' stroke-width="4"/>' +
      '<ellipse cx="130" cy="160" rx="19" ry="22" fill="#FFFFFF" ' + OUT + ' stroke-width="4"/>' +
      '<circle cx="82" cy="165" r="11" fill="#173B59"/><circle cx="134" cy="165" r="11" fill="#173B59"/>' +
      '<circle cx="86" cy="160" r="4.5" fill="#FFFFFF"/><circle cx="138" cy="160" r="4.5" fill="#FFFFFF"/>' +
      '<circle cx="79" cy="170" r="2" fill="#FFFFFF"/><circle cx="131" cy="170" r="2" fill="#FFFFFF"/>' +
      (still ? '' : '<g class="sp-lids"><ellipse cx="78" cy="160" rx="22" ry="25" fill="#6FC7F0"/><ellipse cx="130" cy="160" rx="22" ry="25" fill="#6FC7F0"/></g>') +
      '<path d="M88 194q16 18 32 0" fill="none" ' + OUT + ' stroke-width="5" stroke-linecap="round"/>';
  }

  // W, H: screen size in CSS pixels. dark: dark theme. still: launch image (no eyelids drawn closed).
  function splashSVG(W, H, dark, still) {
    var c = dark
      ? { bg1: '#0B1C2B', bg2: '#12304A', glow: '#3D9BEA', glowOp: 0.22, w1: '#17405E', w2: '#1F5276', text: '#E4F3FC', muted: '#A3BDD1', bub: '#8CCBF5' }
      : { bg1: '#F3FBFF', bg2: '#CDEFFB', glow: '#FFFFFF', glowOp: 0.9, w1: '#9FDDF2', w2: '#6CC5F0', text: '#173B59', muted: '#4D6A85', bub: '#FFFFFF' };
    var cx = W / 2, cy = Math.round(H * 0.40);
    var dw = Math.min(170, W * 0.42), s = dw / 209, dh = 290 * s;
    var titleY = cy + dh / 2 + 58, tagY = titleY + 32;
    var wy = Math.round(H * 0.84);
    var bubbles = [[0.16, 0.22, 7], [0.84, 0.17, 5], [0.12, 0.62, 5], [0.88, 0.58, 9], [0.74, 0.30, 4], [0.24, 0.40, 4], [0.66, 0.72, 6]];
    var b = bubbles.map(function (p, i) {
      return '<circle class="sp-bub sp-b' + i + '" cx="' + (p[0] * W).toFixed(1) + '" cy="' + (p[1] * H).toFixed(1) + '" r="' + p[2] + '" fill="' + c.bub + '" fill-opacity="' + (dark ? 0.25 : 0.7) + '" stroke="' + c.w2 + '" stroke-opacity="0.35" stroke-width="1.5"/>';
    }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Water Tracker">' +
      '<defs>' +
        '<linearGradient id="sp-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.bg1 + '"/><stop offset="1" stop-color="' + c.bg2 + '"/></linearGradient>' +
        '<radialGradient id="sp-glow"><stop offset="0" stop-color="' + c.glow + '" stop-opacity="' + c.glowOp + '"/><stop offset="1" stop-color="' + c.glow + '" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="sp-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A4E7FB"/><stop offset="0.55" stop-color="#6CC5F0"/><stop offset="1" stop-color="#3B9FE3"/></linearGradient>' +
        '<linearGradient id="sp-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.w2 + '"/><stop offset="1" stop-color="' + (dark ? '#0F2A40' : '#3B9FE3') + '"/></linearGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#sp-bg)"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.round(dw * 1.15) + '" fill="url(#sp-glow)"/>' +
      b +
      '<g class="sp-sea">' +
        '<path class="sp-w1" d="' + wave(W, wy - 14, 9, W / 1.5, -W / 3) + ' V' + H + ' H' + (-W) + 'Z" fill="' + c.w1 + '" opacity="0.7"/>' +
        '<path class="sp-w2" d="' + wave(W, wy, 11, W / 1.2, -W / 5) + ' V' + H + ' H' + (-W) + 'Z" fill="url(#sp-sea)"/>' +
      '</g>' +
      '<g class="sp-dripwrap"><g transform="translate(' + (cx - dw / 2).toFixed(1) + ' ' + (cy - dh / 2).toFixed(1) + ') scale(' + s.toFixed(4) + ')">' + drip(still) + '</g></g>' +
      '<text x="' + cx + '" y="' + titleY.toFixed(1) + '" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="36" fill="' + c.text + '">Water Tracker</text>' +
      '<text x="' + cx + '" y="' + tagY.toFixed(1) + '" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="700" font-size="17" fill="' + c.muted + '">Sip by sip with Drip</text>' +
      '</svg>';
  }

  root.wtSplashSVG = splashSVG;
  if (typeof module !== 'undefined') module.exports = splashSVG;
})(typeof window !== 'undefined' ? window : globalThis);
