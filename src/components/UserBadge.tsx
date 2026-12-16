interface UserBadgeProps {
  name: string
}

export function UserBadge({ name }: UserBadgeProps) {
  return (
    <div className="user-badge">
      <span className="user-badge__label">Usuario</span>
      <p className="user-badge__name">{name}</p>
    </div>
  )
}
