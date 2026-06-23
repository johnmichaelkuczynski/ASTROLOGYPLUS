import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SiGoogle } from "react-icons/si";
import { Sparkles } from "lucide-react";

export default function AuthPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (user) {
    setLocation("/");
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex">
      <div className="flex-1 flex items-center justify-center p-8">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center space-y-2 pb-4">
            <div className="flex justify-center mb-2">
              <div className="bg-primary/10 rounded-full p-4">
                <Sparkles className="h-8 w-8 text-primary" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold">Personality Insights</CardTitle>
            <CardDescription className="text-base">
              Discover your unique personality through AI-powered assessments
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            <a href="/api/auth/google" className="block">
              <Button className="w-full h-12 text-base gap-3" size="lg">
                <SiGoogle className="h-5 w-5" />
                Sign in with Google
              </Button>
            </a>
            <p className="text-xs text-center text-muted-foreground px-4">
              By signing in, you agree to our terms of service. Your Google account information is used only for authentication.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="hidden lg:flex flex-1 bg-muted items-center justify-center p-8">
        <div className="max-w-lg space-y-6">
          <h1 className="text-4xl font-bold">Discover Your True Self</h1>
          <p className="text-lg text-muted-foreground">
            Take our AI-powered personality assessments — from Big Five to True Flame compatibility — and gain deep insights into your unique traits and relationships.
          </p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {["Big Five", "MBTI", "Enneagram", "True Flame", "Astrological", "DISC"].map((test) => (
              <div key={test} className="bg-background/60 rounded-lg px-4 py-2 font-medium text-center">
                {test}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
