import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format, parse, isValid } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function BirthdayInput() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [date, setDate] = useState<Date | undefined>(
    user?.birthday ? new Date(user.birthday) : undefined
  );
  const [inputValue, setInputValue] = useState(
    user?.birthday ? format(new Date(user.birthday), "yyyy-MM-dd") : ""
  );

  const updateBirthdayMutation = useMutation({
    mutationFn: async (birthday: string) => {
      const res = await apiRequest("POST", "/api/user/birthday", { 
        birthday: birthday 
      });
      if (!res.ok) {
        const error = await res.text();
        throw new Error(error);
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({
        title: "Birthday Updated",
        description: "Your astrological profile will be updated accordingly.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update birthday",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (input: string) => {
    setInputValue(input);
    const parsedDate = parse(input, "yyyy-MM-dd", new Date());
    if (isValid(parsedDate)) {
      setDate(parsedDate);
      updateBirthdayMutation.mutate(parsedDate.toISOString());
    }
  };

  return (
    <div className="flex flex-col space-y-4">
      <h3 className="text-lg font-medium">Birthday Information</h3>
      <p className="text-sm text-muted-foreground">
        Enter your birth date to receive personalized astrological insights
      </p>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="birthday">Enter Birthday</Label>
          <Input
            id="birthday"
            type="date"
            value={inputValue}
            onChange={(e) => handleInputChange(e.target.value)}
            className="w-[240px]"
          />
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-muted-foreground">Or select using calendar:</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-[240px] justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(newDate) => {
                  setDate(newDate);
                  if (newDate) {
                    setInputValue(format(newDate, "yyyy-MM-dd"));
                    updateBirthdayMutation.mutate(newDate.toISOString());
                  }
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
}