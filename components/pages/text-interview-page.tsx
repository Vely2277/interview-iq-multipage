"use client";

import { useState, useEffect } from "react";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useInterview } from "@/contexts/interview-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { renderMarkdownToHTML } from "@/lib/markdown";

export default function TextInterviewPage() {
  const router = useRouter();
  const { interviewData } = useInterview();
  const [aiResponse, setAiResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null); // Declare a ref for sessionId
  const [summary, setSummary] = useState("");
  const [isButtonDisabled, setIsButtonDisabled] = useState(false);
  const [chatHistory, setChatHistory] = useState<
    {
      from: "user" | "ai";
      text: string;
      grade?: number | null;
      reasoning?: string | null;
    }[]
  >([]);
  const [currentMessage, setCurrentMessage] = useState("");

  // Initialize the interview session STARTING THE INTERVIEW
  const initializeInterview = async () => {
    setIsLoading(true);
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL; // Access backend URL from .env
      const response = await fetch(`${backendUrl}/api/interview/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: interviewData.jobTitle,
          company: interviewData.company,
          mode: "text", // Specify text mode
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to start interview session");
      }

      const data = await response.json();
      setSessionId(data.sessionId);
      sessionIdRef.current = data.sessionId;
      console.log("Log session id:", data.sessionId);
      const id = data.sessionId;
      setSessionId(id);
      setAiResponse(data.initialMessage); // Set the initial AI message
      setChatHistory((prev) => [
        ...prev,
        { from: "ai", text: data.initialMessage },
      ]);
    } catch (error) {
      console.error("Error starting interview:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRespond = async (userResponse: string) => {
    console.log(
      " [handleRespond] preparing to send response to api:",
      userResponse
    );

    setIsLoading(true);
    console.log("Sending user response to backend:", userResponse);

    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
      console.log("backend url:", backendUrl);
      console.log("session id ref:", sessionIdRef.current);
      const response = await fetch(`${backendUrl}/api/interview/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionIdRef.current,
          userResponse,
          mode: "text",
        }),
      });

      console.log(
        " [handleRespond] api call sent. we are waiting for response.."
      );

      if (!response.ok) {
        throw new Error("Failed to process response");
      }

      const data = await response.json();
      console.log("Received response from backend:", data);

      setChatHistory((prev) => [
        ...prev,
        {
          from: "user",
          text: userResponse,
          grade: data.grade ?? null,
          reasoning: data.reasoning ?? null,
        },
        {
          from: "ai",
          text: data.aiResponse,
        },
      ]);

      setAiResponse(data.aiResponse);
      setCurrentMessage(""); // Reset the current message after responding
    } catch (error) {
      console.error("Error in handleRespond:", error);
      setAiResponse("Hmm... I couldn't process that. Try again?");
    } finally {
      setIsLoading(false);
    }
  };

  // End the interview session
  const handleEndInterview = async () => {
    if (isButtonDisabled) return; //end buttons can only run once
    if (!sessionId) return;
    setIsButtonDisabled(true); //disable buttons after first click

    setIsLoading(true);
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL; // Access backend URL from .env
      const response = await fetch(`${backendUrl}/api/interview/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      if (!response.ok) {
        throw new Error("Failed to end interview session");
      }

      const data = await response.json();
      console.log("Interview Summary:", data.summary); // Handle the summary data
      setSummary(data.summary); // Store the summary in state
    } catch (error) {
      console.error("Error ending interview:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize interview when the component mounts
  useEffect(() => {
    initializeInterview();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/interview-mode")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Text Interview</h1>
          <p className="text-sm text-gray-600">
            {interviewData.jobTitle}{" "}
            {interviewData.company && `at ${interviewData.company}`}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          {chatHistory.map((msg, idx) => {
            const isLastAI =
              msg.from === "ai" && idx === chatHistory.length - 1;
            const isAI = msg.from === "ai";

            return (
              <div
                key={idx}
                className={`flex mb-2 ${
                  isAI ? "justify-start" : "justify-end"
                } items-center gap-2`}
              >
                {!isAI && (
                  <div className="relative mr-2 group">
                    <span className="text-sm cursor-pointer">ℹ️</span>
                    <div className="absolute bottom-full mb-2 left-0 w-52 bg-white border border-gray-300 text-gray-800 text-xs p-2 rounded shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
                      {msg.grade == null ? (
                        <p>NULL</p>
                      ) : (
                        <>
                          <p>
                            <strong>Grade:</strong> {msg.grade}/10
                          </p>
                          <p>
                            <strong>Reason:</strong> {msg.reasoning}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                )}

                <div
                  className={`max-w-[80%] p-4 rounded-lg ${
                    isAI
                      ? "bg-blue-50 text-blue-900"
                      : msg.grade == null
                      ? "bg-gray-100 text-gray-900"
                      : msg.grade < 5
                      ? "bg-red-100 text-red-900"
                      : "bg-green-100 text-green-900"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold">
                      {isAI ? "AI Interviewer" : "You"}
                    </span>
                  </div>

                  <p className="text-sm">{msg.text}</p>
                </div>
              </div>
            );
          })}

          <div className="flex space-x-2">
            <textarea
              value={currentMessage}
              onChange={(e) => {
                setCurrentMessage(e.target.value);
                e.target.style.height = "auto"; // Reset height to calculate new height
                e.target.style.height = `${e.target.scrollHeight}px`; // Set height based on scrollHeight
              }}
              placeholder="Type your response..."
              className="p-2 border border-gray-300 rounded w-full resize-none"
              disabled={isLoading}
              rows={1} // Initial number of rows
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault(); // Prevent Enter from submitting
                }
              }}
            />
            <Button
              onClick={() => handleRespond(currentMessage)}
              disabled={isButtonDisabled || isLoading || !currentMessage.trim()}
              size="sm"
              className={
                isButtonDisabled
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : ""
              }
            >
              Send
            </Button>
          </div>

          {isLoading && (
            <p className="text-center text-sm text-blue-600">
              AI is thinking...
            </p>
          )}
        </CardContent>
      </Card>

      {summary && (
        <Card className="mt-4">
          <CardContent className="p-6 space-y-4">
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-yellow-800">
                  Interview Summary
                </span>
              </div>
              <div
                className="prose dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdownToHTML(summary),
                }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Button
        onClick={handleEndInterview}
        variant="outline"
        className="w-full"
        disabled={isButtonDisabled}
      >
        {isButtonDisabled ? "Interview Ended" : "End Interview"}
      </Button>
    </div>
  );
}
