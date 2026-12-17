import { For, Match, Show, Switch, createSignal } from 'solid-js';
import type { Lang, UiKey } from '../i18n';
import { t } from '../i18n';
import type { StandMeta } from '../types';

type Row = [string, string];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const pct = (value: number) => `${Math.round(value * 100)}%`;
const pick = (lang: Lang, ru: string, en: string) => (lang === 'en' ? en : ru);

function effectTitle(meta: StandMeta, id: string) {
  return meta.effects.find((e) => e.id === id)?.title || id;
}

function StandHeader(props: { lang: Lang; meta: StandMeta }) {
  return (
    <>
      <h4>{props.meta.title}</h4>
      <p class="stand-desc">{props.meta.summary}</p>
      <Show when={props.lang === 'en'}>
        <p class="hint">{t(props.lang, 'contentFallbackNote')}</p>
      </Show>
    </>
  );
}

function StateTable(props: { lang: Lang; rows: Row[]; caption?: string }) {
  return (
    <table class="demo-table">
      <caption>{props.caption || t(props.lang, 'demoTable')}</caption>
      <thead>
        <tr><th>{t(props.lang, 'demoParam')}</th><th>{t(props.lang, 'demoValue')}</th></tr>
      </thead>
      <tbody>
        <For each={props.rows}>{(row) => <tr><td>{row[0]}</td><td>{row[1]}</td></tr>}</For>
      </tbody>
    </table>
  );
}

function CompatStand(props: { lang: Lang; meta: StandMeta }) {
  const programs = () => (props.meta.effects.length ? props.meta.effects : [{ id: 'dos', title: 'DOS', description: '' }]);
  const [program, setProgram] = createSignal(props.meta.defaultEffect || programs()[0].id);
  const [machine, setMachine] = createSignal('m81');
  const machineKeys: Record<string, UiKey> = { m81: 'machine81', m95: 'machine95', m05: 'machine05', m20: 'machine20' };
  const verdict = (): { kind: 'yes' | 'partial' | 'no'; reason: string } => {
    const p = program();
    const m = machine();
    const table: Record<string, Record<string, { kind: 'yes' | 'partial' | 'no'; ru: string; en: string }>> = {
      dos: {
        m81: { kind: 'yes', ru: '16-битный код, дискета и BIOS на месте.', en: '16-bit code, floppy media and BIOS are available.' },
        m95: { kind: 'partial', ru: 'Окно совместимости MS-DOS сохраняет доступ к диску и памяти.', en: 'MS-DOS compatibility window keeps disk and memory access.' },
        m05: { kind: 'partial', ru: 'Нужен эмулятор DOSBox: NTVDM в x64 отсутствует.', en: 'Needs DOSBox: NTVDM is absent on x64.' },
        m20: { kind: 'no', ru: 'Требуется эмуляция x86/DOS.', en: 'Requires x86/DOS emulation.' }
      },
      win32: {
        m81: { kind: 'no', ru: 'Нет 32-битного API и достаточной памяти.', en: 'No 32-bit API or enough memory.' },
        m95: { kind: 'yes', ru: 'Win32 API и 32-битная защита памяти.', en: 'Win32 API and 32-bit protected memory.' },
        m05: { kind: 'yes', ru: 'Режим совместимости Win32 доступен.', en: 'Win32 compatibility mode is available.' },
        m20: { kind: 'partial', ru: 'Работает через эмуляцию x86.', en: 'Runs through x86 emulation.' }
      },
      modern: {
        m81: { kind: 'no', ru: 'Нет нужной разрядности и API.', en: 'Missing bitness and API.' },
        m95: { kind: 'no', ru: 'Нет современного API и защиты памяти.', en: 'No modern API or memory protection.' },
        m05: { kind: 'partial', ru: 'Зависит от API и разрядности сборки.', en: 'Depends on API and build bitness.' },
        m20: { kind: 'yes', ru: 'Нативная сборка под ARM64.', en: 'Native ARM64 build.' }
      }
    };
    const entry = table[p]?.[m] || { kind: 'no', ru: 'Совместимость не проверена.', en: 'Compatibility is not checked.' };
    return { kind: entry.kind, reason: pick(props.lang, entry.ru, entry.en) };
  };
  const verdictText = () => {
    const k = verdict().kind;
    return t(props.lang, k === 'yes' ? 'compatYes' : k === 'partial' ? 'compatPartial' : 'compatNo');
  };
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <div class="compat-machine">
          <span class="mono">{t(props.lang, 'compatVerdict')}</span>
          <strong class="metric-big">{verdictText()}</strong>
          <p class="hint">{verdict().reason}</p>
          <div class="compat-factors">
            <span class="chip">{t(props.lang, 'compatMachine')}: {t(props.lang, machineKeys[machine()])}</span>
            <span class="chip">{t(props.lang, 'compatProgram')}: {effectTitle(props.meta, program())}</span>
          </div>
        </div>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <label class="field">
          <span>{t(props.lang, 'compatProgram')}</span>
          <select value={program()} onChange={(e) => setProgram(e.currentTarget.value)}>
            <For each={programs()}>{(p) => <option value={p.id}>{p.title}</option>}</For>
          </select>
        </label>
        <div class="buttons" role="group" aria-label={t(props.lang, 'compatMachine')}>
          <For each={Object.keys(machineKeys)}>
            {(id) => (
              <button type="button" class="btn" classList={{ on: machine() === id }} aria-pressed={machine() === id} onClick={() => setMachine(id)}>
                {t(props.lang, machineKeys[id])}
              </button>
            )}
          </For>
        </div>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'compatProgram'), effectTitle(props.meta, program())],
            [t(props.lang, 'compatMachine'), t(props.lang, machineKeys[machine()])],
            [t(props.lang, 'compatVerdict'), verdictText()],
            [t(props.lang, 'compatReason'), verdict().reason]
          ]}
        />
        <p class="sr-only" aria-live="polite">{verdictText()}. {verdict().reason}</p>
      </div>
    </div>
  );
}

