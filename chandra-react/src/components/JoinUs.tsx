import React, { useState } from 'react';
import { useToast } from '../context/ToastContext';

const JoinUs: React.FC = () => {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast('Subscribed to Golden Insider!', 'success');
    setEmail('');
    setGender('');
  };

  return (
    <section className="bg-emerald-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="bg-gradient-to-b from-emerald-600 via-emerald-200 to-emerald-50 rounded-2xl shadow-lg p-8 border border-emerald-200">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="text-center lg:text-left flex-1">
              <h2 className="text-2xl font-bold text-emerald-900 mb-2">Join Golden Insider</h2>
              <p className="text-lg text-emerald-800/80">
                To discover enticing deals, latest arrivals, &amp; more
              </p>
            </div>

            <div className="flex-1 w-full max-w-md">
              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter Email"
                  className="w-full px-4 py-3 rounded-xl bg-emerald-50 text-emerald-900 placeholder-emerald-500 border border-emerald-200 text-base focus:outline-none focus:border-emerald-500 shadow-sm"
                />
                <button
                  type="submit"
                  className="w-full px-4 py-3 bg-emerald-600 text-white text-base font-semibold rounded-xl hover:bg-emerald-500 transition shadow-md"
                >
                  Submit
                </button>
                <div className="flex justify-between gap-4 text-emerald-800 text-sm">
                  {['female', 'male', 'other'].map((g) => (
                    <label key={g} className="flex items-center gap-2 cursor-pointer capitalize">
                      <input
                        type="radio"
                        name="insider_gender"
                        value={g}
                        checked={gender === g}
                        onChange={() => setGender(g)}
                        className="w-4 h-4 text-emerald-600"
                      />
                      <span>{g}</span>
                    </label>
                  ))}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default JoinUs;
