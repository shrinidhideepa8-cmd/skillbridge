// Question bank for skill-proof badges.
// `answer` is the index of the correct option and never leaves the server.

export const QUESTION_BANK = {
  javascript: [
    { id: 'js1', q: 'What does `typeof null` return?', options: ['"null"', '"object"', '"undefined"', '"number"'], answer: 1 },
    { id: 'js2', q: 'Which method creates a new array with only the items that pass a test?', options: ['map()', 'reduce()', 'filter()', 'forEach()'], answer: 2 },
    { id: 'js3', q: 'What is logged? `console.log(0.1 + 0.2 === 0.3)`', options: ['true', 'false', 'TypeError', 'NaN'], answer: 1 },
    { id: 'js4', q: 'Which keyword declares a block-scoped variable that cannot be reassigned?', options: ['var', 'let', 'const', 'static'], answer: 2 },
    { id: 'js5', q: 'What does `[1, 2, 3].includes(2)` return?', options: ['1', 'true', '2', 'undefined'], answer: 1 },
    { id: 'js6', q: 'In what order do these run? `setTimeout(A, 0); Promise.resolve().then(B); C();`', options: ['A, B, C', 'C, A, B', 'C, B, A', 'B, C, A'], answer: 2 },
  ],
  react: [
    { id: 're1', q: 'Which hook runs side effects after render?', options: ['useMemo', 'useEffect', 'useRef', 'useContext'], answer: 1 },
    { id: 're2', q: 'Why does React want a `key` on list items?', options: ['For CSS styling', 'To identify items between renders', 'To make items clickable', 'It is required by HTML'], answer: 1 },
    { id: 're3', q: 'What happens when you call a state setter with the same value (Object.is equal)?', options: ['Always re-renders', 'React may skip the re-render', 'Throws an error', 'Resets the component'], answer: 1 },
    { id: 're4', q: 'Which hook keeps a mutable value that does NOT trigger re-renders when changed?', options: ['useState', 'useReducer', 'useRef', 'useEffect'], answer: 2 },
    { id: 're5', q: 'An empty dependency array `useEffect(fn, [])` means the effect runs…', options: ['On every render', 'Only after the first render (mount)', 'Never', 'Only on unmount'], answer: 1 },
    { id: 're6', q: 'How should you pass data from a parent to a child component?', options: ['Props', 'Global variables', 'localStorage', 'Refs only'], answer: 0 },
  ],
  'node.js': [
    { id: 'nd1', q: 'Which built-in module is used to work with file paths?', options: ['fs', 'path', 'url', 'os'], answer: 1 },
    { id: 'nd2', q: 'What runs Node.js asynchronous callbacks?', options: ['A thread per request', 'The event loop', 'The browser', 'Web workers only'], answer: 1 },
    { id: 'nd3', q: 'In Express, what does calling `next()` inside middleware do?', options: ['Ends the response', 'Passes control to the next middleware', 'Restarts the server', 'Skips all routes'], answer: 1 },
    { id: 'nd4', q: 'Which file lists a Node project\'s dependencies?', options: ['node.config', 'package.json', 'deps.txt', 'index.js'], answer: 1 },
    { id: 'nd5', q: 'Where should secrets like database passwords live?', options: ['Hard-coded in source', 'Environment variables', 'In package.json', 'In the README'], answer: 1 },
    { id: 'nd6', q: 'What does `fs.readFileSync` do to the event loop?', options: ['Nothing, it is async', 'Blocks it until the read finishes', 'Creates a new loop', 'Speeds it up'], answer: 1 },
  ],
  python: [
    { id: 'py1', q: 'What is the output of `len({1, 1, 2})`?', options: ['3', '2', '1', 'Error'], answer: 1 },
    { id: 'py2', q: 'Which of these is immutable?', options: ['list', 'dict', 'tuple', 'set'], answer: 2 },
    { id: 'py3', q: 'What does `[x * 2 for x in range(3)]` produce?', options: ['[2, 4, 6]', '[0, 2, 4]', '[0, 1, 2]', '[1, 2, 3]'], answer: 1 },
    { id: 'py4', q: 'Which keyword defines a generator function\'s output?', options: ['return', 'yield', 'emit', 'next'], answer: 1 },
    { id: 'py5', q: 'What does `"a,b".split(",")` return?', options: ['"ab"', "['a', 'b']", "('a', 'b')", "['a,b']"], answer: 1 },
    { id: 'py6', q: 'Why is `def f(items=[])` risky?', options: ['Syntax error', 'The default list is shared between calls', 'Lists cannot be arguments', 'It is slower'], answer: 1 },
  ],
  sql: [
    { id: 'sq1', q: 'Which clause filters rows AFTER grouping?', options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], answer: 1 },
    { id: 'sq2', q: 'A LEFT JOIN returns…', options: ['Only matching rows', 'All rows from the left table plus matches', 'All rows from both tables', 'Only non-matching rows'], answer: 1 },
    { id: 'sq3', q: 'What does `COUNT(column)` ignore?', options: ['Duplicates', 'NULL values', 'Zeros', 'Nothing'], answer: 1 },
    { id: 'sq4', q: 'Which constraint stops two rows having the same email?', options: ['CHECK', 'UNIQUE', 'DEFAULT', 'INDEX ONLY'], answer: 1 },
    { id: 'sq5', q: 'What protects a query from SQL injection?', options: ['String concatenation', 'Parameterized queries', 'Uppercase keywords', 'Using LIMIT'], answer: 1 },
    { id: 'sq6', q: 'Which statement removes all rows but keeps the table?', options: ['DROP TABLE', 'TRUNCATE TABLE', 'DELETE TABLE', 'REMOVE ALL'], answer: 1 },
  ],
  css: [
    { id: 'cs1', q: 'Which property makes a flex container wrap its items?', options: ['flex-flow: column', 'flex-wrap: wrap', 'wrap: true', 'display: wrap'], answer: 1 },
    { id: 'cs2', q: 'Which selector has the highest specificity?', options: ['.card', 'div', '#header', 'div p'], answer: 2 },
    { id: 'cs3', q: 'With `box-sizing: border-box`, width includes…', options: ['Content only', 'Content + padding + border', 'Content + margin', 'Everything incl. margin'], answer: 1 },
    { id: 'cs4', q: '`position: absolute` positions an element relative to…', options: ['The viewport always', 'Its nearest positioned ancestor', 'Its previous sibling', 'The body only'], answer: 1 },
    { id: 'cs5', q: 'Which unit is relative to the root element\'s font size?', options: ['em', 'rem', 'px', 'vh'], answer: 1 },
    { id: 'cs6', q: 'In CSS Grid, `grid-template-columns: repeat(3, 1fr)` creates…', options: ['3 rows', '3 equal columns', '1 column 3 times wider', 'A 3px gap'], answer: 1 },
  ],
};