function SchedulerStand(props: { lang: Lang; meta: StandMeta }) {
  const [quantum, setQuantum] = createSignal(3);
  const [processes, setProcesses] = createSignal(4);
  const [priority, setPriority] = createSignal(3);
  const timeline = () => {
    const n = processes();
    const q = quantum();
    const rounds = Math.min(5, Math.max(2, Math.ceil(10 / q)));
    const order: number[] = [];
    for (let round = 0; round < rounds; round++) {
      for (let i = 0; i < n; i++) order.push((i + Math.round((priority() - 1) / 2)) % n);
    }
    return order;
  };
  const avgWait = () => ((processes() - 1) * (quantum() + 1) / 2).toFixed(1);
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <span class="mono">{t(props.lang, 'schedTimeline')}</span>
        <div class="timeline-strip" aria-hidden="true">
          <For each={timeline()}>{(p) => <span class="timeline-cell">P{p + 1}</span>}</For>
        </div>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <label class="slider-label"><span>{t(props.lang, 'schedQuantum')}: {quantum()}</span><input type="range" min="1" max="10" value={quantum()} onInput={(e) => setQuantum(Number(e.currentTarget.value))} /></label>
        <label class="slider-label"><span>{t(props.lang, 'schedProcesses')}: {processes()}</span><input type="range" min="2" max="8" value={processes()} onInput={(e) => setProcesses(Number(e.currentTarget.value))} /></label>
        <label class="slider-label"><span>{t(props.lang, 'schedPriority')}: {priority()}</span><input type="range" min="1" max="5" value={priority()} onInput={(e) => setPriority(Number(e.currentTarget.value))} /></label>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'schedQuantum'), String(quantum())],
            [t(props.lang, 'schedProcesses'), String(processes())],
            [t(props.lang, 'schedPriority'), String(priority())],
            [t(props.lang, 'schedAvgWait'), avgWait()],
            [t(props.lang, 'schedSwitches'), String(timeline().length)],
            [t(props.lang, 'schedTimeline'), timeline().map((p) => `P${p + 1}`).join(' → ')]
          ]}
        />
      </div>
    </div>
  );
}

