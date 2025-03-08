import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useLocation } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Loader2, Home, RefreshCcw, Heart, Sparkles } from "lucide-react";
import { TestType } from "@shared/schema";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { PlanetaryChart } from "./planetary-chart";

// Update test lengths with full range of options
type TestLength = "single" | "mini" | "short" | "medium" | "long" | "comprehensive";
const questionCounts: Record<TestLength, number> = {
  single: 1,
  mini: 3,
  short: 5,
  medium: 10,
  long: 25,
  comprehensive: 50
};

interface Question {
  question: string;
  followUp?: string;
}

interface AIAnalysis {
  traitAnalysis: Record<string, string>;
  evidenceQuotes: string[];
  overallSummary: string;
  explanation: string;
  analysisProcess: string;
  traits?: any;
}

interface Response {
  question: string;
  response: string;
  aiAnalysis?: AIAnalysis;
}

const testTypes: TestType[] = [
  "True Flame",
  "Comprehensive",
  "Big Five",
  "MBTI",
  "Enneagram",
  "DISC",
  "16PF",
  "Holland Code",
  "CPI",
  "Clifton Strengths",
  "Temperament Theory",
  "Astrological"
];

export default function TestInterface() {
  const [, setLocation] = useLocation();
  const [testType, setTestType] = useState<TestType | null>(null);
  const [testLength, setTestLength] = useState<TestLength | null>(null);
  const [responses, setResponses] = useState<Response[]>([]);
  const [currentResponse, setCurrentResponse] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [showError, setShowError] = useState(false);
  const { toast } = useToast();

  // Only enable question fetching if we haven't reached the question limit
  const shouldFetchQuestion = testLength !== null &&
    testType !== null &&
    !isCompleted &&
    responses.length < questionCounts[testLength];

  const { data: question, isLoading: isLoadingQuestion } = useQuery<Question>({
    queryKey: ["/api/test/question", testType, JSON.stringify(responses)],
    enabled: shouldFetchQuestion,
  });

  const analyzeMutation = useMutation({
    mutationFn: async (response: string) => {
      const res = await apiRequest("POST", "/api/test/analyze", {
        response,
        testType,
      });
      if (!res.ok) {
        throw new Error("Failed to analyze response");
      }
      return res.json();
    },
    onError: (error: Error) => {
      setShowError(true);
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const submitMutation = useMutation({
    mutationFn: async (results: any) => {
      const res = await apiRequest("POST", "/api/test/submit", results);
      if (!res.ok) {
        throw new Error("Failed to submit test results");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/test/results"] });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmitResponse = async () => {
    if (!testLength || !question?.question || !currentResponse.trim() ||
      analyzeMutation.isPending || submitMutation.isPending ||
      responses.length >= questionCounts[testLength]) return;

    const isLastQuestion = responses.length === questionCounts[testLength] - 1;

    try {
      const analysis = await analyzeMutation.mutateAsync(currentResponse);
      const newResponses = [
        ...responses,
        {
          question: question.question,
          response: currentResponse,
          aiAnalysis: {
            traitAnalysis: analysis.traitAnalysis,
            evidenceQuotes: analysis.evidenceQuotes,
            overallSummary: analysis.overallSummary,
            explanation: analysis.explanation,
            analysisProcess: analysis.analysisProcess,
            traits: analysis.traits,
          },
        },
      ];

      setResponses(newResponses);
      setCurrentResponse("");
      setShowError(false);

      // If this was the last question, process final analysis
      if (isLastQuestion) {
        // Get final comprehensive analysis
        const finalAnalysis = await analyzeMutation.mutateAsync(
          newResponses.map(r => r.response).join("\n\n")
        );

        // Submit final results with comprehensive analysis
        await submitMutation.mutateAsync({
          testType,
          length: testLength,
          responses: newResponses,
          results: finalAnalysis.traits,
          finalAnalysis: {
            overallSummary: finalAnalysis.overallSummary,
            traitAnalysis: finalAnalysis.traitAnalysis,
            evidenceQuotes: finalAnalysis.evidenceQuotes
          }
        });
        setIsCompleted(true);
      } else {
        // Show interim results toast
        toast({
          title: "Response Analyzed",
          description: `Question ${newResponses.length} of ${questionCounts[testLength]} completed`,
        });
      }
    } catch (error) {
      // Error is handled by mutation error handler
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmitResponse();
    }
  };

  const formatPercentage = (value: number) => {
    return Math.min(100, Math.max(0, value * 100));
  };

  const renderAstrologicalResults = (results: any) => {
    if (!results) return null;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <h4 className="font-medium">Zodiac Sign</h4>
            <p>{results.zodiacSign}</p>
          </div>
          <div>
            <h4 className="font-medium">Sun Sign</h4>
            <p>{results.sunSign}</p>
          </div>
          <div>
            <h4 className="font-medium">Moon Sign</h4>
            <p>{results.moonSign}</p>
          </div>
          <div>
            <h4 className="font-medium">Ascendant</h4>
            <p>{results.ascendant}</p>
          </div>
        </div>

        <div className="my-8">
          <h4 className="font-medium mb-4">Planetary Positions</h4>
          <PlanetaryChart
            zodiacSign={results.zodiacSign}
            sunSign={results.sunSign}
            moonSign={results.moonSign}
            ascendant={results.ascendant}
          />
        </div>

        {results.elementalInfluences && (
          <div className="space-y-2">
            <h4 className="font-medium">Elemental Influences</h4>
            <div className="space-y-1">
              <p>Fire: {results.elementalInfluences.fire}</p>
              <p>Earth: {results.elementalInfluences.earth}</p>
              <p>Air: {results.elementalInfluences.air}</p>
              <p>Water: {results.elementalInfluences.water}</p>
            </div>
          </div>
        )}

        {results.relationships && (
          <div className="space-y-2">
            <h4 className="font-medium">Relationship Dynamics</h4>
            <div className="space-y-1">
              <p>Romantic: {results.relationships.romantic}</p>
              <p>Friendship: {results.relationships.friendship}</p>
              <p>Professional: {results.relationships.professional}</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTrueFlameResults = (results: any) => {
    if (!results?.trueFlamePotential) return null;

    const { trueFlamePotential } = results;

    return (
      <div className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Heart className="text-primary" />
            True Flame Match Analysis
          </h3>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Attraction Style</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">What Attracts You</h4>
                    <ul className="list-disc pl-4 space-y-2">
                      {trueFlamePotential.romanticStyle?.attractionTriggers.map((trait, i) => (
                        <li key={i} className="text-sm">{trait}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Your Intimacy Needs</h4>
                    <ul className="list-disc pl-4 space-y-2">
                      {trueFlamePotential.romanticStyle?.intimacyNeeds.map((need, i) => (
                        <li key={i} className="text-sm">{need}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Ideal Match</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Essential Qualities</h4>
                    <ul className="list-disc pl-4 space-y-2">
                      {trueFlamePotential.idealPartnerTraits?.essential.map((trait, i) => (
                        <li key={i} className="text-sm">{trait}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Best Matches</h4>
                    <ul className="list-disc pl-4 space-y-2">
                      {trueFlamePotential.compatibilityInsights?.bestMatches.map((match, i) => (
                        <li key={i} className="text-sm">{match}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Finding Your True Flame</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Where to Look</h4>
                  <ul className="list-disc pl-4 space-y-2">
                    {trueFlamePotential.matchingGuidance?.whereToFind.map((place, i) => (
                      <li key={i} className="text-sm">{place}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium mb-2">How to Connect</h4>
                  <ul className="list-disc pl-4 space-y-2">
                    {trueFlamePotential.matchingGuidance?.connectionStrategies.map((strategy, i) => (
                      <li key={i} className="text-sm">{strategy}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  if (!testType) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Choose Test Type</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Button
              key="True Flame"
              onClick={() => setTestType("True Flame")}
              className="w-full h-auto py-4 flex flex-col items-center gap-2"
              variant="default"
            >
              <Heart className="w-6 h-6" />
              <div>True Flame</div>
              <div className="text-xs text-muted-foreground">
                Discover your ideal partner match
              </div>
            </Button>
            <Button
              key="Comprehensive"
              onClick={() => setTestType("Comprehensive")}
              className="w-full h-auto py-4 flex flex-col items-center gap-2"
              variant="default"
            >
              <Sparkles className="w-6 h-6" />
              <div>Comprehensive</div>
              <div className="text-xs text-muted-foreground">
                Full personality analysis
              </div>
            </Button>

            {testTypes.filter(type => !["True Flame", "Comprehensive"].includes(type)).map((type) => (
              <Button
                key={type}
                onClick={() => setTestType(type)}
                className="w-full"
                variant="outline"
              >
                {type}
              </Button>
            ))}
          </div>
          <div className="flex justify-between mt-4">
            <Button
              variant="outline"
              onClick={() => setLocation("/")}
              className="w-auto"
            >
              <Home className="w-4 h-4 mr-2" />
              Back to Main Menu
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!testLength) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Choose Test Length</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => setTestLength("single")}
            className="w-full"
            variant="secondary"
          >
            Quick Test (1 question)
          </Button>
          <Button
            onClick={() => setTestLength("mini")}
            className="w-full"
          >
            Mini Test (3 questions)
          </Button>
          <Button
            onClick={() => setTestLength("short")}
            className="w-full"
          >
            Short Test (5 questions)
          </Button>
          <Button
            onClick={() => setTestLength("medium")}
            className="w-full"
          >
            Medium Test (10 questions)
          </Button>
          <Button
            onClick={() => setTestLength("long")}
            className="w-full"
          >
            Full Test (25 questions)
          </Button>
          <Button
            onClick={() => setTestLength("comprehensive")}
            className="w-full"
          >
            Comprehensive Test (50 questions)
          </Button>
          <div className="flex justify-between mt-4">
            <Button
              variant="outline"
              onClick={() => setTestType(null)}
              className="w-auto"
            >
              <Home className="w-4 h-4 mr-2" />
              Back to Test Selection
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isCompleted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Test Completed!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Final Assessment</h3>
            <p className="text-muted-foreground">
              {responses[responses.length - 1]?.aiAnalysis?.overallSummary}
            </p>

            <div className="mt-6">
              <h3 className="text-lg font-medium mb-4">Key Insights</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(responses[responses.length - 1]?.aiAnalysis?.traitAnalysis || {}).map(([trait, analysis]) => (
                  <div key={trait} className="space-y-2">
                    <h4 className="font-medium">{trait}</h4>
                    <p className="text-sm text-muted-foreground">{analysis}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-lg font-medium mb-4">Supporting Evidence</h3>
              <ul className="list-disc pl-4 space-y-2">
                {(responses[responses.length - 1]?.aiAnalysis?.evidenceQuotes || []).map((quote, i) => (
                  <li key={i} className="text-sm text-muted-foreground">"{quote}"</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <Button
              onClick={() => setLocation("/")}
              className="w-full"
            >
              <Home className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
            <Button
              onClick={() => {
                setTestType(null);
                setTestLength(null);
                setResponses([]);
                setCurrentResponse("");
                setIsCompleted(false);
              }}
              variant="outline"
              className="w-full"
            >
              <RefreshCcw className="w-4 h-4 mr-2" />
              Take Another Test
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const progress = testLength ? (responses.length / questionCounts[testLength]) : 0;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{testType} Assessment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Progress value={formatPercentage(progress)} />
            <p className="text-sm text-muted-foreground text-center">
              Question {responses.length + 1} of {questionCounts[testLength]}
            </p>
          </div>

          {isLoadingQuestion ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <p className="text-lg font-medium">{question?.question}</p>
                {question?.followUp && (
                  <p className="text-muted-foreground">{question.followUp}</p>
                )}
              </div>

              <Textarea
                value={currentResponse}
                onChange={(e) => setCurrentResponse(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your response here... (Press Enter to submit)"
                className="min-h-[150px]"
              />

              {responses.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-medium mb-4">Current Analysis</h3>
                  {testType === "True Flame" && responses[responses.length - 1]?.aiAnalysis?.traits && (
                    renderTrueFlameResults(responses[responses.length - 1].aiAnalysis.traits)
                  )}
                  {testType === "Astrological" && responses[responses.length - 1]?.aiAnalysis?.traits && (
                    renderAstrologicalResults(responses[responses.length - 1].aiAnalysis.traits)
                  )}
                  <div className="mt-4">
                    <p className="text-sm text-muted-foreground">
                      {responses[responses.length - 1]?.aiAnalysis?.overallSummary || "Analyzing your responses..."}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-between mt-4">
                <Button
                  variant="outline"
                  onClick={() => setTestLength(null)}
                  className="w-auto"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Change Length
                </Button>
                <Button
                  onClick={handleSubmitResponse}
                  disabled={
                    !currentResponse.trim() ||
                    analyzeMutation.isPending ||
                    submitMutation.isPending ||
                    responses.length >= questionCounts[testLength]
                  }
                >
                  {analyzeMutation.isPending || submitMutation.isPending
                    ? "Processing..."
                    : "Submit"}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={showError} onOpenChange={setShowError}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Analysis Failed</AlertDialogTitle>
            <AlertDialogDescription>
              There was a problem analyzing your response. Would you like to try again?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setCurrentResponse("")}>
              Clear Response
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmitResponse}>
              Try Again
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}