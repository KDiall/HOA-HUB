"use client"

import { useState, useCallback, useRef } from "react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Heart, Sparkles } from "lucide-react"

const SUPER_ADMIN_EMAIL = "admin@hoahub.com"

export default function LoginForm() {
  const searchParams = useSearchParams()
  const [error, setError] = useState("")
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const handleAdminDot = useCallback(() => {
    if (emailRef.current) {
      emailRef.current.value = SUPER_ADMIN_EMAIL
      emailRef.current.dispatchEvent(new Event("input", { bubbles: true }))
    }
    passwordRef.current?.focus()
  }, [])

  const handleLogin = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    const res = await fetch("/api/admin/login", {
      method: "POST",
      body: new FormData(e.currentTarget),
    })
    if (res.ok) {
      const redirect = searchParams.get("redirect") || "/dashboard"
      window.location.href = redirect
    } else {
      const data = await res.json().catch(() => ({}))
      setError(data.error || "Invalid credentials")
    }
  }, [searchParams])

  return (
    <div className="min-h-screen flex">
      {/* Left: Hero panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-hero-gradient relative overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute -top-20 -left-20 w-96 h-96 rounded-full bg-rose-300 blur-3xl" />
          <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full bg-amber-200 blur-3xl" />
          <div className="absolute top-1/3 right-1/4 w-64 h-64 rounded-full bg-pink-200 blur-3xl" />
        </div>

        <div className="relative z-10 flex flex-col justify-between p-16 text-[#3D2C3D]">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpeg" alt="HOA Logo" className="w-12 h-12 rounded-2xl object-cover shadow-soft" />
            <div>
              <p className="font-serif text-2xl font-semibold tracking-tight">HOA Wellness</p>
              <p className="text-sm text-[#5D4D5D]">Her-Berty Programme</p>
            </div>
          </div>

          <div className="space-y-6 max-w-md">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/50 backdrop-blur-sm text-xs font-medium text-[#B8576B]">
              <Sparkles className="w-3.5 h-3.5" />
              Empowering women, one chapter at a time
            </div>
            <h1 className="text-5xl font-serif font-medium leading-tight tracking-tight">
              Welcome to your <span className="text-gradient-rose italic">wellness HQ</span>.
            </h1>
            <p className="text-lg text-[#5D4D5D] leading-relaxed">
              Manage Her-Berty book sales, finances and team operations — all in one beautifully crafted space.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#5D4D5D]">
            <Heart className="w-4 h-4 text-[#B8576B] fill-[#B8576B]/20" strokeWidth={1.5} />
            <span>Made with care for the HOA team.</span>
          </div>
        </div>
      </div>

      {/* Right: Sign-in panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-background relative">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpeg" alt="HOA Logo" className="w-11 h-11 rounded-2xl object-cover" />
            <div>
              <p className="font-serif text-xl font-semibold">HOA Wellness</p>
              <p className="text-xs text-muted-foreground">Her-Berty Programme</p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-4xl font-serif font-medium tracking-tight">
              Sign in to continue
            </h2>
            <p className="text-muted-foreground">
              Pick up where you left off. Your team is waiting.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                {error}
              </div>
            )}
            <Input
              ref={emailRef}
              name="email"
              type="email"
              placeholder="Email"
              required
              className="h-12"
            />
            <Input
              ref={passwordRef}
              name="password"
              type="password"
              placeholder="Password"
              required
              className="h-12"
            />
            <Button type="submit" size="lg" className="w-full h-12 text-base shadow-soft">
              Sign in
            </Button>
          </form>

          <div className="pt-6 border-t border-border">
            <p className="text-xs text-center text-muted-foreground leading-relaxed">
              This is an invite-only system. <br />
              Reach out to your administrator if you need access.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAdminDot}
          className="absolute bottom-4 right-4 w-2 h-2 rounded-full bg-muted-foreground/30 hover:bg-primary/50 transition-colors cursor-pointer"
          aria-label="Admin login"
        />
      </div>
    </div>
  )
}