function PolyglotStand(props: { lang: Lang; meta: StandMeta }) {
  const tasks = () => (props.meta.effects.length ? props.meta.effects : [{ id: 'hello', title: 'Hello', description: '' }]);
  const [task, setTask] = createSignal(props.meta.defaultEffect || tasks()[0].id);
  const [language, setLanguage] = createSignal('py');
  const langs: Array<{ id: string; label: string; note: UiKey }> = [
    { id: 'c', label: 'C', note: 'polyNoteC' },
    { id: 'py', label: 'Python', note: 'polyNotePy' },
    { id: 'lisp', label: 'Lisp', note: 'polyNoteLisp' },
    { id: 'pascal', label: 'Pascal', note: 'polyNotePascal' },
    { id: 'apl', label: 'APL', note: 'polyNoteApl' }
  ];
  const snippets: Record<string, Record<string, string>> = {
    hello: {
      c: '#include <stdio.h>\nint main(void) {\n  puts("Hello");\n  return 0;\n}',
      py: 'print("Hello")',
      lisp: '(format t "Hello")',
      pascal: "begin\n  writeln('Hello');\nend.",
      apl: "'Hello'"
    },
    sum: {
      c: 'int sum(int *a, int n) {\n  int s = 0;\n  for (int i = 0; i < n; i++) s += a[i];\n  return s;\n}',
      py: 'sum(values)',
      lisp: "(reduce #'+ values)",
      pascal: 'S := 0;\nfor I := 0 to N - 1 do\n  S := S + A[I];',
      apl: '+/ values'
    },
    sort: {
      c: 'qsort(a, n, sizeof *a, cmp);',
      py: 'sorted(values)',
      lisp: "(sort (copy-list values) #'<)",
      pascal: '{ сортировка вставками }',
      apl: 'values[⍋values]'
    }
  };
  const currentLang = () => langs.find((l) => l.id === language()) || langs[0];
  const code = () => snippets[task()]?.[language()] || snippets.hello[language()] || '';
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <p class="hook-label">{t(props.lang, 'polyLanguage')}: {currentLang().label}</p>
        <pre class="stand-code"><code>{code()}</code></pre>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <label class="field">
          <span>{t(props.lang, 'polyTask')}</span>
          <select value={task()} onChange={(e) => setTask(e.currentTarget.value)}>
            <For each={tasks()}>{(item) => <option value={item.id}>{item.title}</option>}</For>
          </select>
        </label>
        <div class="buttons" role="group" aria-label={t(props.lang, 'polyLanguage')}>
          <For each={langs}>
            {(l) => (
              <button type="button" class="btn" classList={{ on: language() === l.id }} aria-pressed={language() === l.id} onClick={() => setLanguage(l.id)}>
                {l.label}
              </button>
            )}
          </For>
        </div>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'polyTask'), effectTitle(props.meta, task())],
            [t(props.lang, 'polyLanguage'), currentLang().label],
            [t(props.lang, 'polyLines'), String(code().split('\n').length)],
            [t(props.lang, 'polyNoteC'), t(props.lang, currentLang().note)]
          ]}
        />
      </div>
    </div>
  );
}

