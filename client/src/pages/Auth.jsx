import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Layers3, ShieldCheck, TrendingUp } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../context/AuthContext';
import { Brand } from '../components/Layout';
import { Field, Loading } from '../components/common';
import { errorMessage } from '../services/api';

const base = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters').max(72)
});
const registration = base
  .extend({
    name: z.string().trim().min(2, 'Enter your full name').max(100),
    confirm: z.string(),
    registrationCode: z.string().max(200).optional()
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords must match' });
export default function Auth({ mode }) {
  const isRegister = mode === 'register';
  const { user, loading, authenticate } = useAuth();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(isRegister ? registration : base) });
  if (loading) return <Loading />;
  if (user) return <Navigate to="/dashboard" replace />;
  async function submit(values) {
    setError('');
    try {
      const { confirm: _confirm, ...payload } = values;
      await authenticate(mode, payload);
      navigate('/dashboard');
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Brand />
        <div className="story-content">
          <div className="story-icon">
            <Layers3 size={34} />
          </div>
          <h1>Inventory clarity, from stockroom to storefront.</h1>
          <p>
            Manage products, track every movement, and keep your team informed in one workspace.
          </p>
          <div className="story-feature">
            <TrendingUp size={19} /> Live inventory insights
          </div>
          <div className="story-feature">
            <ShieldCheck size={19} /> Secure team access
          </div>
        </div>
        <small>StockPilot · Inventory workspace</small>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-form">
          <div className="auth-mobile-brand">
            <Brand />
          </div>
          <div className="eyebrow">Account access</div>
          <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            {isRegister
              ? 'Set up your inventory workspace access.'
              : 'Sign in to your inventory workspace.'}
          </p>
          <form onSubmit={handleSubmit(submit)} className="form-stack">
            {isRegister && (
              <Field label="Full name" error={errors.name?.message}>
                <input {...register('name')} autoComplete="name" />
              </Field>
            )}
            <Field label="Email address" error={errors.email?.message}>
              <input type="email" {...register('email')} autoComplete="email" />
            </Field>
            <Field label="Password" error={errors.password?.message}>
              <span className="password-input">
                <input
                  type={visible ? 'text' : 'password'}
                  {...register('password')}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                />
                <button
                  type="button"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </Field>
            {isRegister && (
              <Field label="Confirm password" error={errors.confirm?.message}>
                <input
                  type={visible ? 'text' : 'password'}
                  {...register('confirm')}
                  autoComplete="new-password"
                />
              </Field>
            )}
            {isRegister && (
              <Field label="Workspace code (if required)" error={errors.registrationCode?.message}>
                <input type="password" {...register('registrationCode')} autoComplete="off" />
              </Field>
            )}
            {error && (
              <div role="alert" className="inline-error">
                {error}
              </div>
            )}
            <button className="button primary" disabled={isSubmitting}>
              {isSubmitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to StockPilot?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
