
/*
 * CRONOS RACING V26
 * Agregar AL FINAL de campeonatos.js
 *
 * - Calendario automático
 * - Válidas internas por campeonato
 * - Puntos acumulados
 * - Recuperaciones con penalización
 * - Fotografía de pilotos
 * - Compatibilidad con V25
 */

const cr26StorageSDK = () =>
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js');

const cr26FirestoreSDK = () =>
  import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');

const cr26Rounds = c =>
  Array.isArray(c?.validas) ? c.validas : [];

const cr26Photos = new Map();

let cr26Selected = '';

const cr26Today = () =>
  new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Guayaquil'
  });

const cr26UTC = s =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(s))
    ? Date.parse(s + 'T00:00:00Z')
    : NaN;

const cr26Late = (date, closeDate) =>
  Math.max(
    0,
    Math.floor(
      (cr26UTC(date) - cr26UTC(closeDate)) / 86400000
    )
  );

const cr26SafePhoto = u =>
  /^https:\/\/[^\s"'<>]+$/i.test(String(u || ''))
    ? u
    : '';

const cr26ResultMonth = v =>
  Number(String(v.date || '').slice(5, 7));

const cr26AsNumber = (v, fallback = 0) =>
  Number.isFinite(Number(v)) ? Number(v) : fallback;

/* ===================================================
   CÁLCULO DE RESULTADOS Y PENALIZACIONES
   =================================================== */

function cr26Scores(v) {
  const penalty = v.penalty || {};

  const mode =
    penalty.mode === 'position'
      ? 'position'
      : 'seconds';

  const seconds = Math.max(
    0,
    cr26AsNumber(penalty.secondsPerDay, 0)
  );

  const positions = Math.max(
    0,
    Math.floor(
      cr26AsNumber(penalty.positionsPerDay, 0)
    )
  );

  const byPilot = new Map();

  for (const lap of v.laps || []) {
    if (
      lap.valid === false ||
      !valid(ms(lap.time)) ||
      !lap.licenseId
    ) {
      continue;
    }

    const days = Math.max(
      0,
      Math.floor(cr26AsNumber(lap.daysLate, 0))
    );

    const raw = ms(lap.time);

    const adjusted =
      raw +
      (
        mode === 'seconds'
          ? Math.round(days * seconds * 1000)
          : 0
      );

    const item = {
      key: lap.licenseId,
      name: lap.name || lap.licenseId,
      category: cats.includes(lap.category)
        ? lap.category
        : 'PRO',
      raw,
      adjusted,
      days,
      places:
        mode === 'position'
          ? days * positions
          : 0
    };

    const previous = byPilot.get(item.key);

    if (
      !previous ||
      adjusted < previous.adjusted ||
      (
        adjusted === previous.adjusted &&
        days < previous.days
      )
    ) {
      byPilot.set(item.key, item);
    }
  }

  const result = [];

  for (const category of cats) {
    const list = [...byPilot.values()]
      .filter(p => p.category === category)
      .sort(
        (a, b) =>
          a.adjusted - b.adjusted ||
          a.name.localeCompare(b.name, 'es')
      );

    if (mode === 'position') {
      const penalized = list.filter(
        x => x.places > 0
      );

      for (const p of penalized) {
        const index = list.indexOf(p);

        if (index < 0) continue;

        list.splice(index, 1);

        list.splice(
          Math.min(index + p.places, list.length),
          0,
          p
        );
      }
    }

    list.forEach((p, i) => {
      result.push({
        ...p,
        position: i + 1,
        points: points[i] || 0
      });
    });
  }

  return result;
}

/* ===================================================
   PERFILES DE PILOTOS
   =================================================== */

const cr26ProfilesV25 = profiles;

profiles = function () {
  const ps = cr26ProfilesV25();

  const map = new Map(
    ps.map(p => [p.key, p])
  );

  for (const c of champs) {
    for (const v of cr26Rounds(c)) {
      const fake = {
        id: c.id + ':valida:' + v.id,
        name: v.name,
        game: v.game || c.game,
        date: v.date,
        status: v.status,
        seasonRound: true
      };

      for (const lap of v.laps || []) {
        if (!lap.licenseId) continue;

        let p = map.get(lap.licenseId);

        if (!p) {
          p = {
            key: lap.licenseId,
            name: lap.name || lap.licenseId,
            license: lap.licenseId,
            entries: [],
            results: []
          };

          map.set(p.key, p);
        }

        if (
          !p.entries.some(
            e =>
              e.c.id === fake.id &&
              e.p.id === lap.licenseId
          )
        ) {
          const laps = (v.laps || [])
            .filter(
              x => x.licenseId === lap.licenseId
            )
            .map(x => x.time);

          p.entries.push({
            c: fake,
            t: {
              id: v.id,
              name: v.track || v.name
            },
            p: {
              id: lap.licenseId,
              name: p.name,
              licenseId: lap.licenseId,
              laps
            },
            key: p.key
          });
        }
      }

      if (v.status === 'finalizado') {
        for (const r of cr26Scores(v)) {
          let p = map.get(r.key);

          if (!p) {
            p = {
              key: r.key,
              name: r.name,
              license: r.key,
              entries: [],
              results: []
            };

            map.set(r.key, p);
          }

          p.results.push({
            key: r.key,
            licenseId: r.key,
            name: r.name,
            category: r.category,
            position: r.position,
            points: r.points,
            c: fake
          });
        }
      }
    }
  }

  return [...map.values()];
};

/* ===================================================
   RANKING ANUAL Y ACUMULACIÓN DE PUNTOS
   =================================================== */

const cr26AnnualV25 = annual;

annual = function () {
  const previous = cr26AnnualV25();

  const map = new Map(
    previous.map(p => [
      p.key,
      {
        ...p,
        rs: [...(p.rs || [])],
        es: [...(p.es || [])]
      }
    ])
  );

  const directory = new Map(
    profiles().map(p => [p.key, p])
  );

  for (const c of champs) {
    for (const v of cr26Rounds(c)) {
      if (
        String(v.date || '').slice(0, 4) !==
          season() ||
        v.status !== 'finalizado'
      ) {
        continue;
      }

      const fake = {
        id: c.id + ':valida:' + v.id,
        name: v.name,
        date: v.date,
        status: 'finalizado',
        game: v.game || c.game,
        seasonRound: true
      };

      for (const r of cr26Scores(v)) {
        let p = map.get(r.key);

        if (!p) {
          const source = directory.get(r.key);

          p = {
            key: r.key,
            name: source?.name || r.name,
            license: source?.license || r.key,
            entries: source?.entries || [],
            results: source?.results || [],
            rs: [],
            es: [],
            avg: Infinity,
            total: 0,
            wins: 0,
            podiums: 0,
            participations: 0,
            category: r.category
          };

          map.set(r.key, p);
        }

        p.rs.push({
          key: r.key,
          name: r.name,
          category: r.category,
          position: r.position,
          points: r.points,
          c: fake
        });

        p.total += r.points;

        if (r.position === 1) {
          p.wins += 1;
        }

        if (r.position <= 3) {
          p.podiums += 1;
        }

        p.category = Number.isFinite(p.avg)
          ? p.category
          : r.category;

        const ids = new Set([
          ...p.es.map(e => e.c.id),
          ...p.rs.map(x => x.c.id)
        ]);

        p.participations = ids.size;
      }
    }
  }

  return [...map.values()].sort(
    (a, b) =>
      b.total - a.total ||
      a.avg - b.avg ||
      a.name.localeCompare(b.name, 'es')
  );
};

/* ===================================================
   CALENDARIO ANUAL AUTOMÁTICO
   =================================================== */

renderCalendar = function () {
  const cs = sorted().filter(
    c => year(c) === season()
  );

  const events = cs.flatMap(c => [
    {
      name: c.name,
      date: c.date,
      game: c.game,
      status: c.status,
      parent: ''
    },
    ...cr26Rounds(c)
      .filter(
        v =>
          String(v.date || '').slice(0, 4) ===
          season()
      )
      .map(v => ({
        name: v.name,
        date: v.date,
        game: v.game || c.game,
        status: v.status,
        parent: c.name
      }))
  ]);

  put(
    'annualCalendar',
    months.map((m, i) => {
      const list = events
        .filter(
          e => cr26ResultMonth(e) === i + 1
        )
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date)
        );

      return `
        <article class="calendar-month ${
          i === 11
            ? 'grand-final'
            : i % 2 === 0
              ? 'official'
              : 'special'
        }">
          <span class="month-name">
            ${m}
          </span>

          ${
            list.length
              ? list.map(e => `
                <h3>${esc(e.name)}</h3>

                <p>
                  ${esc(e.date)}
                  ·
                  ${esc(e.game || '')}
                </p>

                ${
                  e.parent
                    ? `<p class="hint">
                         Válida de ${esc(e.parent)}
                       </p>`
                    : ''
                }

                <p>
                  ${
                    esc(
                      statusLabel[e.status] ||
                      e.status ||
                      'Próximo'
                    )
                  }
                </p>
              `).join('')
              : '<p>Sin eventos registrados.</p>'
          }
        </article>
      `;
    }).join('')
  );

  const n = cs.reduce(
    (sum, c) =>
      sum +
      Number(!!c.seasonRound) +
      cr26Rounds(c).length,
    0
  );

  const completed = cs.reduce(
    (sum, c) =>
      sum +
      Number(
        !!c.seasonRound && closed(c)
      ) +
      cr26Rounds(c).filter(
        v => v.status === 'finalizado'
      ).length,
    0
  );

  msg(n, 'statRounds');
  msg(completed, 'statCompleted');

  const es = cs.flatMap(entries);

  const extra = cs
    .flatMap(c => cr26Rounds(c))
    .flatMap(v => v.laps || []);

  msg(
    new Set([
      ...es.map(x => x.key),
      ...extra.map(l => l.licenseId)
    ].filter(Boolean)).size,
    'statPilots'
  );

  msg(
    es.reduce(
      (n, e) => n + e.p.laps.length,
      0
    ) + extra.length,
    'statLaps'
  );
};

