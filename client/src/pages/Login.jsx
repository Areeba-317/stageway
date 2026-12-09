import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Input from '../components/Input'
import PasswordInput from '../components/PasswordInput'
import Button from '../components/Button'
import { login } from '../services/api'
import { takeReturnPath, takeSessionEnded, useAuth } from '../context/AuthContext'
import './Auth.css'
import { UserPlus } from 'lucide-react'
import { useToast } from '../components/Toast'

export default function Login() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { signIn } = useAuth()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [touched, setTouched] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const toast = useToast()
  const verifiedShown = useRef(false)

  // Sent here because the login ran out (token expired after 7 days): say so once
  const endedShown = useRef(false)
  useEffect(() => {
    if (endedShown.current) return
    endedShown.current = true
    if (takeSessionEnded()) toast.error('Your session ended. Please log in again.')
  }, [])

  // Coming from the OTP page: show "Email verified" once as a toast, then clear it
  useEffect(() => {
    if (!state?.verified || verifiedShown.current) return
    verifiedShown.current = true
    toast.success('Email verified. Please log in.')
    navigate('/login', { replace: true })
  }, [])

  const errors = {}
  if (!form.identifier.trim()) errors.identifier = 'Enter your email or phone number'
  if (!form.password) errors.password = 'Enter your password'
  const show = (f) => (touched[f] ? errors[f] : '')
  const blur = (f) => () => setTouched((t) => ({ ...t, [f]: true }))
  const update = (f) => (e) => setForm((p) => ({ ...p, [f]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    setTouched({ identifier: true, password: true })
    if (Object.keys(errors).length) return

    setLoading(true)
    try {
      const result = await login({
        identifier: form.identifier.trim(),
        password: form.password,
      })
      signIn(result.token, result.user)
      // Back to the page they were on before the session ended, if it belongs to this role
      const back = takeReturnPath()
      const home = `/${result.user.role}`
      navigate(back && back.startsWith(home) ? back : home, { replace: true })
    } catch (err) {
      const data = err.response?.data
      if (err.response?.status === 403 && data?.userId) {
        navigate('/verify-otp', {
          state: {
            userId: data.userId,
            email: form.identifier.includes('@') ? form.identifier.trim() : '',
            autoSend: true,
          },
        })
        return
      }
      setServerError(data?.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      headingLine1="Welcome back."
      headingLine2="The stage is set."
      urdu="اردو تھیٹر اور مزاحیہ ڈراموں کا سب سے بڑا نیٹ ورک"
      bullets={[
        'Pick up where you left off.',
        'Browse upcoming comedy and drama roles.',
        'Keep your portfolio up to date.',
      ]}
      headerLink={<Button variant="secondary" size="sm" icon={UserPlus} to="/signup">Create account</Button>}
    >
      <h1 className="signup-title">Log in to your account</h1>
      <p className="auth-sub">Enter your details to continue.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Email or phone number"
          placeholder="you@example.com"
          autoComplete="username"
          value={form.identifier}
          onChange={update('identifier')}
          onBlur={blur('identifier')}
          error={show('identifier')}
        />

        <PasswordInput
          label="Password"
          placeholder="Enter password"
          autoComplete="current-password"
          value={form.password}
          onChange={update('password')}
          onBlur={blur('password')}
          error={show('password')}
        />

        {serverError ? <p className="notice notice-error" role="alert">{serverError}</p> : null}

        <Button type="submit" fullWidth loading={loading}>
          Log in
        </Button>

        <p className="auth-links">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  )
}