function PromiseStand(props: { lang: Lang; meta: StandMeta }) {
  const stages = () => (props.meta.effects.length ? props.meta.effects : [{ id: 'compare', title: 'Сравнение', description: '' }]);
  const [split, setSplit] = createSignal(55);
  const [stage, setStage] = createSignal(props.meta.defaultEffect || stages()[0].id);
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <div class="promise-compare" aria-hidden="true">
          <div class="promise-side" style={{ width: `${split()}%` }}>
            <span>{t(props.lang, 'promiseSide')}</span>
            <b>{split()}%</b>
          </div>
          <div class="promise-side delivery" style={{ width: `${100 - split()}%` }}>
            <span>{t(props.lang, 'promiseDelivery')}</span>
            <b>{100 - split()}%</b>
          </div>
        </div>
        <p class="hint">{pick(props.lang, 'Сравнение без оценки «успех/провал»: только доли и стадия.', 'Comparison without verdicts: shares and stage only.')}</p>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <label class="slider-label"><span>{t(props.lang, 'promiseShare')}: {split()}%</span><input type="range" min="0" max="100" value={split()} onInput={(e) => setSplit(Number(e.currentTarget.value))} /></label>
        <div class="buttons" role="group" aria-label={t(props.lang, 'promiseStage')}>
          <For each={stages()}>
            {(item) => (
              <button type="button" class="btn" classList={{ on: stage() === item.id }} aria-pressed={stage() === item.id} onClick={() => setStage(item.id)}>
                {item.title}
              </button>
            )}
          </For>
        </div>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'promiseStage'), effectTitle(props.meta, stage())],
            [t(props.lang, 'promiseShare'), `${split()}% / ${100 - split()}%`],
            [t(props.lang, 'promiseBalance'), split() >= 50 ? t(props.lang, 'promiseSide') : t(props.lang, 'promiseDelivery')]
          ]}
        />
      </div>
    </div>
  );
}

function ConsoleStand(props: { lang: Lang; meta: StandMeta }) {
  const [price, setPrice] = createSignal(299);
  const [power, setPower] = createSignal(5);
  const [year, setYear] = createSignal(1994);
  const share = () => clamp(Math.round(12 + power() * 4.5 - (price() - 200) / 10 + (year() - 1990) * 0.6), 3, 75);
  const outlook = () => t(props.lang, share() < 20 ? 'consoleOutlookLow' : share() < 45 ? 'consoleOutlookMid' : 'consoleOutlookHigh');
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <span class="mono">{t(props.lang, 'consoleShare')}</span>
        <strong class="metric-big">{share()}%</strong>
        <div class="meter" role="img" aria-label={`${share()}%`}><span style={{ width: `${share()}%` }} /></div>
        <p class="hint">{outlook()}</p>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <label class="slider-label"><span>{t(props.lang, 'consolePrice')}: {price()}</span><input type="range" min="149" max="599" step="10" value={price()} onInput={(e) => setPrice(Number(e.currentTarget.value))} /></label>
        <label class="slider-label"><span>{t(props.lang, 'consolePower')}: {power()}</span><input type="range" min="1" max="10" value={power()} onInput={(e) => setPower(Number(e.currentTarget.value))} /></label>
        <label class="slider-label"><span>{t(props.lang, 'consoleYear')}: {year()}</span><input type="range" min="1983" max="2005" value={year()} onInput={(e) => setYear(Number(e.currentTarget.value))} /></label>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'consolePrice'), String(price())],
            [t(props.lang, 'consolePower'), String(power())],
            [t(props.lang, 'consoleYear'), String(year())],
            [t(props.lang, 'consoleShare'), `${share()}% (${t(props.lang, 'estimateLabel')})`],
            [t(props.lang, 'consoleOutlook'), outlook()]
          ]}
        />
      </div>
    </div>
  );
}