/* ===================================================
   MOSTRAR VÁLIDAS EN CAMPEONATOS
   =================================================== */

const cr26CardV25 = card;

card = function (c, detail) {
  let html = cr26CardV25(c, detail);

  if (
    !detail ||
    !cr26Rounds(c).length
  ) {
    return html;
  }

  const content = cr26Rounds(c)
    .slice()
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date)
    )
    .map(v => {
      const scored = cr26Scores(v);

      const penalty = v.penalty || {};

      const tables = cats.map(
        cat => `
          <h4>${esc(cat)}</h4>

          ${
            table(
              [
                'Pos.',
                'Piloto',
                'Vuelta',
                'Penalización',
                'Tiempo ajustado',
                'Puntos'
              ],
              scored
                .filter(
                  x => x.category === cat
                )
                .map(r => row([
                  r.position,
                  esc(r.name),
                  fmt(r.raw),

                  penalty.mode === 'position'
                    ? (
                      r.places
                        ? '+' + r.places +
                          ' posiciones'
                        : '—'
                    )
                    : (
                      r.days
                        ? '+' +
                          (
                            (r.adjusted - r.raw) /
                            1000
                          ).toFixed(3) +
                          ' s'
                        : '—'
                    ),

                  fmt(r.adjusted),
                  r.points
                ]))
            )
          }
        `
      ).join('');

      return `
        <details class="champ-track" open>
          <summary>
            🏁 ${esc(v.name)}
            · ${esc(v.date)}
            · ${
              esc(
                statusLabel[v.status] ||
                v.status
              )
            }
          </summary>

          <p>
            ${esc(v.game || c.game)}
            ·
            ${
              esc(
                v.track ||
                'Pista por definir'
              )
            }
          </p>

          ${tables}
        </details>
      `;
    })
    .join('');

  return html.replace(
    /<\/article>$/,
    content + '</article>'
  );
};

