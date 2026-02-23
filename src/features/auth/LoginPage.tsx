import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import type { AuthUser } from '@/types'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Loader2, Truck, MapPin, Shield, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import logoSidebarLight from '@/assets/logo-sidebar-light.svg'
import logoSidebar from '@/assets/logo-sidebar.svg'

const schema = z.object({
  email: z.string().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
})

type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      let data: { message?: string; user?: AuthUser; token?: string }
      try {
        const text = await res.text()
        data = text.length ? (JSON.parse(text) as { message?: string; user?: AuthUser; token?: string }) : {}
      } catch {
        throw new Error('Sign-in failed. Please try again.')
      }
      if (!res.ok) throw Object.assign(new Error(data.message ?? 'Invalid credentials'), { status: res.status })
      return data as { user: AuthUser; token: string }
    },
    onSuccess: (data) => {
      setAuth(data.user, data.token)
      toast.success('Signed in')
      navigate(data.user.role === 'admin' ? '/admin' : '/driver')
    },
    onError: (err: Error & { status?: number }) => {
      const message = err.message ?? 'Login failed'
      if (err.status === 401) {
        form.setError('root', { message: 'Invalid email or password' })
      } else {
        form.setError('root', { message })
        toast.error(message)
      }
    },
  })

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      <div className="hidden lg:flex lg:w-[50%] xl:w-[54%] flex-col justify-between relative overflow-hidden bg-gradient-to-br from-slate-900 via-primary to-cyan-800 dark:from-slate-950 dark:via-primary/95 dark:to-cyan-900">
        <div className="absolute top-0 right-0 w-[70%] h-[60%] rounded-full bg-cyan-500/20 blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[50%] h-[50%] rounded-full bg-primary/30 blur-3xl translate-y-1/2 -translate-x-1/4" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />

        <div className="relative z-10 p-10 xl:p-14">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
              <Truck className="w-6 h-6 text-white" strokeWidth={2} />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">FleetTrack</span>
          </div>
        </div>

        <div className="relative z-10 px-10 xl:px-14 pb-4">
          <h1 className="text-3xl xl:text-[2.75rem] font-bold text-white tracking-tight leading-tight max-w-lg">
            Fleet management and delivery tracking that scales.
          </h1>
          <p className="mt-5 text-slate-300 text-lg max-w-md leading-relaxed">
            One platform for vehicles, drivers, and orders. Real-time visibility and control for your operations.
          </p>
          <ul className="mt-8 flex flex-wrap gap-4">
            {[
              { icon: MapPin, label: 'Live tracking' },
              { icon: Truck, label: 'Allocations & routes' },
              { icon: Shield, label: 'Secure access' },
            ].map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 px-4 py-2.5 text-white/95 text-sm font-medium"
              >
                <Icon className="w-4 h-4 text-cyan-300" strokeWidth={2} />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 px-10 xl:px-14 py-6 text-slate-400 text-sm">
          © FleetTrack Platform
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center min-h-screen p-6 sm:p-10 bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-[400px]">
          <div className="flex justify-center mb-10">
            <img
              src={logoSidebarLight}
              alt="FleetTrack"
              className="h-10 w-auto object-contain dark:hidden"
            />
            <img
              src={logoSidebar}
              alt="FleetTrack"
              className="h-10 w-auto object-contain hidden dark:block"
            />
          </div>

          <h2 className="text-2xl font-semibold text-foreground text-center tracking-tight">
            Welcome back
          </h2>
          <p className="text-muted-foreground text-center mt-2 mb-10">
            Sign in to your account to continue
          </p>

          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
                className="space-y-5"
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700 dark:text-slate-300">Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="you@company.com"
                          className="h-12 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700 dark:text-slate-300">Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          className="h-12 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {form.formState.errors.root && (
                  <p className="text-sm font-medium text-destructive">
                    {form.formState.errors.root.message}
                  </p>
                )}
                <Button
                  type="submit"
                  className="w-full h-12 rounded-xl font-semibold text-[15px] shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </Form>

            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
                Demo credentials
              </p>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 p-4 space-y-2.5">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Admin</span>
                  <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">admin@fleet.com</span>
                  <span className="text-xs text-slate-400 dark:text-slate-600">/</span>
                  <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">admin123</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Driver</span>
                  <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">john@fleet.com</span>
                  <span className="text-xs text-slate-400 dark:text-slate-600">or</span>
                  <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">jane@fleet.com</span>
                  <span className="text-xs text-slate-400 dark:text-slate-600">/</span>
                  <span className="text-xs text-slate-500 dark:text-slate-500 font-mono">driver123</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
