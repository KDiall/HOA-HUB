import { LoginLink, RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components"
import { Button } from "@/components/ui/button"
import { Heart, Sparkles, Flower2 } from "lucide-react"

export default function LoginPage() {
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
            <div className="w-12 h-12 rounded-2xl bg-white/60 backdrop-blur-sm flex items-center justify-center shadow-soft">
              <Flower2 className="w-6 h-6 text-[#B8576B]" strokeWidth={1.5} />
            </div>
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
              Manage Her-Berty book sales, school outreach, finances and team operations — all in one beautifully crafted space.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#5D4D5D]">
            <Heart className="w-4 h-4 text-[#B8576B] fill-[#B8576B]/20" strokeWidth={1.5} />
            <span>Made with care for the HOA team.</span>
          </div>
        </div>
      </div>

      {/* Right: Sign-in panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-secondary flex items-center justify-center">
              <Flower2 className="w-5 h-5 text-primary" strokeWidth={1.5} />
            </div>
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

          <div className="space-y-3">
            <LoginLink postLoginRedirectURL="/dashboard" className="block">
              <Button size="lg" className="w-full h-12 text-base shadow-soft">
                Sign in
              </Button>
            </LoginLink>

            <RegisterLink postLoginRedirectURL="/dashboard" className="block">
              <Button variant="outline" size="lg" className="w-full h-12 text-base border-secondary bg-secondary/30 hover:bg-secondary/60">
                Create an account
              </Button>
            </RegisterLink>
          </div>

          <div className="pt-6 border-t border-border">
            <p className="text-xs text-center text-muted-foreground leading-relaxed">
              This is an invite-only system. <br />
              Reach out to your administrator if you need access.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
