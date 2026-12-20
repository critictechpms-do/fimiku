
'use client';

import React, { useState } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Send,
  CheckCircle2,
  MessageSquare,
} from 'lucide-react';
import { api } from '@/lib/api';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError('');

    try {
      await api.post('/contact/', formData);

      setSubmitted(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
      });
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
        'Unable to send your message right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 2xl:px-10 py-10 space-y-10 bg-fimiku-softLavender pb-20">

      {/* 1. Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-fimiku-lightBorder shadow-card space-y-6 transition-all duration-500 hover:shadow-floating hover:-translate-y-1">

        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold text-fimiku-darkText flex items-center gap-2">
            <Phone className="w-8 h-8 text-fimiku-cta transition-transform duration-500 hover:rotate-12 hover:scale-110" />
            Get in Touch
          </h1>

          <p className="text-xs sm:text-sm text-fimiku-secondaryText leading-relaxed">
            Have a question about a toy, an order, or just want to say hi? We&apos;re here to help! Fill out the form or reach us via our contact details below.
          </p>
        </div>

        {/* Contact Info Cards */}
        <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-fimiku-lightBorder">

          {/* Store Location */}
          <div className="p-4 rounded-2xl bg-fimiku-softLavender border border-fimiku-lightBorder space-y-1 text-center sm:text-left transition-all duration-300 hover:-translate-y-2 hover:shadow-lg hover:border-fimiku-lightPurple/60">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-500 mx-auto sm:mx-0 transition-all duration-500 hover:scale-110 hover:rotate-12 hover:shadow-md">
              <MapPin className="w-4 h-4 transition-transform duration-300 hover:scale-110" />
            </div>

            <h3 className="font-bold text-xs text-fimiku-darkText pt-1">
              Our Store
            </h3>

            <p className="text-[11px] text-fimiku-secondaryText leading-relaxed">
              No. 7, Plot No. 74,<br />
              Sri Parthasarathy Nagar,<br />
              Vilangadupakkam Village,<br />
              Chennai - 600052,<br />
              Tamil Nadu, India.
            </p>
          </div>

          {/* Email Us */}
          <div className="p-4 rounded-2xl bg-fimiku-softLavender border border-fimiku-lightBorder space-y-1 text-center sm:text-left transition-all duration-300 hover:-translate-y-2 hover:shadow-lg hover:border-fimiku-lightPurple/60">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-500 mx-auto sm:mx-0 transition-all duration-500 hover:scale-110 hover:rotate-12 hover:shadow-md">
              <Mail className="w-4 h-4 transition-transform duration-300 hover:scale-110" />
            </div>

            <h3 className="font-bold text-xs text-fimiku-darkText pt-1">
              Email Us
            </h3>

            <a
              href="mailto:info@fimiku.com"
              className="text-[11px] text-fimiku-secondaryText hover:text-fimiku-primary transition"
            >
              info@fimiku.com
            </a>
          </div>

          {/* Call Us */}
          <div className="p-4 rounded-2xl bg-fimiku-softLavender border border-fimiku-lightBorder space-y-1 text-center sm:text-left transition-all duration-300 hover:-translate-y-2 hover:shadow-lg hover:border-fimiku-lightPurple/60">
            <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-fimiku-cta mx-auto sm:mx-0 transition-all duration-500 hover:scale-110 hover:rotate-12 hover:shadow-md">
              <Phone className="w-4 h-4 transition-transform duration-300 hover:scale-110" />
            </div>

            <h3 className="font-bold text-xs text-fimiku-darkText pt-1">
              Call Us
            </h3>

            <a
              href="tel:+919944391984"
              className="text-[11px] text-fimiku-secondaryText hover:text-fimiku-primary transition"
            >
              +91 99443 91984
            </a>

            <p className="text-[10px] text-fimiku-grayText">
              (Mon - Sat, 9 AM - 6 PM)
            </p>
          </div>
        </div>
      </div>

      {/* 2. Message Form Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-fimiku-lightBorder shadow-card space-y-6 transition-all duration-500 hover:shadow-floating hover:-translate-y-1">

        <h2 className="text-xl sm:text-2xl font-bold text-fimiku-darkText flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-fimiku-cta transition-transform duration-300 hover:scale-110 hover:rotate-6" />
          Send a Message
        </h2>

        {submitted ? (
          <div className="p-6 rounded-2xl bg-fimiku-softGreen border border-emerald-300 text-center space-y-2 animate-fade-in transition-all duration-300 hover:shadow-md">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto animate-bounce" />

            <h3 className="font-bold text-emerald-900 text-base">
              Message Sent Successfully!
            </h3>

            <p className="text-xs text-emerald-800">
              Thank you for contacting Fimiku. Our gentle care support team will get back to you within 24 hours.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-fimiku-darkText">
                  Your Name
                </label>

                <input
                  type="text"
                  required
                  maxLength={150}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="John Doe"
                  className="w-full px-4 py-3 rounded-2xl bg-fimiku-softLavender border border-fimiku-lightBorder focus:outline-none focus:border-fimiku-primary focus:ring-2 focus:ring-fimiku-primary/10 text-fimiku-darkText transition-all duration-300"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-fimiku-darkText">
                  Email Address
                </label>

                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="john@example.com"
                  className="w-full px-4 py-3 rounded-2xl bg-fimiku-softLavender border border-fimiku-lightBorder focus:outline-none focus:border-fimiku-primary focus:ring-2 focus:ring-fimiku-primary/10 text-fimiku-darkText transition-all duration-300"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold text-fimiku-darkText">
                  Phone Number
                </label>

                <input
                  type="tel"
                  maxLength={25}
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="+91 99443 91984"
                  className="w-full px-4 py-3 rounded-2xl bg-fimiku-softLavender border border-fimiku-lightBorder focus:outline-none focus:border-fimiku-primary focus:ring-2 focus:ring-fimiku-primary/10 text-fimiku-darkText transition-all duration-300"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-fimiku-darkText">
                  Subject
                </label>

                <input
                  type="text"
                  required
                  maxLength={220}
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  placeholder="Order Inquiry / Product Question"
                  className="w-full px-4 py-3 rounded-2xl bg-fimiku-softLavender border border-fimiku-lightBorder focus:outline-none focus:border-fimiku-primary focus:ring-2 focus:ring-fimiku-primary/10 text-fimiku-darkText transition-all duration-300"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-fimiku-darkText">
                Message
              </label>

              <textarea
                rows={4}
                required
                maxLength={5000}
                value={formData.message}
                onChange={(e) =>
                  setFormData({ ...formData, message: e.target.value })
                }
                placeholder="How can we help you and your little one today?"
                className="w-full px-4 py-3 rounded-2xl bg-fimiku-softLavender border border-fimiku-lightBorder focus:outline-none focus:border-fimiku-primary focus:ring-2 focus:ring-fimiku-primary/10 text-fimiku-darkText resize-none transition-all duration-300"
              ></textarea>
            </div>

            {error && (
              <p className="text-red-600 text-xs" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-8 py-3.5 bg-fimiku-cta hover:bg-fimiku-primary disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-full transition-all duration-300 shadow-md flex items-center justify-center gap-2 hover:-translate-y-1 hover:shadow-lg active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fimiku-cta focus-visible:ring-offset-2"
            >
              {loading ? 'Sending...' : 'Send Message'}
              <Send className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5" />
            </button>
          </form>
        )}
      </div>

    </div>
  );
}