function PacketStand(props: { lang: Lang; meta: StandMeta }) {
  const routes = () => (props.meta.effects.length ? props.meta.effects : [{ id: 'moscow-ny', title: 'Москва → Нью-Йорк', description: '' }]);
  const paths: Record<string, { ru: string[]; en: string[] }> = {
    'moscow-ny': { ru: ['Москва', 'Франкфурт', 'Лондон', 'Нью-Йорк'], en: ['Moscow', 'Frankfurt', 'London', 'New York'] },
    'spb-tokyo': { ru: ['Санкт-Петербург', 'Стокгольм', 'Сингапур', 'Токио'], en: ['Saint Petersburg', 'Stockholm', 'Singapore', 'Tokyo'] },
    'london-sydney': { ru: ['Лондон', 'Дубай', 'Сингапур', 'Сидней'], en: ['London', 'Dubai', 'Singapore', 'Sydney'] }
  };
  const [route, setRoute] = createSignal(props.meta.defaultEffect || routes()[0].id);
  const [protocol, setProtocol] = createSignal<'tcp' | 'udp'>('tcp');
  const [step, setStep] = createSignal(0);
  const nodes = () => {
    const p = paths[route()];
    return p ? p[props.lang] : (paths[Object.keys(paths)[0]][props.lang]);
  };
  const currentIndex = () => Math.min(step(), nodes().length - 1);
  const advance = () => setStep((s) => Math.min(nodes().length, s + 1));
  const delay = () => (step() * (protocol() === 'tcp' ? 38 : 12) + (step() > 1 ? 5 : 0));
  const ttl = () => Math.max(1, 64 - step());
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <span class="mono">{t(props.lang, 'packetRoute')}: {effectTitle(props.meta, route())}</span>
        <div class="route-line" aria-hidden="true">
          <For each={nodes()}>
            {(node, i) => <span class="route-node" classList={{ done: i() < step(), current: i() === currentIndex() && step() > 0 }}>{node}</span>}
          </For>
        </div>
        <p class="hint">
          {step() >= nodes().length ? `${t(props.lang, 'packetRoute')}: ${t(props.lang, 'packetDone')}` : `${t(props.lang, 'packetNode')}: ${nodes()[currentIndex()]}`}
        </p>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <label class="field">
          <span>{t(props.lang, 'packetRoute')}</span>
          <select value={route()} onChange={(e) => { setRoute(e.currentTarget.value); setStep(0); }}>
            <For each={routes()}>{(item) => <option value={item.id}>{item.title}</option>}</For>
          </select>
        </label>
        <div class="buttons" role="group" aria-label={t(props.lang, 'packetProtocol')}>
          <button type="button" class="btn" classList={{ on: protocol() === 'tcp' }} aria-pressed={protocol() === 'tcp'} onClick={() => { setProtocol('tcp'); setStep(0); }}>{t(props.lang, 'packetReliable')}</button>
          <button type="button" class="btn" classList={{ on: protocol() === 'udp' }} aria-pressed={protocol() === 'udp'} onClick={() => { setProtocol('udp'); setStep(0); }}>{t(props.lang, 'packetUnreliable')}</button>
        </div>
        <div class="buttons">
          <button type="button" class="btn primary" onClick={advance} disabled={step() >= nodes().length}>{step() === 0 ? t(props.lang, 'packetStep') : t(props.lang, 'nextStep')}</button>
          <button type="button" class="btn" onClick={() => setStep(0)}>{t(props.lang, 'resetAction')}</button>
        </div>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'packetRoute'), effectTitle(props.meta, route())],
            [t(props.lang, 'packetProtocol'), protocol() === 'tcp' ? t(props.lang, 'packetReliable') : t(props.lang, 'packetUnreliable')],
            [t(props.lang, 'packetNode'), nodes()[currentIndex()]],
            [t(props.lang, 'packetTtl'), String(ttl())],
            [t(props.lang, 'packetDelay'), `${delay()} мс`],
            [t(props.lang, 'packetLoss'), protocol() === 'tcp' ? '0% (подтверждение)' : '1–2%']
          ]}
        />
        <p class="sr-only" aria-live="polite">{t(props.lang, 'packetNode')}: {nodes()[currentIndex()]}</p>
      </div>
    </div>
  );
}

