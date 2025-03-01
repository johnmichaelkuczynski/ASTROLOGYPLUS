import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { TestResult } from "@shared/schema";
import { useLocation } from "wouter";
import EmailPreferences from "@/components/email-preferences";

export default function HomePage() {
  const { user, logoutMutation } = useAuth();
  const [, setLocation] = useLocation();

  const { data: results } = useQuery<TestResult[]>({
    queryKey: ["/api/test/results"],
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Personality Insights</h1>
          <Button
            variant="outline"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            {logoutMutation.isPending ? "Logging out..." : "Logout"}
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Welcome, {user?.username}!</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                Ready to discover more about your personality? Take our
                AI-powered assessment to gain valuable insights.
              </p>
              <Button onClick={() => setLocation("/test")}>
                Start New Test
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Previous Results</CardTitle>
            </CardHeader>
            <CardContent>
              {results?.length ? (
                <div className="space-y-4">
                  {results.map((result) => (
                    <div
                      key={result.id}
                      className="p-4 border rounded-lg space-y-2"
                    >
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>{result.testType}</span>
                        <span>{new Date(result.completedAt).toLocaleDateString()}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(result.results).map(([trait, score]) => (
                          <div key={trait}>
                            <div className="text-sm capitalize">{trait}</div>
                            <div className="font-medium">{Math.round(score * 100)}%</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No tests completed yet</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <EmailPreferences />
        </div>
      </main>
    </div>
  );
}
