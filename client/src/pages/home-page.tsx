import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { TestResult } from "@shared/schema";
import { useLocation } from "wouter";
import EmailPreferences from "@/components/email-preferences";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Loader2, Mail } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import BirthdayInput from "@/components/birthday-input";

function formatTestResult(result: TestResult) {
  const { results } = result;
  if (!results) return [];

  const entries: [string, string | number][] = [];

  if (typeof results === 'object') {
    if ('openness' in results && results.openness != null) {
      entries.push(
        ["Openness", Math.round(results.openness * 100)],
        ["Conscientiousness", Math.round(results.conscientiousness ?? 0 * 100)],
        ["Extraversion", Math.round(results.extraversion ?? 0 * 100)],
        ["Agreeableness", Math.round(results.agreeableness ?? 0 * 100)],
        ["Neuroticism", Math.round(results.neuroticism ?? 0 * 100)]
      );
    } else if ('dominance' in results && results.dominance != null) {
      entries.push(
        ["Dominance", Math.round(results.dominance * 100)],
        ["Influence", Math.round(results.influence ?? 0 * 100)],
        ["Steadiness", Math.round(results.steadiness ?? 0 * 100)],
        ["Conscientiousness", Math.round(results.conscientiousness ?? 0 * 100)]
      );
    } else if ('realistic' in results && results.realistic != null) {
      entries.push(
        ["Realistic", Math.round(results.realistic * 100)],
        ["Investigative", Math.round(results.investigative ?? 0 * 100)],
        ["Artistic", Math.round(results.artistic ?? 0 * 100)],
        ["Social", Math.round(results.social ?? 0 * 100)],
        ["Enterprising", Math.round(results.enterprising ?? 0 * 100)],
        ["Conventional", Math.round(results.conventional ?? 0 * 100)]
      );
    } else if ('zodiacSign' in results && results.zodiacSign) {
      entries.push(
        ["Zodiac Sign", results.zodiacSign],
        ["Sun Sign", results.sunSign || 'Unknown'],
        ["Moon Sign", results.moonSign || 'Unknown'],
        ["Ascendant", results.ascendant || 'Unknown']
      );

      if (results.compatibility) {
        Object.entries(results.compatibility).forEach(([sign, score]) => {
          if (score != null) {
            entries.push([`Compatibility with ${sign}`, `${Math.round(score * 100)}%`]);
          }
        });
      }

      if (results.elementalBalance) {
        Object.entries(results.elementalBalance).forEach(([element, score]) => {
          if (score != null) {
            entries.push([`${element} Energy`, `${Math.round(score * 100)}%`]);
          }
        });
      }
    } else if ('factors' in results && results.factors) {
      Object.entries(results.factors).forEach(([factor, score]) => {
        if (score != null) {
          entries.push([factor, Math.round(score * 100)]);
        }
      });
    } else if ('scales' in results && results.scales) {
      Object.entries(results.scales).forEach(([scale, score]) => {
        if (score != null) {
          entries.push([scale, Math.round(score * 100)]);
        }
      });
    } else if ('type' in results && results.type) {
      entries.push(
        ["Type", results.type],
        ["Wing", results.wing || 'Unknown']
      );
    } else if ('mindEnergy' in results && results.mindEnergy) {
      entries.push(
        ["Mind Energy", results.mindEnergy],
        ["Information Processing", results.informationProcessing || 'Unknown'],
        ["Decision Making", results.decisionMaking || 'Unknown'],
        ["Lifestyle", results.lifestyle || 'Unknown']
      );
    } else if ('strengths' in results && Array.isArray(results.strengths)) {
      results.strengths.forEach((strength, i) => {
        entries.push([`Strength ${i + 1}`, strength]);
      });
    } else if ('temperament' in results && results.temperament) {
      entries.push(["Temperament", results.temperament]);
    }
  }

  return entries;
}

export default function HomePage() {
  const { user, logoutMutation } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: results } = useQuery<TestResult[]>({
    queryKey: ["/api/test/results"],
  });

  const emailResultsMutation = useMutation({
    mutationFn: async (testId: number) => {
      const res = await apiRequest("POST", "/api/email/test-result", { testId });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Results Sent",
        description: "Test results have been sent to your email",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Send Results",
        description: error.message,
        variant: "destructive",
      });
    },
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
              <div className="space-y-6">
                <p className="mb-4">
                  Ready to discover more about your personality? Take our
                  AI-powered assessment to gain valuable insights.
                </p>
                <Button onClick={() => setLocation("/test")}>
                  Start New Test
                </Button>
                <div className="pt-4 border-t">
                  <BirthdayInput />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Previous Results</CardTitle>
            </CardHeader>
            <CardContent>
              {results?.length ? (
                <div className="space-y-6">
                  {results.map((result) => (
                    <Accordion
                      key={result.id}
                      type="single"
                      collapsible
                      className="border rounded-lg"
                    >
                      <AccordionItem value="results">
                        <AccordionTrigger className="px-4">
                          <div className="flex justify-between items-center w-full">
                            <span>{result.testType}</span>
                            <span className="text-sm text-muted-foreground">
                              {new Date(result.completedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 pb-4">
                          <div className="space-y-6">
                            <div className="flex justify-end">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => emailResultsMutation.mutate(result.id)}
                                disabled={emailResultsMutation.isPending}
                              >
                                {emailResultsMutation.isPending ? (
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                  <Mail className="w-4 h-4 mr-2" />
                                )}
                                Email Results
                              </Button>
                            </div>
                            <div>
                              <h3 className="font-medium mb-2">Summary</h3>
                              <p className="text-sm text-muted-foreground">
                                {result.responses[0]?.aiAnalysis?.overallSummary ||
                                  "No summary available"}
                              </p>
                            </div>
                            <div>
                              <h3 className="font-medium mb-2">Traits</h3>
                              <div className="grid grid-cols-2 gap-4">
                                {formatTestResult(result).map(([trait, value]) => (
                                  <div key={trait} className="space-y-1">
                                    <div className="text-sm font-medium">{trait}</div>
                                    <div className="text-sm">
                                      {typeof value === 'number' && value <= 1
                                        ? `${Math.round(value * 100)}%`
                                        : value}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                      {result.responses[0]?.aiAnalysis?.traitAnalysis?.[trait] || ""}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <h3 className="font-medium mb-2">Supporting Evidence</h3>
                              <ul className="text-sm space-y-2">
                                {(result.responses[0]?.aiAnalysis?.evidenceQuotes || []).map((quote, index) => (
                                  <li key={index} className="text-muted-foreground">
                                    "{quote}"
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <h3 className="font-medium mb-2">Analysis Process</h3>
                              <p className="text-sm text-muted-foreground">
                                {result.responses[0]?.aiAnalysis?.explanation ||
                                  "No detailed analysis available"}
                              </p>
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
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