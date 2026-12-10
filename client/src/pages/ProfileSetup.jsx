import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';
import ChipGroup from '../components/ChipGroup';
import Field from '../components/Field';
import { INSTRUMENTS, GENRES, INTERESTS, MAX_PICKS, AGE_MIN, AGE_MAX, toList } from '../lib/taxonomy';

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
  const { user, refreshUser } = useAuth();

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
      setLocationStatus('This browser can\'t share your location.');
      return;
    }
    setLocationStatus('Finding you…');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lon: position.coords.longitude });
        setLocationStatus('Location updated.');
      },
      (error) => {
        setLocationStatus(
          error.code === error.PERMISSION_DENIED
            ? 'Location is blocked for this site. Allow it in your browser settings to use it.'
            : 'Couldn\'t get your location. Try again.'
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      const form = e.currentTarget;
      requestAnimationFrame(() => {
        const target = form.querySelector('[aria-invalid="true"]');
        if (!target) return;
        target.scrollIntoView({ block: 'center' });
        (target.matches('fieldset') ? target.querySelector('button') : target)?.focus({ preventScroll: true });
      });
      return;
    }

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
      toast.success('Profile saved');
      navigate('/profile');
    } catch (error) {
      console.error('Failed to update profile', error);
      toast.error(error.response?.data?.error || 'Your profile wasn\'t saved. Check your connection and try again.');
      setSaving(false);
    }
  };

  return (
    <div className="min-h-dvh bg-dark p-4 sm:p-8">
      <div className="max-w-2xl mx-auto bg-dark-light rounded-2xl p-5 sm:p-8 shadow-xl border border-white/10">
        <h1 className="text-4xl mb-6 text-white">Edit profile</h1>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Photo: a real button, with the camera badge always visible */}
          <div className="flex flex-col items-center mb-2">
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
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageChange}
              accept="image/*"
              className="hidden"
              tabIndex={-1}
            />
            <p className="text-gray-400 text-sm mt-3">{previewImage ? 'Tap the photo to change it' : 'Add a photo so people know who they\'re playing with'}</p>
          </div>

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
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
              hint={`${AGE_MIN} to ${AGE_MAX}`}
              onChange={(e) => { setAge(e.target.value); setErrors((p) => ({ ...p, age: undefined })); }}
            />
            <div>
              <span className="block text-sm font-medium text-gray-300 mb-1.5">Location</span>
              <button
                type="button"
                onClick={getLocation}
                aria-describedby="location-status"
                className="w-full min-h-11 px-4 py-2.5 bg-dark/60 border border-gray-500 rounded-lg hover:bg-white/5 text-white transition-colors"
              >
                {location.lat ? 'Update my location' : 'Use my location'}
              </button>
              <p id="location-status" role="status" className="mt-1.5 text-sm text-gray-400 min-h-5">
                {locationStatus || (location.lat ? 'Location saved.' : 'Used to show musicians near you.')}
              </p>
            </div>
          </div>

          <Field
            as="textarea"
            label="Bio"
            rows={5}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="What do you play, what are you after, where do you rehearse?"
            hint={`${bio.length} of 500 characters`}
            inputClassName="resize-y"
          />

          <ChipGroup
            legend="Instruments"
            options={INSTRUMENTS}
            selected={selectedInstruments}
            onToggle={toggleIn(setSelectedInstruments)}
            max={MAX_PICKS}
          />
          <ChipGroup
            legend="Genres"
            options={GENRES}
            selected={selectedGenres}
            onToggle={toggleIn(setSelectedGenres, 'genres')}
            tone="secondary"
            max={MAX_PICKS}
            error={errors.genres}
          />
          <ChipGroup
            legend="Interests"
            options={INTERESTS}
            selected={selectedInterests}
            onToggle={toggleIn(setSelectedInterests)}
            tone="accent"
            max={MAX_PICKS}
          />

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex-1 min-h-12 py-3 font-bold text-white bg-dark border border-gray-500 rounded-lg hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving || undefined}
              className="flex-1 min-h-12 py-3 font-bold bg-primary text-ink hover:bg-primary-hover rounded-lg transition-colors disabled:opacity-70 disabled:cursor-wait"
            >
              {saving ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileSetup;
