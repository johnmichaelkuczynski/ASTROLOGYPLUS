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

type TestLength = "mini" | "short" | "medium" | "long";
const questionCounts: Record<TestLength, number> = {
  mini: 1,
  short: 10,
  medium: 20,
  long: 30,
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

  const { data: question, isLoading: isLoadingQuestion } = useQuery<Question>({
    queryKey: ["/api/test/question", testType, JSON.stringify(responses)],
    enabled: testLength !== null && testType !== null,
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
    if (!question?.question || !currentResponse.trim() || analyzeMutation.isPending || submitMutation.isPending) return;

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

      if (newResponses.length >= questionCounts[testLength!]) {
        await submitMutation.mutateAsync({
          testType,
          length: testLength,
          responses: newResponses,
          results: analysis.traits,
        });
        setIsCompleted(true);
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
    return Math.min(100, Math.max(0, value / 100)); 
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

        <div className="space-y-2">
          <h4 className="font-medium">Analysis Process</h4>
          <p className="text-muted-foreground italic">{responses[responses.length - 1].aiAnalysis?.analysisProcess}</p>
        </div>
      </div>
    );
  };

  const renderTrueFlameResults = (results: any) => {
    if (!results?.trueFlamePotential) return null;

    const { trueFlamePotential, relationshipDynamics } = results;

    return (
      <div className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Heart className="text-primary" />
            Your True Flame Profile
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Ideal Traits</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-4 space-y-2">
                  {Array.isArray(trueFlamePotential.idealTraits) && 
                    trueFlamePotential.idealTraits.map((trait: string, i: number) => (
                      <li key={i}>{trait}</li>
                    ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Complementary Qualities</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-4 space-y-2">
                  {Array.isArray(trueFlamePotential.complementaryQualities) &&
                    trueFlamePotential.complementaryQualities.map((quality: string, i: number) => (
                      <li key={i}>{quality}</li>
                    ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Sparkles className="text-primary" />
            Growth & Compatibility
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Growth Areas</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-4 space-y-2">
                  {Array.isArray(trueFlamePotential.growthAreas) &&
                    trueFlamePotential.growthAreas.map((area: string, i: number) => (
                      <li key={i}>{area}</li>
                    ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Relationship Dynamics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Strengths</h4>
                    <ul className="list-disc pl-4 space-y-1">
                      {Array.isArray(relationshipDynamics?.strengths) &&
                        relationshipDynamics.strengths.map((strength: string, i: number) => (
                          <li key={i}>{strength}</li>
                        ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Growth Opportunities</h4>
                    <ul className="list-disc pl-4 space-y-1">
                      {Array.isArray(relationshipDynamics?.growthOpportunities) &&
                        relationshipDynamics.growthOpportunities.map((opportunity: string, i: number) => (
                          <li key={i}>{opportunity}</li>
                        ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Compatibility Reasoning</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{trueFlamePotential.compatibilityReasoning}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Match Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{trueFlamePotential.matchDescription}</p>
          </CardContent>
        </Card>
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
            onClick={() => setTestLength("mini")}
            className="w-full"
            variant="secondary"
          >
            Mini Test (1 question)
          </Button>
          <Button
            onClick={() => setTestLength("short")}
            className="w-full"
          >
            Short (10 questions)
          </Button>
          <Button
            onClick={() => setTestLength("medium")}
            className="w-full"
          >
            Medium (20 questions)
          </Button>
          <Button
            onClick={() => setTestLength("long")}
            className="w-full"
          >
            Long (30 questions)
          </Button>
          <Button
            variant="outline"
            onClick={() => setTestType(null)}
            className="w-full"
          >
            Back to Test Selection
          </Button>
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
          <p className="text-muted-foreground">
            Your {testType} assessment has been completed and your results have been saved.
          </p>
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

  const progress = testLength ? formatPercentage((responses.length / questionCounts[testLength]) * 100) : 0;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{testType} Assessment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Progress value={progress} />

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
                  <h3 className="text-lg font-medium mb-4">Latest Insights</h3>
                  {testType === "True Flame" && responses[responses.length - 1].aiAnalysis?.traits && (
                    renderTrueFlameResults(responses[responses.length - 1].aiAnalysis.traits)
                  )}
                  {testType === "Astrological" && responses[responses.length - 1].aiAnalysis?.traits && (
                    renderAstrologicalResults(responses[responses.length - 1].aiAnalysis.traits)
                  )}
                </div>
              )}

              <div className="flex justify-between">
                <Button
                  variant="outline"
                  onClick={() => setTestLength(null)}
                >
                  Change Length
                </Button>
                <Button
                  onClick={handleSubmitResponse}
                  disabled={
                    !currentResponse.trim() ||
                    analyzeMutation.isPending ||
                    submitMutation.isPending
                  }
                >
                  {analyzeMutation.isPending || submitMutation.isPending
                    ? "Processing..."
                    : "Next Question"}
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