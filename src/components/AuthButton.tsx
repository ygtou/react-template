import type { ButtonProps } from 'antd'
import { Button } from 'antd'
import { hasPermission } from '@/utils/auth'

interface AuthButtonProps extends ButtonProps {
  perm: string | string[]
}

export function AuthButton({ perm, children, ...props }: AuthButtonProps) {
  if (!hasPermission(perm))
    return null
  return <Button {...props}>{children}</Button>
}
