import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuthStore } from '../context/authStore'
import { authApi } from '../services/api'
import toast from 'react-hot-toast'
import { User, Lock, Shield } from 'lucide-react'

export default function ProfilePage() {
  const { user, refreshUser } = useAuthStore()
  const [tab, setTab] = useState('profile')

  const { register: rProfile, handleSubmit: hsProfile, formState: { errors: eProfile, isSubmitting: isPProfile } } = useForm({
    defaultValues: { name: user?.name, email: user?.email }
  })

  const { register: rPw, handleSubmit: hsPw, watch, reset: resetPw, formState: { errors: ePw, isSubmitting: isPPw } } = useForm()
  const newPw = watch('password')

  const onProfile = async (data) => {
    try {
      await authApi.updateProfile(data)
      await refreshUser()
      toast.success('Profil mis à jour')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    }
  }

  const onPassword = async (data) => {
    try {
      await authApi.changePassword(data)
      toast.success('Mot de passe modifié')
      resetPw()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    }
  }

  return (
    <div className="animate-fade-in max-w-2xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mon profil</h1>
          <p className="page-subtitle">Gérez vos informations et préférences</p>
        </div>
      </div>

      {/* User summary */}
      <div className="card mb-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold"
             style={{ background: 'var(--primary)' }}>
          {user?.name?.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-lg font-bold" style={{ color: 'var(--text)' }}>{user?.name}</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
          <div className="flex items-center gap-2 mt-1">
            <Shield size={12} style={{ color: 'var(--primary)' }} />
            <span className="text-xs font-medium capitalize" style={{ color: 'var(--primary)' }}>{user?.role}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 p-1 rounded-xl" style={{ background: 'var(--surface-2)' }}>
        {[
          { id: 'profile', icon: User, label: 'Informations' },
          { id: 'security', icon: Lock, label: 'Sécurité' },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
                  className="flex items-center gap-2 flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                  style={tab === t.id
                    ? { background: 'var(--surface)', color: 'var(--text)', boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }
                    : { color: 'var(--text-muted)' }
                  }>
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="card">
          <h2 className="font-semibold text-sm mb-4" style={{ color: 'var(--text)' }}>Informations personnelles</h2>
          <form onSubmit={hsProfile(onProfile)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Nom complet</label>
              <input
                {...rProfile('name', { required: 'Nom requis' })}
                className={`form-input ${eProfile.name ? 'error' : ''}`}
              />
              {eProfile.name && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{eProfile.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Adresse email</label>
              <input
                type="email"
                {...rProfile('email', { required: 'Email requis' })}
                className={`form-input ${eProfile.email ? 'error' : ''}`}
              />
              {eProfile.email && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{eProfile.email.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Rôle</label>
              <input value={user?.role} className="form-input" disabled
                     style={{ opacity: 0.6, cursor: 'not-allowed' }} />
            </div>
            <div className="flex justify-end">
              <button type="submit" className="btn btn-primary" disabled={isPProfile}>
                {isPProfile ? 'Enregistrement...' : 'Sauvegarder'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'security' && (
        <div className="card">
          <h2 className="font-semibold text-sm mb-4" style={{ color: 'var(--text)' }}>Changer le mot de passe</h2>
          <form onSubmit={hsPw(onPassword)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Mot de passe actuel</label>
              <input type="password" {...rPw('current_password', { required: 'Requis' })}
                     className={`form-input ${ePw.current_password ? 'error' : ''}`} />
              {ePw.current_password && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{ePw.current_password.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Nouveau mot de passe</label>
              <input type="password"
                     {...rPw('password', { required: 'Requis', minLength: { value: 8, message: 'Minimum 8 caractères' } })}
                     className={`form-input ${ePw.password ? 'error' : ''}`} />
              {ePw.password && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{ePw.password.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>Confirmer le nouveau mot de passe</label>
              <input type="password"
                     {...rPw('password_confirmation', {
                       required: 'Requis',
                       validate: v => v === newPw || 'Les mots de passe ne correspondent pas'
                     })}
                     className={`form-input ${ePw.password_confirmation ? 'error' : ''}`} />
              {ePw.password_confirmation && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{ePw.password_confirmation.message}</p>}
            </div>
            <div className="flex justify-end">
              <button type="submit" className="btn btn-primary" disabled={isPPw}>
                {isPPw ? 'Modification...' : 'Changer le mot de passe'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