function TransactionStand(props: { lang: Lang; meta: StandMeta }) {
  const [phase, setPhase] = createSignal<'idle' | 'active' | 'committed' | 'rolledback'>('idle');
  const [committed, setCommitted] = createSignal({ a: 100, b: 0 });
  const [pending, setPending] = createSignal({ a: 100, b: 0 });
  const [journal, setJournal] = createSignal<string[]>([]);
  const addJournal = (entry: string) => setJournal((j) => [...j, entry]);
  const begin = () => { setPending({ ...committed() }); setPhase('active'); addJournal('begin'); };
  const debit = () => { if (phase() !== 'active') return; setPending((p) => ({ ...p, a: p.a - 10 })); addJournal('update A - 10'); };
  const credit = () => { if (phase() !== 'active') return; setPending((p) => ({ ...p, b: p.b + 10 })); addJournal('update B + 10'); };
  const commit = () => { if (phase() !== 'active') return; setCommitted({ ...pending() }); setPhase('committed'); addJournal('commit'); };
  const rollback = () => { if (phase() !== 'active') return; setPending({ ...committed() }); setPhase('rolledback'); addJournal('rollback'); };
  const stateText = () => t(props.lang, phase() === 'idle' ? 'txIdle' : phase() === 'active' ? 'txActive' : phase() === 'committed' ? 'txCommitted' : 'txRolledBack');
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <div class="tx-accounts">
          <div><span>{t(props.lang, 'txAccountA')}</span><b>{pending().a}</b></div>
          <div><span>{t(props.lang, 'txAccountB')}</span><b>{pending().b}</b></div>
        </div>
        <p class="hint">{t(props.lang, 'txJournal')}: {journal().join(' → ') || '—'}</p>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <div class="buttons">
          <button type="button" class="btn" onClick={begin} disabled={phase() === 'active'}>{t(props.lang, 'txBegin')}</button>
          <button type="button" class="btn" onClick={debit} disabled={phase() !== 'active' || pending().a < 10}>{t(props.lang, 'txDebit')}</button>
          <button type="button" class="btn" onClick={credit} disabled={phase() !== 'active'}>{t(props.lang, 'txCredit')}</button>
          <button type="button" class="btn primary" onClick={commit} disabled={phase() !== 'active'}>{t(props.lang, 'txCommit')}</button>
          <button type="button" class="btn" onClick={rollback} disabled={phase() !== 'active'}>{t(props.lang, 'txRollback')}</button>
        </div>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'txState'), stateText()],
            [t(props.lang, 'txAccountA'), String(pending().a)],
            [t(props.lang, 'txAccountB'), String(pending().b)],
            [t(props.lang, 'txJournal'), journal().join(' → ') || '—']
          ]}
        />
        <p class="sr-only" aria-live="polite">{stateText()}</p>
      </div>
    </div>
  );
}

