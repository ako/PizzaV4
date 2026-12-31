// A runtime without a licence serves six visitors; what an interrupted run left behind has to go first.
const { execFileSync } = require('child_process');
const path = require('path');

module.exports = () => {
  const root = path.join(__dirname, '../../..');
  if (process.env.APP_URL) return; // not the local app
  execFileSync(path.join(root, 'mxcli'), ['run', 'clear-sessions', '-p', path.join(root, 'GitPizza.mpr')], { stdio: 'ignore' });
};
