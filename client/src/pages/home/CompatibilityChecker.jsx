import { useState } from 'react';
import { motion } from 'motion/react';
import { Reveal, SOFT_SPRING } from '../../components/motion';
import { BLOOD_GROUPS } from '../../utils/constants';
import { CAN_RECEIVE_FROM, canDonateTo } from '../../utils/bloodCompatibility';
import { displayBloodGroup as pretty, pluralize, spokenBloodGroup } from '../../utils/format';

const MODES = [
  { value: 'receive', label: 'I need blood' },
  { value: 'give', label: 'I want to donate' },
];

// Interactive: pick a blood group and see which groups are a safe match.
// Uses the same compatibility table as the matching engine (utils/bloodCompatibility.js).
export default function CompatibilityChecker() {
  const [mode, setMode] = useState('receive');
  const [group, setGroup] = useState('A+');

  const matches = mode === 'receive' ? CAN_RECEIVE_FROM[group] : canDonateTo(group);
  let summary = mode === 'receive'
    ? `A patient with ${pretty(group)} blood can receive from ${pluralize(matches.length, 'blood group')}.`
    : `A donor with ${pretty(group)} blood can give to ${pluralize(matches.length, 'blood group')}.`;
  if (mode === 'give' && group === 'O-') summary += ' O− is the universal donor.';
  if (mode === 'receive' && group === 'AB+') summary += ' AB+ is the universal recipient.';

  return (
    <section aria-labelledby="compat-title">
      <Reveal className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-soft">
        <div className="grid lg:grid-cols-[1fr_1.1fr]">
          {/* Controls */}
          <div className="p-6 sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">Blood type match</p>
            <h2 id="compat-title" className="mt-3 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
              Who can donate to you?
            </h2>
            <p className="mt-3 text-gray-600">
              Pick a blood group to see who is a safe match. HemoMatch uses these same rules to alert only
              compatible donors.
            </p>

            {/* Mode switch: the white pill slides between the two options */}
            <fieldset className="mt-8">
              <legend className="sr-only">What do you want to check?</legend>
              <div className="inline-flex rounded-full bg-gray-100 p-1">
                {MODES.map((option) => (
                  <label key={option.value} className="relative cursor-pointer rounded-full px-4 py-2 text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-brand-600">
                    <input type="radio" name="compat-mode" value={option.value} checked={mode === option.value}
                      onChange={() => setMode(option.value)} className="sr-only" />
                    {mode === option.value && (
                      <motion.span layoutId="compat-mode-pill" transition={SOFT_SPRING} aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-white shadow-soft" />
                    )}
                    <span className={`relative ${mode === option.value ? 'text-brand-700' : 'text-gray-600'}`}>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Blood group picker */}
            <fieldset className="mt-6">
              <legend className="text-sm font-medium text-gray-800">
                {mode === 'receive' ? "Patient's blood group" : 'Your blood group'}
              </legend>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {BLOOD_GROUPS.map((g) => (
                  <label
                    key={g}
                    className={`cursor-pointer rounded-xl border py-2.5 text-center font-display font-semibold transition duration-200 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600 ${
                      group === g
                        ? 'border-transparent bg-brand-gradient text-white shadow-glow'
                        : 'border-gray-200 bg-white text-gray-800 hover:border-brand-300 hover:text-brand-700'
                    }`}
                  >
                    <input type="radio" name="compat-group" value={g} checked={group === g}
                      onChange={() => setGroup(g)} className="sr-only" />
                    {pretty(g)}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          {/* Result */}
          <div className="border-t border-gray-100 bg-linear-to-br from-brand-50 via-white to-brand-50 p-6 sm:p-10 lg:border-l lg:border-t-0">
            <p className="text-sm font-medium text-gray-600">{mode === 'receive' ? 'Can receive from' : 'Can donate to'}</p>
            <ul className="mt-4 grid grid-cols-4 gap-3">
              {BLOOD_GROUPS.map((g) => {
                const match = matches.includes(g);
                return (
                  <li key={g} className="flex flex-col items-center gap-1.5">
                    {/* Non-matches shrink and turn grey, but their text stays readable (no fading). */}
                    <motion.span
                      animate={{ scale: match ? 1 : 0.88 }}
                      transition={SOFT_SPRING}
                      aria-hidden="true"
                      className={`flex aspect-square w-full max-w-16 items-center justify-center rounded-2xl font-display text-lg font-bold transition-colors duration-300 ${
                        match ? 'bg-brand-gradient text-white shadow-glow' : 'bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-200'
                      }`}
                    >
                      {pretty(g)}
                    </motion.span>
                    <span className={`text-xs font-medium ${match ? 'text-brand-700' : 'text-gray-600'}`}>
                      <span className="sr-only">{spokenBloodGroup(g)}: </span>{match ? 'Match' : 'No'}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p aria-live="polite" className="mt-6 rounded-2xl bg-white/90 p-4 text-sm font-medium text-gray-800 shadow-soft">
              {summary}
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