function TrainStand(props: { lang: Lang; meta: StandMeta }) {
  const [complexity, setComplexity] = createSignal(5);
  const [data, setData] = createSignal(6);
  const [epochs, setEpochs] = createSignal(15);
  const trainAcc = () => Math.min(0.99, 0.45 + 0.035 * complexity() + 0.012 * epochs());
  const overfit = () => Math.max(0, complexity() * (1 + epochs() / 20) - data() * 0.9) * 0.018;
  const valAcc = () => Math.max(0.35, Math.min(trainAcc() - 0.02, trainAcc() - overfit()));
  return (
    <div class="stand-grid">
      <div class="signature-visual" role="img" aria-label={t(props.lang, 'trainChartAlt')}>
        <p class="hook-label">{t(props.lang, 'trainChartAlt')}</p>
        <div class="metric-row"><span>{t(props.lang, 'trainTrainAcc')}</span><div class="meter"><span style={{ width: pct(trainAcc()) }} /></div><b>{pct(trainAcc())}</b></div>
        <div class="metric-row"><span>{t(props.lang, 'trainValAcc')}</span><div class="meter"><span style={{ width: pct(valAcc()) }} /></div><b>{pct(valAcc())}</b></div>
        <p class="hint">{trainAcc() - valAcc() > 0.12 ? pick(props.lang, 'Разрыв большой: похоже на переобучение.', 'Large gap: looks like overfitting.') : pick(props.lang, 'Разрыв умеренный.', 'Moderate gap.')}</p>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <label class="slider-label"><span>{t(props.lang, 'trainComplexity')}: {complexity()}</span><input type="range" min="1" max="10" value={complexity()} onInput={(e) => setComplexity(Number(e.currentTarget.value))} /></label>
        <label class="slider-label"><span>{t(props.lang, 'trainData')}: {data()}</span><input type="range" min="1" max="10" value={data()} onInput={(e) => setData(Number(e.currentTarget.value))} /></label>
        <label class="slider-label"><span>{t(props.lang, 'trainEpochs')}: {epochs()}</span><input type="range" min="1" max="40" value={epochs()} onInput={(e) => setEpochs(Number(e.currentTarget.value))} /></label>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'trainComplexity'), String(complexity())],
            [t(props.lang, 'trainData'), String(data())],
            [t(props.lang, 'trainEpochs'), String(epochs())],
            [t(props.lang, 'trainTrainAcc'), pct(trainAcc())],
            [t(props.lang, 'trainValAcc'), pct(valAcc())]
          ]}
        />
        <p class="hint">{t(props.lang, 'estimateLabel')}: {pct(trainAcc())} / {pct(valAcc())}</p>
      </div>
    </div>
  );
}

function AttackStand(props: { lang: Lang; meta: StandMeta }) {
  const services = () => (props.meta.effects.length ? props.meta.effects : [{ id: 'web', title: 'Веб-сервер', description: '' }]);
  const [checked, setChecked] = createSignal<Set<string>>(new Set([props.meta.defaultEffect || services()[0].id]));
  const weights: Record<string, number> = { web: 2, ssh: 3, db: 4, mail: 2, vpn: 3 };
  const toggle = (id: string) => {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const exposure = () => [...checked()].reduce((sum, id) => sum + (weights[id] || 2), 0);
  const level = () => (exposure() <= 3 ? 'attackLow' : exposure() <= 8 ? 'attackMedium' : 'attackHigh');
  const advice = () => t(props.lang, exposure() <= 3 ? 'attackHintLow' : exposure() <= 8 ? 'attackHintMid' : 'attackHintHigh');
  const detection = () => Math.max(1, 24 - exposure() * 2);
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <span class="mono">{t(props.lang, 'attackExposure')}</span>
        <strong class="metric-big">{t(props.lang, level() as UiKey)}</strong>
        <div class="meter"><span style={{ width: `${Math.min(100, exposure() * 8)}%` }} /></div>
        <p class="hint">{advice()}</p>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <div class="check-list" role="group" aria-label={t(props.lang, 'attackServices')}>
          <For each={services()}>
            {(service) => (
              <label class="checkbox-label">
                <input type="checkbox" checked={checked().has(service.id)} onChange={() => toggle(service.id)} />
                <span>{service.title}</span>
              </label>
            )}
          </For>
        </div>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'attackServices'), String(checked().size)],
            [t(props.lang, 'attackExposure'), `${exposure()} · ${t(props.lang, level() as UiKey)}`],
            [t(props.lang, 'attackDetection'), `≈ ${detection()} ${pick(props.lang, 'ч', 'h')}`],
            [t(props.lang, 'attackAdvice'), advice()]
          ]}
        />
        <p class="sr-only" aria-live="polite">{t(props.lang, 'attackExposure')}: {t(props.lang, level() as UiKey)}</p>
      </div>
    </div>
  );
}

