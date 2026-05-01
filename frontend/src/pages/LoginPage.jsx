import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import { Eye, EyeOff, LogIn } from 'lucide-react'

export default function LoginPage() {
  const { login } = useAuthStore()
  const navigate  = useNavigate()
  const [showPw, setShowPw] = useState(false)

  const { register, setValue, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm()

  const fillDemoCredentials = () => {
    setValue('email', 'admin@comptaweb.com')
    setValue('password', 'password')
  }

  const onSubmit = async (data) => {
    const result = await login(data)
    if (result.success) {
      toast.success('Connexion réussie !')
      navigate('/dashboard')
    } else {
      if (result.errors?.email) {
        setError('email', { message: result.errors.email[0] })
      } else if (result.errors?.password) {
        setError('password', { message: result.errors.password[0] })
      } else {
        toast.error(result.message || 'Identifiants incorrects')
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
         style={{ background: 'var(--surface-2)' }}>
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl text-white text-2xl font-bold mb-4"
               style={{ background: 'var(--primary)' }}>C</div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text)' }}>
            Bienvenue sur COMPTA<span style={{ color: 'var(--primary)' }}>Web</span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Connectez-vous à votre espace comptable</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Adresse email</label>
              <input
                type="email"
                {...register('email', {
                  required: 'Email requis',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Email invalide' }
                })}
                className={`form-input ${errors.email ? 'error' : ''}`}
                placeholder="votre@email.com"
                autoComplete="email"
              />
              {errors.email && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Mot de passe</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  {...register('password', { required: 'Mot de passe requis' })}
                  className={`form-input pr-10 ${errors.password ? 'error' : ''}`}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShowPw(s => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.password.message}</p>}
            </div>

            <button type="submit" className="btn btn-primary w-full mt-2" disabled={isSubmitting}>
              <LogIn size={16} />
              {isSubmitting ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          <div className="mt-4 p-3 rounded-lg text-xs" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text)' }}>Comptes de démonstration :</strong><br />
            Admin: admin@comptaweb.com / password<br />
            User: demo@comptaweb.com / password
            <div className="mt-2">
              <button type="button" className="text-sm font-medium" style={{ color: 'var(--primary)' }} onClick={fillDemoCredentials}>
                Remplir les identifiants de démo
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-sm mt-4" style={{ color: 'var(--text-muted)' }}>
          Pas encore de compte ?{' '}
          <Link to="/register" style={{ color: 'var(--primary)' }} className="font-medium">
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  )
}