/* ===================================================
   FOTOGRAFÍAS Y PERFIL DEL PILOTO
   =================================================== */

const cr26ProfilesViewV25 = renderProfiles;

renderProfiles = function () {
  cr26ProfilesViewV25();

  const img = $('profilePhoto');

  const initials = $('profileInitials');

  const src = cr26SafePhoto(
    cr26Photos.get(activeProfile)
  );

  if (img) {
    img.hidden = !src;

    if (src) {
      img.src = src;
    } else {
      img.removeAttribute('src');
    }
  }

  if (initials) {
    initials.hidden = !!src;
  }

  document
    .querySelectorAll(
      '#pilotDirectory .pilot-card'
    )
    .forEach(button => {
      const url = cr26SafePhoto(
        cr26Photos.get(
          button.dataset.profile
        )
      );

      if (!url) return;

      const avatar =
        button.querySelector(
          '.pilot-avatar'
        );

      if (!avatar) return;

      avatar.textContent = '';

      const image =
        document.createElement('img');

      image.src = url;

      image.alt =
        'Fotografía del piloto';

      image.loading = 'lazy';

      image.style.cssText = `
        width:100%;
        height:100%;
        object-fit:cover;
        border-radius:50%;
      `;

      avatar.append(image);
    });
};

/* ===================================================
   AMPLIAR MENÚ DE ADMINISTRACIÓN
   =================================================== */

adminMenuItemsV25.splice(
  6,
  0,
  [
    'validas',
    'Válidas del campeonato'
  ],
  [
    'recuperaciones',
    'Tiempos y recuperaciones'
  ],
  [
    'fotografias',
    'Fotografías de pilotos'
  ]
);

const cr26ArrangeV25 = arrangeAdminV25;

arrangeAdminV25 = function () {
  cr26ArrangeV25();

  if (admin) {
    cr26DrawAdmin();
  }
};

/* ===================================================
   FORMULARIOS ADMINISTRATIVOS
   =================================================== */

