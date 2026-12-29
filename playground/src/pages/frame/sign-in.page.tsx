import { Field, SignIn } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const nothing = () => {};

export default defineEntry({
  id: 'sign-in',
  name: 'SignIn',
  group: 'frame',
  text: 'Signing in, arriving on an invitation, installing: Artemis (112), the word, a sentence, two fields, one ink button of 56 the full width; 400 at most. An error says what to do, under its field.\nOn a phone, the whole screen.',
  states: [
    {
      id: 'again',
      name: 'Signing in',
      overlay: true,
      render: () => (
        <SignIn title="Good to see you again" action="Enter" onSubmit={nothing}>
          <Field label="Address" defaultValue="sacha@house.example" />
        </SignIn>
      ),
    },
    {
      id: 'wrong',
      name: 'An error',
      overlay: true,
      render: () => (
        <SignIn
          title="Join the house"
          sentence="Camille invites you."
          action="Join"
          onSubmit={nothing}
        >
          <Field label="Name" defaultValue="Sacha" />
          <Field
            label="Password"
            type="password"
            defaultValue="moka"
            error="Ten characters at least."
          />
        </SignIn>
      ),
    },
    {
      id: 'step',
      name: 'Setting up, step 2',
      overlay: true,
      render: () => (
        <SignIn
          title="Set up Artemis"
          sentence="Artemis needs an API key from an AI provider."
          action="Continue"
          step={2}
          onSubmit={nothing}
        >
          <Field label="API key" defaultValue="" />
        </SignIn>
      ),
    },
  ],
});
