function drawHero() {
  const { t, gap, pct, goal } = status(),
    e = eaten(day),
    isNow = day === now();
  const big = !t ? '…' : goal ? 'Vrchol' : nf(gap),
    sub = !t
      ? setKnown
        ? 'vyplň údaje v nastavení'
        : 'načítám'
      : goal
        ? 'celý výdej je pokrytý'
        : isNow
          ? 'kcal ještě chybí na vrchol'
          : 'kcal chybělo na vrchol';
  $('big').textContent = big;
  $('sub').textContent = sub;
  $('of').textContent = t ? `${nf(e.kcal)} z ${nf(t.kcal)} kcal` : '';
  $('hero').classList.toggle('small', tab !== 'dnes');
  $('plate').setAttribute('aria-label', `${big} ${sub}`);
  const tri = (x, y, w, h, c, cap) =>
    `<path d="M${x - w} ${y + h}L${x} ${y}L${x + w} ${y + h}z" fill="${c}"/>` +
    (cap
      ? `<path d="M${x} ${y}l${w * 0.24} ${h * 0.24}l${-w * 0.1} ${-h * 0.03}l${-w * 0.1} ${h * 0.07}l${-w * 0.09} ${-h * 0.07}l${-w * 0.19} ${h * 0.03}z" fill="${cap}"/>`
      : '');
  const P = [
      [462, 372],
      [664, 318],
      [532, 256],
      [654, 196],
      [572, 144],
      [600, 84],
    ],
    DS = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])),
    all = DS.reduce((a, b) => a + b);
  let left = pct * all,
    at = P[0],
    done = [P[0]];
  for (let i = 0; i < DS.length && left > 0; i++) {
    const k = Math.min(1, left / DS[i]);
    at = [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k];
    done.push(at);
    left -= DS[i];
  }
  const px = (x, y, w, h, c) => `<rect x="${x * 4}" y="${y * 4}" width="${w * 4}" height="${h * 4}" fill="${c}"/>`,
    cloud = (x, y, o) =>
      `<g transform="translate(${x} ${y})" fill="#e8eef6" opacity="${o}"><path d="M24 0h72v12h24v12h24v14H0V24h24z"/></g>`,
    tree = (x, y) =>
      `<path d="M${x} ${y - 40}l9 14h-5l9 14h-5l8 12h-32l8-12h-5l9-14h-5z" fill="#143524"/><path d="M${x - 3} ${y}h6v8h-6z" fill="#4a2f22"/>`;
  $('plate').innerHTML =
    `<g class="mt"><g shape-rendering="crispEdges"><path d="M860 40h56v56h-56z" fill="#ffe9a3"/><path d="M868 48h40v40h-40z" fill="#fff6cf"/>${cloud(140, 66, 0.75)}${cloud(985, 96, 0.6)}${cloud(330, 24, 0.45)}</g>
 ${tri(170, 170, 210, 230, '#5f8fb5')}${tri(400, 130, 230, 270, '#5585ad', '#c4d9ea')}${tri(835, 140, 230, 260, '#5585ad', '#c4d9ea')}${tri(1080, 170, 220, 230, '#5f8fb5')}${tri(270, 240, 190, 170, '#3c5b72', '#e6f0f7')}${tri(960, 230, 200, 180, '#3c5b72', '#e6f0f7')}
 ${tri(600, 76, 262, 330, '#2d4757')}<path d="M600 76L862 406H640L618 300l22-60-30-70z" fill="#22394a"/><path d="M600 76l52 66-22-7-18 19-16-22-20 16-10-13-22 11z" fill="#f4f9fc"/>
 <polyline points="${P}" fill="none" stroke="#dfeaf0" stroke-width="4" stroke-dasharray="4 10" opacity=".85"/>${pct > 0 ? `<polyline points="${done}" fill="none" stroke="#ffd95a" stroke-width="7" stroke-linejoin="bevel"/>` : ''}</g>
 <path d="M0 388L190 356L390 380L560 368L760 384L950 354L1200 376V430H0z" fill="#3f6f43"/><path d="M0 412L420 398L800 410L1200 394V430H0z" fill="#234a2d"/>${[60, 96, 150, 352, 388, 846, 890, 1080, 1124].map((x, i) => tree(x, 380 + (i % 3) * 8)).join('')}
 <g class="mt" shape-rendering="crispEdges"><path d="M598 34h4v48h-4z" fill="#f4f9fc"/><path d="M602 34h34v8h-8v8h8v8h-34z" fill="${goal ? '#19cfa9' : '#ff6b81'}"/>
 <g transform="translate(${at[0] - 14} ${at[1] - 48})">${px(2, 0, 3, 1, '#ff6b81') + px(1, 1, 5, 1, '#ff6b81') + px(2, 2, 3, 2, '#f2c9a4') + px(1, 4, 4, 4, '#ffd95a') + px(-1, 4, 2, 4, '#19cfa9') + px(5, 5, 2, 1, '#f2c9a4') + px(7, 3, 0.5, 9, '#f4f9fc') + px(1, 8, 2, 3, '#13233f') + px(4, 8, 1.5, 3, '#13233f') + px(1, 11, 2, 1, '#4a2f22') + px(4, 11, 2, 1, '#4a2f22')}</g></g>`;
}