export const ASSESSMENT = {
  questionsPerAttempt: 5,
  timeLimitSec: 150,
  graceSec: 10, // network latency allowance
  passMark: 60,
  cooldownHours: 12,
};

export function levelFor(score) {
  if (score === 100) return 'Expert';
  if (score >= 80) return 'Advanced';
  if (score >= ASSESSMENT.passMark) return 'Verified';
  return null;
}

export const availableSkills = () => Object.keys(QUESTION_BANK);

export function pickQuestions(skill, n = ASSESSMENT.questionsPerAttempt, rand = Math.random) {
  const pool = [...(QUESTION_BANK[skill] || [])];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

export function gradeAttempt(skill, questionIds, answers) {
  const byId = new Map((QUESTION_BANK[skill] || []).map((q) => [q.id, q]));
  let correct = 0;
  const review = questionIds.map((id) => {
    const q = byId.get(id);
    const given = answers?.[id];
    const ok = q && given === q.answer;
    if (ok) correct++;
    return { id, correct: Boolean(ok) };
  });
  const score = questionIds.length ? Math.round((correct / questionIds.length) * 100) : 0;
  return { score, correct, total: questionIds.length, review };
}

// Strip answers before sending questions to the browser
export const publicQuestion = ({ id, q, options }) => ({ id, q, options });
