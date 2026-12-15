# Signup button A/B test

This is the companion repo for the LaunchDarkly tutorial [Prompt an A/B test using Cursor and Launchdarkly](https://launchdarkly.com/docs/tutorials/prompt-ab-test?utm_source=github&utm_medium=sample_repo&utm_campaign=devrel&utm_term=agent_control&utm_content=prompt_ab_test_finish). To follow along with your own agent, use the prompts in [PROMPTS.md](PROMPTS.md).

A one-page Node.js app. You need Node.js 20 or newer.

The button label comes from the LaunchDarkly string flag `cta-button-text`. Clicking it sends the custom event `cta-clicked`. If LaunchDarkly cannot be reached, or the flag is off, the button says **Start free trial**.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example env file if you do not already have `.env`:

   ```bash
   cp .env.example .env
   ```

3. Open `.env` and replace `your-sdk-key-here` with the **server-side SDK key** for the **test** environment. In LaunchDarkly, open the project, then **Settings**, then **SDK keys**. Leave the key in `.env`. The app does not print it, and `.env` is not committed.

4. Install the experiment skill in this folder:

   ```bash
   npx skills add https://github.com/launchdarkly/ai-tooling --skill launchdarkly-experiment-setup
   ```

   That adds the skill to a `.agents/skills/` folder, which is kept out of Git. Start a new chat in your agent afterward so it picks up the skill.

5. Start the app:

   ```bash
   npm start
   ```

6. Open [http://localhost:3000](http://localhost:3000).

The main button signs up and sends `cta-clicked`. The **Demo only** box lists test users and the button text each one receives. Choose one to reload the page as that user. Switching users does not send a click.

## Simulated data

This sends simulated data for 500 users to the environment of the SDK key in `.env`. Some of them click. Users who see "Try it free for 14 days" click 30% more often than users who see "Start free trial". Each simulated user is named "Simulated data". The script flushes events before it exits.

```bash
npm run simulate
```