function MediaStand(props: { lang: Lang; meta: StandMeta }) {
  const media: Array<{ year: number; key: UiKey; capacity: string; life: [number, number] | '100+'; cost: string }> = [
    { year: 1950, key: 'mediaPunch', capacity: '80 B', life: [1, 5], cost: 'очень дорого / very expensive' },
    { year: 1960, key: 'mediaTape', capacity: '18 TB (LTO)', life: [15, 30], cost: '$0.01–0.05' },
    { year: 1971, key: 'mediaFloppy', capacity: '1,44 MB', life: [10, 20], cost: '$0.5–1' },
    { year: 1980, key: 'mediaHdd', capacity: '20 TB', life: [5, 10], cost: '$0.02–0.05' },
    { year: 1988, key: 'mediaCd', capacity: '700 MB', life: [10, 30], cost: '$0.1–0.3' },
    { year: 2000, key: 'mediaFlash', capacity: '1 TB', life: [5, 10], cost: '$0.05–0.1' },
    { year: 2006, key: 'mediaCloud', capacity: 'Петабайты / petabytes', life: [1, 5], cost: 'зависит от тарифа / depends on plan' },
    { year: 2012, key: 'mediaDna', capacity: 'до / up to 1 PB', life: '100+', cost: pick(props.lang, 'оценка', 'estimate') }
  ];
  const [year, setYear] = createSignal(1988);
  const current = () => media.reduce((best, item) => (Math.abs(item.year - year()) < Math.abs(best.year - year()) ? item : best), media[0]);
  const lifeText = () => {
    const life = current().life;
    if (life === '100+') return `100+ ${t(props.lang, 'yearsShort')}`;
    return `${life[0]}–${life[1]} ${t(props.lang, 'yearsShort')}`;
  };
  return (
    <div class="stand-grid">
      <div class="signature-visual">
        <span class="mono">{t(props.lang, 'mediaYear')}: {current().year}</span>
        <strong class="metric-big">{t(props.lang, current().key)}</strong>
        <p class="hint">{t(props.lang, 'mediaCapacity')}: {current().capacity}</p>
        <p class="hint">{t(props.lang, 'mediaLife')}: {lifeText()}</p>
        <p class="hint">{t(props.lang, 'estimateLabel')}</p>
      </div>
      <div class="stand-controls">
        <StandHeader lang={props.lang} meta={props.meta} />
        <label class="slider-label"><span>{t(props.lang, 'mediaYear')}: {year()}</span><input type="range" min="1950" max="2030" value={year()} onInput={(e) => setYear(Number(e.currentTarget.value))} /></label>
        <StateTable
          lang={props.lang}
          rows={[
            [t(props.lang, 'mediaYear'), String(current().year)],
            [t(props.lang, 'mediaName'), t(props.lang, current().key)],
            [t(props.lang, 'mediaCapacity'), current().capacity],
            [t(props.lang, 'mediaLife'), lifeText()],
            [t(props.lang, 'mediaCost'), current().cost]
          ]}
        />
      </div>
    </div>
  );
}

export default function SignatureStand(props: { lang: Lang; meta: StandMeta }) {
  const kind = () => props.meta.kind || 'compat';
  return (
    <section class="stand-card signature-stand" aria-labelledby="stand-title">
      <h3 id="stand-title">{t(props.lang, 'standSignature')}</h3>
      <Switch fallback={
        <div class="stand-grid">
          <div class="signature-visual"><p class="hint">{props.meta.summary}</p></div>
          <div class="stand-controls"><StandHeader lang={props.lang} meta={props.meta} /><p class="hint">{t(props.lang, 'standNote')}</p></div>
        </div>
      }>
        <Match when={kind() === 'compat'}><CompatStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'scheduler'}><SchedulerStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'polyglot'}><PolyglotStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'promise'}><PromiseStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'console'}><ConsoleStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'packet'}><PacketStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'transaction'}><TransactionStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'train'}><TrainStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'attack'}><AttackStand lang={props.lang} meta={props.meta} /></Match>
        <Match when={kind() === 'media'}><MediaStand lang={props.lang} meta={props.meta} /></Match>
      </Switch>
    </section>
  );
}