function cr26DrawAdmin() {
  const c = chosen();

  const host = $('crAdminModules');

  if (!c || !host) return;

  let holder = $('cr26Modules');

  if (!holder) {
    holder =
      document.createElement('div');

    holder.id = 'cr26Modules';

    host.append(holder);
  }

  const rounds = cr26Rounds(c);

  const current =
    cr26Selected === '__new__'
      ? null
      : (
        rounds.find(
          v => v.id === cr26Selected
        ) ||
        rounds[0] ||
        null
      );

  const selected = current?.id || '';

  const options = rounds.map(
    v => `
      <option
        value="${esc(v.id)}"
        ${
          v.id === selected
            ? 'selected'
            : ''
        }
      >
        ${esc(v.name)}
        (${esc(v.date)})
      </option>
    `
  ).join('');

  const names = [...profiles()]
    .sort(
      (a, b) =>
        a.name.localeCompare(
          b.name,
          'es'
        )
    );

  const pilots = names.map(
    p => `
      <option value="${esc(p.key)}">
        ${esc(p.name)}
        ·
        ${
          esc(
            p.license || p.key
          )
        }
      </option>
    `
  ).join('');

  const form = `
    <section
      data-cr-admin-panel="validas"
      class="admin-module"
    >
      <h3>
        Crear o modificar válidas internas
      </h3>

      <p class="hint">
        El calendario se actualiza
        con las fechas guardadas.
        Las válidas finalizadas
        suman puntos automáticamente.
      </p>

      <form
        id="cr26ValidForm"
        class="admin-form"
      >

        <label>
          Seleccionar válida

          <select name="id">
            <option
              value="__new__"
              ${
                !current
                  ? 'selected'
                  : ''
              }
            >
              + Crear nueva válida
            </option>

            ${options}
          </select>
        </label>

        <label>
          Nombre

          <input
            name="name"
            required
            maxlength="100"
            value="${
              esc(
                current?.name || ''
              )
            }"
          >
        </label>

        <label>
          Fecha de la válida

          <input
            name="date"
            type="date"
            required
            value="${
              esc(
                current?.date || ''
              )
            }"
          >
        </label>

        <label>
          Juego

          <input
            name="game"
            maxlength="80"
            required
            value="${
              esc(
                current?.game ||
                c.game ||
                ''
              )
            }"
          >
        </label>

        <label>
          Pista

          <input
            name="track"
            maxlength="100"
            value="${
              esc(
                current?.track || ''
              )
            }"
          >
        </label>

        <label>
          Estado

          <select name="status">
            ${
              Object.entries(
                statusLabel
              ).map(
                ([k, label]) => `
                  <option
                    value="${k}"
                    ${
                      current?.status === k
                        ? 'selected'
                        : ''
                    }
                  >
                    ${label}
                  </option>
                `
              ).join('')
            }
          </select>
        </label>

        <label>
          Plazo máximo para recuperar
          (días)

          <input
            name="maxDays"
            type="number"
            min="0"
            max="60"
            value="${
              esc(
                current?.penalty
                  ?.maxDays ?? 7
              )
            }"
            required
          >
        </label>

        <label>
          Modalidad de penalización

          <select name="mode">
            <option
              value="seconds"
              ${
                current?.penalty
                  ?.mode !== 'position'
                    ? 'selected'
                    : ''
              }
            >
              Segundos por día
            </option>

            <option
              value="position"
              ${
                current?.penalty
                  ?.mode === 'position'
                    ? 'selected'
                    : ''
              }
            >
              Posiciones por día
            </option>
          </select>
        </label>

        <label>
          Segundos por día

          <input
            name="secondsPerDay"
            type="number"
            step="0.001"
            min="0"
            max="10"
            value="${
              esc(
                current?.penalty
                  ?.secondsPerDay ??
                0.25
              )
            }"
          >
        </label>

        <label>
          Posiciones por día

          <input
            name="positionsPerDay"
            type="number"
            step="1"
            min="0"
            max="10"
            value="${
              esc(
                current?.penalty
                  ?.positionsPerDay ??
                1
              )
            }"
          >
        </label>

        <div class="champ-action-row">
          <button class="champ-btn">
            Guardar válida
          </button>

          <button
            type="button"
            class="champ-btn muted"
            data-cr26-delete="${
              esc(selected)
            }"
            ${
              !selected
                ? 'disabled'
                : ''
            }
          >
            Eliminar válida
          </button>
        </div>
      </form>

      ${
        table(
          [
            'Válida',
            'Fecha',
            'Estado',
            'Pilotos'
          ],
          rounds.map(
            v => row([
              esc(v.name),
              esc(v.date),
              esc(
                statusLabel[v.status] ||
                v.status
              ),
              cr26Scores(v).length
            ])
          )
        )
      }
    </section>
  `;

  const recovery = `
    <section
      data-cr-admin-panel="recuperaciones"
      class="admin-module"
    >
      <h3>
        Registrar vueltas y recuperaciones
      </h3>

      <p class="hint">
        El sistema calcula la penalización
        por los días transcurridos desde
        la válida. Los puntos se suman
        cuando se finaliza.
      </p>

      <form
        id="cr26LapForm"
        class="admin-form"
      >
        <label>
          Válida

          <select
            name="id"
            required
          >
            ${options}
          </select>
        </label>

        <label>
          Licencia del piloto

          <select
            name="pilot"
            required
          >
            <option value="">
              Seleccionar piloto…
            </option>

            ${pilots}
          </select>
        </label>

        <label>
          Categoría

          <select name="category">
            <option>PRO</option>
            <option>ROOKIE</option>
          </select>
        </label>

        <label>
          Vuelta (MM:SS.mmm)

          <input
            name="time"
            placeholder="01:42.350"
            required
          >
        </label>

        <label>
          Fecha de participación

          <input
            name="date"
            type="date"
            value="${cr26Today()}"
            required
          >
        </label>

        <label>
          <input
            type="checkbox"
            name="valid"
            checked
          >
          Vuelta válida
        </label>

        <button
          class="champ-btn"
          ${
            !rounds.length
              ? 'disabled'
              : ''
          }
        >
          Guardar vuelta
        </button>
      </form>

      ${
        current
          ? table(
            [
              'Pos.',
              'Piloto',
              'Vuelta',
              'Ajustado',
              'Puntos'
            ],
            cr26Scores(current)
              .map(
                r => row([
                  r.position,
                  esc(r.name),
                  fmt(r.raw),
                  fmt(r.adjusted),
                  r.points
                ])
              )
          )
          : ''
      }
    </section>
  `;

  const photo = `
    <section
      data-cr-admin-panel="fotografias"
      class="admin-module"
    >
      <h3>
        Fotografías de pilotos
      </h3>

      <p class="hint">
        Solo administradores pueden
        subir imágenes.
        Requiere configurar permisos
        de Firebase Storage y Firestore.
      </p>

      <form
        id="cr26PhotoForm"
        class="admin-form"
      >
        <label>
          Piloto

          <select
            name="pilot"
            required
          >
            <option value="">
              Seleccionar piloto…
            </option>

            ${pilots}
          </select>
        </label>

        <label>
          Foto (JPG, PNG o WebP,
          máximo 2 MB)

          <input
            type="file"
            name="photo"
            accept="
              image/jpeg,
              image/png,
              image/webp
            "
            required
          >
        </label>

        <button class="champ-btn">
          Subir fotografía
        </button>
      </form>
    </section>
  `;

  holder.innerHTML =
    form + recovery + photo;

  if (
    selected &&
    $('cr26ValidForm')
  ) {
    $('cr26ValidForm')
      .elements.id.value = selected;
  }

  if (
    selected &&
    $('cr26LapForm')
  ) {
    $('cr26LapForm')
      .elements.id.value = selected;
  }

  holder
    .querySelectorAll(
      '[data-cr-admin-panel]'
    )
    .forEach(el => {
      el.hidden =
        el.dataset.crAdminPanel !==
        adminOptionV25;
    });
}

