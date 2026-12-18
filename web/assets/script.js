/* Agregados del análisis de las reservas hoteleras. */
(() => {
  const hotels = {
    'City Hotel': { name: 'Hotel urbano', color: '#075985' },
    'Resort Hotel': { name: 'Resort', color: '#a94b0d', dash: '6 4' }
  };
  const percent = new Intl.NumberFormat('es-ES', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const number = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });
  const decimal = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const rate = row => row.canceled / row.n;
  const fmt = value => percent.format(value);
  const label = band => band === '366+' ? '366 o más' : band;

  function chart(id, title, height, draw) {
    const host = document.getElementById(id);
    const width = Math.max(240, host.clientWidth);
    const h = typeof height === 'function' ? height(width) : height;
    host.innerHTML = `<svg role="img" viewBox="0 0 ${width} ${h}" aria-label="${title}">${draw(width)}</svg>`;
  }

  function axis(left, right, top, bottom, mobile) {
    const ticks = mobile ? [0, .5, 1] : [0, .25, .5, .75, 1];
    return ticks.map(value => {
      const x = left + value * (right - left);
      return `<line x1="${x}" x2="${x}" y1="${top}" y2="${bottom}" stroke="#dce5ed"/><text x="${x}" y="${top - 8}" text-anchor="middle" class="tick">${value * 100} %</text>`;
    }).join('');
  }

  function renderLead() {
    const selected = document.querySelector('input[name="hotel"]:checked').value;
    const hotel = hotels[selected];
    const rows = STORY_DATA.original.filter(row => row.hotel === selected);
    const summary = rows.map(row => `${label(row.lead_band)} días, ${fmt(rate(row))}, ${number.format(row.canceled)} de ${number.format(row.n)} reservas`).join('. ');
    chart('lead-chart', `${hotel.name}. ${summary}`, 267, width => {
      const left = 76, right = width - 63;
      return axis(left, right, 30, 240, width < 450) + rows.map((row, i) => {
        const y = 41 + i * 33;
        const length = rate(row) * (right - left);
        return `<text x="${left - 8}" y="${y + 13}" text-anchor="end">${label(row.lead_band)}</text><rect x="${left}" y="${y}" width="${length}" height="18" rx="3" fill="${hotel.color}"/><text x="${left + length + 8}" y="${y + 13}" class="value">${fmt(rate(row))}</text>`;
      }).join('') + `<text x="${left - 8}" y="260" class="tick" text-anchor="end">Días</text>`;
    });
  }

  function renderOutcomes() {
    const palette = { Completadas: '#347660', Canceladas: '#9e4058', 'No presentadas': '#48576a' };
    const outcomes = STORY_DATA.outcomes.map(outcome => ({ ...outcome, color: palette[outcome.name] }));
    const total = outcomes.reduce((sum, outcome) => sum + outcome.count, 0);
    const description = outcomes.map(({ name, count }) => `${name}, ${number.format(count)} registros, ${fmt(count / total)}`).join('. ');
    chart('outcome-chart', description, 62, width => {
      const left = 20, right = width - 25;
      let x = left;
      const segments = outcomes.map(({ count, color }) => {
        const segmentWidth = count / total * (right - left);
        const segment = `<rect x="${x}" y="31" width="${segmentWidth}" height="25" fill="${color}"/>`;
        x += segmentWidth;
        return segment;
      }).join('');
      return axis(left, right, 30, 56, width < 450) + segments;
    });
    document.getElementById('outcome-key').innerHTML = outcomes.map(({ name, count, color }) =>
      `<li><i style="background:${color}" aria-hidden="true"></i><span>${name} <strong>${number.format(count)}</strong> - ${fmt(count / total)}</span></li>`
    ).join('');
  }

  function renderMonthly() {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const series = Object.entries(hotels).map(([key, hotel]) => ({
      ...hotel, rows: STORY_DATA.monthly.filter(row => row.hotel === key).sort((a, b) => a.month - b.month)
    }));
    const highlightedMonths = [7, 10];
    const mobileMonths = [1, 3, 5, 7, 10, 12];
    const description = series.map(({ name, rows }) => `${name}. ${rows.map(row => `${months[row.month - 1]} ${fmt(rate(row))}`).join(', ')}`).join('. ');
    chart('monthly-chart', description, 244, width => {
      const left = 43, right = width - 18, top = 14, bottom = 205;
      const x = month => left + (month - 1) * (right - left) / 11;
      const y = value => bottom - value * (bottom - top);
      const grid = [0, .25, .5, .75, 1].map(value =>
        `<line x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}" stroke="#dce5ed"/><text x="${left - 7}" y="${y(value) + 4}" text-anchor="end" class="tick">${value * 100} %</text>`
      ).join('');
      const monthGuides = highlightedMonths.map(month =>
        `<line x1="${x(month)}" x2="${x(month)}" y1="${top}" y2="${bottom}" stroke="#c5d2df" stroke-dasharray="3 4"/>`
      ).join('');
      const monthLabels = months.map((month, i) => {
        const monthNumber = i + 1;
        if (width < 450 && !mobileMonths.includes(monthNumber)) return '';
        const style = highlightedMonths.includes(monthNumber) ? 'value' : 'tick';
        return `<text x="${x(monthNumber)}" y="229" text-anchor="middle" class="${style}">${month}</text>`;
      }).join('');
      const traces = series.map(({ rows, color, dash = 'none' }) => {
        const points = rows.map(row => `${x(row.month)},${y(rate(row))}`).join(' ');
        const markers = rows.map(row => `<circle cx="${x(row.month)}" cy="${y(rate(row))}" r="3" fill="${color}"/>`).join('');
        return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5" stroke-dasharray="${dash}"/>${markers}`;
      }).join('');
      return grid + monthGuides + monthLabels + traces;
    });
  }

  function renderPeriodComparison() {
    const periods = [['original', 'Todo el periodo'], ['year2016', 'Solo 2016']];
    const panels = Object.entries(hotels).map(([key, hotel]) => ({
      ...hotel,
      pairs: periods.map(([period, name]) => {
        const rows = STORY_DATA[period].filter(row => row.hotel === key);
        const short = rows.find(row => row.lead_band === '0-7');
        const long = rows.find(row => row.lead_band === '181-365');
        return { name, short, long, gap: decimal.format(100 * (rate(long) - rate(short))) };
      })
    }));
    const description = panels.map(panel => `${panel.name}. ${panel.pairs.map(pair => `${pair.name}, ${fmt(rate(pair.short))} frente a ${fmt(rate(pair.long))}, diferencia de ${pair.gap} puntos porcentuales`).join('. ')}`).join('. ');
    const compact = width => width < 550;
    chart('period-chart', description, width => compact(width) ? 370 : 260, width => {
      const mobile = compact(width);
      const left = mobile ? 22 : 154, right = width - (mobile ? 22 : 118);
      const x = value => left + value * (right - left);
      const ticks = [0, .25, .5, .75, 1];
      const header = mobile ? '' : `
        <text x="${width - 1}" y="15" class="tick" text-anchor="end">Diferencia</text>
        ${ticks.map(tick => `<text x="${x(tick)}" y="15" class="tick" text-anchor="middle">${tick * 100} %</text>`).join('')}`;
      return header + panels.map((panel, i) => {
        const offset = i * (mobile ? 190 : 136);
        const guides = mobile ? '' : ticks.map(tick =>
          `<line class="guide" x1="${x(tick)}" x2="${x(tick)}" y1="27" y2="116"/>`
        ).join('');
        const rows = panel.pairs.map((pair, j) => {
          const y = mobile ? 66 + j * 72 : 54 + j * 43;
          const rowLabel = mobile ? y - 17 : y + 4;
          const start = x(rate(pair.short)), end = x(rate(pair.long));
          const valueY = mobile ? y + 21 : y + 4;
          return `<text x="0" y="${rowLabel}">${pair.name}</text>
            <text x="${width - 1}" y="${rowLabel}" text-anchor="end" class="gap">${pair.gap} p. p.</text>
            ${mobile ? `<line x1="${left}" x2="${right}" y1="${y}" y2="${y}" stroke="#dce5ed" stroke-width="2"/>` : ''}
            <line x1="${start}" x2="${end}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="3"/>
            <circle cx="${start}" cy="${y}" r="5" fill="white" stroke="currentColor" stroke-width="2.5"/>
            <circle cx="${end}" cy="${y}" r="6" fill="currentColor"/>
            <text x="${mobile ? start : start - 12}" y="${valueY}" text-anchor="${mobile ? 'middle' : 'end'}" class="value">${fmt(rate(pair.short))}</text>
            <text x="${mobile ? end : end + 12}" y="${valueY}" text-anchor="${mobile ? 'middle' : 'start'}" class="value">${fmt(rate(pair.long))}</text>`;
        }).join('');
        return `<g transform="translate(0 ${offset})" color="${panel.color}">
          ${i ? `<line x1="0" x2="${width}" y1="-12" y2="-12" stroke="#dce5ed"/>` : ''}
          <text x="0" y="15" class="hotel">${panel.name}</text>
          ${guides}${rows}</g>`;
      }).join('');
    });
  }

  document.querySelectorAll('input[name="hotel"]').forEach(input => input.addEventListener('change', renderLead));
  const observer = new ResizeObserver(() => { renderOutcomes(); renderLead(); renderMonthly(); renderPeriodComparison(); });
  observer.observe(document.querySelector('.relato'));
  renderOutcomes();
  renderLead();
  renderMonthly();
  renderPeriodComparison();
})();
