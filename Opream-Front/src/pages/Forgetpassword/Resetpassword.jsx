import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import './ResetandState.css'
import { useI18n } from '../../useI18n'
import { apiRequest } from '../../services/apiClient'

const text = {
  en: {
    brand: 'Opream Web',
    tagline: 'Faculty Internship & Practicum Network',
    institutional: 'Institutional',
    env: 'Authorized Academic Environment',
    expiredTitle: 'Link Expired or Invalid',
    expiredBody: 'Request a new password reset link and use it within 60 minutes.',
    badge: 'Secure Password Reset',
    title: 'Set a New Password',
    subtitle: 'Choose a new password for your account.',
    provisionedId: 'Reset link',
    tokenProvided: 'Secure token provided',
    tokenMissing: 'Reset link token is missing',
    newPassword: 'New Password',
    newPasswordPlaceholder: 'Enter at least 12 characters',
    confirmPassword: 'Confirm Password',
    confirmPasswordPlaceholder: 'Re-enter your password',
    reqTitle: 'Password Requirements',
    reqLength: 'At least 12-128 characters',
    reqNumber: '1 number (0-9)',
    submit: 'Reset Password',
    returnLogin: 'Return to Login',
    mismatch: 'Passwords do not match.',
    requirementsErr: 'Please meet all password requirements first.',
    missingToken: 'This reset link is invalid. Request a new one.',
    resetDone: 'Your password has been updated. Sign in with your new password.',
    serviceError: 'The reset link is invalid or expired, or the reset service is unavailable.',
    submitting: 'Updating…',
    show: 'Show',
    hide: 'Hide',
  },
  ar: {
    brand: 'أوبريم ويب',
    tagline: 'شبكة التدريب الميداني لأعضاء هيئة التدريس',
    institutional: 'مؤسسي',
    env: 'بيئة أكاديمية معتمدة',
    expiredTitle: 'الرابط منتهي الصلاحية أو غير صالح',
    expiredBody: 'اطلب رابطاً جديداً لإعادة تعيين كلمة المرور واستخدمه خلال 60 دقيقة.',
    badge: 'إعادة تعيين آمنة لكلمة المرور',
    title: 'تعيين كلمة مرور جديدة',
    subtitle: 'اختر كلمة مرور جديدة لحسابك.',
    provisionedId: 'رابط إعادة التعيين',
    tokenProvided: 'تم توفير الرمز الآمن',
    tokenMissing: 'رمز رابط إعادة التعيين غير موجود',
    newPassword: 'كلمة المرور الجديدة',
    newPasswordPlaceholder: 'أدخل 12 حرفاً على الأقل',
    confirmPassword: 'تأكيد كلمة المرور',
    confirmPasswordPlaceholder: 'أعد إدخال كلمة المرور',
    reqTitle: 'شروط كلمة المرور',
    reqLength: 'من 12 إلى 128 حرفاً',
    reqNumber: 'رقم واحد على الأقل (0-9)',
    submit: 'إعادة تعيين كلمة المرور',
    returnLogin: 'العودة لتسجيل الدخول',
    mismatch: 'كلمتا المرور غير متطابقتين.',
    requirementsErr: 'يرجى استيفاء جميع شروط كلمة المرور أولاً.',
    missingToken: 'رابط إعادة التعيين غير صالح. اطلب رابطاً جديداً.',
    resetDone: 'تم تحديث كلمة المرور. سجل الدخول باستخدام كلمة المرور الجديدة.',
    serviceError: 'الرابط غير صالح أو منتهي الصلاحية، أو أن خدمة التعيين غير متاحة.',
    submitting: 'جارٍ التحديث…',
    show: 'إظهار',
    hide: 'إخفاء',
  },
}

const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

const CapIcon = () => (
  <svg {...svgProps} width="27" height="27">
    <path d="M12 3 3 8l9 5 9-5-9-5Z" />
    <path d="M7 10.5V15c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5" />
  </svg>
)

const ShieldCheckIcon = () => (
  <svg {...svgProps} width="24" height="24">
    <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
)

const WarningIcon = () => (
  <svg {...svgProps} width="20" height="20">
    <path d="M10.3 3.9 1.8 18.5a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v4M12 17h.01" />
  </svg>
)

const IdBadgeIcon = () => (
  <svg {...svgProps} width="20" height="20">
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="11" r="2" />
    <path d="M6 16c.8-1.3 2-2 3-2s2.2.7 3 2M14 9h4M14 13h4" />
  </svg>
)

const LockIcon = () => (
  <svg {...svgProps} width="17" height="17">
    <rect x="4" y="11" width="16" height="9" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)

const EyeIcon = ({ open }) => (
  <svg {...svgProps} width="18" height="18">
    {open ? (
      <>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ) : (
      <>
        <path d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.4 0-10-7-10-7a18.2 18.2 0 0 1 5.1-5.9" />
        <path d="M9.9 4.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a18.5 18.5 0 0 1-2.1 3.2" />
        <path d="M3 3l18 18" />
      </>
    )}
  </svg>
)

