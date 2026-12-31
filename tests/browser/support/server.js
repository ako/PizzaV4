// What the tests may ask the server side: the runtime log and the database (read only).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '../../..');
const logFile = process.env.RUNTIME_LOG || path.join(root, '.mxcli/runtime.log');

/** Lines of the log node Simulation since a position: { time, text }. */
function simulationLog(from = 0) {
  return fs.readFileSync(logFile, 'utf8').slice(from).split('\n')
    .map((line) => line.match(/^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3}) INFO - Simulation: (.*)$/))
    .filter(Boolean)
    .map((match) => ({ time: Date.parse(match[1].replace(' ', 'T')), text: match[2] }));
}
const logPosition = () => fs.readFileSync(logFile, 'utf8').length;

/** Rows of an OQL query as objects. */
function query(oql) {
  const output = execFileSync(path.join(root, 'mxcli'), ['oql', '-p', path.join(root, 'GitPizza.mpr'), '--json', oql], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return JSON.parse(output.slice(output.search(/[[{]/)));
}

/** Runs a test while a product cannot be ordered. The shop itself never changes availability while it runs (BR-DEMO-03a). */
async function whileSoldOut(moduleKey, run) {
  const setOrderable = (value) => execFileSync('psql', [process.env.DATABASE_URL || 'postgresql://mendix:mendix@127.0.0.1/gitpizza', '-w', '-v', 'ON_ERROR_STOP=1', '-v', `key=${moduleKey}`, '-v', `value=${value}`],
    { input: 'UPDATE "catalog$product" SET isorderable = :value WHERE modulekey = :\'key\';', stdio: ['pipe', 'ignore', 'inherit'] });
  setOrderable(false);
  try { await run(); } finally { setOrderable(true); }
}

/** The simulation speed the app runs at; all durations are divided by it. */
const speed = Number(process.env.SPEED_FACTOR || 10);

module.exports = { simulationLog, logPosition, query, whileSoldOut, speed };
