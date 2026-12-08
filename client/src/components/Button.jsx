import { Link } from 'react-router-dom'
import './Button.css'

// variant: 'primary' (navy), 'secondary' (gold outline), 'ghost' (for dark backgrounds like the navbar)
// size: 'md' (48px, forms) or 'sm' (40px, headers and back buttons)
// icon: a lucide-react icon component, shown before the text
// to: give a route path and the button navigates like a link (rendered as <Link>)
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  to,
  loading = false,
  disabled = false,
  type = 'button',
  fullWidth = false,
  onClick,
  className = '',
  ...rest
}) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size === 'sm' ? 'btn-sm' : '',
    fullWidth ? 'btn-full' : '',
    loading ? 'btn-loading' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {loading ? (
        <span className="btn-spinner" aria-hidden="true" />
      ) : Icon ? (
        <Icon size={size === 'sm' ? 16 : 18} aria-hidden="true" />
      ) : null}
      <span>{loading ? 'Please wait...' : children}</span>
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes} onClick={onClick} {...rest}>
        {content}
      </Link>
    )
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      onClick={onClick}
      {...rest}
    >
      {content}
    </button>
  )
}