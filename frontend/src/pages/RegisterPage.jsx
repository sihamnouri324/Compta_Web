import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import { UserPlus, Eye, EyeOff } from 'lucide-react'

export default function RegisterPage() {
  const { register: authRegister } = useAuthStore()
  const navigate = useNavigate()
  const [showPw, setShowPw] = useState(false)

  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm()
  const password = watch('password')

  const onSubmit = async (data) => {
    const result = await authRegister(data)
    if (result.success) {
      toast.success('Compte créé avec succès !')
      navigate('/dashboard')
    } else {
      if (result.errors) {
        Object.entries(result.errors).forEach(([field, messages]) => {
          setError(field, { message: messages[0] })
        })
      } else {
        toast.error(result.message || 'Erreur lors de l\'inscription')
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
         style={{ background: 'var(--surface-2)' }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl text-white text-2xl font-bold mb-4"
               style={{ background: 'var(--primary)' }}>C</div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text)' }}>
            Créer un compte
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Commencez à gérer votre comptabilité
          </p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Nom complet</label>
              <input
                {...register('name', { required: 'Nom requis', minLength: { value: 2, message: 'Minimum 2 caractères' } })}
                className={`form-input ${errors.name ? 'error' : ''}`}
                placeholder="Jean Dupont"
              />
              {errors.name && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Email</label>
              <input
                type="email"
                {...register('email', {
                  required: 'Email requis',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Email invalide' }
                })}
                className={`form-input ${errors.email ? 'error' : ''}`}
                placeholder="votre@email.com"
              />
              {errors.email && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Mot de passe</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  {...register('password', {
                    required: 'Mot de passe requis',
                    minLength: { value: 8, message: 'Minimum 8 caractères' }
                  })}
                  className={`form-input pr-10 ${errors.password ? 'error' : ''}`}
                  placeholder="Minimum 8 caractères"
                />
                <button type="button" onClick={() => setShowPw(s => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Confirmer le mot de passe</label>
              <input
                type={showPw ? 'text' : 'password'}
                {...register('password_confirmation', {
                  required: 'Confirmation requise',
                  validate: v => v === password || 'Les mots de passe ne correspondent pas'
                })}
                className={`form-input ${errors.password_confirmation ? 'error' : ''}`}
                placeholder="Répétez le mot de passe"
              />
              {errors.password_confirmation && (
                <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{errors.password_confirmation.message}</p>
              )}
            </div>

            <button type="submit" className="btn btn-primary w-full mt-2" disabled={isSubmitting}>
              <UserPlus size={16} />
              {isSubmitting ? 'Création...' : 'Créer mon compte'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm mt-4" style={{ color: 'var(--text-muted)' }}>
          Déjà un compte ?{' '}
          <Link to="/login" style={{ color: 'var(--primary)' }} className="font-medium">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  )
}
