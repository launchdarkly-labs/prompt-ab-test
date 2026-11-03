import { readFileSync } from 'node:fs';
import { init } from '@launchdarkly/node-server-sdk';

function redact(err) {
  const message = err instanceof Error ? err.message : String(err ?? 'Simulation failed');
  const key = process.env.LAUNCHDARKLY_SDK_KEY;
  return key ? message.replaceAll(key, '[sdk key hidden]') : message;
}

// A key already set in the shell would hide .env. The file wins.
function applyEnvFile() {
  const text = readFileSync(new URL('./.env', import.meta.url), 'utf8');
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    process.env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
}

applyEnvFile();

const FLAG_KEY = 'cta-button-text';
const EVENT_KEY = 'cta-clicked';
const CONTROL = 'Start free trial';
const TREATMENT = 'Try it free for 14 days';
const USERS = 500;
const CONTROL_CLICK_RATE = 0.4;
const TREATMENT_CLICK_RATE = CONTROL_CLICK_RATE * 1.3;
const PLACEHOLDER = 'your-sdk-key-here';

const sdkKey = process.env.LAUNCHDARKLY_SDK_KEY;
if (!sdkKey || sdkKey === PLACEHOLDER) {
  console.error('Set LAUNCHDARKLY_SDK_KEY in .env before sending simulated data.');
  process.exit(1);
}

const client = init(sdkKey);

try {
  await client.waitForInitialization({ timeout: 10 });

  let controlUsers = 0;
  let treatmentUsers = 0;
  let controlClicks = 0;
  let treatmentClicks = 0;

  for (let number = 1; number <= USERS; number += 1) {
    const context = {
      kind: 'user',
      key: `simulated-user-${number}`,
      name: 'Simulated data',
    };
    const label = await client.stringVariation(FLAG_KEY, context, CONTROL);
    const treatment = label === TREATMENT;
    if (treatment) treatmentUsers += 1;
    else controlUsers += 1;

    const clickRate = treatment ? TREATMENT_CLICK_RATE : CONTROL_CLICK_RATE;
    if (Math.random() < clickRate) {
      client.track(EVENT_KEY, context, 'simulated data');
      if (treatment) treatmentClicks += 1;
      else controlClicks += 1;
    }
  }

  await client.flush();
  console.log('Simulated data sent.');
  console.log(
    `${USERS} users. ${CONTROL}: ${controlUsers} users, ${controlClicks} clicks. ${TREATMENT}: ${treatmentUsers} users, ${treatmentClicks} clicks (30% more often).`,
  );
} catch (err) {
  console.error(redact(err));
  process.exitCode = 1;
} finally {
  await client.flush();
  client.close();
}