/* ===================================================
   SELECCIÓN DE VÁLIDAS
   =================================================== */

$('adminLogged').addEventListener(
  'change',
  e => {
    if (
      e.target.name === 'id' &&
      e.target.closest(
        '#cr26ValidForm'
      )
    ) {
      cr26Selected = e.target.value;

      renderAdmin();
    }
  }
);

/* ===================================================
   GUARDAR VÁLIDAS, VUELTAS Y FOTOS
   =================================================== */

$('adminLogged').addEventListener(
  'submit',
  e => {
    const f = e.target;

    if (
      ![
        'cr26ValidForm',
        'cr26LapForm',
        'cr26PhotoForm'
      ].includes(f.id)
    ) {
      return;
    }

    e.preventDefault();

    const d = new FormData(f);

    act(async () => {
      if (!admin) {
        throw Error(
          'Acceso no autorizado'
        );
      }

      /* GUARDAR VÁLIDA */

      if (
        f.id === 'cr26ValidForm'
      ) {
        const id = String(
          d.get('id') || ''
        );

        const name = String(
          d.get('name') || ''
        ).trim();

        const date = String(
          d.get('date') || ''
        );

        const game = String(
          d.get('game') || ''
        ).trim();

        const track = String(
          d.get('track') || ''
        ).trim();

        const status = String(
          d.get('status') || 'proximo'
        );

        const maxDays = Number(
          d.get('maxDays')
        );

        const secondsPerDay = Number(
          d.get('secondsPerDay')
        );

        const positionsPerDay = Number(
          d.get('positionsPerDay')
        );

        if (
          !name ||
          !game ||
          !Number.isFinite(
            cr26UTC(date)
          ) ||
          !statusLabel[status]
        ) {
          throw Error(
            'Completa nombre, juego, fecha y estado.'
          );
        }

        if (
          !Number.isInteger(maxDays) ||
          maxDays < 0 ||
          maxDays > 60 ||
          !Number.isFinite(secondsPerDay) ||
          secondsPerDay < 0 ||
          secondsPerDay > 10 ||
          !Number.isInteger(positionsPerDay) ||
          positionsPerDay < 0 ||
          positionsPerDay > 10
        ) {
          throw Error(
            'Configuración de penalización fuera de rango.'
          );
        }

        const mode =
          String(d.get('mode')) ===
          'position'
            ? 'position'
            : 'seconds';

        await write(c => {
          const vals =
            cr26Rounds(c).map(
              v => ({ ...v })
            );

          const index =
            vals.findIndex(
              v => v.id === id
            );

          const info = {
            name,
            date,
            game,
            track,
            status,
            penalty: {
              maxDays,
              mode,
              secondsPerDay,
              positionsPerDay
            }
          };

          if (index >= 0) {
            vals[index] = {
              ...vals[index],
              ...info
            };
          } else {
            const v = {
              id: uid(),
              ...info,
              laps: []
            };

            vals.push(v);

            cr26Selected = v.id;
          }

          return {
            validas: vals
          };
        });

        msg(
          'Válida guardada. Calendario y clasificación actualizados.'
        );

        return;
      }

      /* REGISTRAR VUELTA */

      if (
        f.id === 'cr26LapForm'
      ) {
        const id = String(
          d.get('id') || ''
        );

        const pilotKey = String(
          d.get('pilot') || ''
        );

        const category = String(
          d.get('category') || ''
        );

        const time = String(
          d.get('time') || ''
        ).trim();

        const date = String(
          d.get('date') || ''
        );

        const lapValid =
          d.has('valid');

        const p = profiles().find(
          x => x.key === pilotKey
        );

        if (
          !p ||
          !p.license ||
          p.key !== p.license
        ) {
          throw Error(
            'Vincula primero la licencia del piloto.'
          );
        }

        if (
          !cats.includes(category) ||
          !valid(ms(time)) ||
          !Number.isFinite(cr26UTC(date))
        ) {
          throw Error(
            'Categoría, tiempo o fecha inválidos.'
          );
        }

        if (
          date > cr26Today()
        ) {
          throw Error(
            'No se pueden registrar fechas futuras.'
          );
        }

        await write(c => {
          const vals =
            cr26Rounds(c).map(
              v => ({ ...v })
            );

          const v = vals.find(
            v => v.id === id
          );

          if (!v) {
            throw Error(
              'Selecciona una válida registrada.'
            );
          }

          if (
            v.status === 'proximo'
          ) {
            throw Error(
              'La válida debe estar en curso o finalizada.'
            );
          }

          const lateDays =
            cr26Late(
              date,
              v.date
            );

          if (
            lateDays >
            (
              v.penalty?.maxDays ?? 0
            )
          ) {
            throw Error(
              'Fuera del plazo permitido para recuperación.'
            );
          }

          if (
            (v.laps || []).some(
              l =>
                l.licenseId === p.key &&
                l.category !== category
            )
          ) {
            throw Error(
              'El piloto ya está inscrito en otra categoría de esta válida.'
            );
          }

          v.laps = [
            ...(v.laps || []),
            {
              id: uid(),
              licenseId: p.key,
              name: p.name,
              category,
              time,
              valid: lapValid,
              registeredDate: date,
              daysLate: lateDays,
              capturedAt:
                new Date().toISOString(),
              source: 'admin'
            }
          ];

          return {
            validas: vals
          };
        });

        msg(
          'Tiempo guardado. Ranking actualizado automáticamente.'
        );

        return;
      }

      /* SUBIR FOTO */

      const pilotKey = String(
        d.get('pilot') || ''
      );

      const file =
        f.elements.photo.files?.[0];

      if (
        !profiles().some(
          p =>
            p.key === pilotKey &&
            p.license === pilotKey
        )
      ) {
        throw Error(
          'Selecciona un piloto con licencia vinculada.'
        );
      }

      if (
        !file ||
        ![
          'image/jpeg',
          'image/png',
          'image/webp'
        ].includes(file.type) ||
        file.size >
          2 * 1024 * 1024
      ) {
        throw Error(
          'Imagen inválida. Máximo 2 MB, JPG, PNG o WebP.'
        );
      }

      const storage =
        await cr26StorageSDK();

      const firestore =
        await cr26FirestoreSDK();

      const path =
        'pilotos/' +
        pilotKey +
        '/' +
        uid() +
        '-' +
        file.name.replace(
          /[^\w.-]/g,
          '_'
        );

      const target =
        storage.ref(
          storage.getStorage(app),
          path
        );

      await storage.uploadBytes(
        target,
        file,
        {
          contentType: file.type
        }
      );

      const photoUrl =
        await storage.getDownloadURL(
          target
        );

      await firestore.setDoc(
        doc(
          db,
          'pilotProfiles',
          pilotKey
        ),
        {
          photoUrl,
          photoPath: path,
          updatedAt:
            serverTimestamp()
        },
        {
          merge: true
        }
      );

      cr26Photos.set(
        pilotKey,
        photoUrl
      );

      renderProfiles();

      msg(
        'Fotografía subida para ' +
        pilotKey +
        '.'
      );
    });
  }
);

