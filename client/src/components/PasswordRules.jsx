import React from 'react';
import { PASSWORD_RULES } from '../lib/accountRules';

// The password rules, visible before submitting and ticking off as they're met.
const PasswordRules = ({ password }) => (
  <ul className="mt-2 grid gap-1 text-sm" aria-label="Password rules">
    {PASSWORD_RULES.map((rule) => {
      const met = rule.test(password);
      return (
        <li key={rule.label} className={`flex items-center gap-2 ${met ? 'text-secondary' : 'text-gray-400'}`}>
          <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${met ? 'bg-secondary' : 'bg-gray-500'}`} />
          {rule.label}
          <span className="sr-only">{met ? ', done' : ', not yet'}</span>
        </li>
      );
    })}
  </ul>
);

export default PasswordRules;