const ArrowLeftIcon = () => (
  <svg {...svgProps} width="18" height="18">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
)

export default function ResetPassword() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { language, setLanguage } = useI18n()
  const lang = language === 'ar' ? 'ar' : 'en'
  const t = text[lang]

  const state = location.state || {}
  const [token] = useState(() => searchParams.get('token') || '')
  useEffect(() => {
    if (token) window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [token])
  const tokenLabel = token ? t.tokenProvided : t.tokenMissing
  const isExpired = Boolean(state.expired || searchParams.get('expired') === 'true')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [theme, setTheme] = useState(() => localStorage.getItem('opream_theme') || 'light')
  const isDark = theme === 'dark'

  useEffect(() => {
    localStorage.setItem('opream_theme', theme)
  }, [theme])

  const hasValidLength = password.length >= 12 && password.length <= 128
  const hasNumber = /[0-9]/.test(password)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!token) {
      setError(t.missingToken)
      return
    }
    if (!hasValidLength || !hasNumber) {
      setError(t.requirementsErr)
      return
    }

    if (password !== confirmPassword) {
      setError(t.mismatch)
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      })
      setSuccessMessage(t.resetDone)
    } catch {
      setError(t.serviceError)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={`forgot-page${isDark ? ' is-dark' : ''}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="forgot-header">
        <div className="brand">
          <div className="brand-logo"><CapIcon /></div>
          <div>
            <div className="brand-name">
              {t.brand}
              <span className="chip">{t.institutional}</span>
            </div>
            <div className="brand-tagline">{t.tagline}</div>
          </div>
        </div>

        <div className="header-end">
          <span className="env-label"><ShieldCheckIcon />{t.env}</span>
          <div className="lang-switch">
            <button
              type="button"
              className={lang === 'en' ? 'active' : ''}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={lang === 'ar' ? 'active' : ''}
              onClick={() => setLanguage('ar')}
            >
              العربية
            </button>
          </div>
          <button
            type="button"
            className="theme-switch"
            aria-label={isDark ? (lang === 'ar' ? 'التبديل إلى الوضع الفاتح' : 'Switch to light theme') : (lang === 'ar' ? 'التبديل إلى الوضع الداكن' : 'Switch to dark theme')}
            onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
          >
            {isDark ? '☀' : '☾'}
          </button>
        </div>
      </header>

      <main className="reset-main">
        {isExpired && (
          <div className="reset-alert" role="alert">
            <span className="reset-alert-icon"><WarningIcon /></span>
            <div>
              <div className="reset-alert-title">{t.expiredTitle}</div>
              <p className="reset-alert-body">{t.expiredBody}</p>
            </div>
          </div>
        )}

        <form className="reset-card" onSubmit={handleSubmit} noValidate>
          <div className="reset-badge">
            <ShieldCheckIcon />
            <span>{t.badge}</span>
          </div>

          <h1 className="reset-title">{t.title}</h1>
          <p className="reset-subtitle">{t.subtitle}</p>

          <div className="provisioned-box">
            <div className="provisioned-left">
              <span className="provisioned-icon"><IdBadgeIcon /></span>
              <div>
                <div className="provisioned-label">{t.provisionedId}</div>
                <div className="provisioned-value">{tokenLabel}</div>
              </div>
            </div>
          </div>

          <label htmlFor="new-password" className="reset-label">{t.newPassword}</label>
          <div className="reset-field">
            <span className="reset-field-icon"><LockIcon /></span>
            <input
              id="new-password"
              type={showPassword ? 'text' : 'password'}
              placeholder={t.newPasswordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="eye-btn"
              aria-label={showPassword ? t.hide : t.show}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>

          <label htmlFor="confirm-password" className="reset-label">{t.confirmPassword}</label>
          <div className="reset-field">
            <span className="reset-field-icon"><LockIcon /></span>
            <input
              id="confirm-password"
              type={showConfirm ? 'text' : 'password'}
              placeholder={t.confirmPasswordPlaceholder}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button
              type="button"
              className="eye-btn"
              aria-label={showConfirm ? t.hide : t.show}
              onClick={() => setShowConfirm((prev) => !prev)}
            >
              <EyeIcon open={showConfirm} />
            </button>
          </div>

          <div className="requirements-box">
            <div className="requirements-title">{t.reqTitle}</div>
            <div className={`req-item ${hasValidLength ? 'met' : ''}`}>
              <span className="req-dot" />
              <span>{t.reqLength}</span>
            </div>
            <div className={`req-item ${hasNumber ? 'met' : ''}`}>
              <span className="req-dot" />
              <span>{t.reqNumber}</span>
            </div>
          </div>

          {error && <p className="reset-error">{error}</p>}
          {successMessage && <p className="reset-success" role="status">{successMessage}</p>}

          <button type="submit" className="reset-submit" disabled={submitting || Boolean(successMessage)}>{submitting ? t.submitting : t.submit}</button>

          <button type="button" className="reset-return" onClick={() => navigate('/login')}>
            <ArrowLeftIcon />
            <span>{t.returnLogin}</span>
          </button>
        </form>
      </main>
    </div>
  )
}