import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import ChipGroup from '../components/ChipGroup';
import Field from '../components/Field';
import { INSTRUMENTS, GENRES, INTERESTS, MAX_PICKS, AGE_MIN, AGE_MAX, toList } from '../lib/taxonomy';

const STEPS = [
  { short: 'You', title: "Who's playing?", intro: 'The basics people see first.' },
  { short: 'Your sound', title: 'What do you play?', intro: 'This is how other musicians find you. Pick at least one genre.' },
  { short: 'Your plans', title: "What are you after?", intro: 'Help people decide to message you. All optional.' },
];

const ProfileSetup = () => {
  const [bio, setBio] = useState('');
  const [age, setAge] = useState('');
  const [username, setUsername] = useState('');
  const [nickname, setNickname] = useState('');
  const [selectedInstruments, setSelectedInstruments] = useState([]);
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [location, setLocation] = useState({ lat: null, lon: null });
  const navigate = useNavigate();
  const { user, refreshUser, logout } = useAuth();

  // A profile without an age can't be shown in Discover, so it gets the
  // guided first-run setup instead of the one-page editor.
  const [firstRun] = useState(() => !user?.age);
  const [step, setStep] = useState(0);
  const headingRef = React.useRef(null);

  // Each new step starts at its heading, for keyboard and screen reader users alike.
  useEffect(() => {
    if (!firstRun) return;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [step, firstRun]);

  const [profileImage, setProfileImage] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    if (user) {
      setBio(user.bio || '');
      setAge(user.age || '');
      setUsername(user.username || '');
      setNickname(user.nickname || '');
      
      setSelectedInstruments(toList(user.instruments));
      setSelectedGenres(toList(user.genres));
      setSelectedInterests(toList(user.interests));
      setLocation({ lat: user.location_lat, lon: user.location_lon });
      setPreviewImage(user.profile_picture);
    }
  }, [user]);

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [locationStatus, setLocationStatus] = useState('');

  const toggleIn = (setList, field) => (item) => {
    setList((list) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item]));
    if (field) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const getLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("This browser can't share your location. You can skip this.");
      return;
    }
    setLocationStatus('Finding you…');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lon: position.coords.longitude });
        setLocationStatus(firstRun ? 'Got it. It will be saved when you finish setup.' : 'Got it. It will be saved when you save your profile.');
      },
      (error) => {
        setLocationStatus(
          error.code === error.PERMISSION_DENIED
            ? "Your browser blocked location for Bandmate. Allow it in the browser's site settings, or skip this."
            : "Couldn't find your location. Try again, or skip this."
        );
      },
      { timeout: 10000 }
    );
  };


  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImage(file);
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const validate = () => {
    const found = {};
    if (!username.trim()) found.username = 'Your profile needs a username.';
    const ageNumber = Number(age);
    if (age === '' || age === null) found.age = 'Add your age.';
    else if (!Number.isInteger(ageNumber) || ageNumber < AGE_MIN || ageNumber > AGE_MAX) {
      found.age = `Age must be a whole number from ${AGE_MIN} to ${AGE_MAX}.`;
    }
    if (selectedGenres.length === 0) found.genres = 'Pick at least one genre so people can find you.';
    return found;
  };

  // Where each validation error lives, so the stepped setup checks one step at a time.
  const STEP_FIELDS = [['username', 'age'], ['genres'], []];

  const focusFirstInvalid = (root) => {
    requestAnimationFrame(() => {
      const target = root?.querySelector('[aria-invalid="true"]');
      if (!target) return;
      target.scrollIntoView({ block: 'center' });
      (target.matches('fieldset') ? target.querySelector('button') : target)?.focus({ preventScroll: true });
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('bio', bio.trim());
      formData.append('age', String(Number(age)));
      formData.append('username', username.trim());
      formData.append('nickname', nickname.trim());
      formData.append('instruments', JSON.stringify(selectedInstruments));
      formData.append('genres', JSON.stringify(selectedGenres));
      formData.append('interests', JSON.stringify(selectedInterests));
      if (location.lat) formData.append('location_lat', location.lat);
      if (location.lon) formData.append('location_lon', location.lon);
      if (profileImage) formData.append('profile_picture', profileImage);

      await api.put('/users/me', formData);
      await refreshUser();
      if (firstRun) {
        // First value: straight into the Discover deck.
        navigate('/', { replace: true });
      } else {
        toast.success('Profile saved');
        navigate('/profile');
      }
    } catch (error) {
      console.error('Failed to update profile', error);
      const data = error.response?.data;
      setSaving(false);
      if (data?.field === 'username') {
        // Point at the field (back on step one during setup).
        setErrors({ username: data.error });
        if (firstRun) setStep(0);
        requestAnimationFrame(() => document.querySelector('input[aria-invalid="true"]')?.focus());
        return;
      }
      toast.error(data?.error || (error.response ? "Your profile wasn't saved. Try again in a moment." : "Can't reach Bandmate right now. Check your connection and try again."));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (saving) return;
    const form = e.currentTarget;
    const found = validate();

    if (firstRun) {
      const stepErrors = Object.fromEntries(Object.entries(found).filter(([key]) => STEP_FIELDS[step].includes(key)));
      setErrors(stepErrors);
      if (Object.keys(stepErrors).length) return focusFirstInvalid(form);
      if (step < STEPS.length - 1) {
        setStep(step + 1);
        return;
      }
    }

    setErrors(found);
    if (Object.keys(found).length) return focusFirstInvalid(form);
    save();
  };

  // ---- Sections, shared by the stepped setup and the one-page editor ----

  const photoSection = (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        aria-label={previewImage ? 'Change profile photo' : 'Add a profile photo'}
        className="relative w-32 h-32 rounded-full border-4 border-primary/30 hover:border-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-dark-light"
      >
        <Avatar
          src={previewImage}
          name={nickname || username || user?.username}
          className="w-full h-full rounded-full"
          textClass="text-5xl"
        />
        <span aria-hidden="true" className="absolute -bottom-1 -right-1 w-11 h-11 rounded-full bg-primary text-ink flex items-center justify-center border-4 border-dark-light">
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z" />
            <circle cx="12" cy="12.5" r="3.5" />
          </svg>
        </span>
      </button>
      <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" tabIndex={-1} />
      <p className="text-gray-400 text-sm mt-3 text-center">
        {previewImage ? 'Tap the photo to change it' : "Optional. A photo helps people know who they're playing with."}
      </p>
    </div>
  );

  const nameFields = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={30}
        value={username}
        error={errors.username}
        onChange={(e) => { setUsername(e.target.value); setErrors((p) => ({ ...p, username: undefined })); }}
      />
      <Field
        label="Display name (optional)"
        autoComplete="nickname"
        maxLength={40}
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        placeholder="What people call you"
      />
    </div>
  );

  const ageField = (
    <Field
      label="Age"
      type="number"
      inputMode="numeric"
      min={AGE_MIN}
      max={AGE_MAX}
      step={1}
      required
      value={age}
      error={errors.age}
      hint={`Bandmate is for adults, ${AGE_MIN} and over. Your age shows on your profile.`}
      onChange={(e) => { setAge(e.target.value); setErrors((p) => ({ ...p, age: undefined })); }}
    />
  );

  const locationField = (
    <div>
      <span className="block text-sm font-medium text-gray-300 mb-1.5">Location (optional)</span>
      <button
        type="button"
        onClick={getLocation}
        aria-describedby="location-status"
        className="w-full min-h-11 px-4 py-2.5 bg-dark/60 border border-gray-500 rounded-lg hover:bg-white/5 text-white transition-colors"
      >
        {location.lat ? 'Update my location' : 'Use my location'}
      </button>
      <p id="location-status" role="status" className="mt-1.5 text-sm text-gray-400 min-h-5">
        {locationStatus || (location.lat
          ? 'Location saved. Others see roughly how far away you are, never your exact spot.'
          : 'Lets others see roughly how far away you are, like “12 km away”. Never your exact spot.')}
      </p>
    </div>
  );

  const bioField = (
    <Field
      as="textarea"
      label={firstRun ? 'Bio (optional)' : 'Bio'}
      rows={5}
      maxLength={500}
      value={bio}
      onChange={(e) => setBio(e.target.value)}
      placeholder="What do you play, what are you after, where do you rehearse?"
      hint={`${bio.length} of 500 characters`}
      inputClassName="resize-y"
    />
  );

  const instrumentChips = (
    <ChipGroup legend="Instruments" options={INSTRUMENTS} selected={selectedInstruments} onToggle={toggleIn(setSelectedInstruments)} max={MAX_PICKS} />
  );
  const genreChips = (
    <ChipGroup legend="Genres" options={GENRES} selected={selectedGenres} onToggle={toggleIn(setSelectedGenres, 'genres')} tone="secondary" max={MAX_PICKS} error={errors.genres} />
  );
  const interestChips = (
    <ChipGroup legend="Interests" options={INTERESTS} selected={selectedInterests} onToggle={toggleIn(setSelectedInterests)} tone="accent" max={MAX_PICKS} />
  );

  const primaryButton = (label, busyLabel) => (
    <button
      type="submit"
      disabled={saving}
      aria-busy={saving || undefined}
      className="flex-1 min-h-12 py-3 font-bold bg-primary text-ink hover:bg-primary-hover rounded-lg transition-colors disabled:opacity-70 disabled:cursor-wait"
    >
      {saving ? busyLabel : label}
    </button>
  );

  // ---- First run: three short steps, ending in Discover ----

  if (firstRun) {
    const current = STEPS[step];
    const last = step === STEPS.length - 1;
    return (
      <div className="min-h-dvh bg-dark flex flex-col">
        <header className="flex items-center justify-between h-14 px-4 sm:px-8 border-b border-white/10 bg-dark-light">
          <span className="font-display uppercase text-3xl leading-none tracking-wide text-primary">Bandmate</span>
          <button type="button" onClick={logout} className="min-h-11 px-3 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
            Log out
          </button>
        </header>

        <div className="flex-1 w-full max-w-xl mx-auto p-4 sm:p-8">
          {/* Progress: three labelled segments */}
          <ol className="grid grid-cols-3 gap-2 mb-8" aria-label="Setup progress">
            {STEPS.map((s, i) => (
              <li key={s.short} aria-current={i === step ? 'step' : undefined} className="min-w-0">
                <span className={`block h-1.5 rounded-full transition-colors ${i <= step ? 'bg-primary' : 'bg-white/10'}`} />
                <span className={`mt-2 block text-xs font-semibold truncate ${i === step ? 'text-white' : i < step ? 'text-primary' : 'text-gray-400'}`}>
                  <span className="sr-only">Step {i + 1} of {STEPS.length}: </span>{s.short}
                  {i < step && <span className="sr-only"> (done)</span>}
                </span>
              </li>
            ))}
          </ol>

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div>
              <h1 ref={headingRef} tabIndex={-1} className="text-5xl text-white focus:outline-none">{current.title}</h1>
              <p className="mt-2 text-gray-300">{current.intro}</p>
            </div>

            {step === 0 && (
              <>
                {photoSection}
                {nameFields}
                {ageField}
              </>
            )}
            {step === 1 && (
              <>
                {instrumentChips}
                {genreChips}
              </>
            )}
            {step === 2 && (
              <>
                {interestChips}
                {bioField}
                {locationField}
              </>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => { setErrors({}); setStep(step - 1); }}
                  className="flex-1 min-h-12 py-3 font-bold text-white bg-dark border border-gray-500 rounded-lg hover:bg-white/5 transition-colors"
                >
                  Back
                </button>
              )}
              {primaryButton(last ? 'Start discovering' : 'Next', 'Setting you up…')}
            </div>
            {last && (
              <p className="text-sm text-gray-400 text-center">Everything on this step is optional. You can change any of it later from your profile.</p>
            )}
          </form>
        </div>
      </div>
    );
  }

  // ---- Returning users: everything on one page ----

  return (
    <div className="min-h-dvh bg-dark p-4 sm:p-8">
      <div className="max-w-2xl mx-auto bg-dark-light rounded-2xl p-5 sm:p-8 shadow-xl border border-white/10">
        <h1 className="text-4xl mb-6 text-white">Edit profile</h1>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {photoSection}
          {nameFields}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            {ageField}
            {locationField}
          </div>
          {bioField}
          {instrumentChips}
          {genreChips}
          {interestChips}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex-1 min-h-12 py-3 font-bold text-white bg-dark border border-gray-500 rounded-lg hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            {primaryButton('Save profile', 'Saving…')}
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileSetup;
