// Account rules shared by sign-up and settings, so both say the same thing.

export const ALLOWED_DOMAINS = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'proton.me', 'aol.com'];

// Shown under email fields before anyone submits.
export const EMAIL_HINT = 'Use Gmail, Yahoo, Outlook, Hotmail, iCloud, Proton or AOL.';

export const PASSWORD_RULES = [
  { test: (p) => p.length >= 7, label: 'At least 7 characters' },
  { test: (p) => /[0-9]/.test(p), label: 'A number' },
  { test: (p) => /[A-Z]/.test(p), label: 'An uppercase letter' },
];

export const emailProblem = (value) => {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'That doesn\'t look like an email address.';
  if (!ALLOWED_DOMAINS.includes(email.split('@')[1].toLowerCase())) {
    return 'Bandmate only accepts Gmail, Yahoo, Outlook, Hotmail, iCloud, Proton or AOL addresses.';
  }
  return undefined;
};

export const passwordProblem = (password) => {
  const missing = PASSWORD_RULES.filter((r) => !r.test(password));
  return missing.length
    ? `Your password still needs: ${missing.map((r) => r.label.toLowerCase()).join(', ')}.`
    : undefined;
};
