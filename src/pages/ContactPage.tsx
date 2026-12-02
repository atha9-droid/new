import React, { useState } from 'react';
import { Mail, MapPin, ShieldCheck, CheckCircle2, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ ok: boolean; id: string; message: string }>('/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSubmittedId(res.id);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="border-b border-[#262635] pb-8 space-y-3">
        <p className="text-[13px] uppercase tracking-[0.2em] text-[#A78BFA] font-semibold">
          Get in Touch
        </p>
        <h1 className="font-display text-[32px] sm:text-[44px] font-bold text-white tracking-tight leading-tight">
          Contact ZanFest
        </h1>
        <p className="text-base text-[#9CA3AF] max-w-2xl leading-relaxed">
          Report a broken Amazon India or Flipkart listing, suggest a new hardware model for the
          Indian catalogue, or reach our team regarding feedback.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-[#101016] border border-[#262635] rounded-2xl p-7 sm:p-9">
          {submittedId ? (
            <div className="py-10 text-center space-y-5">
              <CheckCircle2 className="w-12 h-12 text-[#10B981] mx-auto" />
              <h2 className="font-display text-2xl font-bold text-white">Message Received</h2>
              <p className="text-base text-[#CBD5E1] max-w-md mx-auto leading-relaxed">
                Thank you for contacting ZanFest. Your inquiry has been logged under reference{' '}
                <span className="font-mono text-[#60A5FA]">{submittedId}</span>.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedId(null)}
                className="px-6 py-3 rounded-xl border border-[#262635] text-[15px] font-semibold text-white hover:border-[#7C3AED] cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#D1D5DB] mb-2">Your Name</label>
                  <input
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full px-4 py-3 rounded-xl bg-[#07070A] border border-[#262635] text-white text-[15px] focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#D1D5DB] mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#07070A] border border-[#262635] text-white text-[15px] focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#D1D5DB] mb-2">Subject</label>
                <input
                  required
                  minLength={3}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Report listing discrepancy or suggest a laptop model"
                  className="w-full px-4 py-3 rounded-xl bg-[#07070A] border border-[#262635] text-white text-[15px] focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#D1D5DB] mb-2">Message</label>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share product model numbers, budget questions, or retailer link issues..."
                  className="w-full px-4 py-3 rounded-xl bg-[#07070A] border border-[#262635] text-white text-[15px] focus:outline-none focus:border-[#7C3AED] resize-y"
                />
              </div>

              {error && <p className="text-sm text-[#EF4444]">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] text-white text-[15px] font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#101016] border border-[#262635] rounded-2xl p-7 space-y-6">
            <h2 className="font-display text-xl font-bold text-white">Direct Channels</h2>
            <div className="space-y-5 text-[15px] text-[#CBD5E1]">
              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-[#A78BFA] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-white">Editorial &amp; Support</p>
                  <p className="text-sm text-[#9CA3AF]">support@zanfest.in</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#60A5FA] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-white">Market Focus</p>
                  <p className="text-sm text-[#9CA3AF]">
                    India (INR ₹) — Bengaluru &amp; Pan-India Retail Tracking
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <ShieldCheck className="w-5 h-5 text-[#10B981] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-white">Data Integrity Reports</p>
                  <p className="text-sm text-[#9CA3AF] leading-relaxed">
                    Found an incorrect spec or mismatched variant? Send the exact model number and
                    our team will audit the SKU record.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
