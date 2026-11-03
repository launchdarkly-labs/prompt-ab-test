# Prompts

These are the prompts from the tutorial, in order. In Steps 3 and 4, replace prompt-ab-test-tutorial with your own LaunchDarkly project key.

## Step 1: Plan what to build with your agent

```
I want to run my first A/B test with LaunchDarkly.
Build a tiny Node.js app with one signup page and one button.
A LaunchDarkly flag called cta-button-text should pick the button text:
"Start free trial" or "Try it free for 14 days".
When someone clicks, send a LaunchDarkly custom event called cta-clicked.
For now, just plan the app; we'll create the flag and set up the experiment later.
Look up the official LaunchDarkly docs for every SDK detail, starting at
https://launchdarkly.com/docs/llms.txt. Plan first, don't write code yet.
```

## Step 2: Build the signup page

```
Looks good, build the app. We'll create the flag and set up the experiment in later steps.
Keep it as small as possible.
Create a .env file with a placeholder for my SDK key; I'll paste the real key in myself.
Add a .env.example with placeholders, and keep .env, .agents/, and skills-lock.json out of git.
Don't commit yet.
Add a README with setup steps. Then tell me how to run it.
```

## Step 3: Create the flag

```
Using the LaunchDarkly MCP server, create a string flag called cta-button-text
in my prompt-ab-test-tutorial project with two variations:
"Start free trial" and "Try it free for 14 days". Don't change targeting.
```

## Step 4: Design and approve the experiment

```
Using the launchdarkly-experiment-setup skill, set up an experiment in my
prompt-ab-test-tutorial project, in the test environment. Here's my design:
- Hypothesis: If we change the button to "Try it free for 14 days", more users
  will click it, because it tells them exactly what they're getting.
- Flag: cta-button-text. Variations: "Start free trial" and "Try it free for 14 days".
  Control: "Start free trial".
- Primary metric: the share of users who sent the cta-clicked event.
  Create it if it doesn't exist.
- Randomize by user, 50/50 split. Keep the default statistics settings.
```

```
Yes, create it.
```

## Step 5: Turn on the flag and start the experiment

```
I've turned the flag on in test. Start the experiment.
```

## Step 6: Send simulated traffic

```
Add a small "Demo only" box that switches between test users so I can show
different users getting different button text.
Then add `npm run simulate`: 500 fake users, some clicking, one variation 30%
more often. Make sure the events are sent before it exits. Label it as simulated data.
Don't run it yet; I'll run it myself.
Use the SDK key already in .env (don't print it), and don't change the flag,
metric, or experiment in LaunchDarkly.
```

After your agent builds the simulator, run it yourself in a second terminal, once the experiment is running:

```bash
npm run simulate
```

Results take a few minutes to appear in LaunchDarkly.
