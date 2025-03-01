import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type EmailPreferences = NonNullable<User["emailPreferences"]>;
type PreferenceKey = keyof EmailPreferences;

export default function EmailPreferences() {
  const { user } = useAuth();
  const { toast } = useToast();

  const updatePreferencesMutation = useMutation({
    mutationFn: async (preferences: EmailPreferences) => {
      const res = await apiRequest(
        "PATCH",
        "/api/user/email-preferences",
        preferences
      );
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
  });

  const testEmailMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/email/test");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Test email sent",
        description: "Check your inbox for the test email",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send test email",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleToggle = (key: PreferenceKey) => {
    if (!user?.emailPreferences) return;

    updatePreferencesMutation.mutate({
      ...user.emailPreferences,
      [key]: !user.emailPreferences[key],
    });
  };

  const preferences = user?.emailPreferences ?? {
    immediate: false,
    daily: false,
    weekly: false,
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Email Preferences</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="immediate">Immediate Updates</Label>
            <Switch
              id="immediate"
              checked={preferences.immediate}
              onCheckedChange={() => handleToggle("immediate")}
              disabled={updatePreferencesMutation.isPending}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="daily">Daily Digest</Label>
            <Switch
              id="daily"
              checked={preferences.daily}
              onCheckedChange={() => handleToggle("daily")}
              disabled={updatePreferencesMutation.isPending}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="weekly">Weekly Summary</Label>
            <Switch
              id="weekly"
              checked={preferences.weekly}
              onCheckedChange={() => handleToggle("weekly")}
              disabled={updatePreferencesMutation.isPending}
            />
          </div>
        </div>

        <div className="pt-4 border-t">
          <Button
            onClick={() => testEmailMutation.mutate()}
            disabled={testEmailMutation.isPending}
            className="w-full"
          >
            {testEmailMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Send Test Email Now"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}