/* ===================================================
   ELIMINAR VÁLIDAS
   =================================================== */

$('adminLogged').addEventListener(
  'click',
  e => {
    const b = e.target.closest(
      '[data-cr26-delete]'
    );

    if (!b) return;

    const id =
      b.dataset.cr26Delete;

    if (
      !id ||
      !confirm(
        '¿Eliminar esta válida, sus vueltas y sus puntos?'
      )
    ) {
      return;
    }

    act(async () => {
      const c = chosen();

      const v = cr26Rounds(c)
        .find(
          x => x.id === id
        );

      if (
        v?.laps?.length &&
        prompt(
          'La válida tiene tiempos. Escribe ELIMINAR para confirmar:'
        ) !== 'ELIMINAR'
      ) {
        return;
      }

      await write(
        c => ({
          validas:
            cr26Rounds(c).filter(
              v => v.id !== id
            )
        })
      );

      cr26Selected = '';

      msg(
        'Válida eliminada. Calendario y puntos recalculados.'
      );
    });
  }
);

/* ===================================================
   ACTUALIZACIÓN AUTOMÁTICA DE FOTOGRAFÍAS
   =================================================== */

onSnapshot(
  collection(
    db,
    'pilotProfiles'
  ),
  snapshot => {
    cr26Photos.clear();

    snapshot.forEach(d => {
      const u = cr26SafePhoto(
        d.data().photoUrl
      );

      if (u) {
        cr26Photos.set(
          d.id,
          u
        );
      }
    });

    if (!isChampLive) {
      renderProfiles();
    }
  },
  e => {
    console.warn(
      'Para mostrar fotos, configura lectura de pilotProfiles:',
      e.message
    );
  }
);

/* ===================================================
   INICIAR V26
   =================================================== */

if (!isChampLive) {
  render();
}

/* =====================================================
   CRONOS RACING V27
   MENÚ DE CAMPEONATOS CON VENTANAS EMERGENTES
   Agregar al FINAL de campeonatos.js
   ===================================================== */

(() => {
  if (document.getElementById('crMenuV27')) return;

  const menuItems = [
    ['calendario', 'Calendario', 'calendar'],
    ['resumen-temporada', 'Temporada', 'chart'],
    ['proximos', 'Campeonatos', 'flag'],
    ['ranking-anual', 'Ranking anual', 'trophy'],
    ['pilotos', 'Pilotos', 'users'],
    ['gran-final', 'Gran Final', 'medal'],
    ['admin', 'Administración', 'settings']
  ];

  const main = document.querySelector('.champ-main');

  if (!main) return;

  // 1. Crear nueva navegación
  const nav = document.createElement('section');
  nav.id = 'crMenuV27';

  const icons = {
    calendar: '📅',
    chart: '📊',
    flag: '🏁',
    trophy: '🏆',
    users: '👥',
    medal: '🥇',
    settings: '⚙️'
  };

  nav.innerHTML = `
    <div class="cr-v27-title">
      <span>CRONOS RACING</span>
      <h1>Campeonatos</h1>
      <p>
        Calendario, clasificaciones,
        pilotos y resultados oficiales.
      </p>
    </div>

    <div class="cr-v27-buttons">
      ${menuItems.map(([id, name, icon]) => `
        <button
          type="button"
          class="cr-v27-btn"
          data-cr-open="${id}"
        >
          <span class="cr-v27-icon">
            ${icons[icon]}
          </span>
          <span>${name}</span>
        </button>
      `).join('')}
    </div>
  `;

  main.prepend(nav);

  // 2. Crear ventana emergente
  const modal = document.createElement('dialog');
  modal.id = 'crModalV27';

  modal.innerHTML = `
    <div class="cr-v27-modal-header">
      <div>
        <span class="cr-v27-kicker">
          CRONOS RACING
        </span>
        <h2 id="crModalTitleV27"></h2>
      </div>

      <button
        type="button"
        id="crCloseV27"
        aria-label="Cerrar ventana"
      >
        ✕
      </button>
    </div>

    <div id="crModalContentV27"></div>
  `;

  document.body.append(modal);

  const container =
    document.getElementById('crModalContentV27');

  const title =
    document.getElementById('crModalTitleV27');

  // 3. Abrir secciones existentes
  function openSection(id) {
    const item = menuItems.find(x => x[0] === id);

    if (!item) return;

    const sections =
      id === 'calendario'
        ? [document.getElementById('calendario')]
        : id === 'proximos'
          ? [
              document.getElementById('proximos'),
              document.getElementById('resultados')
            ]
          : [document.getElementById(id)];

    const available = sections.filter(Boolean);

    if (!available.length) return;

    title.textContent = item[1];

    // Reutilizar las secciones originales.
    // No se duplican formularios ni identificadores.
    container.replaceChildren(...available);

    // Mantener la administración operativa.
    available.forEach(section => {
      section.hidden = false;
    });

    if (!modal.open) {
      modal.showModal();
    }

    container.scrollTop = 0;
    modal.scrollTop = 0;
  }

  nav.addEventListener('click', e => {
    const button = e.target.closest('[data-cr-open]');

    if (!button) return;

    openSection(button.dataset.crOpen);
  });

  document.getElementById('crCloseV27')
    .addEventListener('click', () => modal.close());

  modal.addEventListener('click', e => {
    if (e.target === modal) {
      modal.close();
    }
  });

  // Compatibilidad con enlaces internos.
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');

    if (!link) return;

    const id = link.getAttribute('href').slice(1);

    if (menuItems.some(item => item[0] === id)) {
      e.preventDefault();
      openSection(id);
    }
  });

  // 4. Estilos visuales
  const style = document.createElement('style');

  style.textContent = `
    .cr-campeonatos:not(.champ-live-mode):not(.live-mode)
    .champ-hero {
      display: none !important;
    }

    .cr-campeonatos:not(.champ-live-mode):not(.live-mode)
    .champ-main > .champ-content {
      display: none !important;
    }

    #crMenuV27 {
      width: min(1200px, 94%);
      margin: 0 auto;
      padding: 36px 0 70px;
    }

    .cr-v27-title {
      margin-bottom: 26px;
    }

    .cr-v27-title > span {
      color: #ed1b35;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 3px;
    }

    .cr-v27-title h1 {
      margin: 8px 0;
      font-size: clamp(28px, 4vw, 48px);
      color: #fff;
      text-transform: uppercase;
    }

    .cr-v27-title p {
      color: #aab7c8;
      font-size: 14px;
    }

    .cr-v27-buttons {
      display: grid;
      grid-template-columns:
        repeat(auto-fit, minmax(160px, 1fr));
      gap: 15px;
    }

    .cr-v27-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 26px 12px;
      min-height: 120px;
      background: #111c2b;
      color: #fff;
      border: 1px solid #263b54;
      border-radius: 14px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 800;
      transition:
        transform .2s,
        background .2s,
        border-color .2s;
    }

    .cr-v27-btn:hover {
      background: #1a2b42;
      border-color: #ed1b35;
      transform: translateY(-3px);
    }

    .cr-v27-icon {
      font-size: 29px;
    }

    #crModalV27 {
      width: min(1250px, 95vw);
      max-width: 95vw;
      max-height: 90vh;
      padding: 0;
      overflow: auto;
      background: #0b1420;
      color: #fff;
      border: 1px solid #304761;
      border-radius: 16px;
      color-scheme: dark;
    }

    #crModalV27::backdrop {
      background: rgba(0, 0, 0, .85);
      backdrop-filter: blur(5px);
    }

    .cr-v27-modal-header {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      padding: 20px 25px;
      background: #101e30;
      border-bottom: 1px solid #2d435b;
    }

    .cr-v27-kicker {
      color: #ed1b35;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 2px;
    }

    #crModalTitleV27 {
      margin: 5px 0 0;
      color: #fff;
      font-size: 24px;
    }

    #crCloseV27 {
      width: 42px;
      height: 42px;
      flex-shrink: 0;
      background: #ed1b35;
      color: #fff;
      border: 0;
      border-radius: 10px;
      cursor: pointer;
      font-size: 20px;
    }

    #crModalContentV27 {
      padding: 22px;
      min-width: 0;
    }

    #crModalContentV27 .champ-section {
      display: block;
      width: 100%;
      max-width: 100%;
      margin: 0 0 24px;
    }

    #crModalContentV27 .champ-section[hidden] {
      display: none;
    }

    #crModalContentV27 .champ-scroll {
      overflow-x: auto;
      max-width: 100%;
    }

    #crModalContentV27 .champ-heading {
      margin-bottom: 22px;
    }

    #crModalContentV27 .annual-calendar {
      width: 100%;
    }

    @media (max-width: 600px) {
      #crMenuV27 {
        padding-top: 20px;
      }

      .cr-v27-buttons {
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
      }

      .cr-v27-btn {
        min-height: 100px;
        padding: 16px 8px;
        font-size: 12px;
      }

      .cr-v27-modal-header {
        padding: 13px;
      }

      #crModalTitleV27 {
        font-size: 19px;
      }

      #crModalContentV27 {
        padding: 12px;
      }
    }
  `;

  document.head.append(style);

})();
